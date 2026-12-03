#!/usr/bin/env node

/**
 * nn-conntent/scripts/prepare-character-still.mjs
 *
 * The guarded still-preparation stage (PI-19, PI-21). Character stills used to be edited,
 * matted and upscaled with raw provider-MCP `run_model` calls, so that spend bypassed the
 * SpendGuard and the ledger, and centring was rewritten ad hoc each time.
 *
 *   edit | retouch | matte | upscale   billable: one call through run-guarded (catalog price,
 *                                      caps reserved before the submit, ledger settled)
 *   normalize                          free and deterministic: near-white clamp, head-centroid
 *                                      horizontal centring, 1:1 / 16:9 / source canvas (PNG)
 *
 * `--defect <label>` names what a billable call fixes; the same defect is regenerated at most
 * twice (WF §5.6) unless `--force`. `--dry-run` prices or measures and writes nothing.
 *
 * `--model` is required for a billable operation: engine code never hardcodes a model id; the
 * catalog (reference + domaiNN overlay) declares the image-edit, matte and upscale Models.
 * Unverified: the request body each model expects (`images` for edit/retouch, `image` for
 * matte/upscale). `--param key=value` adds or overrides request fields.
 *
 * Zero external dependencies. ESM module.
 */

import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import { fileURLToPath } from 'node:url'

import { runGuardedCall } from './run-guarded.mjs'
import { readLedger, resolveWorkspace } from './lib/video-guard.mjs'
import { loadMergedCatalog } from './lib/catalog.mjs'
import { parseArgs, CliUsageError } from './lib/cli-args.mjs'

const SCRIPT_FILE = fileURLToPath(import.meta.url)

export const OPERATIONS = Object.freeze(['edit', 'retouch', 'matte', 'upscale', 'normalize'])
export const MAX_REGENERATIONS_PER_DEFECT = 2

// ---------------------------------------------------------------- PNG (8-bit, non-interlaced)

const PNG_SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
const CRC_TABLE = (() => {
  const t = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    t[n] = c >>> 0
  }
  return t
})()
function crc32(buf) {
  let c = 0xffffffff
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

/**
 * Decodes an 8-bit, non-interlaced PNG (grey, grey+alpha, RGB, RGBA) to RGBA.
 * @param {Buffer} buf
 * @returns {{ width: number, height: number, data: Uint8Array }}
 */
export function decodePng(buf) {
  if (!Buffer.isBuffer(buf) || !buf.subarray(0, 8).equals(PNG_SIG))
    throw new Error('normalize reads PNG only: convert the still to PNG first.')
  let off = 8
  let width, height, depth, colorType, interlace
  const idat = []
  while (off < buf.length) {
    const len = buf.readUInt32BE(off)
    const type = buf.toString('latin1', off + 4, off + 8)
    const body = buf.subarray(off + 8, off + 8 + len)
    if (type === 'IHDR') {
      width = body.readUInt32BE(0)
      height = body.readUInt32BE(4)
      depth = body[8]
      colorType = body[9]
      interlace = body[12]
    } else if (type === 'IDAT') idat.push(body)
    else if (type === 'IEND') break
    off += 12 + len
  }
  const channels = { 0: 1, 2: 3, 4: 2, 6: 4 }[colorType]
  if (depth !== 8 || !channels || interlace !== 0)
    throw new Error('normalize supports 8-bit non-interlaced grey/RGB/RGBA PNG (got depth ' + depth + ', color type ' + colorType + ').')
  const raw = zlib.inflateSync(Buffer.concat(idat))
  const stride = width * channels
  const px = new Uint8Array(height * stride)
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)]
    const line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1))
    for (let x = 0; x < stride; x++) {
      const a = x >= channels ? px[y * stride + x - channels] : 0
      const b = y > 0 ? px[(y - 1) * stride + x] : 0
      const c = x >= channels && y > 0 ? px[(y - 1) * stride + x - channels] : 0
      let v = line[x]
      if (filter === 1) v += a
      else if (filter === 2) v += b
      else if (filter === 3) v += (a + b) >> 1
      else if (filter === 4) {
        const p = a + b - c
        const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c)
        v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c
      }
      px[y * stride + x] = v & 0xff
    }
  }
  const data = new Uint8Array(width * height * 4)
  for (let i = 0; i < width * height; i++) {
    const s = i * channels
    const [r, g, b, al] =
      channels === 4 ? [px[s], px[s + 1], px[s + 2], px[s + 3]]
      : channels === 3 ? [px[s], px[s + 1], px[s + 2], 255]
      : channels === 2 ? [px[s], px[s], px[s], px[s + 1]]
      : [px[s], px[s], px[s], 255]
    data.set([r, g, b, al], i * 4)
  }
  return { width, height, data }
}

