/**
 * nn-conntent/test/estimator-overlay-resolution.test.mjs
 *
 * PI-11 / HD-16 / PI-40. The avatar stage priced every call against the reference-only
 * catalog (a silent `loadMergedCatalog({ overlay: null })` default) and without the job's
 * resolution, so an overlay-only Model at 768p was quoted at the conservative fallback
 * ($1.20) while the provider billed the overlay's 768p rate ($1.54). Pricing now requires
 * the merged catalog, honours `prices_by_resolution`, and applies `min_billed_seconds`.
 */

import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import { estimateCallUsd, estimateModelCallUsd, findCatalogEntry, FALLBACK_RATES } from '../scripts/asset-cost-estimator.mjs'
import { AssetSynthesizer } from '../scripts/asset-synthesizer.mjs'
import { CacheManager } from '../scripts/cache-manager.mjs'
import { DEFAULT_GUARD, SpendGuard, readLedger } from '../scripts/lib/video-guard.mjs'
import { loadMergedCatalog, parseCatalog } from '../scripts/lib/catalog.mjs'

const OVERLAY_MODEL = 'acme/talker-avatar'

const OVERLAY = `---
level: 3
title: "Model Catalog"
---

# NN Model

## NN Model: acme-talker-avatar
slug:: acme-talker-avatar
provider:: wavespeed
api_id:: ${OVERLAY_MODEL}
capability:: avatar
controls:: [resolution]
resolutions:: [480p, 768p]
price:: 0.05
prices_by_resolution:: [480p=0.05, 768p=0.11]
price_unit:: per_second
price_date:: 2026-12-02
min_billed_seconds:: 5
allowed:: true
`

function domain() {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'nn-est-overlay-')))
  fs.writeFileSync(path.join(dir, 'domaiNN_NN.md'), '# NN DomaiNN\n', 'utf8')
  fs.writeFileSync(path.join(dir, 'model-catalog_NN.md'), OVERLAY, 'utf8')
  return dir
}

test('pricing refuses to run without a catalog instead of silently using the reference-only one', () => {
  assert.throws(() => estimateCallUsd('avatar', OVERLAY_MODEL, { seconds: 14 }), /catalog/i)
  assert.throws(() => findCatalogEntry('avatar', OVERLAY_MODEL), /catalog/i)
})

