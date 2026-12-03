#!/usr/bin/env node

/**
 * nn-conntent/scripts/synthesize-avatar.mjs
 *
 * Talking-avatar (lip-sync) video synthesis through the SAME spend guard as compile.
 * Avatars must be produced with this script, never with ad-hoc API/MCP calls.
 *
 * One avatar job = one scene's narration audio + the avatar still image. The audio is the
 * scene's TTS cache entry that `compile` populates (run compile first; an entry for an older
 * narration/voice/model is never served). A scene with no narration has nothing to lip-sync, so
 * its avatar Layers are skipped and render as stills (a presenter that does not speak is
 * `type:: media`; the pre-compile guard refuses the Layer). Cost is ceil(seconds) of that audio,
 * measured before any spend. The finished clip
 * is cached under the content-addressed key `compile` looks up, so a following compile + render
 * uses it for free.
 *
 * Billing safety: the journal (.cognnitive/pending-predictions.jsonl) records a `submitting`
 * intent BEFORE the POST and the task id right after it. A re-run never submits a second job
 * while the journal shows the first one outstanding (only --force-resubmit, which costs money,
 * overrides). A per-job lock stops two processes submitting the same job. A timeout exits 3
 * with the exact `--resume <task-id>` command; resume never re-submits or re-charges.
 *
 * Unverified: the default avatar model's request/response schema (see lib/avatar-request.mjs).
 *
 * Zero external dependencies. ESM module.
 */

import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'
import {
  AssetSynthesizer,
  BillingFailureError,
  probeAudioDurationDetailed,
} from './asset-synthesizer.mjs'
import { CacheManager } from './cache-manager.mjs'
import { estimateCallUsd } from './asset-cost-estimator.mjs'
import { loadCascadeBags } from './lib/video-scope.mjs'
import { resolve } from './lib/cascade.mjs'
import { SceneCompiler, ScriptValidationError } from './scene-compiler.mjs'
import { loadKnowledgeModel } from './lib/knowledge-model.mjs'
import { withScriptPresets } from './lib/video-scope.mjs'
import { parseArgs, CliUsageError } from './lib/cli-args.mjs'
import {
  LOCKS_RELATIVE_DIR,
  SpendGuard,
  parseCascadeUsd,
  normalizeModelId,
  resolveDefaultCacheDir,
} from './lib/video-guard.mjs'
import { loadGuardWithVoices } from './lib/guard-config.mjs'
import { loadMergedCatalog } from './lib/catalog.mjs'
import { envKeyFor } from './lib/provider-transport.mjs'
import {
  assertAvatarModelRunnable,
  collectAvatarJobs,
  checkAvatarAssetAspect,
  checkAvatarUpscale,
  estimateNarrationSeconds,
} from './lib/avatar-jobs.mjs'
import { probeVideoSize } from './lib/media-duration.mjs'
import { appendPending, findOutstanding, latestPending } from './lib/pending-predictions.mjs'
import { acquireLock } from './lib/file-lock.mjs'

export const DEFAULT_POLL_WINDOW_MS = 20 * 60 * 1000
const SCRIPT_FILE = fileURLToPath(import.meta.url)

/** Job statuses that mean the clip exists (a batch with one of these and a failure is partial). */
const DONE_STATUSES = new Set(['synthesized', 'resumed', 'cached'])

/**
 * One or more jobs failed. `failures` lists every one and `jobs` reports EVERY job of the batch
 * (PI-15), so a single failure never hides the successes. `exitCode` is 3 when the batch is
 * partial (at least one clip was produced or cached) or any failure is resumable, else 1.
 */
export class AvatarBatchError extends Error {
  /**
   * @param {{ sceneIds: string[], error: Error, resumeCommand?: string }[]} failures
   * @param {{ jobs?: object[], plan?: object }} [report]
   */
  constructor(failures, { jobs = [], plan = null } = {}) {
    super(failures.map((f) => '[' + f.sceneIds.join(', ') + '] ' + f.error.message).join('\n'))
    this.name = 'AvatarBatchError'
    this.failures = failures
    this.jobs = jobs
    this.plan = plan
    const partial = jobs.some((j) => DONE_STATUSES.has(j.status))
    this.exitCode = partial || failures.some((f) => f.resumeCommand) ? 3 : 1
  }
}