/** Encodes RGBA pixels as a PNG (filter 0). */
export function encodePng({ width, height, data }) {
  const raw = Buffer.alloc(height * (width * 4 + 1))
  for (let y = 0; y < height; y++) {
    raw[y * (width * 4 + 1)] = 0
    Buffer.from(data.buffer, data.byteOffset + y * width * 4, width * 4).copy(raw, y * (width * 4 + 1) + 1)
  }
  const chunk = (type, body) => {
    const len = Buffer.alloc(4)
    len.writeUInt32BE(body.length)
    const tb = Buffer.concat([Buffer.from(type, 'latin1'), body])
    const crc = Buffer.alloc(4)
    crc.writeUInt32BE(crc32(tb))
    return Buffer.concat([len, tb, crc])
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(width, 0)
  ihdr.writeUInt32BE(height, 4)
  ihdr[8] = 8
  ihdr[9] = 6
  return Buffer.concat([PNG_SIG, chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))])
}

// ---------------------------------------------------------------- normalize

/**
 * Deterministic still normalisation (PI-21).
 *  1. Near-white clamp: a pixel whose every channel is >= `nearWhite` becomes pure white, so
 *     background streaks and JPEG noise disappear and never count as subject.
 *  2. Head centroid: the subject is every opaque non-white pixel; rows with fewer than
 *     `minRowPixels` subject pixels are ignored (specks). The head band is the top `headBand`
 *     fraction of the subject's height; the median of its per-row centres is the head centroid, so a wide torso or
 *     a raised arm never pulls the centring.
 *  3. Canvas: `1:1` (side = source height), `16:9` (source height), or `source`; the image is
 *     shifted horizontally so the head centroid sits on the canvas centre; uncovered area is white.
 * @param {{ width: number, height: number, data: Uint8Array }} img RGBA
 * @param {{ canvas?: '1:1' | '16:9' | 'source', nearWhite?: number, headBand?: number, minRowPixels?: number }} [o]
 */
