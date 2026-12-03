/**
 * nn-conntent/test/prepare-character-still.test.mjs
 *
 * PI-19 / PI-21: still edits, mattes and upscales ran as raw provider calls (outside the guard
 * and the ledger) and centring was re-done by hand, fooled by the torso and background streaks.
 * The billable operations now go through run-guarded; `normalize` is free and deterministic.
 */

import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import {
  prepareCharacterStill,
  normalizeStill,
  decodePng,
  encodePng,
  requestBodyFor,
  MAX_REGENERATIONS_PER_DEFECT,
} from '../scripts/prepare-character-still.mjs'
import { readLedger } from '../scripts/lib/video-guard.mjs'

function domain() {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'nn-still-')))
  fs.writeFileSync(path.join(dir, 'domaiNN_NN.md'), '# NN DomaiNN\n', 'utf8')
  return dir
}

/**
 * A 200x100 still: near-white background with faint streaks, a head (20 px wide) centred at
 * x=60, and a wide torso spanning x=30..150 below it. A bbox or full-mask centroid lands near
 * x=90; the head centroid must be ~60.
 */
function syntheticStill() {
  const width = 200, height = 100
  const data = new Uint8Array(width * height * 4)
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const p = (y * width + x) * 4
      const streak = x % 37 === 0 ? 248 : 252 // near-white streaks
      data.set([streak, streak, streak, 255], p)
      const head = y >= 10 && y < 30 && x >= 50 && x < 70
      const torso = y >= 30 && y < 100 && x >= 30 && x < 150
      if (head || torso) data.set([90, 60, 40, 255], p)
    }
  return { width, height, data }
}

// Reference-catalog Models (tests may name ids; engine code never hardcodes one).
const MATTE = 'wavespeed-ai/image-background-remover'
const EDIT = 'wavespeed-ai/minimax-h3/image-edit'

const MP4 = Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from('ftypisom0000')])

test('PNG round-trips through the zero-dependency codec', () => {
  const img = syntheticStill()
  const back = decodePng(encodePng(img))
  assert.equal(back.width, 200)
  assert.equal(back.height, 100)
  assert.deepEqual(Buffer.from(back.data), Buffer.from(img.data))
})

test('normalize centres on the head, not the torso, and clamps near-white streaks', () => {
  const res = normalizeStill(syntheticStill(), { canvas: '1:1' })
  assert.equal(res.headCentroid.x, 59.5, 'median row centre of the head band (columns 50..69)')
  assert.equal(res.canvas.width, 100)
  assert.equal(res.canvas.height, 100)
  assert.equal(res.offsetX, -10, 'head centre 60 moves to the canvas centre 50')
  assert.ok(res.clampedPixels > 0, 'the near-white background and streaks were clamped')
  const { data, width } = res.image
  const at = (x, y) => Array.from(data.subarray((y * width + x) * 4, (y * width + x) * 4 + 4))
  assert.deepEqual(at(50, 20), [90, 60, 40, 255], 'the head now sits on the centre column')
  assert.deepEqual(at(5, 5), [255, 255, 255, 255], 'background is pure white')
})

test('normalize on a 16:9 canvas keeps the height and centres the head', () => {
  const res = normalizeStill(syntheticStill(), { canvas: '16:9' })
  assert.equal(res.canvas.width, 178)
  assert.equal(res.canvas.height, 100)
  assert.equal(res.offsetX, 29, '89 - 60')
})