/**
 * The per-job result table printed at the end of every run (PI-15): one row per job with
 * its scenes, model, resolution, seconds, estimated and actual cost, status and asset or error.
 * @param {object[]} jobs
 * @returns {string}
 */
export function formatJobTable(jobs) {
  const head = ['scene(s)', 'model', 'res', 'sec', 'est $', 'actual $', 'status', 'asset / error']
  const rows = (jobs || []).map((j) => [
    (j.sceneIds || []).join(','),
    String(j.model || ''),
    String(j.resolution || ''),
    j.seconds === undefined ? '' : String(j.seconds) + (j.secondsSource === 'estimated' ? '~' : ''),
    Number.isFinite(j.estUsd) ? j.estUsd.toFixed(4) : '',
    Number.isFinite(j.actualUsd) ? j.actualUsd.toFixed(4) : '-',
    String(j.status || ''),
    j.error ? 'ERROR: ' + String(j.error).split('\n')[0].slice(0, 160) : String(j.assetPath || ''),
  ])
  const widths = head.map((h, i) => Math.max(h.length, ...rows.map((r) => Math.min(r[i].length, i === 7 ? 200 : 60))))
  const line = (cells) => cells.map((c, i) => (i === cells.length - 1 ? c : c.padEnd(widths[i]))).join('  ')
  return [line(head), line(widths.map((w) => '-'.repeat(w))), ...rows.map(line)].join('\n')
}

/** A previous submit for the same job is still outstanding: a new submit would double-bill. */
export class OutstandingJobError extends Error {
  constructor(message, outstanding) {
    super(message)
    this.name = 'OutstandingJobError'
    this.outstanding = outstanding
  }
}