export function normalizeStill(img, { canvas = '1:1', nearWhite = 245, headBand = 0.25, minRowPixels } = {}) {
  const { width, height } = img
  const src = new Uint8Array(img.data)
  let clamped = 0
  for (let i = 0; i < width * height; i++) {
    const p = i * 4
    if (src[p] >= nearWhite && src[p + 1] >= nearWhite && src[p + 2] >= nearWhite) {
      if (src[p] !== 255 || src[p + 1] !== 255 || src[p + 2] !== 255) clamped++
      src[p] = src[p + 1] = src[p + 2] = 255
    }
  }
  const isSubject = (x, y) => {
    const p = (y * width + x) * 4
    return src[p + 3] >= 128 && !(src[p] === 255 && src[p + 1] === 255 && src[p + 2] === 255)
  }
  const minRow = minRowPixels ?? Math.max(2, Math.round(width * 0.005))
  const rowCount = new Array(height).fill(0)
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (isSubject(x, y)) rowCount[y]++
  const top = rowCount.findIndex((n) => n >= minRow)
  if (top < 0) throw new Error('normalize: no subject found (the still is blank or entirely near-white).')
  let bottom = height - 1
  while (bottom > top && rowCount[bottom] < minRow) bottom--
  const bandEnd = Math.min(bottom, top + Math.max(1, Math.round((bottom - top + 1) * headBand)) - 1)
  // Median of the per-row centres (midpoint of the first and last subject pixel): a few
  // shoulder rows inside the band cannot pull it, unlike a pixel-weighted mean.
  const centres = []
  const rows = []
  for (let y = top; y <= bandEnd; y++) {
    if (rowCount[y] < minRow) continue
    let first = -1, last = -1
    for (let x = 0; x < width; x++) if (isSubject(x, y)) { if (first < 0) first = x; last = x }
    centres.push((first + last) / 2)
    rows.push(y)
  }
  const median = (list) => {
    const s = [...list].sort((a, b) => a - b)
    const m = s.length >> 1
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
  }
  const cx = median(centres)
  const cy = median(rows)
  const outH = height
  const outW = canvas === '16:9' ? Math.round((height * 16) / 9) : canvas === 'source' ? width : height
  if (!['1:1', '16:9', 'source'].includes(canvas)) throw new Error('normalize: --canvas must be 1:1, 16:9 or source.')
  const dx = Math.round(outW / 2 - (cx + 0.5))
  const out = new Uint8Array(outW * outH * 4).fill(255)
  for (let y = 0; y < outH; y++) {
    for (let x = 0; x < outW; x++) {
      const sxp = x - dx
      if (sxp < 0 || sxp >= width) continue
      const s = (y * width + sxp) * 4
      const d = (y * outW + x) * 4
      out[d] = src[s]; out[d + 1] = src[s + 1]; out[d + 2] = src[s + 2]; out[d + 3] = src[s + 3]
    }
  }
  return {
    image: { width: outW, height: outH, data: out },
    headCentroid: { x: Math.round(cx * 10) / 10, y: Math.round(cy * 10) / 10 },
    subject: { top, bottom, headBandEnd: bandEnd },
    offsetX: dx,
    clampedPixels: clamped,
    canvas: { width: outW, height: outH, aspect: canvas },
  }
}

// ---------------------------------------------------------------- billable operations

const MIME = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp' }

function dataUriOf(file) {
  const mime = MIME[path.extname(file).toLowerCase()]
  if (!mime) throw new Error('The still must be .png, .jpg, .jpeg or .webp (got ' + file + ').')
  return 'data:' + mime + ';base64,' + fs.readFileSync(file).toString('base64')
}

/** The request body for one billable operation (unverified per model; --param overrides). */
export function requestBodyFor(operation, { imageUri, prompt, params = {} }) {
  let body
  if (operation === 'edit' || operation === 'retouch') {
    if (!prompt || !String(prompt).trim()) throw new Error('--prompt is required for ' + operation + '.')
    const text =
      operation === 'retouch'
        ? 'Retouch only: ' + String(prompt).trim() + '. Keep identity, pose, framing, lighting and background unchanged.'
        : String(prompt).trim()
    body = { prompt: text, images: [imageUri] }
  } else if (operation === 'matte' || operation === 'upscale') {
    body = { image: imageUri }
  } else throw new Error('Unknown billable operation "' + operation + '".')
  return { ...body, ...params }
}

/** Ledger ref of a still operation: includes domain-relative path when known so characters never share a cap. */
export function stillRef(inputPath, operation, defect, rootDir = null) {
  let label = path.basename(inputPath)
  if (rootDir) {
    const rel = path.relative(rootDir, inputPath)
    if (rel && !rel.startsWith('..') && !path.isAbsolute(rel)) label = rel.replace(/\\/g, '/')
  }
  return 'still:' + label + ':' + operation + (defect ? ':' + defect : '')
}

/** Settled (terminal) calls already ledgered for this ref. */
function settledCallsFor(root, ref) {
  return readLedger(root).filter((r) => r && r.ref === ref && r.supersedesStart === true && r.outcome === 'ok').length
}

function parseParams(list = []) {
  const out = {}
  for (const item of list) {
    const eq = String(item).indexOf('=')
    if (eq <= 0) throw new Error('--param expects key=value (got "' + item + '").')
    const key = item.slice(0, eq)
    const raw = item.slice(eq + 1)
    let value = raw
    if (/^-?\d+(\.\d+)?$/.test(raw)) value = Number(raw)
    else if (raw === 'true' || raw === 'false') value = raw === 'true'
    out[key] = value
  }
  return out
}