test('normalize --dry-run measures and writes nothing; a real run writes a PNG and spends nothing', async () => {
  const dir = domain()
  try {
    const input = path.join(dir, 'host.png')
    fs.writeFileSync(input, encodePng(syntheticStill()))
    const dry = await prepareCharacterStill({ operation: 'normalize', input, cwd: dir, dryRun: true })
    assert.equal(dry.costUsd, 0)
    assert.equal(fs.existsSync(dry.outPath), false)
    const real = await prepareCharacterStill({ operation: 'normalize', input, cwd: dir, canvas: '16:9' })
    assert.ok(fs.existsSync(real.outPath))
    assert.equal(decodePng(fs.readFileSync(real.outPath)).width, 178)
    assert.equal(readLedger(dir).length, 0, 'normalize is free: no ledger row')
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})

test('a matte goes through the guard: priced from the catalog, ledgered, output written', async () => {
  const dir = domain()
  try {
    const input = path.join(dir, 'host.png')
    fs.writeFileSync(input, encodePng(syntheticStill()))
    let posts = 0
    let body
    const fetch = async (url, init = {}) => {
      if (init.method === 'POST') {
        posts++
        body = JSON.parse(init.body)
        return { ok: true, status: 200, json: async () => ({ data: { id: 'm-1' } }) }
      }
      if (String(url).includes('/predictions/'))
        return { ok: true, status: 200, json: async () => ({ data: { status: 'completed', outputs: ['https://cdn.fake/m.png'] } }) }
      return { ok: true, status: 200, arrayBuffer: async () => new Uint8Array(encodePng(syntheticStill())).buffer }
    }
    const dry = await prepareCharacterStill({ operation: 'matte', model: MATTE, input, cwd: dir, dryRun: true, env: { WAVESPEED_API_KEY: 'fake-not-real' }, fetch })
    assert.equal(dry.estUsd, 0.01, 'the reference catalog price of the background remover')
    assert.equal(posts, 0)
    const res = await prepareCharacterStill({ operation: 'matte', model: MATTE, input, cwd: dir, env: { WAVESPEED_API_KEY: 'fake-not-real' }, fetch, sleep: async () => {} })
    assert.equal(posts, 1)
    assert.match(body.image || body.input?.image || '', /^data:image\/png;base64,/)
    assert.equal(res.outPath, path.join(dir, 'host.matte.png'))
    const rows = readLedger(dir)
    assert.deepEqual(rows.map((r) => r.outcome), ['started', 'ok'])
    assert.equal(rows[0].ref, 'still:host.png:matte')
    assert.equal(rows[1].costSource, 'estimated')
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})

test('the same defect is regenerated at most twice unless --force', async () => {
  const dir = domain()
  try {
    const input = path.join(dir, 'host.png')
    fs.writeFileSync(input, encodePng(syntheticStill()))
    let posts = 0
    const fetch = async (url, init = {}) => {
      if (init.method === 'POST') {
        posts++
        return { ok: true, status: 200, json: async () => ({ data: { id: 'e-' + posts } }) }
      }
      if (String(url).includes('/predictions/'))
        return { ok: true, status: 200, json: async () => ({ data: { status: 'completed', outputs: ['https://cdn.fake/e.png'] } }) }
      return { ok: true, status: 200, arrayBuffer: async () => new Uint8Array(encodePng(syntheticStill())).buffer }
    }
    const call = (extra = {}) =>
      prepareCharacterStill({
        operation: 'edit', model: EDIT, input, cwd: dir, prompt: 'remove the red glasses temple', defect: 'glasses',
        env: { WAVESPEED_API_KEY: 'fake-not-real' }, fetch, sleep: async () => {}, ...extra,
      })
    for (let i = 0; i < MAX_REGENERATIONS_PER_DEFECT; i++) await call()
    await assert.rejects(call(), /Regeneration cap/)
    assert.equal(posts, MAX_REGENERATIONS_PER_DEFECT, 'the third attempt never reached the provider')
    await call({ force: true })
    assert.equal(posts, MAX_REGENERATIONS_PER_DEFECT + 1)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})

test('edit and retouch need a prompt; retouch asks to preserve everything else', () => {
  assert.throws(() => requestBodyFor('edit', { imageUri: 'data:x' }), /--prompt/)
  const b = requestBodyFor('retouch', { imageUri: 'data:x', prompt: 'even skin tone', params: { seed: 7 } })
  assert.match(b.prompt, /^Retouch only: even skin tone\. Keep identity/)
  assert.deepEqual(b.images, ['data:x'])
  assert.equal(b.seed, 7)
})

test('a billable operation without --model is refused and names the catalog image Models', async () => {
  const dir = domain()
  try {
    const input = path.join(dir, 'host.png')
    fs.writeFileSync(input, encodePng(syntheticStill()))
    await assert.rejects(
      prepareCharacterStill({ operation: 'upscale', input, cwd: dir, dryRun: true }),
      (err) => /needs --model/.test(err.message) && err.message.includes('pruna-ai/p-image/upscale'),
    )
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})

test('Important #9 + Nit #11: num_images prices multiple outputs and stillRef stays unique across character dirs', async () => {
  const dir = domain()
  try {
    const aDir = path.join(dir, 'chars', 'a')
    const bDir = path.join(dir, 'chars', 'b')
    fs.mkdirSync(aDir, { recursive: true })
    fs.mkdirSync(bDir, { recursive: true })
    const aStill = path.join(aDir, 'front.png')
    const bStill = path.join(bDir, 'front.png')
    fs.writeFileSync(aStill, encodePng(syntheticStill()))
    fs.writeFileSync(bStill, encodePng(syntheticStill()))

    const one = await prepareCharacterStill({ operation: 'edit', model: EDIT, input: aStill, cwd: dir, prompt: 'fix', dryRun: true })
    const two = await prepareCharacterStill({ operation: 'edit', model: EDIT, input: aStill, cwd: dir, prompt: 'fix', params: ['num_images=2'], dryRun: true })
    assert.equal(two.estUsd, one.estUsd * 2, '--param num_images=2 must double estimated cost')
    assert.notEqual(two.ref, (await prepareCharacterStill({ operation: 'edit', model: EDIT, input: bStill, cwd: dir, prompt: 'fix', dryRun: true })).ref)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})
