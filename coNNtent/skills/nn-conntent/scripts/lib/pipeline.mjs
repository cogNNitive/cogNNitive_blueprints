#!/usr/bin/env node

/**
 * nn-conntent/scripts/lib/pipeline.mjs
 *
 * The stage order of `produce` (capability video-produce-command): intake, the review
 * gate, the estimate, the budget gate, synthesis, captions, the animatic, preview, the
 * avatar stage, compile + render, QA, formats, thumbnails, description, delivery and the
 * lifecycle writes -- in one order, stopping only at a human gate (exit 10), before spend
 * (exit 11) or after failed QA (exit 12). `produce.mjs` is the CLI over this module.
 *
 * Every exit regenerates the domaiNN console through the one shared writer, in a
 * `finally` that runs after the engine's own writes (capability console-regeneration;
 * design D-C5). A regeneration failure is reported and never changes the exit code.
 *
 * Exit codes: 0 done, 10 awaiting review, 11 over budget / budget unset, 12 failed QA,
 * 1 error.
 *
 * Zero external dependencies. ESM module.
 */

import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

import { findBlueprintPackage } from './video-scope.mjs'
import { loadCascadeBags, withScriptPresets } from './video-scope.mjs'
import { parseKnowledgeDocument } from './knowledge-model.mjs'
import {
  EpisodeError,
  assertProducible,
  episodeIdentity,
  readEpisode,
  resolveForEpisode,
  unknownKeys,
} from './episode.mjs'
import {
  ChangesetError,
  applyChanges,
  applyChangesetFile,
  applyPendingHumanChangesets,
  dryApply as defaultDryApply,
  fieldChange,
} from './changes.mjs'
import { countsAsVerdict, evaluateGate, readAppliedVerdicts, reviewsDir, writeReviewSnapshot } from './gates.mjs'
import { lowerEpisode, scriptGateStates, scriptSubjectsFromScenes } from './review-subject.mjs'
import { translationSourceHashes } from './translation-source.mjs'
import { computePreviewEntries, previewGateStates } from './preview-subject.mjs'
import { animaticProfile, renderAnimatic as defaultRenderAnimatic } from './animatic.mjs'
import { deliver as defaultDeliver } from './delivery.mjs'
import { canonicalJson, sha256Hex } from './canonical.mjs'
import { firstFrameFrom, renderEpisodeThumbnails } from './thumbnails.mjs'
import { resolveLibrary } from './library.mjs'
import { budgetGateTarget, spendPlan } from './spend-gate.mjs'
import { estimateScriptCost } from '../asset-cost-estimator.mjs'
import { buildPlanDocument, writePlanFile } from './plan.mjs'
import { randomUUID } from 'node:crypto'
import { readTimingRows, sumLedgerSpend } from './facts.mjs'
import { chapterLines, readManifestForFinalize, writeDescriptionFile } from './description.mjs'
import { renderVideo } from './render.mjs'
import { synthesizeAvatars } from '../synthesize-avatar.mjs'
import { isAvatarLayer, ttsCacheKeyFor } from './avatar-jobs.mjs'
import { imageCacheKeyFor } from './image-options.mjs'
import { loadMergedCatalog } from './catalog.mjs'
import { declaredEnvKeys, envKeyFor } from './provider-transport.mjs'
import { normalizeModelId, resolveWorkspace } from './video-guard.mjs'
import {
  qaCrossFormat,
  qaHyperframesCheck,
  qaOutput as defaultQaOutput,
  qaOutputSet as defaultQaOutputSet,
  writeQaReport,
} from './qa.mjs'
import { runHyperframesCheck } from '../hyperframes-render.mjs'
import { parseOutputFormats } from '../scene-compiler.mjs'
import { recordStage, synthesizeEpisodeAssets } from './compile.mjs'
import { alignEpisodeCaptions } from './captions-stage.mjs'
import { NO_OPEN_ENV, resolveConsoleModulePath } from './nn-core.generated.cjs'

export const EXIT_DONE = 0
export const EXIT_REVIEW = 10
export const EXIT_BUDGET = 11
export const EXIT_QA = 12
export const EXIT_ERROR = 1

export const PROPOSAL_FILENAME = 'proposal_changes_NN.md'
const EPISODE_DOC_RE = /_coNNtent_NN\.md$/i

/** The exits that need a human in the console: a gate, a spend stop or failed QA. */
const HUMAN_EXITS = new Set([EXIT_REVIEW, EXIT_BUDGET, EXIT_QA])

/**
 * The console view that holds the gate decisions: the editable Pipeline view, whose id is
 * the view file's slug (`console-view-conntent.js` -> `conntent`). `conntent-delivery` is
 * the read-only Delivery view, where nothing can be approved (HD-24).
 */
export const REVIEW_VIEW = 'conntent'

/**
 * The console deep link for a human stop: view, episode and gate (HD-24). The console
 * router reads the first hash part as the view and ignores the `episode=` / `gate=` parts,
 * so the link always lands on the view and still names what to review.
 * @param {string} rootDir
 * @param {{ episode?: string|null, gate?: string|null }} [where]
 */
export function consoleDeepLink(rootDir, { episode = null, gate = null } = {}) {
  const base = `${pathToFileURL(path.join(rootDir, 'domaiNN_console.html')).href}#${REVIEW_VIEW}`
  const parts = []
  if (episode) parts.push(`episode=${encodeURI(String(episode))}`)
  if (gate) parts.push(`gate=${encodeURIComponent(String(gate))}`)
  return parts.length ? `${base}&${parts.join('&')}` : base
}

/**
 * The code a warning line carries (HD-27): an UPPER_SNAKE token in the message
 * (`MODEL_WITHOUT_RECORD`), else the `[tag]` prefix (`[scene-compiler]` -> `SCENE_COMPILER`),
 * else `PRODUCE_WARNING`.
 */
export function warningCode(message) {
  const text = String(message || '')
  const token = /\b([A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+)\b/.exec(text)
  if (token) return token[1]
  const tag = /^\s*\[([^\]]+)\]/.exec(text)
  if (tag) return tag[1].trim().toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_|_$/g, '') || 'PRODUCE_WARNING'
  return 'PRODUCE_WARNING'
}

/**
 * Routes every warning of one run to `log` (stdout) once, as `warning[<CODE>] <message>`
 * (HD-27). A warning on stderr becomes a `NativeCommandError` in PowerShell 5.1 and is
 * repeated by every stage that hits it. `restore()` puts `console.warn` back.
 */
