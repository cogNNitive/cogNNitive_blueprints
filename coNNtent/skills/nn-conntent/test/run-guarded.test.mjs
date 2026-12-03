/**
 * nn-conntent/test/run-guarded.test.mjs
 *
 * HD-7: an image-to-video clip was generated with the provider MCP `run_model`, outside the
 * spend guard and the ledger. `run-guarded.mjs` is the one route for a billable call that has
 * no dedicated stage: priced from the catalog Model row, reserved against the caps before the
 * submit, settled in the ledger. A fake provider stands in for the network.
 */

import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

import { runGuardedCall, extensionOf } from '../scripts/run-guarded.mjs'
import { readLedger } from '../scripts/lib/video-guard.mjs'

const I2V = 'acme/p-video-i2v'
const SCRIPT_FILE = fileURLToPath(new URL('../scripts/run-guarded.mjs', import.meta.url))

const OVERLAY = `---
level: 3
title: "Model Catalog"
---

# NN Model

## NN Model: acme-p-video-i2v
slug:: acme-p-video-i2v
provider:: wavespeed
api_id:: ${I2V}
capability:: video
price:: 0.025
prices_by_resolution:: [480p=0.025, 720p=0.035]
price_unit:: per_second
price_date:: 2026-12-02
min_billed_seconds:: 5
allowed:: true
`

function domain({ dailyBudget } = {}) {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'nn-run-guarded-')))
  fs.writeFileSync(path.join(dir, 'domaiNN_NN.md'), '# NN DomaiNN\n', 'utf8')
  fs.writeFileSync(path.join(dir, 'model-catalog_NN.md'), OVERLAY, 'utf8')
  if (dailyBudget !== undefined) {
    fs.writeFileSync(
      path.join(dir, 'video-defaults_NN.md'),
      `---\nlevel: 3\ntitle: "Video Defaults"\n---\n\n# NN Video Defaults\n\n## NN Video Defaults: Defaults\nslug:: defaults\ndaily_budget:: ${dailyBudget}\n`,
      'utf8',
    )
  }
  return dir
}

const MP4 = Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from('ftypisom0000')])

function fakeProvider({ cost } = {}) {
  const state = { posts: 0, bodies: [] }
  const fetch = async (url, init = {}) => {
    if (init.method === 'POST') {
      state.posts++
      state.bodies.push(JSON.parse(init.body))
      return { ok: true, status: 200, json: async () => ({ data: { id: 'gt-1' } }) }
    }
    if (String(url).includes('/predictions/'))
      return {
        ok: true,
        status: 200,
        json: async () => ({ data: { status: 'completed', outputs: ['https://cdn.fake/clip.mp4'], ...(cost !== undefined ? { cost } : {}) } }),
      }
    return { ok: true, status: 200, arrayBuffer: async () => new Uint8Array(MP4).buffer }
  }
  return { state, fetch }
}

const ENV = { WAVESPEED_API_KEY: 'fake-not-real' }
const INPUT = { image: 'https://example.invalid/still.png', prompt: 'slow push-in', duration: 3, resolution: '720p' }

