#!/usr/bin/env node

/**
 * nn-conntent/scripts/run-guarded.mjs
 *
 * One billable provider call through the SAME spend guard and ledger as every stage (HD-7).
 * Provider MCP tools are for lookup only (`get_model_schema`, `get_price`); a generation that
 * has no dedicated script (an image-to-video clip, a one-off edit) runs here instead of a raw
 * `run_model`, so it is priced from the catalog, reserved against the per-run and 24h caps
 * BEFORE the submit, and settled in `.cognnitive/video/ledger.jsonl` with what the provider
 * reports (or the estimate, marked `costSource: estimated`).
 *
 *   node run-guarded.mjs <model> <input.json> [--dry-run] [--json] [--seconds n]
 *        [--resolution r] [--images n] [--ref label] [--out file] [--allow-model name]
 *
 * Zero external dependencies. ESM module.
 */

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { AssetSynthesizer, BillingFailureError } from './asset-synthesizer.mjs'
import { CacheManager } from './cache-manager.mjs'
import { estimateModelCallUsd } from './asset-cost-estimator.mjs'
import { SpendGuard, normalizeModelId, resolveDefaultCacheDir } from './lib/video-guard.mjs'
import { loadGuardWithVoices } from './lib/guard-config.mjs'
import { loadMergedCatalog } from './lib/catalog.mjs'
import { loadCascadeBags } from './lib/video-scope.mjs'
import { resolve } from './lib/cascade.mjs'
import { parseArgs, CliUsageError } from './lib/cli-args.mjs'

const SCRIPT_FILE = fileURLToPath(import.meta.url)

/** File extension of a provider output, from its magic bytes. */
export function extensionOf(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 12) return 'bin'
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png'
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg'
  if (buf.subarray(0, 4).toString('latin1') === 'RIFF' && buf.subarray(8, 12).toString('latin1') === 'WEBP') return 'webp'
  if (buf.subarray(0, 4).toString('latin1') === 'RIFF' && buf.subarray(8, 12).toString('latin1') === 'WAVE') return 'wav'
  if (buf.subarray(4, 8).toString('latin1') === 'ftyp') return 'mp4'
  if (buf.subarray(0, 3).toString('latin1') === 'ID3' || (buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0)) return 'mp3'
  return 'bin'
}

/**
 * The guard every guarded script spends through: the workspace guard config with the caps the
 * cascade documents declare (`budget`, `daily_budget`), approval granted by the explicit CLI call.
 * @param {{ startDir: string, bags?: object, allowModels?: string[], dryRun?: boolean }} o
 */
export function guardFor({ startDir, bags, allowModels = [], dryRun = false }) {
  const loaded = loadGuardWithVoices(startDir)
  const cascade = bags || loadCascadeBags(startDir)
  const config = SpendGuard.withCascadeCaps(loaded.config, (k) => resolve(k, cascade).value)
  return {
    loaded,
    guard: new SpendGuard({ config, root: loaded.root, allowModels, dryRun, approval: () => ({ ok: true }) }),
  }
}

/** Units for pricing: explicit options win, then the obvious input fields. */
function unitsOf(input, o) {
  const num = (v) => (v === undefined || v === null || v === '' ? undefined : Number(v))
  return {
    seconds: num(o.seconds) ?? num(input.duration) ?? num(input.seconds),
    resolution: o.resolution ?? input.resolution,
    images: num(o.images) ?? num(input.num_images) ?? 1,
    chars: num(o.chars) ?? (typeof input.text === 'string' ? input.text.length : undefined),
  }
}

/**
 * Runs (or, with dryRun, only plans) one guarded provider call.
 * @param {Object} o
 * @param {string} o.model Catalog api_id or slug.
 * @param {object} [o.input] Request body; or `o.inputPath` to a JSON file.
 * @param {string} [o.inputPath]
 * @param {string} [o.cwd] Any directory inside the domaiNN (default process.cwd()).
 * @param {boolean} [o.dryRun] Price and check the caps; no network, no ledger write.
 * @param {string} [o.out] Output file (default `<cwd>/<model>_<timestamp>.<ext>`).
 * @param {string} [o.ref] Ledger label (default `guarded:<model>`).
 * Test seams: env, fetch, sleep, now, catalog, bags, pollWindowMs.
 */