/**
 * Runs one still operation.
 * @param {Object} o
 * @param {string} o.operation edit | retouch | matte | upscale | normalize
 * @param {string} o.input Path to the source still.
 * @param {string} [o.out] Output path (default `<input-dir>/<name>.<operation>.<ext>`).
 * @param {boolean} [o.dryRun]
 * Billable: model, prompt, params (string[] key=value), defect, force, allowModels; seams env, fetch, sleep, now, cwd.
 * normalize: canvas, nearWhite, headBand.
 */
export async function prepareCharacterStill(o) {
  const operation = String(o.operation || '')
  if (!OPERATIONS.includes(operation)) throw new Error('Unknown operation "' + operation + '". One of: ' + OPERATIONS.join(', ') + '.')
  const cwd = path.resolve(o.cwd || process.cwd())
  const input = path.resolve(cwd, String(o.input || ''))
  if (!o.input || !fs.existsSync(input)) throw new Error('Input still not found: ' + input)

  if (operation === 'normalize') {
    const res = normalizeStill(decodePng(fs.readFileSync(input)), {
      canvas: o.canvas || '1:1',
      ...(o.nearWhite !== undefined ? { nearWhite: Number(o.nearWhite) } : {}),
      ...(o.headBand !== undefined ? { headBand: Number(o.headBand) } : {}),
    })
    const outPath = path.resolve(cwd, o.out || input.replace(/\.[^.]+$/, '') + '.normalized-' + res.canvas.aspect.replace(':', 'x') + '.png')
    if (outPath === input) throw new Error('normalize never overwrites its input; pass a different --out.')
    const report = { operation, dryRun: Boolean(o.dryRun), costUsd: 0, input, outPath, headCentroid: res.headCentroid, subject: res.subject, offsetX: res.offsetX, clampedPixels: res.clampedPixels, canvas: res.canvas }
    if (!o.dryRun) fs.writeFileSync(outPath, encodePng(res.image))
    return report
  }

  const model = o.model
  if (!model) {
    let root = cwd
    try {
      root = resolveWorkspace(cwd).root
    } catch {}
    const images = Object.values(loadMergedCatalog({ domainRoot: root }).models || {})
      .filter((m) => String(m.capability) === 'image' && m.api_id)
      .map((m) => m.api_id)
    throw new Error(
      operation + ' needs --model <catalog image Model>. Declared image Models: ' + (images.join(', ') || 'none') + '. Nothing was spent.',
    )
  }
  let root = cwd
  try {
    root = resolveWorkspace(cwd).root
  } catch {}
  const ref = stillRef(input, operation, o.defect, root)
  if (o.defect && !o.force) {
    const done = settledCallsFor(root, ref)
    if (done >= MAX_REGENERATIONS_PER_DEFECT)
      throw new Error(
        'Regeneration cap: "' + o.defect + '" on ' + path.basename(input) + ' was already ' + operation + 'ed ' + done +
          ' times (max ' + MAX_REGENERATIONS_PER_DEFECT + ' per defect, WF §5.6). Change the approach or pass --force. Nothing was spent.',
      )
  }
  const body = requestBodyFor(operation, { imageUri: dataUriOf(input), prompt: o.prompt, params: parseParams(o.params) })
  const out = o.out || input.replace(/\.[^.]+$/, '') + '.' + operation + (o.defect ? '-' + o.defect.replace(/[^a-z0-9-]+/gi, '_') : '')
  const res = await runGuardedCall({
    model,
    input: body,
    cwd,
    dryRun: Boolean(o.dryRun),
    ref,
    ...(o.out && path.extname(o.out) ? { out: o.out } : {}),
    allowModels: o.allowModels,
    env: o.env,
    fetch: o.fetch,
    sleep: o.sleep,
    now: o.now,
  })
  if (!res.dryRun && !path.extname(o.out || '')) {
    // The provider output decides the extension when --out did not.
    const target = out + path.extname(res.outPath)
    if (res.outPath !== target) {
      fs.renameSync(res.outPath, target)
      res.outPath = target
    }
  }
  return { operation, input, ...res }
}