export function captureWarnings(log) {
  const seen = new Set()
  const original = console.warn
  const emit = (code, message) => {
    const text = String(message || '').trim()
    if (!text) return
    const key = `${code}\u0000${text}`
    if (seen.has(key)) return
    seen.add(key)
    log(`warning[${code}] ${text}`)
  }
  console.warn = (...args) => {
    const text = args.map((a) => (typeof a === 'string' ? a : a?.message || String(a))).join(' ')
    emit(warningCode(text), text)
  }
  return {
    warn: emit,
    restore: () => {
      console.warn = original
    },
  }
}

export class ProduceStop extends Error {
  constructor(code, message, extra = {}) {
    super(message)
    this.name = 'ProduceStop'
    this.code = code
    this.exitCode = extra.exitCode ?? EXIT_ERROR
    this.details = extra.details || {}
  }
}

/** The installed coNNtent blueprint version, read from the package spec. */
export function installedBlueprintVersion(pkgDir = null) {
  const dir = pkgDir || findBlueprintPackage()
  const model = parseKnowledgeDocument(fs.readFileSync(path.join(dir, 'spec_NN.md'), 'utf8'))
  return model.frontmatter?.blueprint_version
}

/** The episode document for an argument that may name the folder or the file. */
export function resolveEpisodePath(input) {
  const abs = path.resolve(input)
  if (!fs.existsSync(abs)) throw new ProduceStop('episode-not-found', `Episode not found: ${abs}`)
  if (fs.statSync(abs).isFile()) return abs
  const docs = fs.readdirSync(abs).filter((name) => EPISODE_DOC_RE.test(name))
  if (docs.length !== 1) {
    throw new ProduceStop(
      'episode-document-not-found',
      `Expected exactly one <slug>_coNNtent_NN.md in ${abs}, found ${docs.length}.`,
    )
  }
  return path.join(abs, docs[0])
}

/**
 * The model id the changeset target uses. `Video` is a distributed concept, so an
 * episode is an instance model addressed by its container chain and its own slug
 * (`<series>/<slug>`), never by its file stem (`e_coNNtent`).
 *
 * That id is derived from the one layout `references/folder-contract.md` declares —
 * `series/<series>/episodes/<slug>/` — and from nowhere else. A document outside it (the
 * legacy `series/<s>/assets/<slug>/`, a series root, a domaiNN root) is refused with
 * `episode-outside-contract` instead of falling back to the stem: a bare stem would make a
 * second layout work silently while every changeset, review verdict and gate target the
 * wrong model.
 */
export const modelIdOf = (scriptPath) => {
  const folder = path.dirname(path.resolve(scriptPath))
  const container = path.dirname(folder)
  const seriesRoot = path.dirname(path.dirname(container))
  const inContract =
    path.basename(container) === 'episodes' && path.basename(seriesRoot) === 'series'
  if (inContract) {
    const { series, slug } = episodeIdentity(scriptPath)
    if (series && slug) return `${series}/${slug}`
  }
  const slug = path.basename(folder)
  throw new ProduceStop(
    'episode-outside-contract',
    `Episode ${path.basename(scriptPath)} is not under \`series/<series>/episodes/<slug>/\`, ` +
      'the only location the folder contract gives an episode, so it has no Video model id. ' +
      `Move it to \`series/<series>/episodes/${slug}/\`. The legacy ` +
      '`series/<s>/assets/<slug>/` layout is rejected, never adapted.',
  )
}

/**
 * The shared console writer, imported from the resolved console asset directory. One
 * trusted-location policy (nn-core `console/locate-writer`), never the domain path.
 */
async function loadSharedWriter() {
  const modulePath = resolveConsoleModulePath()
  if (!modulePath) {
    throw new Error(
      'Console assets not found: no export-console.mjs in INNFO_CONSOLE_DIR, ~/.agents/console or the cogNNitive dev checkout.',
    )
  }
  const mod = await import(pathToFileURL(modulePath).href)
  if (typeof mod.writeConsole !== 'function') {
    throw new Error(`${modulePath} does not export writeConsole; update the console assets.`)
  }
  return mod.writeConsole
}

/**
 * Regenerate the domaiNN console after an engine exit. `open` is true only for an exit
 * that needs the human (10, 11, 12), never with `--no-open` or `INNFO_CONSOLE_NO_OPEN=1`.
 * Never throws: a failure is reported with the console path and the error, and the exit
 * code stands.
 */
export async function regenerateOnExit({
  rootDir,
  exitCode,
  noOpen = false,
  deps = {},
  log = () => {},
  warn = null,
}) {
  const consolePath = path.join(rootDir, 'domaiNN_console.html')
  const open = HUMAN_EXITS.has(exitCode) && !noOpen && process.env[NO_OPEN_ENV] !== '1'
  try {
    const writeConsole = deps.writeConsole || (await loadSharedWriter())
    const result = await writeConsole({
      rootDir,
      scope: 'domain',
      open,
      ...(deps.consoleLauncher ? { launcher: deps.consoleLauncher } : {}),
      log,
      // The writer's scan warnings (MODEL_WITHOUT_RECORD, a stale parent_spec) take the
      // run's warning channel instead of stderr (HD-27).
      ...(warn ? { warn } : {}),
    })
    log(`console: ${result.status} ${result.path}`)
    return result
  } catch (err) {
    const message = String(err?.message || err)
    log(`console: regeneration failed for ${consolePath}: ${message}`)
    return { status: 'failed', path: consolePath, error: message }
  }
}

/**
 * Intake: validate the proposal on a throwaway copy, then apply it for real and set
 * `status:: draft` in a separate engine changeset (design A4).
 */
async function intake({ rootDir, episodePath, modelId, deps, log }) {
  const proposalPath = path.join(path.dirname(episodePath), PROPOSAL_FILENAME)
  if (!fs.existsSync(proposalPath)) {
    throw new ProduceStop(
      'no-proposal',
      `The episode is in "idea" and no script was proposed: expected ${PROPOSAL_FILENAME} in ${path.dirname(episodePath)}.`,
    )
  }
  const dry = await (deps.dryApply || defaultDryApply)({
    rootDir,
    episodePath,
    changesetPath: proposalPath,
  })
  if (!dry.ok) {
    const problem = dry.problem || {
      code: 'changeset-rejected',
      message: 'The proposal was rejected.',
    }
    throw new ProduceStop(problem.code, `The proposed changeset was refused: ${problem.message}`)
  }
  const applied = parseKnowledgeDocument(dry.text)
  const problems = unknownKeys(applied, deps.registry)
  if (problems.length > 0) {
    const named = problems.map((p) => `${p.element}.${p.key}`).join(', ')
    throw new ProduceStop(
      'unknown-key',
      `The proposed changeset introduces unknown field keys: ${named}. Nothing was applied.`,
    )
  }
  // Same seal, same body: the real apply runs the file the dry apply validated.
  const appliedReal = await (deps.applyFile || applyChangesetFile)(rootDir, proposalPath)
  log(`intake: applied ${PROPOSAL_FILENAME} (${appliedReal.changesetPath})`)
  const real = await (deps.apply || applyChanges)(
    rootDir,
    [
      {
        op: 'update_field',
        target: `${modelId}@${deps.videoSlug || appliedVideoSlug(applied)}&status`,
        to: 'draft',
      },
    ],
    { title: 'engine: intake' },
  )
  log(`intake: status:: draft (${real.changesetPath})`)
}