const quote = (a) => (/^[A-Za-z0-9_@%+=:,./\\-]+$/.test(a) ? a : '"' + a.replace(/"/g, '\\"') + '"')

/**
 * The complete command to resume one task: absolute node, absolute script, absolute script
 * path and every flag the user gave.
 */
function buildResumeCommand(o, sceneIds, taskId) {
  const args = [process.execPath, SCRIPT_FILE, path.resolve(o.scriptPath)]
  for (const id of sceneIds) args.push('--scene', id)
  args.push('--resume', String(taskId))
  if (o.cacheDir) args.push('--cache-dir', path.resolve(o.cacheDir))
  for (const a of o.allowModels || []) args.push('--allow-model', a)
  if (o.pollWindowMs) args.push('--poll-window', String(o.pollWindowMs / 60000))
  return args.map(quote).join(' ')
}

/**
 * @param {Object} o
 * @param {string} o.scriptPath
 * @param {string[]} [o.scenes] Restrict to these scene ids (duplicates are ignored).
 * @param {boolean} [o.dryRun] Plan only: spends and writes nothing.
 * @param {string} [o.resume] Poll this existing task id; never re-submits or re-charges.
 * @param {boolean} [o.forceResubmit] Submit again even though the journal shows an outstanding job (COSTS MONEY).
 * @param {string[]} [o.allowModels] Unlocks a blocked model.
 * @param {string} [o.cacheDir]
 * @param {{ image?: string, tts?: string, avatar?: string }} [o.models] Same flags as the estimator (part of plan_hash).
 * @param {number} [o.pollWindowMs] Bounded polling window (default 20 min).
 * @param {object} [o.probeDeps] Test seams for the real duration probe (run, providerSeconds).
 * @param {Function} [o.onPreflightPassed] Test seam: awaited after pre-flight, before the first submit.
 * @param {Record<string, string | undefined>} [o.env] Test seams: env, fetch, sleep, now, measureDuration, warn.
 */
export async function synthesizeAvatars(o) {
  if (o.dryRun && o.resume)
    throw new Error('--dry-run cannot be combined with --resume (resume performs a real poll).')
  const scriptPath = path.resolve(o.scriptPath)
  if (!fs.existsSync(scriptPath)) throw new Error('Script file not found: ' + scriptPath)
  const env = o.env || process.env
  const warn = o.warn || ((m) => console.warn(m))
  const measure = o.measureDuration
    ? async (f) => ({ seconds: Number(await o.measureDuration(f)) })
    : (f) => probeAudioDurationDetailed(f, o.probeDeps || {})
  const allowModels = o.allowModels || []
  const windowMs = o.pollWindowMs ?? DEFAULT_POLL_WINDOW_MS
  const scriptContent = fs.readFileSync(scriptPath, 'utf8')
  const scriptDir = path.dirname(scriptPath)
  // No `cli` cascade level: the models come from the documents, never a flag.
  const bags = o.bags || loadCascadeBags(scriptDir)
  const models = o.models || {
    image: normalizeModelId(resolve('image_model', bags).value),
    tts: normalizeModelId(resolve('voice_model', bags).value),
    avatar: normalizeModelId(resolve('avatar_model', bags).value),
  }
  const loaded = loadGuardWithVoices(scriptDir)
  const catalog = o.catalog || loadMergedCatalog({ domainRoot: loaded.root })
  // The same one-up-front verdict the plan builder makes: one message instead of the
  // resolutions/allowlist/price cascade from three different stages.
  if (models.avatar)
    assertAvatarModelRunnable(models.avatar, { catalog, config: loaded.config, allowModels })
  const cacheDir = o.cacheDir || resolveDefaultCacheDir(scriptDir)
  // Spending is authorized by `produce`; this guard enforces the caps and the model lists.
  const checkNow = () => ({ ok: true })
  const avatarStaleMs = windowMs + 10 * 60 * 1000
  // PI-12: the caps come from the cascade documents (Video `budget` / `daily_budget` win),
  // resolved once the script's own Video fields are known (below), never from guard defaults.
  let guardConfig = loaded.config
  let dailyBudgetUsd = null
  const makeGuard = (dryRun) =>
    new SpendGuard({
      config: guardConfig,
      root: loaded.root,
      allowModels,
      dryRun,
      approval: checkNow,
      avatarStaleMs,
      dailyBudgetUsd,
    })

  const compiler = new SceneCompiler({})
  const model =
    o.model || loadKnowledgeModel(scriptPath, { model: o.model, modelPath: o.modelPath })
  // The script's own Presets shadow Series and domain ones (design D3).
  const chainBags = withScriptPresets(bags, model, scriptPath)
  const capBags = { ...chainBags, video: (model.elements?.Video || [])[0]?.fields || {} }
  const domainDailyBags = {
    ...(chainBags.blueprint ? { blueprint: chainBags.blueprint } : {}),
    ...(chainBags.domain ? { domain: chainBags.domain } : {}),
  }
  guardConfig = SpendGuard.withCascadeCaps(loaded.config, (k) =>
    k === 'daily_budget' ? resolve('daily_budget', domainDailyBags).value : resolve(k, capBags).value,
  )
  dailyBudgetUsd = parseCascadeUsd(resolve('daily_budget', domainDailyBags).value)
  const scriptGuard = compiler.checkScript(model, { ...o, bags: chainBags, scriptDir })
  if (!scriptGuard.ok) throw new ScriptValidationError(scriptGuard.errors)
  const parsed = compiler.lowerKnowledgeModel(model, { bags: chainBags, scriptDir })
  const sceneFilter = o.scenes?.length ? [...new Set(o.scenes)] : undefined
  if (sceneFilter) {
    const unknown = sceneFilter.filter((id) => !parsed.scenes.some((s) => s.id === id))
    if (unknown.length)
      throw new Error(
        'Unknown scene id(s): ' +
          unknown.join(', ') +
          '. Known: ' +
          parsed.scenes.map((s) => s.id).join(', '),
      )
  }

  // 1. Collect and validate every job BEFORE any spend: image, audio (fresh), measurable, not too long.
  const readCache = new CacheManager({ baseDir: cacheDir, readOnly: true })
  const {
    jobs: raw,
    problems,
    skipped,
  } = collectAvatarJobs({
    parsed,
    scriptDir,
    cacheManager: readCache,
    sceneIds: sceneFilter,
    config: loaded.config,
    models,
    bags,
    catalog,
  })
  if (problems.length) throw new Error(problems.join('\n'))

  const byKey = new Map()
  // One ffprobe per distinct image, so a still reused across Scenes warns once.
  const imageSizes = new Map()
  const sizeOf = async (file) => {
    if (!imageSizes.has(file)) {
      const size = o.probeImageSize
        ? await o.probeImageSize(file)
        : await probeVideoSize(file, o.probeDeps || {})
      imageSizes.set(file, size || null)
    }
    return imageSizes.get(file)
  }
  for (const j of raw) {
    const existing = byKey.get(j.cacheKey)
    if (existing) {
      if (!existing.sceneIds.includes(j.sceneId)) existing.sceneIds.push(j.sceneId)
      continue
    }
    const size = await sizeOf(j.imagePath)
    const aspectWarning = checkAvatarAssetAspect({
      width: size?.width,
      height: size?.height,
      label: 'Scene ' + j.sceneId + ': avatar image ' + path.basename(j.imagePath),
      outputFormats: parsed?.outputFormats,
    })
    if (aspectWarning) warn(aspectWarning)
    const upscaleWarnings = checkAvatarUpscale({
      width: size?.width,
      height: size?.height,
      formats: parsed?.outputFormats,
      label: 'Scene ' + j.sceneId + ': avatar image ' + path.basename(j.imagePath),
    })
    for (const w of upscaleWarnings) warn(w)
    const { seconds, error: probeError } = await measure(j.audioPath)
    if (!Number.isFinite(seconds) || seconds <= 0) {
      // UP-13: a dry run with a cold TTS cache must still produce a number. The job already
      // carries the word-count estimate (`estimatedSeconds`, 2.5 words/s); mark it `[estimated]`
      // so it is never confused with a measurement.
      const estimate = Number.isFinite(j.estimatedSeconds) ? j.estimatedSeconds : estimateNarrationSeconds(j.narration)
      if (o.dryRun && estimate > 0) {
        warn(
          'Scene ' +
            j.sceneId +
            ': audio duration estimated from the narration (' +
            estimate +
            's, [estimated]) because the TTS cache is cold; run compile first for a measured value.',
        )
        byKey.set(j.cacheKey, {
          ...j,
          sceneIds: [j.sceneId],
          seconds: estimate,
          secondsSource: 'estimated',
          estUsd: estimateCallUsd('avatar', j.model, { seconds: estimate, resolution: j.resolution }, catalog),
          cachedPath: readCache.getSync(j.cacheKey, 'mp4', 'temp'),
        })
        continue
      }
      throw new Error(
        'Cannot measure the audio duration of ' +
          j.audioPath +
          (probeError ? ' (' + probeError + ')' : '') +
          ': refusing to price (or bill) an avatar on a guess.',
      )
    }
    if (seconds > loaded.config.maxAvatarSeconds) {
      throw new Error(
        'Scene ' +
          j.sceneId +
          ': the audio is ' +
          seconds +
          's, over maxAvatarSeconds (' +
          loaded.config.maxAvatarSeconds +
          's) in video-guard.json: refusing to bill it.',
      )
    }
    byKey.set(j.cacheKey, {
      ...j,
      sceneIds: [j.sceneId],
      seconds,
      estUsd: estimateCallUsd('avatar', j.model, { seconds, resolution: j.resolution }, catalog),
      cachedPath: readCache.getSync(j.cacheKey, 'mp4', 'temp'),
    })
  }
  const jobs = [...byKey.values()]
  const view = (j, extra = {}) => ({
    sceneIds: j.sceneIds,
    layerName: j.layerName,
    model: j.model,
    seconds: j.seconds,
    ...(j.secondsSource ? { secondsSource: j.secondsSource } : {}),
    resolution: j.resolution,
    estUsd: j.cachedPath ? 0 : j.estUsd,
    cacheKey: j.cacheKey,
    status: j.cachedPath ? 'cached' : 'planned',
    assetPath: j.cachedPath || null,
    ...extra,
  })
  const refOf = (j) => j.sceneIds[0] + '/' + (j.layerName || 'avatar')
  const outstandingOf = (j) => (j.cachedPath ? null : findOutstanding(loaded.root, j.cacheKey))

  // 2. Plan through a dry-run guard (same authorize path as a real run).
  const planGuard = makeGuard(true)
  if (!o.resume) {
    for (const j of jobs.filter((x) => !x.cachedPath)) {
      await planGuard.authorize({ kind: 'avatar', model: j.model, estUsd: j.estUsd, ref: refOf(j) })
    }
  }
  const plan = () => ({
    items: planGuard.planned,
    totalUsd: planGuard.plannedTotalUsd,
    budgetUsd: guardConfig.budgetPerRunUsd,
    dailyCapUsd: planGuard.effectiveDailyCapUsd,
    dailySpentUsd: planGuard.dailySpentUsd,
    withinBudget:
      !planGuard.planned.some((p) => p.blocked) &&
      planGuard.plannedTotalUsd <= guardConfig.budgetPerRunUsd &&
      planGuard.dailySpentUsd + planGuard.plannedTotalUsd <= planGuard.effectiveDailyCapUsd + 1e-9,
  })
  // Nothing to synthesize. A Layer skipped for lack of narration is not a failure: it renders
  // as its still image, and the pre-compile guard already named the type that draws it.
  if (jobs.length === 0) {
    if (skipped.length > 0) {
      const which = skipped.map((s) => s.sceneId + '/' + (s.layerName || 'avatar')).join(', ')
      warn(
        'Nothing to synthesize: ' +
          skipped.length +
          ' avatar Layer(s) sit in Scenes with no narration (' +
          which +
          '). ' +
          'A paid lip-sync clip is driven by the Scene narration, so these Layers render as their still image. ' +
          'A presenter that does not speak is type:: media with placement:: full and timing:: scene.',
      )
      return { dryRun: Boolean(o.dryRun), jobs: [], plan: plan(), skipped }
    }
    throw new Error(
      'No talking-avatar layers (layer_type: talking_avatar) found in ' +
        scriptPath +
        (sceneFilter ? ' for the selected scenes.' : '.'),
    )
  }
  if (o.dryRun) {
    return {
      dryRun: true,
      jobs: jobs.map((j) => view(j, { outstanding: outstandingOf(j)?.status || null })),
      plan: plan(),
    }
  }

  // 3. Real run. Resume polls an existing task (no submit, no charge). A normal run refuses to
  //    submit while the journal shows an outstanding job for the same key.
  let todo = jobs.filter((j) => !j.cachedPath)
  if (o.resume) {
    const record = latestPending(loaded.root, String(o.resume))
    if (!record)
      throw new Error(
        'Unknown task id ' + o.resume + ': it is not in .cognnitive/pending-predictions.jsonl.',
      )
    todo = jobs.filter((j) => j.cacheKey === record.cacheKey && !j.cachedPath)
    if (todo.length === 0 && !jobs.some((j) => j.cacheKey === record.cacheKey)) {
      throw new Error(
        'Task ' + o.resume + ' belongs to a different scene or script (cache key mismatch).',
      )
    }
  } else if (!o.forceResubmit) {
    const blocked = todo.map((j) => ({ job: j, rec: outstandingOf(j) })).filter((x) => x.rec)
    if (blocked.length > 0) throw new OutstandingJobError(outstandingMessage(blocked), blocked)
  }
  for (const j of todo) {
    const envKey = envKeyFor(catalog, j.model)
    if (!envKey) continue // an undeclared model is refused by the synthesizer, before any spend
    if (!env[envKey]) {
      throw new Error(
        envKey +
          ' is not set: avatar synthesis with ' +
          j.model +
          ' needs its provider key (no placeholder clip is ever produced).',
      )
    }
  }
  if (!o.resume) planGuard.assertPlanAffordable() // refuses the WHOLE batch before the first charge
  await o.onPreflightPassed?.()

  const guard = makeGuard(false)
  for (const j of jobs.filter((x) => x.cachedPath))
    guard.recordCacheHit({ kind: 'avatar', ref: refOf(j) })
  const synth = new AssetSynthesizer({
    cacheManager: new CacheManager({ baseDir: cacheDir }),
    guard,
    env,
    fetch: o.fetch,
    sleep: o.sleep,
    now: o.now,
    defaultModels: models,
    catalog,
  })

  function outstandingMessage(blocked) {
    return blocked
      .map(({ job, rec }) => {
        const cmd = rec.taskId ? buildResumeCommand(o, job.sceneIds, rec.taskId) : null
        return (
          'Scene(s) ' +
          job.sceneIds.join(', ') +
          ': a previous submit for this exact job is still outstanding (journal status "' +
          rec.status +
          '"' +
          (rec.taskId ? ', task ' + rec.taskId : ', no task id recorded') +
          '); it may still be running or may already have been billed. ' +
          (cmd
            ? 'Resume it instead (no new charge):\n  ' + cmd
            : 'Check the WaveSpeed dashboard.') +
          '\nOnly --force-resubmit submits again, and that COSTS MONEY.'
        )
      })
      .join('\n')
  }

  const runJob = async (j) => {
    const lockPath = path.join(
      loaded.root,
      LOCKS_RELATIVE_DIR,
      'avatar-key-' + j.cacheKey + '.lock',
    )
    const release = await acquireLock(lockPath, {
      staleMs: avatarStaleMs,
      timeoutMs: avatarStaleMs,
    })
    try {
      // Re-check under the per-job lock: another process may have finished or started this job meanwhile.
      const nowCached = readCache.getSync(j.cacheKey, 'mp4', 'temp')
      if (nowCached) {
        guard.recordCacheHit({ kind: 'avatar', ref: refOf(j) })
        return view(j, { status: 'cached', assetPath: nowCached })
      }
      if (!o.resume && !o.forceResubmit) {
        const rec = findOutstanding(loaded.root, j.cacheKey)
        if (rec)
          throw new OutstandingJobError(outstandingMessage([{ job: j, rec }]), [{ job: j, rec }])
      }
      const intentId = crypto.randomBytes(6).toString('hex')
      let taskId = o.resume ? String(o.resume) : undefined
      const base = {
        kind: 'avatar',
        model: j.model,
        ref: refOf(j),
        cacheKey: j.cacheKey,
        sceneIds: j.sceneIds,
        script: scriptPath,
        intentId,
      }
      const pending = {
        onSubmitting: ({ estUsd }) =>
          appendPending(loaded.root, { ...base, status: 'submitting', estUsd, seconds: j.seconds }),
        onSubmitted: (id) => {
          taskId = String(id)
          appendPending(loaded.root, {
            ...base,
            taskId,
            status: 'submitted',
            command: buildResumeCommand(o, j.sceneIds, taskId),
          })
        },
        onResult: (status, detail) =>
          appendPending(loaded.root, {
            ...base,
            ...(taskId ? { taskId } : {}),
            status,
            ...(detail ? { detail } : {}),
          }),
      }
      const res = await synth.resolveTalkingAvatar(
        j.imagePath,
        j.audioPath,
        { model: j.model, resolution: j.resolution },
        {
          ref: refOf(j),
          cacheKey: j.cacheKey,
          durationSeconds: j.seconds,
          resumeTaskId: o.resume ? String(o.resume) : undefined,
          windowMs,
          intervalMs: 5000,
          backoff: { factor: 1.5, maxMs: 30000 },
          warn,
          pending,
        },
      )
      return view(j, {
        status: res.fromCache ? 'cached' : o.resume ? 'resumed' : 'synthesized',
        assetPath: res.assetPath,
        ...(res.billing || {}),
        ...(res.width ? { width: res.width, height: res.height } : {}),
      })
    } finally {
      release()
    }
  }

  // Collect EVERY failure. A failed billed job does not stop the others (each was approved);
  // a guard refusal or any non-billing error stops further launches.
  const results = jobs.map((j) => (j.cachedPath ? view(j) : view(j, { status: 'not-run' })))
  const queue = todo.slice()
  const failures = []
  let stop = false
  const worker = async () => {
    while (!stop && queue.length > 0) {
      const j = queue.shift()
      try {
        results[jobs.indexOf(j)] = await runJob(j)
      } catch (err) {
        const resumable =
          err instanceof BillingFailureError && err.taskId && (err.timedOut || err.retryable)
        const resumeCommand = resumable ? buildResumeCommand(o, j.sceneIds, err.taskId) : undefined
        failures.push({ sceneIds: j.sceneIds, error: err, ...(resumeCommand ? { resumeCommand } : {}) })
        results[jobs.indexOf(j)] = view(j, {
          status: resumeCommand ? 'resumable' : 'failed',
          estUsd: j.estUsd,
          error: err.message,
          ...(err.taskId ? { taskId: String(err.taskId) } : {}),
          ...(resumeCommand ? { resumeCommand } : {}),
        })
        if (!(err instanceof BillingFailureError)) stop = true
      }
    }
  }
  await Promise.all(
    Array.from({ length: Math.min(loaded.config.maxAvatarConcurrency, todo.length) }, worker),
  )
  if (failures.length > 0) throw new AvatarBatchError(failures, { jobs: results, plan: plan() })
  return { dryRun: false, jobs: results, plan: plan() }
}

export const USAGE = [
  'Usage: node synthesize-avatar.mjs <script.md> [options]',
  '  --scene <id>             only this scene (repeatable); default: every avatar scene',
  '  --dry-run                list scenes, audio seconds, estimated $ and the caps; spends and writes nothing',
  '  --resume <task-id>       poll an existing task (from pending-predictions.jsonl); NEVER re-submits or re-charges',
  '  --force-resubmit         submit again although the journal shows an outstanding job for the same scene.',
  '                           THIS COSTS MONEY (a second billed job while the first may still run). Normally use --resume.',
  '  --poll-window <minutes>  bounded polling window per job (default 20)',
  '  --allow-model <name>     unlock a blocked model (repeatable)',
  '  --cache-dir <dir>        cache dir (default <workspace>/.cognnitive/cache/video)',
  '  --json                   print one JSON document ({ dryRun, jobs, plan, failures, exitCode }) instead of text',
  'Run compile first (it populates the TTS cache this reads; no staged audio file; an entry for older narration is not served). Needs the credential variable (env_key) of the catalog Provider of the avatar model.',
  'Billed seconds = ceil(measured audio seconds); audio over maxAvatarSeconds is refused.',
  'Every run ends with a per-job table: scene(s), model, resolution, seconds, estimated and provider-reported $, status, asset or error.',
  'Exit codes: 0 every job ok, 1 refused or every job failed, 3 partial (some clips produced or cached, others failed) or resumable (timeout or recoverable failure; the exact command is printed).',
].join('\n')

async function main() {
  let parsed
  try {
    parsed = parseArgs(process.argv.slice(2), {
      boolean: ['dry-run', 'force-resubmit', 'json'],
      value: ['resume', 'poll-window', 'cache-dir'],
      repeatable: ['scene', 'allow-model'],
    })
    if (parsed.flags['dry-run'] && parsed.flags.resume)
      throw new CliUsageError('--dry-run cannot be combined with --resume')
  } catch (err) {
    if (!(err instanceof CliUsageError)) throw err
    console.error('Error: ' + err.message + '\n' + USAGE)
    process.exit(1)
  }
  const f = parsed.flags
  const scriptPath = parsed._[0]
  if (!scriptPath) {
    console.error(USAGE)
    process.exit(1)
  }
  const windowMin = f['poll-window'] === undefined ? 20 : Number(f['poll-window'])
  if (!Number.isFinite(windowMin) || windowMin <= 0) {
    console.error('Error: --poll-window must be a positive number of minutes.\n' + USAGE)
    process.exit(1)
  }
  const json = Boolean(f.json)
  const emitJson = (doc) => console.log(JSON.stringify(doc, null, 2))
  try {
    const res = await synthesizeAvatars({
      scriptPath,
      scenes: f.scene,
      dryRun: Boolean(f['dry-run']),
      resume: f.resume,
      forceResubmit: Boolean(f['force-resubmit']),
      allowModels: f['allow-model'],
      cacheDir: f['cache-dir'],
      pollWindowMs: Math.round(windowMin * 60000),
      ...(json ? { warn: (m) => console.error(m) } : {}),
    })
    if (json) {
      emitJson({ dryRun: res.dryRun, jobs: res.jobs, plan: res.plan, failures: [], exitCode: 0 })
      return
    }
    if (res.dryRun) {
      console.log(
        'Dry run: nothing was synthesized, spent or written. Billed seconds are ceil(measured audio seconds).',
      )
      for (const j of res.jobs) {
        const ref = j.sceneIds[0] + '/' + (j.layerName || 'avatar')
        const blocked = res.plan.items.find((i) => i.ref === ref)?.blocked
        console.log(
          '   - ' +
            j.sceneIds.join(', ') +
            ': ' +
            j.seconds +
            's audio, ' +
            j.model +
            ' ~$' +
            j.estUsd.toFixed(4) +
            ' [' +
            j.status +
            ']' +
            (j.outstanding
              ? ' [OUTSTANDING previous submit: ' + j.outstanding + '; use --resume]'
              : '') +
            (blocked ? ' [BLOCKED: ' + blocked + ']' : ''),
        )
      }
      const p = res.plan
      console.log(
        '   Estimated total: $' +
          p.totalUsd.toFixed(4) +
          ' (budget per run: $' +
          p.budgetUsd.toFixed(2) +
          (p.withinBudget ? '' : ' - OVER BUDGET') +
          ')',
      )
      console.log(
        '   Spent in the last 24h: $' +
          p.dailySpentUsd.toFixed(4) +
          ' (daily cap: $' +
          p.dailyCapUsd.toFixed(2) +
          ')',
      )
      return
    }
    for (const j of res.jobs)
      console.log(
        j.status +
          ': ' +
          j.sceneIds.join(', ') +
          ' -> ' +
          j.assetPath +
          (j.width ? ' (' + j.width + 'x' + j.height + ', declared ' + j.resolution + ')' : ''),
      )
    if (res.jobs.length > 0) {
      console.log('')
      console.log(formatJobTable(res.jobs))
      console.log('Run compile again to pick the clips up (zero extra spend).')
    }
  } catch (err) {
    if (err instanceof AvatarBatchError) {
      if (json) {
        emitJson({
          dryRun: false,
          jobs: err.jobs,
          plan: err.plan,
          failures: err.failures.map((fl) => ({
            sceneIds: fl.sceneIds,
            error: fl.error.message,
            ...(fl.resumeCommand ? { resumeCommand: fl.resumeCommand } : {}),
          })),
          exitCode: err.exitCode,
        })
        process.exit(err.exitCode)
      }
      if (err.jobs.length > 0) {
        console.log(formatJobTable(err.jobs))
        const done = err.jobs.filter((j) => DONE_STATUSES.has(j.status)).length
        console.log(
          done +
            ' of ' +
            err.jobs.length +
            ' job(s) produced or cached; ' +
            err.failures.length +
            ' failed (exit ' +
            err.exitCode +
            (err.exitCode === 3 ? (done > 0 ? ': partial, read the table' : ': resumable, read the table') : '') +
            ').',
        )
      }
      for (const fl of err.failures) {
        console.error('Error [' + fl.sceneIds.join(', ') + ']: ' + fl.error.message)
        if (fl.resumeCommand)
          console.error(
            '  The task may still finish (and is billed). Resume without re-submitting:\n  ' +
              fl.resumeCommand,
          )
      }
      process.exit(err.exitCode)
    }
    if (json) emitJson({ dryRun: Boolean(f['dry-run']), jobs: [], plan: null, failures: [{ error: err.message }], exitCode: 1 })
    console.error('Error: ' + err.message)
    process.exit(1)
  }
}

const isMain = process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(SCRIPT_FILE)
if (isMain) await main()