export const USAGE = [
  'Usage: node prepare-character-still.mjs <edit|retouch|matte|upscale|normalize> <still> [options]',
  '  edit|retouch   --prompt "<change>" (retouch keeps identity, pose, framing and background)',
  '  matte|upscale  background removal / identity-preserving upscale',
  '  normalize      FREE: near-white clamp + head-centroid centring on a --canvas 1:1|16:9|source (PNG only)',
  '  --model <id>         REQUIRED for billable operations: a catalog image Model (image-edit, background remover, upscaler)',
  '  --param key=value    extra request field (repeatable)',
  '  --defect <label>     what this call fixes; the same defect is regenerated at most ' + MAX_REGENERATIONS_PER_DEFECT + ' times (--force overrides)',
  '  --out <file>         output path (default <still>.<operation>[-<defect>].<ext>)',
  '  --dry-run            price (billable) or measure (normalize); writes and spends nothing',
  '  --near-white <0-255> clamp threshold (default 245); --head-band <0-1> head fraction (default 0.25)',
  '  --allow-model <name> unlock a blocked model (repeatable); --json prints one JSON document',
  'Billable operations go through run-guarded: catalog price, per-run/24h caps reserved first, ledger settled. Never call run_model directly.',
  'Exit codes: 0 ok, 1 refused or failed, 3 failed after submit (may be billed: the task id is printed).',
].join('\n')

async function main() {
  let parsed
  try {
    parsed = parseArgs(process.argv.slice(2), {
      boolean: ['dry-run', 'json', 'force'],
      value: ['model', 'prompt', 'defect', 'out', 'canvas', 'near-white', 'head-band'],
      repeatable: ['param', 'allow-model'],
    })
  } catch (err) {
    if (!(err instanceof CliUsageError)) throw err
    console.error('Error: ' + err.message + '\n' + USAGE)
    process.exit(1)
  }
  const f = parsed.flags
  const [operation, input] = parsed._
  if (!operation || !input) {
    console.error(USAGE)
    process.exit(1)
  }
  try {
    const res = await prepareCharacterStill({
      operation,
      input,
      out: f.out,
      dryRun: Boolean(f['dry-run']),
      model: f.model,
      prompt: f.prompt,
      params: f.param,
      defect: f.defect,
      force: Boolean(f.force),
      allowModels: f['allow-model'],
      canvas: f.canvas,
      nearWhite: f['near-white'],
      headBand: f['head-band'],
    })
    if (f.json) {
      console.log(JSON.stringify({ ...res, exitCode: 0 }, null, 2))
      return
    }
    if (operation === 'normalize') {
      console.log(
        (res.dryRun ? 'Dry run (nothing written): ' : '') + 'normalize ' + path.basename(res.input) +
          ': head centroid x=' + res.headCentroid.x + ', shift ' + res.offsetX + ' px, ' + res.clampedPixels +
          ' near-white px clamped, canvas ' + res.canvas.width + 'x' + res.canvas.height + ' (' + res.canvas.aspect + ')' +
          (res.dryRun ? '' : ' -> ' + res.outPath),
      )
      return
    }
    console.log(
      (res.dryRun ? 'Dry run (nothing sent, nothing ledgered): ' : '') + operation + ' ' + path.basename(res.input) +
        ' with ' + res.model + ' ~$' + res.estUsd.toFixed(4) + (res.blocked ? ' [BLOCKED: ' + res.blocked + ']' : '') +
        (res.dryRun ? '' : ' -> ' + res.outPath + ' (' + (res.costSource === 'provider' ? 'provider-reported $' + res.actualUsd.toFixed(4) : 'estimated') + ')'),
    )
    console.log('   per-run cap $' + res.budgetUsd.toFixed(2) + '; spent in the last 24h $' + res.dailySpentUsd.toFixed(4) + ' of $' + res.dailyCapUsd.toFixed(2))
  } catch (err) {
    const taskId = err && err.taskId ? String(err.taskId) : null
    const exitCode = taskId ? 3 : 1
    if (f.json) console.log(JSON.stringify({ error: err.message, ...(taskId ? { taskId } : {}), exitCode }, null, 2))
    else console.error('Error: ' + err.message + (taskId ? '\n  Task ' + taskId + ' may have been billed: check the provider dashboard before retrying.' : ''))
    process.exit(exitCode)
  }
}

const isMain = process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(SCRIPT_FILE)
if (isMain) await main()