/** The Video slug of a parsed episode, used when the caller did not pass one. */
function appliedVideoSlug(model) {
  const video = (model.elements?.Video || [])[0]
  return String(video?.fields?.slug || video?.slug || '')
}

/**
 * Runs one produce pass.
 * @param {{ episodePath: string, dryRun?: boolean, noOpen?: boolean, deps?: object }} options
 * @returns {Promise<{ code: number, summary?: object, stop?: object }>}
 */
export async function produce(options) {
  const deps = options.deps || {}
  const log = deps.log || ((line) => console.log(line))
  const scriptPath = resolveEpisodePath(options.episodePath)
  const rootDir = resolveWorkspace(path.dirname(scriptPath)).root
  let exitCode = EXIT_ERROR
  const warnings = captureWarnings(log)
  try {
    const result = await runStages({ scriptPath, rootDir, options, deps, log, warnings })
    exitCode = result.code
    return result
  } catch (err) {
    exitCode = err instanceof ProduceStop ? err.exitCode : EXIT_ERROR
    if (exitCode === EXIT_REVIEW) {
      let episode = null
      try {
        episode = modelIdOf(scriptPath)
      } catch {
        episode = null
      }
      err.message += `\nConsole: ${consoleDeepLink(rootDir, { episode, gate: err.details?.gate || null })}`
    }
    throw err
  } finally {
    try {
      await regenerateOnExit({
        rootDir,
        exitCode,
        noOpen: options.noOpen === true,
        deps,
        log,
        warn: (message) => {
          const text = `[export-console] ${String(message || '').trim()}`
          warnings.warn(warningCode(text), text)
        },
      })
    } finally {
      warnings.restore()
    }
  }
}

/**
 * The approved waiver subjects of the human `qa` verdicts (HD-5): a counting console
 * verdict, `gate:: qa`, `verdict:: approved`, whose `reviewed_hash` names the subject; a
 * verdict with an invented filename stamp never counts (HD-37).
 */
export function qaWaiverSubjects(verdicts = []) {
  const latest = new Map()
  for (const v of verdicts) {
    if (String(v?.gate || '').trim().toLowerCase() !== 'qa' || !v.reviewedHash) continue
    if (
      !countsAsVerdict(v) ||
      v.timeAnomaly === 'filename-after-apply' ||
      v.timeAnomaly === 'missing-applied-at' ||
      v.timeAnomaly === 'invalid-applied-at'
    ) {
      continue
    }
    const subject = String(v.reviewedHash)
    const key = `${v.scene ?? ''}\0${subject}`
    latest.set(key, v.verdict === 'approved' ? subject : null)
  }
  return [...new Set([...latest.values()].filter(Boolean))]
}

/** One gate's printable state: its pending scenes with state, notes and cause. */
function pendingLines(states) {
  return states.map((state) => {
    const notes = state.notes ? ` — ${state.notes}` : ''
    const cause = state.cause ? ` (${state.cause.kind}${state.cause.detail ? `: ${state.cause.detail}` : ''})` : ''
    return `  - ${state.scene}: ${state.state}${notes}${cause}`
  })
}

/** `<reviews>/<series>__<episode>.animatic.json`: the subject hashes the last animatic shows. */
function animaticRecordPath(rootDir, modelId, slug) {
  return path.join(reviewsDir(rootDir), `${String(modelId).split('/')[0]}__${slug}.animatic.json`)
}

function readAnimaticRecord(file) {
  try {
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8'))
    return parsed && typeof parsed === 'object' ? parsed : null
  } catch {
    return null
  }
}

function cacheEntryFingerprint(cacheManager, key, ext, subdir) {
  if (!key || !cacheManager) return { state: 'none', sha256: null }
  const live = cacheManager.getSync?.(key, ext, subdir)
  if (live && fs.existsSync(live)) {
    try {
      return { state: 'live', sha256: sha256Hex(fs.readFileSync(live)) }
    } catch {
      return { state: 'live', sha256: null }
    }
  }
  const offline = cacheManager.getSync?.(`${key}-offline`, ext, subdir)
  if (offline && fs.existsSync(offline)) {
    try {
      return { state: 'offline', sha256: sha256Hex(fs.readFileSync(offline)) }
    } catch {
      return { state: 'offline', sha256: null }
    }
  }
  return { state: 'none', sha256: null }
}

function localFileFingerprint(ref, episodeDir, rootDir) {
  if (!ref || typeof ref !== 'string') return null
  const trimmed = ref.trim()
  if (!trimmed || /^(?:https?:|data:|cache:)/i.test(trimmed)) return null
  const candidates = path.isAbsolute(trimmed)
    ? [trimmed]
    : [path.resolve(episodeDir, trimmed), ...(rootDir ? [path.resolve(rootDir, trimmed)] : [])]
  for (const candidate of candidates) {
    try {
      if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
        return sha256Hex(fs.readFileSync(candidate))
      }
    } catch {
      // Ignore unreadable path candidates and continue checking.
    }
  }
  return null
}

function animaticAssetDigest({ rootDir, episodeDir, previewMeta, env = process.env }) {
  if (!previewMeta?.parsed) return null
  let catalog = null
  try {
    catalog = loadMergedCatalog({ domainRoot: rootDir })
  } catch {
    catalog = null
  }
  const hasCred = (model) => {
    if (!catalog || !model) return false
    const envKey = envKeyFor(catalog, model)
    if (envKey) return Boolean(env[envKey])
    return declaredEnvKeys(catalog).some((k) => Boolean(env[k]))
  }
  const models = previewMeta.models || {}
  const bags = previewMeta.bags || {}
  const cacheManager = previewMeta.cacheManager
  const payload = {
    ttsBillable: hasCred(models.tts),
    imageBillable: hasCred(models.image),
    scenes: (previewMeta.parsed.scenes || []).map((scene) => {
      const ttsKey = ttsCacheKeyFor(scene, { cacheManager, config: previewMeta.config || {}, models, bags })
      return {
        scene: String(scene.slug || scene.id || ''),
        tts: cacheEntryFingerprint(cacheManager, ttsKey, 'mp3', 'tts'),
        bgAudio: localFileFingerprint(scene.properties?.background_audio || scene.properties?.audio, episodeDir, rootDir),
        layers: (scene.layers || []).map((layer) => {
          const imgKey = imageCacheKeyFor(scene, layer, { cacheManager, models })
          const props = layer.properties || {}
          return {
            cache: cacheEntryFingerprint(cacheManager, imgKey, 'png', 'images'),
            asset: localFileFingerprint(props.layer_asset_source || props.asset || props.assetPath || props.image, episodeDir, rootDir),
          }
        }),
      }
    }),
  }
  return sha256Hex(canonicalJson(payload))
}