test('dry run prices the call from the catalog row and writes nothing', async () => {
  const dir = domain()
  try {
    const provider = fakeProvider()
    const res = await runGuardedCall({ model: I2V, input: INPUT, cwd: dir, dryRun: true, env: ENV, fetch: provider.fetch })
    assert.equal(res.estUsd, 0.175, 'max(3 s, min 5 s) x $0.035/s at 720p')
    assert.equal(res.price.kind, 'video')
    assert.equal(res.withinBudget, true)
    assert.equal(provider.state.posts, 0, 'a dry run never calls the provider')
    assert.equal(readLedger(dir).length, 0, 'a dry run never writes the ledger')
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})

test('a real run reserves, calls once, settles with the provider cost and writes the output', async () => {
  const dir = domain()
  try {
    const provider = fakeProvider({ cost: 0.175 })
    const res = await runGuardedCall({ model: I2V, input: INPUT, cwd: dir, env: ENV, fetch: provider.fetch, sleep: async () => {}, out: 'clip.mp4' })
    assert.equal(provider.state.posts, 1)
    assert.deepEqual(provider.state.bodies[0].prompt, 'slow push-in', 'the input body reaches the provider')
    assert.equal(res.outPath, path.join(dir, 'clip.mp4'))
    assert.ok(fs.existsSync(res.outPath))
    const rows = readLedger(dir)
    assert.deepEqual(rows.map((r) => r.outcome), ['started', 'ok'])
    assert.equal(rows[0].estUsd, 0.175)
    assert.equal(rows[0].ref, 'guarded:' + I2V)
    assert.equal(rows[1].costSource, 'provider')
    assert.equal(rows[1].actualUsd, 0.175)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})

test('the cascade daily_budget refuses the call before any submit', async () => {
  const dir = domain({ dailyBudget: 0.1 })
  try {
    const provider = fakeProvider()
    await assert.rejects(
      runGuardedCall({ model: I2V, input: INPUT, cwd: dir, env: ENV, fetch: provider.fetch, sleep: async () => {} }),
      /[Dd]aily/,
    )
    assert.equal(provider.state.posts, 0, 'nothing was sent')
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})

test('an undeclared model is refused before anything is spent', async () => {
  const dir = domain()
  try {
    const provider = fakeProvider()
    await assert.rejects(
      runGuardedCall({ model: 'nobody/unknown-model', input: INPUT, cwd: dir, env: ENV, fetch: provider.fetch }),
      /unknown-model/,
    )
    assert.equal(provider.state.posts, 0)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})

test('the CLI --dry-run --json prints the quote and exits 0', () => {
  const dir = domain()
  try {
    fs.writeFileSync(path.join(dir, 'input.json'), JSON.stringify(INPUT))
    const env = { ...process.env }
    delete env.WAVESPEED_API_KEY
    delete env.REPLICATE_API_TOKEN
    const run = spawnSync(process.execPath, [SCRIPT_FILE, I2V, 'input.json', '--dry-run', '--json'], { cwd: dir, encoding: 'utf8', env })
    assert.equal(run.status, 0, run.stderr)
    const doc = JSON.parse(run.stdout)
    assert.equal(doc.dryRun, true)
    assert.equal(doc.estUsd, 0.175)
    assert.equal(doc.exitCode, 0)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})

test('extensionOf names common provider outputs', () => {
  assert.equal(extensionOf(MP4), 'mp4')
  assert.equal(extensionOf(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0])), 'png')
  assert.equal(extensionOf(Buffer.from('not a known file')), 'bin')
})

test('Important #9: run-guarded resolves catalog slug and refuses $0 per_1k_chars without text/--chars', async () => {
  const dir = domain()
  fs.appendFileSync(
    path.join(dir, 'model-catalog_NN.md'),
    `\n## NN Model: acme-tts-slug\nslug:: acme-tts-slug\nprovider:: wavespeed\napi_id:: acme/tts-model\ncapability:: tts\nprice:: 0.05\nprice_unit:: per_1k_chars\nprice_date:: 2026-12-02\nallowed:: true\n`,
    'utf8',
  )
  try {
    const provider = fakeProvider({ cost: 0.175 })
    const res = await runGuardedCall({ model: 'acme-p-video-i2v', input: INPUT, cwd: dir, dryRun: true, env: ENV, fetch: provider.fetch })
    assert.equal(res.model, I2V, 'catalog slug resolves to api_id so assertModelAllowed passes')
    assert.equal(res.withinBudget, true)
    assert.equal(res.blocked, null)

    await assert.rejects(
      runGuardedCall({ model: 'acme-tts-slug', input: { prompt: 'no text field' }, cwd: dir, dryRun: true, env: ENV }),
      /per 1,000 chars/,
    )
    const ttsRes = await runGuardedCall({ model: 'acme-tts-slug', input: { text: 'a'.repeat(500) }, cwd: dir, dryRun: true, env: ENV })
    assert.equal(ttsRes.estUsd, 0.025)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})