test('an overlay-only model at 768p is priced from the overlay row, not the fallback (PI-11)', () => {
  const dir = domain()
  try {
    const catalog = loadMergedCatalog({ domainRoot: dir })
    const usd = estimateCallUsd('avatar', OVERLAY_MODEL, { seconds: 14, resolution: '768p' }, catalog)
    assert.equal(usd, 1.54, 'ceil(14 s) x $0.11/s from the overlay 768p entry')
    assert.notEqual(usd, 14 * FALLBACK_RATES.avatarPerSecond, 'never the conservative fallback')
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})

test('480p and 768p of the same model are priced differently (HD-16)', () => {
  const dir = domain()
  try {
    const catalog = loadMergedCatalog({ domainRoot: dir })
    assert.equal(estimateCallUsd('avatar', OVERLAY_MODEL, { seconds: 10, resolution: '480p' }, catalog), 0.5)
    assert.equal(estimateCallUsd('avatar', OVERLAY_MODEL, { seconds: 10, resolution: '768p' }, catalog), 1.1)
    assert.equal(estimateCallUsd('avatar', OVERLAY_MODEL, { seconds: 10 }, catalog), 0.5, 'no resolution: scalar price')
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})

test('min_billed_seconds raises a short clip to the provider minimum (PI-40)', () => {
  const dir = domain()
  try {
    const catalog = loadMergedCatalog({ domainRoot: dir })
    assert.equal(findCatalogEntry('avatar', OVERLAY_MODEL, catalog).minBilledSeconds, 5)
    assert.equal(estimateCallUsd('avatar', OVERLAY_MODEL, { seconds: 1, resolution: '480p' }, catalog), 0.25)
    assert.equal(estimateCallUsd('avatar', OVERLAY_MODEL, { seconds: 1, resolution: '768p' }, catalog), 0.55)
    assert.equal(estimateCallUsd('avatar', OVERLAY_MODEL, { seconds: 6.2, resolution: '480p' }, catalog), 0.35, 'above the minimum: ceil(seconds)')
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})

test('the catalog parser keeps min_billed_seconds and refuses a negative value', () => {
  const parsed = parseCatalog(OVERLAY)
  assert.equal(Number(parsed.models['acme-talker-avatar'].min_billed_seconds), 5)
  const bad = OVERLAY.replace('min_billed_seconds:: 5', 'min_billed_seconds:: -2')
  const catalog = { ...parseCatalog(bad), overlayModelSlugs: [] }
  assert.throws(() => findCatalogEntry('avatar', OVERLAY_MODEL, catalog), /min_billed_seconds/)
})

test('the synthesizer authorizes an avatar call at the merged-catalog price for its resolution', async () => {
  const dir = domain()
  try {
    const catalog = loadMergedCatalog({ domainRoot: dir })
    const config = { ...structuredClone(DEFAULT_GUARD), budgetPerRunUsd: 10, dailyCapUsd: 10, allowedModels: [OVERLAY_MODEL] }
    const guard = new SpendGuard({ config, root: dir, approval: () => ({ ok: true }) })
    const MP4 = Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from('ftypisom0000')])
    const fetch = async (url, init = {}) => {
      if (init.method === 'POST') return { ok: true, status: 200, json: async () => ({ data: { id: 't-1' } }) }
      if (String(url).includes('/predictions/'))
        return { ok: true, status: 200, json: async () => ({ data: { status: 'completed', outputs: ['https://cdn.fake/o.mp4'] } }) }
      return { ok: true, status: 200, arrayBuffer: async () => new Uint8Array(MP4).buffer }
    }
    const img = path.join(dir, 'face.png')
    const aud = path.join(dir, 'a.mp3')
    fs.writeFileSync(img, 'x')
    fs.writeFileSync(aud, 'x')
    const synth = new AssetSynthesizer({
      cacheManager: new CacheManager({ baseDir: path.join(dir, 'cache') }),
      guard,
      env: { WAVESPEED_API_KEY: 'fake-not-real' },
      fetch,
      sleep: async () => {},
      catalog,
      probeDeps: { run: async () => ({ code: 1, stdout: '', stderr: '' }) },
    })
    await synth.resolveTalkingAvatar(img, aud, { model: OVERLAY_MODEL, resolution: '768p' }, { ref: 's1/avatar', durationSeconds: 14 })
    const started = readLedger(dir).find((r) => r.outcome === 'started')
    assert.equal(started.estUsd, 1.54, 'the reservation is the overlay 768p price')
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})

test('an i2v Model is priced from its own row, and estimateCallUsd refuses it instead of using the image fallback', () => {
  const I2V_OVERLAY = OVERLAY.replace(/acme-talker-avatar/g, 'acme-i2v')
    .replace(OVERLAY_MODEL, 'acme/p-video-i2v')
    .replace('capability:: avatar', 'capability:: video')
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'nn-est-i2v-')))
  try {
    fs.writeFileSync(path.join(dir, 'domaiNN_NN.md'), '# NN DomaiNN\n', 'utf8')
    fs.writeFileSync(path.join(dir, 'model-catalog_NN.md'), I2V_OVERLAY, 'utf8')
    const catalog = loadMergedCatalog({ domainRoot: dir })
    // The run-guarded path: priced by price_unit, resolution and min_billed_seconds.
    assert.equal(estimateModelCallUsd('acme/p-video-i2v', { seconds: 3, resolution: '768p' }, catalog).usd, 0.55, 'max(3, min 5) x $0.11')
    assert.throws(() => estimateModelCallUsd('nobody/unknown-i2v', { seconds: 3 }, catalog), /unknown-model/)
    // The stage pricer never under-prices a clip at the $0.025 image fallback.
    assert.throws(() => estimateCallUsd('video', 'acme/p-video-i2v', { seconds: 3, resolution: '768p' }, catalog), /estimateModelCallUsd/)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})