/**
 * The cached animatic, when it still shows every open scene as it is now (HD-3): same
 * profile, same full scene list, the file still on disk, each open scene's preview subject
 * hash equal to the one it was rendered with, and matching asset/credential digest.
 * Otherwise null, and the animatic is rendered again.
 */
function reusableAnimatic(record, { open, all = [], profile, digest = null }) {
  if (!record || !record.outputVideoPath || !fs.existsSync(record.outputVideoPath)) return null
  if (record.profile?.width !== profile.width || record.profile?.height !== profile.height) return null
  const scenes = record.scenes || {}
  const recordKeys = Object.keys(scenes)
  const allKeys = all.map((state) => state.scene)
  if (allKeys.length > 0 && (recordKeys.length !== allKeys.length || allKeys.some((k, i) => recordKeys[i] !== k))) {
    return null
  }
  if (!open.every((state) => scenes[state.scene] === state.currentHash)) return null
  if (digest !== null && record.digest !== digest) return null
  return record
}

/** The ordered stages of one produce pass. Wrapped by `produce` for the exit regeneration. */
async function runStages({ scriptPath, rootDir, options, deps, log, warnings }) {
  const episodeDir = path.dirname(scriptPath)
  const installed = deps.installedVersion || installedBlueprintVersion(deps.packageDir)

  // 0. Apply the human console changesets that are waiting (download fallback). They
  // are the only input that can change the episode before this run reads it. Only THIS
  // episode's changesets are applied (HD-6): another thread's pending file is listed and
  // left untouched, so its rejection can never mark this run. An episode outside the
  // folder contract has no model id; nothing is applied and the run stops below.
  let ownModelId = null
  try {
    ownModelId = modelIdOf(scriptPath)
  } catch {
    ownModelId = null
  }
  const pendingHuman = ownModelId
    ? await (deps.applyPending || applyPendingHumanChangesets)(rootDir, { modelId: ownModelId })
    : []
  for (const outcome of pendingHuman) {
    if (outcome.foreign) {
      const models = (outcome.models || []).join(', ') || 'no target'
      log(
        `intake: foreign pending changes/${outcome.changeset} (author ${outcome.author || 'unknown'}, ` +
          `targets ${models}) left untouched: it is not ${ownModelId}`,
      )
      continue
    }
    log(`intake: applied pending ${outcome.changeset} (${outcome.status})`)
    // A rejection names its reason, so the author fixes the changeset instead of
    // retrying blind (#606).
    if (outcome.success === false) {
      const errors = Array.isArray(outcome.errors) ? outcome.errors : []
      if (errors.length === 0) {
        log('intake:   changeset-rejected: no rejection reason reached the intake')
      }
      for (const error of errors) {
        const code = error?.code || 'changeset-rejected'
        const where = error?.path ? ` [${error.path}]` : ''
        log(`intake:   ${code}: ${error?.message || String(error)}${where}`)
      }
    }
  }

  let episode = readEpisode(scriptPath, { model: deps.model })
  try {
    assertProducible(episode, installed)
  } catch (err) {
    if (err instanceof EpisodeError) throw new ProduceStop(err.code, err.message)
    throw err
  }
  const modelId = modelIdOf(scriptPath)

  const language = resolveForEpisode(episode.model, scriptPath, 'language').value
  if (!language) {
    throw new ProduceStop(
      'missing-language',
      `${path.basename(scriptPath)} resolves no language. Declare language:: in the episode, the Series or the domain defaults.`,
    )
  }

  // 1. Intake (idea only).
  if (episode.status === 'idea') {
    await intake({
      rootDir,
      episodePath: scriptPath,
      modelId,
      deps: { videoSlug: episode.slug, ...deps },
      log,
    })
    episode = readEpisode(scriptPath)
  }

  // 2. Script gate: derived from applied human verdicts and the current scene hashes.
  // The configured output formats, primary first (spec S3): a malformed or empty list
  // stops here, before any gate or spend.
  const outputFormats = episodeOutputFormats(episode.model, scriptPath)
  const gates = resolveForEpisode(episode.model, scriptPath, 'review_gates').value
  const gateList = Array.isArray(gates)
    ? gates.map(String)
    : gates
      ? [String(gates)]
      : []
  // A translation carries the original's scene hashes in its review subject, so the
  // console can tell the original moved on (capability conntent-domain-console).
  const sourceHashes = translationSourceHashes({ rootDir, scriptPath, model: episode.model })
  let scriptPending = []
  const verdicts = readAppliedVerdicts(rootDir, modelId)
  // A verdict whose filename stamp disagrees with its recorded apply time is reported
  // once (HD-37): later than the apply means the stamp was invented and the verdict is
  // ignored by the gate; far earlier only flags a late apply.
  for (const verdict of verdicts) {
    if (verdict.timeAnomaly === 'filename-after-apply') {
      warnings.warn(
        'VERDICT_FILENAME_AFTER_APPLY',
        `${verdict.changeset} is named after its own apply time ${verdict.appliedAt}; its verdicts do not count.`,
      )
    } else if (verdict.timeAnomaly === 'filename-skew') {
      warnings.warn(
        'VERDICT_FILENAME_SKEW',
        `${verdict.changeset} was applied at ${verdict.appliedAt}, long after the time its name carries.`,
      )
    }
  }
  if (gateList.includes('script')) {
    const bags = withScriptPresets(
      loadCascadeBags(path.dirname(scriptPath)),
      episode.model,
      scriptPath,
    )
    const parsed = lowerEpisode({ model: episode.model, bags, scriptDir: path.dirname(scriptPath) })
    const subjects = scriptSubjectsFromScenes(parsed.scenes || [], language, {}, sourceHashes)
    const states = scriptGateStates(subjects, verdicts)
    // The snapshot is what a later run (and the console) compares against: the subject
    // each scene was approved with, recorded once the gate is satisfied.
    const approved = states.filter((state) => state.state === 'approved')
    if (approved.length > 0 && !options.dryRun) {
      const records = Object.fromEntries(
        subjects
          .filter((entry) => approved.some((state) => state.scene === entry.scene))
          .map((entry) => [
            entry.scene,
            { script: { subject: entry.subject, sources: entry.sources || {} } },
          ]),
      )
      writeReviewSnapshot(rootDir, String(modelId).split('/')[0], episode.slug, records)
    }
    scriptPending = states.filter((state) => state.state !== 'approved')
  }
  const scriptStop = () =>
    new ProduceStop(
      'review-required',
      `Review required: ${scriptPending.length} scene(s) are not approved.\n${pendingLines(scriptPending).join('\n')}\n` +
        `Open the console, approve the script gate and save the approval. If you exported a console file, import it with import_console. Then run produce again to apply the approval.`,
      { exitCode: EXIT_REVIEW, details: { pending: scriptPending, gate: 'script' } },
    )

  // 3. Estimate and the spend decision (before any provider call). Every gate is read
  // here, before any spend and before the animatic (HD-3/HD-4): one blocked approval
  // costs seconds. An open script gate wins over an estimate failure, as before.
  let estimate
  try {
    estimate = (deps.estimate || estimateScriptCost)(
      scriptPath,
      options.allowModels?.length ? { allowModels: options.allowModels } : {},
    )
  } catch (err) {
    if (scriptPending.length > 0 && !options.dryRun) throw scriptStop()
    throw err
  }
  const planHash = estimate.planHash
  const total = estimate.summary.grandTotalCost

  // 3a. The plan is persisted before any spend, so the console can read the same identity
  // the run is about to charge against: the episode `plan_hash` and one slice per scene.
  // Without it the console fed the preview gate `planHashes: {}` and every verdict reopened
  // (#1125). Best-effort by design: a read-only episode folder cannot make a run fail here,
  // and the engine never trusts the file anyway (`planBodyIsTrusted`).
  try {
    const planDocument = buildPlanDocument({
      episode: episode.slug,
      estimate: { ...estimate, planModels: estimate.planModels || [] },
    })
    const persisted = writePlanFile({ dir: episodeDir, plan: planDocument })
    log(`plan: ${persisted.path} written for ${planDocument.scenes.length} scene(s)`)
  } catch (err) {
    if (options.dryRun) throw new ProduceStop('plan-write-failed', `Could not persist plan.json in ${episodeDir}: ${err?.message || err}`)
    log(`plan: could not persist plan.json in ${episodeDir}: ${err?.message || err}`)
  }

  const budget = resolveForEpisode(episode.model, scriptPath, 'budget').value
  const budgetUsd = budget === null || budget === undefined || budget === '' ? null : Number(budget)
  const spend = spendPlan({
    reviewGates: gateList,
    total,
    budget: budgetUsd,
    prePreviewSubtotal:
      (estimate.summary.totalImageCost || 0) + (estimate.summary.totalTtsCost || 0),
    planHash,
  })
  const budgetState = spend.budgetGate
    ? evaluateGate({ ...budgetGateTarget({ modelId, planHash }), verdicts })
    : null
  const budgetOpen = budgetState !== null && budgetState.state !== 'approved'

  let latestPreviewMeta = null
  const previewStates = () => {
    latestPreviewMeta = computePreviewEntries({
      scriptPath, model: episode.model, language, sourceHashes,
      cacheDir: deps.cacheDir || options.cacheDir,
      guardConfig: deps.guardConfig, models: deps.models,
      alignmentKeys: deps.alignmentKeys, stills: deps.stills,
      planHashes: deps.planHashes, build: deps.previewSubjects,
    })
    return previewGateStates(latestPreviewMeta.previewEntries, verdicts)
  }
  const previewAll = gateList.includes('preview') ? previewStates() : []
  const previewOpen = previewAll.filter((state) => state.state !== 'approved')

  // The gate report: printed on every run, dry or real, before anything is rendered.
  const causeOf = (state) =>
    state?.cause ? ` (${state.cause.kind}${state.cause.detail ? `: ${state.cause.detail}` : ''})` : ''
  log(`script gate: ${gateList.includes('script') ? (scriptPending.length ? `open (${scriptPending.length} scene(s))` : 'approved') : 'disabled'}`)
  log(
    `budget gate: ${
      spend.stop
        ? `stop (${spend.stop.code})`
        : budgetState
          ? `${budgetState.state === 'approved' ? 'approved' : budgetOpen ? 'open' : budgetState.state}${causeOf(budgetState)}`
          : 'not required'
    }`,
  )
  log(`preview gate: ${gateList.includes('preview') ? (previewOpen.length ? `open (${previewOpen.length} scene(s))` : 'approved') : 'disabled'}`)

  if (options.dryRun) {
    log(`plan: $${total.toFixed(4)} of $${budgetUsd === null ? 'unset' : budgetUsd.toFixed(2)} (plan ${planHash.slice(0, 8)}); dry run, nothing spent.`)
    const open = scriptPending.length > 0 || budgetOpen || previewOpen.length > 0
    const code = open ? EXIT_REVIEW : EXIT_DONE
    if (code === EXIT_REVIEW) {
      const gate = scriptPending.length ? 'script' : budgetOpen ? 'budget' : 'preview'
      log(`Console: ${consoleDeepLink(rootDir, { episode: modelId, gate })}`)
    }
    return {
      code,
      summary: {
        planHash, total, budget: budgetUsd, dryRun: true, scriptPending,
        budgetGate: budgetState, preview: previewAll,
      },
    }
  }

  if (scriptPending.length > 0) throw scriptStop()

  // 4. Lifecycle: approved (before any spend).
  if (episode.status !== 'approved' && episode.status !== 'produced') {
    await (deps.apply || applyChanges)(
      rootDir,
      [fieldChange(modelId, episode.slug, 'status', 'approved', episode.status)],
      { title: 'engine: approved' },
    )
    log('lifecycle: status:: approved')
    episode = readEpisode(scriptPath)
  }

  if (spend.stop) {
    throw new ProduceStop(spend.stop.code, spend.stop.message, {
      exitCode: spend.stop.exitCode,
      details: { planHash, total },
    })
  }
  if (budgetOpen) {
    // The inserted episode-level budget gate: a human verdict carries the plan hash.
    throw new ProduceStop(
      'budget-gate',
      `The estimate $${total.toFixed(4)} exceeds the budget $${Number(budgetUsd).toFixed(2)} ` +
        `(plan ${planHash}). Approve the budget gate in the console with this hash, or lower the script.` +
        (budgetState.cause ? `\n  - budget: ${budgetState.state}${causeOf(budgetState)}` : ''),
      { exitCode: EXIT_REVIEW, details: { planHash, total, budget: budgetUsd, gate: 'budget' } },
    )
  }

  // The rolling daily ceiling is a domain/blueprint declaration (design A14), not a
  // per-run knob: it is checked against what the facts ledger already charged in the
  // last 24h. `--approve` is about the episode's budget, never about the daily ceiling.
  const dailyBudget = resolveForEpisode(episode.model, scriptPath, 'daily_budget').value
  const dailyBudgetUsd =
    dailyBudget === null || dailyBudget === undefined || dailyBudget === ''
      ? null
      : Number(dailyBudget)
  if (dailyBudgetUsd !== null && Number.isFinite(dailyBudgetUsd)) {
    const now = Date.now()
    const spent24h = sumLedgerSpend(rootDir, now - 24 * 60 * 60 * 1000)
    if (spent24h + total > dailyBudgetUsd + 1e-9) {
      throw new ProduceStop(
        'daily-budget-exceeded',
        `The 24h window already spent $${spent24h.toFixed(4)} and this run estimates $${total.toFixed(4)}, ` +
          `over the daily_budget $${dailyBudgetUsd.toFixed(2)} (plan ${planHash.slice(0, 8)}). ` +
          'Lower the script, or raise daily_budget at the domain level. --approve does not bypass this ceiling.',
        {
          exitCode: EXIT_BUDGET,
          details: { planHash, total, dailyBudget: dailyBudgetUsd, spent24h },
        },
      )
    }
  }

  const runId = deps.runId || randomUUID()
  const facts = { rootDir, runId, episode: episode.slug, planHash }
  const synthOptions = options.synthesizerOptions || deps.synthesizerOptions
  const cacheDir = deps.cacheDir || options.cacheDir

  const previewStop = () =>
    new ProduceStop(
      'preview-required',
      `Review required: ${previewOpen.length} scene(s) are not approved for preview.\n${pendingLines(previewOpen).join('\n')}\n` +
        `Open the console, approve the preview gate and save the approval. If you exported a console file, import it with import_console. Then run produce again to apply the approval.`,
      { exitCode: EXIT_REVIEW, details: { pending: previewOpen, planHash, gate: 'preview' } },
    )

  // 4a. An open preview whose open scenes are unchanged since the last animatic stops
  // here: the reviewer already has that animatic, so nothing is synthesized or rendered
  // again (HD-3).
  const profile = animaticProfile({
    primaryWidth: outputFormats[0].width,
    primaryHeight: outputFormats[0].height,
  })
  const recordPath = animaticRecordPath(rootDir, modelId, episode.slug)
  const envNow = deps.env || synthOptions?.env || process.env
  if (previewOpen.length > 0) {
    const digestBefore = animaticAssetDigest({ rootDir, episodeDir, previewMeta: latestPreviewMeta, env: envNow })
    const cached = reusableAnimatic(readAnimaticRecord(recordPath), {
      open: previewOpen,
      all: previewAll,
      profile,
      digest: digestBefore,
    })
    if (cached) {
      log(`animatic: reusing ${cached.outputVideoPath} (no open scene changed since it was rendered)`)
      throw previewStop()
    }
  }

  // 4b. Synthesis of audio and images (before avatars so narration audio is cached for avatars)
  const synthAssets = deps.synthesizeEpisodeAssets || synthesizeEpisodeAssets
  const synth = await synthAssets({
    scriptPath,
    facts,
    recordSynthesisStages: true,
    ...(synthOptions ? { synthesizerOptions: synthOptions } : {}),
    ...(cacheDir ? { cacheDir } : {}),
  })

  const alignCaptions = deps.alignEpisodeCaptions || alignEpisodeCaptions
  await alignCaptions({
    scriptPath,
    facts,
    deps,
    audioAssets: synth?.audioAssets,
    ...(cacheDir ? { cacheDir } : {}),
    ...(synthOptions ? { synthesizerOptions: synthOptions } : {}),
  })

  // 4c. Preview gate: after the cheap spend (TTS, images, captions) and before any avatar
  // call. The animatic is rendered only when a scene is open and changed since the last
  // one (HD-3): an approved preview needs no animatic.
  if (previewOpen.length > 0) {
    // The animatic shows the reviewer the episode with real audio and the pose still.
    // One animatic, in the primary format's aspect (spec S7).
    const renderAnimatic = deps.renderAnimatic || defaultRenderAnimatic
    const animatic = await renderAnimatic({
      scriptPath,
      primaryWidth: outputFormats[0].width,
      primaryHeight: outputFormats[0].height,
      facts,
      stageDeps: deps.stageDeps,
      ...(deps.render ? { render: deps.render } : {}),
      ...(synthOptions ? { synthesizerOptions: synthOptions } : {}),
      ...(cacheDir ? { cacheDir } : {}),
    })
    log(`animatic: ${animatic.outputVideoPath}`)
    try {
      fs.mkdirSync(path.dirname(recordPath), { recursive: true })
      const digestAfter = animaticAssetDigest({ rootDir, episodeDir, previewMeta: latestPreviewMeta, env: envNow })
      fs.writeFileSync(
        recordPath,
        JSON.stringify(
          {
            outputVideoPath: path.resolve(animatic.outputVideoPath),
            profile: { width: profile.width, height: profile.height },
            scenes: Object.fromEntries(previewAll.map((state) => [state.scene, state.currentHash])),
            ...(digestAfter ? { digest: digestAfter } : {}),
          },
          null,
          2,
        ),
        'utf8',
      )
    } catch (err) {
      log(`animatic: could not record ${recordPath}: ${err?.message || err}`)
    }
    throw previewStop()
  }

  // 4d. The avatar stage. Talking avatars are the costliest call and the only stage a
  // render cannot do itself: it refuses a layer with no cached clip. produce therefore runs
  // it here, before the render, whenever the episode actually has one.
  const avatarLayers = (episode.model.elements?.Layer || []).filter(isAvatarLayer)
  if (avatarLayers.length > 0 && !options.dryRun) {
    const sync = deps.synthesizeAvatars || synthesizeAvatars
    await sync({
      scriptPath,
      ...(options.allowModels?.length ? { allowModels: options.allowModels } : {}),
      ...(cacheDir ? { cacheDir } : {}),
      ...(synthOptions?.env ? { env: synthOptions.env } : {}),
      ...(synthOptions?.fetch ? { fetch: synthOptions.fetch } : {}),
      ...(synthOptions?.sleep ? { sleep: synthOptions.sleep } : {}),
      ...(deps.synthesizeAvatarOptions || {}),
    })
    log(`avatars: ${avatarLayers.length} layer(s) synthesized or picked up from cache`)
  }

  // 5. Compile once, render every output format (spec S1/S7): one native MP4 per
  // `output_formats` entry, `<slug>_<W>x<H>.mp4` at the episode root.
  const render = deps.render || renderVideo
  const rendered = await render({
    scriptPath,
    ...(options.allowModels?.length ? { allowModels: options.allowModels } : {}),
    facts,
    gsapPath: deps.gsapPath,
    stageDeps: deps.stageDeps,
    recordSynthesisStages: false,
    ...(synthOptions ? { synthesizerOptions: synthOptions } : {}),
    ...(cacheDir ? { cacheDir } : {}),
  })
  const outputs = renderedOutputs(rendered, outputFormats)
  const primaryPath = outputs[0].path
  for (const output of outputs) {
    log(`render: ${output.path} (${output.format})`)
  }
  log(
    `render: ${outputs.length} format(s) in ${rendered.renderTimeMs} ms, link_mode=${rendered.linkMode || 'link'}`,
  )

  // 5b. QA per output, before anything else is produced (spec S9): every format project
  // passes `hyperframes check`, every output passes its own QA against its own manifest,
  // and every format shares the primary's timeline.
  const qaOutputFn = deps.qa?.qaOutput || deps.qaOutput || defaultQaOutput
  const checkFn = deps.qa?.hyperframesCheck || deps.hyperframesCheck || runHyperframesCheck
  const qaStart = Date.now()
  const manifests = []
  const formatChecks = []
  let formatsOk = true
  // A human `qa` waiver (HD-5) is an applied console verdict `gate:: qa`, `verdict::
  // approved`, whose `reviewed_hash` is the waiver subject of one inconclusive check.
  const qaWaivers = qaWaiverSubjects(verdicts)
  // True while every non-passing result is an inconclusive check a human can waive.
  let qaWaivable = true
  for (const output of outputs) {
    const { manifest } = readManifestForFinalize({
      episodeDir,
      scriptPath,
      manifestPath: output.manifestPath,
      format: output.format,
    })
    manifests.push(manifest)
    const projectDir = output.projectDir || manifest?.metadata?.hyperframesDir
    const checked = await checkFn({ projectDir, format: output.format })
    const hfQa = qaHyperframesCheck([{ format: output.format, projectDir, ...checked }])
    const outQa = await qaOutputFn({
      episodeDir,
      manifest,
      outputPath: output.path,
      declaredSize: output.format,
      projectDir,
      qaWaivers,
      deps: deps.qaDeps || deps,
    })
    formatChecks.push(...hfQa.checks, ...(outQa.checks || []))
    formatsOk = formatsOk && hfQa.ok && outQa.ok
    if (!hfQa.ok || (!outQa.ok && outQa.waivable !== true)) qaWaivable = false
  }
  const crossQa = qaCrossFormat(manifests)
  formatChecks.push(...crossQa.checks)
  formatsOk = formatsOk && crossQa.ok
  if (!crossQa.ok) qaWaivable = false
  recordStage(facts, { stage: 'qa', start: qaStart, end: Date.now() })

  if (!formatsOk && qaWaivable) {
    // Only inconclusive checks are left: a human looks at the frame and waives it in the
    // console, or asks for a change. The episode is not failed_qa (HD-5).
    writeQaReport(episodeDir, { ok: false, checks: formatChecks })
    const open = formatChecks.filter((c) => c.status === 'inconclusive')
    const lines = open.map((c) => {
      const frame = c.framePath ? `frame ${c.framePath}` : 'no frame extracted'
      const subject = c.waiver?.subject ? `; waiver ${c.waiver.subject}` : ''
      return `  - ${c.id}${c.format ? ` (${c.format})` : ''}${c.scene ? ` ${c.scene}` : ''}: ${c.found || 'inconclusive'}; ${frame}${subject}`
    })
    throw new ProduceStop(
      'qa-review',
      `QA needs a human look: ${open.length} check(s) are inconclusive.\n${lines.join('\n')}\n` +
        'Open the console, look at each frame, waive the check (qa) or ask for a change, then run produce again.',
      { exitCode: EXIT_REVIEW, details: { checkpoint: 'output', checks: formatChecks, gate: 'qa' } },
    )
  }

  if (!formatsOk) {
    writeQaReport(episodeDir, { ok: false, checks: formatChecks })
    log(`qa: output checkpoint failed; report written to ${path.join(episodeDir, 'qa.json')}`)
    await (deps.apply || applyChanges)(
      rootDir,
      [fieldChange(modelId, episode.slug, 'status', 'failed_qa')],
      { title: 'engine: failed_qa' },
    )
    const failed = formatChecks.filter((c) => c.status === 'fail')
    throw new ProduceStop(
      'qa-failed',
      `QA failed at output checkpoint: ${failed.map((c) => (c.format ? `${c.id} (${c.format})` : c.id)).join(', ')}`,
      { exitCode: EXIT_QA, details: { checkpoint: 'output', checks: formatChecks } },
    )
  }
  const manifest = manifests[0]

  // 6a. Thumbnails: every declared size. Title, base and badge come from the cascade
  // fields (defaults: the Video title, the primary output's first frame, no badge).
  const thumbnailFormats = resolveForEpisode(episode.model, scriptPath, 'thumbnail_formats').value
  const thumbnailTitle = String(
    resolveForEpisode(episode.model, scriptPath, 'thumbnail_title').value ||
      episode.fields.title ||
      episode.slug,
  )
  const badgeValue = resolveForEpisode(episode.model, scriptPath, 'thumbnail_badge').value
  const thumbnailBadge =
    badgeValue === null || badgeValue === undefined || badgeValue === '' ? null : String(badgeValue)
  const baseRef = resolveForEpisode(episode.model, scriptPath, 'thumbnail_base').value
  let thumbnailBase = deps.thumbnailBase
  if (!thumbnailBase && baseRef) {
    thumbnailBase = resolveLibrary({
      kind: 'media',
      ref: String(baseRef),
      fromDir: episodeDir,
    }).path
  }
  if (!thumbnailBase) {
    thumbnailBase = (deps.firstFrameFrom || firstFrameFrom)(
      primaryPath,
      path.join(episodeDir, `${episode.slug}_thumbnail_base.png`),
    )
  }
  const thumbnails = await (deps.renderThumbnails || renderEpisodeThumbnails)({
    episodeDir,
    slug: episode.slug,
    title: thumbnailTitle,
    basePath: thumbnailBase,
    formats: thumbnailFormats,
    badge: thumbnailBadge,
    deps: deps.thumbnailDeps,
  })
  log(`thumbnails: ${thumbnails.length} size(s)`)

  // 6b. Chapters: the printable block comes from the primary manifest the render just
  // wrote (every format shares its timeline). Authored prose is preserved, and chapters
  // are written atomically inside markers.
  const chapters = chapterLines(manifest)
  const descriptionPath = path.join(episodeDir, `${episode.slug}_description.md`)
  writeDescriptionFile(descriptionPath, manifest)
  log(`description: chapters written to ${descriptionPath}\n${chapters.join('\n')}`)

  // 6c. Output-set QA checkpoint: this run's outputs only, never a stale file.
  const qaOutputSetFn = deps.qa?.qaOutputSet || deps.qaOutputSet || defaultQaOutputSet
  const qaOutStart = Date.now()
  const outputQa = await qaOutputSetFn({
    episodeDir,
    slug: episode.slug,
    outputs: outputs.map((o) => ({ format: o.format, path: o.path })),
    thumbnailFormats,
    deps: deps.qaDeps || deps,
  })
  recordStage(facts, { stage: 'qa', start: qaOutStart, end: Date.now() })

  const combinedReport = {
    ok: formatsOk && outputQa.ok,
    checks: [...formatChecks, ...(outputQa.checks || [])],
  }
  writeQaReport(episodeDir, combinedReport)

  if (!outputQa.ok) {
    log(`qa: output-set checkpoint failed; report written to ${path.join(episodeDir, 'qa.json')}`)
    await (deps.apply || applyChanges)(
      rootDir,
      [fieldChange(modelId, episode.slug, 'status', 'failed_qa')],
      { title: 'engine: failed_qa' },
    )
    throw new ProduceStop(
      'qa-failed',
      `QA failed at output-set checkpoint: ${(outputQa.checks || [])
        .filter((c) => c.status === 'fail')
        .map((c) => c.id)
        .join(', ')}`,
      { exitCode: EXIT_QA, details: { checkpoint: 'output-set', checks: outputQa.checks } },
    )
  }

  // 7. Delivery: the last step after QA, only when the whole configured set passed. A
  // passing run lands `deliveries/v<N>/`; a rerun whose bytes are identical is a no-op and
  // earlier versions stay immutable. The fingerprint covers every format manifest, minus
  // the fields that change on every compile.
  const deliveryOutputs = [
    ...outputs.map((o) => o.path),
    ...thumbnails.map((thumbnail) => thumbnail.path),
    descriptionPath,
  ].filter((file) => typeof file === 'string' && fs.existsSync(file))
  const inputFingerprint = deliveryFingerprint({ manifests, planHash })
  const delivered = await (deps.deliver || defaultDeliver)({
    episodeDir,
    outputs: deliveryOutputs,
    inputFingerprint,
  })
  log(
    delivered.created
      ? `delivery: ${delivered.version} (${deliveryOutputs.length} file(s))`
      : `delivery: ${delivered.version} unchanged`,
  )

  // 8. Lifecycle: delivered, only after the delivery folder exists.
  if (episode.status !== 'delivered' || delivered.created) {
    await (deps.apply || applyChanges)(
      rootDir,
      [
        fieldChange(modelId, episode.slug, 'status', 'delivered'),
        fieldChange(modelId, episode.slug, 'delivered_version', delivered.version),
      ],
      { title: 'engine: delivered' },
    )
    log(`lifecycle: status:: delivered (${delivered.version})`)
  }

  const timings = readTimingRows(rootDir).filter((row) => row.run_id === runId)
  const summary = {
    planHash,
    estimateUsd: total,
    budgetUsd,
    realUsd: rendered.spentUsd || 0,
    linkMode: rendered.linkMode || 'link',
    primary: primaryPath,
    outputs: outputs.map((o) => ({ format: o.format, path: o.path })),
    delivery: delivered,
    stages: timings.map((row) => ({
      stage: row.stage,
      durationMs: row.duration_ms,
      hits: row.cache?.hits || 0,
      misses: row.cache?.misses || 0,
    })),
  }
  return { code: EXIT_DONE, summary }
}