export async function runGuardedCall(o) {
  const cwd = path.resolve(o.cwd || process.cwd())
  const model = normalizeModelId(o.model)
  if (!model) throw new Error('A model (catalog api_id or slug) is required.')
  let input = o.input
  if (!input) {
    if (!o.inputPath) throw new Error('An input JSON file is required.')
    try {
      input = JSON.parse(fs.readFileSync(path.resolve(cwd, o.inputPath), 'utf8'))
    } catch (err) {
      throw new Error('Cannot read the input JSON ' + o.inputPath + ': ' + err.message)
    }
  }
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('The input JSON must be an object (the provider request body).')

  const { loaded, guard } = guardFor({ startDir: cwd, bags: o.bags, allowModels: o.allowModels || [], dryRun: Boolean(o.dryRun) })
  const catalog = o.catalog || loadMergedCatalog({ domainRoot: loaded.root })
  const price = estimateModelCallUsd(model, unitsOf(input, o), catalog)
  const resolvedModel = price.model || model
  const ref = o.ref || 'guarded:' + resolvedModel
  const caps = () => ({
    budgetUsd: guard.config.budgetPerRunUsd,
    dailyCapUsd: guard.effectiveDailyCapUsd,
    dailySpentUsd: guard.dailySpentUsd,
  })

  const synth = new AssetSynthesizer({
    cacheManager: new CacheManager({ baseDir: resolveDefaultCacheDir(cwd), readOnly: true }),
    guard,
    env: o.env || process.env,
    fetch: o.fetch,
    sleep: o.sleep,
    now: o.now,
    catalog,
  })
  const res = await synth.runGuarded({
    model: resolvedModel,
    body: input,
    kind: price.kind,
    estUsd: price.usd,
    ref,
    what: 'Guarded ' + price.kind,
    windowMs: o.pollWindowMs ?? 20 * 60 * 1000,
    intervalMs: o.intervalMs ?? 3000,
  })
  if (res.dryRun) {
    const blocked = guard.planned.find((p) => p.ref === ref)?.blocked || null
    const c = caps()
    return {
      dryRun: true,
      model: resolvedModel,
      ref,
      estUsd: price.usd,
      price,
      ...c,
      blocked,
      withinBudget: !blocked && price.usd <= c.budgetUsd && c.dailySpentUsd + price.usd <= c.dailyCapUsd + 1e-9,
    }
  }
  const stamp = new Date((o.now ? o.now() : Date.now())).toISOString().replace(/[:.]/g, '-')
  const outPath = path.resolve(cwd, o.out || resolvedModel.replace(/[^a-z0-9.-]+/gi, '_') + '_' + stamp + '.' + extensionOf(res.buffer))
  fs.mkdirSync(path.dirname(outPath), { recursive: true })
  fs.writeFileSync(outPath, res.buffer)
  return { dryRun: false, model: resolvedModel, ref, estUsd: price.usd, price, ...caps(), outPath, taskId: res.taskId || null, ...res.billing }
}

export const USAGE = [
  'Usage: node run-guarded.mjs <model> <input.json> [options]',
  '  One billable provider call through the spend guard + ledger (never a raw provider-MCP run_model).',
  '  --dry-run              price it from the catalog and check the caps; no network, no ledger write',
  '  --seconds <n>          clip seconds for a per-second Model (default: input.duration / input.seconds)',
  '  --resolution <r>       resolution for prices_by_resolution (default: input.resolution)',
  '  --images <n>           images for a per-image Model (default: input.num_images or 1)',
  '  --chars <n>            characters for a per_1k_chars Model (default: input.text.length)',
  '  --ref <label>          ledger label (default guarded:<model>)',
  '  --out <file>           where to write the output (default <cwd>/<model>_<timestamp>.<ext>)',
  '  --allow-model <name>   unlock a blocked model (repeatable)',
  '  --json                 print one JSON document',
  'The per-run cap is the cascade `budget`, the 24h cap `daily_budget` (guard defaults when undeclared).',
  'Exit codes: 0 ok, 1 refused or failed (nothing billed or nothing produced), 3 failed after submit (may be billed: the task id is printed).',
].join('\n')

async function main() {
  let parsed
  try {
    parsed = parseArgs(process.argv.slice(2), {
      boolean: ['dry-run', 'json'],
      value: ['seconds', 'resolution', 'images', 'chars', 'ref', 'out'],
      repeatable: ['allow-model'],
    })
  } catch (err) {
    if (!(err instanceof CliUsageError)) throw err
    console.error('Error: ' + err.message + '\n' + USAGE)
    process.exit(1)
  }
  const f = parsed.flags
  const [model, inputPath] = parsed._
  if (!model || !inputPath) {
    console.error(USAGE)
    process.exit(1)
  }
  const json = Boolean(f.json)
  try {
    const res = await runGuardedCall({
      model,
      inputPath,
      dryRun: Boolean(f['dry-run']),
      seconds: f.seconds,
      resolution: f.resolution,
      images: f.images,
      chars: f.chars,
      ref: f.ref,
      out: f.out,
      allowModels: f['allow-model'],
    })
    if (json) {
      console.log(JSON.stringify({ ...res, exitCode: 0 }, null, 2))
      return
    }
    const p = res.price
    console.log(
      (res.dryRun ? 'Dry run (nothing sent, nothing ledgered): ' : '') +
        res.model + ' ~$' + res.estUsd.toFixed(4) + ' (' + p.billedUnits + ' x $' + p.rate + ' ' + p.unit + ')' +
        (res.blocked ? ' [BLOCKED: ' + res.blocked + ']' : ''),
    )
    console.log('   per-run cap $' + res.budgetUsd.toFixed(2) + '; spent in the last 24h $' + res.dailySpentUsd.toFixed(4) + ' of $' + res.dailyCapUsd.toFixed(2))
    if (!res.dryRun) {
      console.log('   output: ' + res.outPath)
      console.log(
        '   cost: ' + (res.costSource === 'provider' ? 'provider-reported $' + res.actualUsd.toFixed(4) : 'estimated $' + res.estUsd.toFixed(4) + ' (the provider reported no cost)') +
          (res.billedSeconds !== undefined ? ', ' + res.billedSeconds + ' billed s' : ''),
      )
    } else if (!res.withinBudget) {
      console.log('   OVER A CAP or BLOCKED: a real run would be refused.')
    }
  } catch (err) {
    const afterSubmit = err instanceof BillingFailureError && err.taskId
    const exitCode = afterSubmit ? 3 : 1
    if (json) console.log(JSON.stringify({ error: err.message, ...(afterSubmit ? { taskId: err.taskId } : {}), exitCode }, null, 2))
    else console.error('Error: ' + err.message + (afterSubmit ? '\n  Task ' + err.taskId + ' may have been billed: check the provider dashboard before retrying.' : ''))
    process.exit(exitCode)
  }
}

const isMain = process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(SCRIPT_FILE)
if (isMain) await main()