/**
 * The resolved `output_formats` of an episode as `[{ size, width, height }]`, primary first
 * (spec S3). An empty list is an error: there is nothing to render.
 */
export function episodeOutputFormats(model, scriptPath) {
  let formats
  try {
    formats = parseOutputFormats(resolveForEpisode(model, scriptPath, 'output_formats').value)
  } catch (err) {
    throw new ProduceStop('unsupported-output-format', err.message)
  }
  if (formats.length === 0) {
    throw new ProduceStop(
      'no-output-formats',
      'output_formats resolves to no format; declare at least one <W>x<H> (domain, series or video).',
    )
  }
  return formats
}

/**
 * The outputs a render reported, one per declared format, in the declared order. A render
 * that did not produce every declared format stops the run before QA.
 */
function renderedOutputs(rendered, outputFormats) {
  const reported =
    Array.isArray(rendered?.outputs) && rendered.outputs.length > 0
      ? rendered.outputs
      : rendered?.outputVideoPath
        ? [{ format: outputFormats[0].size, path: rendered.outputVideoPath }]
        : []
  const byFormat = new Map(reported.map((o) => [String(o.format), o]))
  const missing = outputFormats.filter((f) => !byFormat.has(f.size)).map((f) => f.size)
  if (missing.length > 0) {
    throw new ProduceStop(
      'render-incomplete',
      `The render produced no output for ${missing.join(', ')} of output_formats [${outputFormats.map((f) => f.size).join(', ')}].`,
    )
  }
  return outputFormats.map((f) => ({ ...byFormat.get(f.size), format: f.size }))
}

/** Manifest fields that change on every compile and never change the rendered bytes. */
const VOLATILE_MANIFEST_FIELDS = ['generatedAt']

/**
 * The delivery input fingerprint (spec S8): every format manifest, in order, without its
 * volatile fields, plus the plan hash. An unchanged rerun therefore fingerprints the same.
 */
export function deliveryFingerprint({ manifests, planHash }) {
  const stable = (manifests || []).map((m) => {
    const metadata = { ...(m?.metadata || {}) }
    for (const field of VOLATILE_MANIFEST_FIELDS) delete metadata[field]
    return { ...m, metadata }
  })
  return sha256Hex(canonicalJson({ manifests: stable, planHash }))
}

export { ChangesetError, EpisodeError }
