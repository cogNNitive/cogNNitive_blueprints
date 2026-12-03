/**
 * nn-conntent/test/ledger-actual-cost.test.mjs
 *
 * PI-14: the ledger stored estimates only, so the real billed cost and billed seconds were
 * computed by hand afterwards. A terminal row now carries `actualUsd` / `billedSeconds` when
 * the provider response reports them (`costSource: 'provider'`), and `costSource: 'estimated'`
 * otherwise. Rows written before this change (no `costSource`) still read as estimates, and
 * the spend reducer keeps counting every call exactly once.
 */

import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import { DEFAULT_GUARD, SpendGuard, readLedger, sumLedgerSince } from '../scripts/lib/video-guard.mjs'
import { AssetSynthesizer, providerBillingOf } from '../scripts/asset-synthesizer.mjs'
import { CacheManager } from '../scripts/cache-manager.mjs'
import { loadMergedCatalog } from '../scripts/lib/catalog.mjs'
import { summarizeRows } from '../scripts/ledger-summary.mjs'

const AVATAR = 'wavespeed-ai/infinitetalk-fast'
const DAY_MS = 24 * 3600 * 1000

function workspace() {
  return fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'ledger-actual-')))
}

function guardFor(root) {
  const config = { ...structuredClone(DEFAULT_GUARD), budgetPerRunUsd: 10, dailyCapUsd: 100, allowedModels: [AVATAR] }
  return new SpendGuard({ config, root, approval: () => ({ ok: true }) })
}

test('a settle with the provider-reported cost records actualUsd, billedSeconds and charges the actual', async () => {
  const root = workspace()
  try {
    const guard = guardFor(root)
    const ticket = await guard.authorize({ kind: 'avatar', model: AVATAR, estUsd: 1.2, ref: 's1/avatar' })
    ticket.settle('ok', undefined, { actualUsd: 1.54, billedSeconds: 14 })
    const row = readLedger(root).find((r) => r.outcome === 'ok')
    assert.equal(row.actualUsd, 1.54)
    assert.equal(row.billedSeconds, 14)
    assert.equal(row.costSource, 'provider')
    assert.equal(row.estimatedUsd, 1.2, 'the reservation estimate is kept next to the actual')
    assert.equal(sumLedgerSince(root, Date.now() - DAY_MS), 1.54, 'the rolling cap counts the actual, once')
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
  }
})

test('a settle without a provider cost is marked costSource estimated', async () => {
  const root = workspace()
  try {
    const guard = guardFor(root)
    const ticket = await guard.authorize({ kind: 'avatar', model: AVATAR, estUsd: 0.3, ref: 's2/avatar' })
    ticket.settle('ok')
    const row = readLedger(root).find((r) => r.outcome === 'ok')
    assert.equal(row.costSource, 'estimated')
    assert.equal(row.actualUsd, undefined)
    assert.equal(row.estUsd, 0.3)
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
  }
})

test('providerBillingOf reads cost and billed seconds from a provider payload, else nothing', () => {
  assert.deepEqual(providerBillingOf({ data: { status: 'completed', cost: 1.54, billed_seconds: 14 } }), { actualUsd: 1.54, billedSeconds: 14 })
  assert.deepEqual(providerBillingOf({ data: { usage: { cost: '0.2' } } }), { actualUsd: 0.2 })
  assert.deepEqual(providerBillingOf({ data: { status: 'completed', outputs: ['u'] } }), {})
  assert.deepEqual(providerBillingOf({ data: { cost: -1 } }), {}, 'a nonsense value is ignored')
  assert.deepEqual(providerBillingOf(null), {})
})

test('a provider poll that reports cost reaches the avatar ledger row and the result', async () => {
  const root = workspace()
  try {
    const guard = guardFor(root)
    const MP4 = Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from('ftypisom0000')])
    const fetch = async (url, init = {}) => {
      if (init.method === 'POST') return { ok: true, status: 200, json: async () => ({ data: { id: 't-9' } }) }
      if (String(url).includes('/predictions/'))
        return {
          ok: true,
          status: 200,
          json: async () => ({ data: { status: 'completed', outputs: ['https://cdn.fake/o.mp4'], cost: 0.075, billed_seconds: 5 } }),
        }
      return { ok: true, status: 200, arrayBuffer: async () => new Uint8Array(MP4).buffer }
    }
    const img = path.join(root, 'face.png')
    const aud = path.join(root, 'a.mp3')
    fs.writeFileSync(img, 'x')
    fs.writeFileSync(aud, 'x')
    const synth = new AssetSynthesizer({
      cacheManager: new CacheManager({ baseDir: path.join(root, 'cache') }),
      guard,
      env: { WAVESPEED_API_KEY: 'fake-not-real' },
      fetch,
      sleep: async () => {},
      catalog: loadMergedCatalog({ overlay: null }),
      probeDeps: { run: async () => ({ code: 1, stdout: '', stderr: '' }) },
    })
    const res = await synth.resolveTalkingAvatar(img, aud, { model: AVATAR, resolution: '480p' }, { ref: 's3/avatar', durationSeconds: 4.2 })
    assert.deepEqual(res.billing, { actualUsd: 0.075, billedSeconds: 5, costSource: 'provider' })
    const row = readLedger(root).find((r) => r.outcome === 'ok')
    assert.equal(row.actualUsd, 0.075)
    assert.equal(row.billedSeconds, 5)
    assert.equal(row.costSource, 'provider')
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
  }
})

test('ledger-summary separates estimated from actual and reads legacy rows as estimated', () => {
  const ts = new Date().toISOString()
  const rows = [
    // Legacy pair: no costSource at all.
    { ts, kind: 'avatar', model: 'm', ref: 'a', estUsd: 0.5, outcome: 'started' },
    { ts, kind: 'avatar', model: 'm', ref: 'a', estUsd: 0.5, outcome: 'ok', supersedesStart: true },
    // New pair with a provider-reported actual.
    { ts, kind: 'avatar', model: 'm', ref: 'b', estUsd: 1.2, outcome: 'started' },
    { ts, kind: 'avatar', model: 'm', ref: 'b', estUsd: 1.54, estimatedUsd: 1.2, actualUsd: 1.54, billedSeconds: 14, costSource: 'provider', outcome: 'ok', supersedesStart: true },
  ]
  const s = summarizeRows(rows)
  assert.equal(s.chargedUsd, 2.04, 'each call counted once')
  assert.equal(s.estimatedUsd, 0.5, 'calls charged at their estimate')
  assert.equal(s.actualUsd, 1.54, 'calls charged at the provider-reported cost')
  assert.equal(s.actualCalls, 1)
  assert.equal(s.estimatedCalls, 1)
  assert.equal(s.billedSeconds, 14)
})

test('Blocker 2: BudgetTracker reconciles provider actualUsd > estUsd against the per-run cap', async () => {
  const root = workspace()
  try {
    const config = { ...structuredClone(DEFAULT_GUARD), budgetPerRunUsd: 2.0, dailyCapUsd: 100, allowedModels: [AVATAR] }
    const guard = new SpendGuard({ config, root, approval: () => ({ ok: true }) })
    const t1 = await guard.authorize({ kind: 'avatar', model: AVATAR, estUsd: 1.0, ref: 's1' })
    t1.settle('ok', undefined, { actualUsd: 1.8 })
    assert.equal(guard.budget.totalUsd, 1.8, 'per-run tracker updated from $1.00 estimate to $1.80 actual')
    await assert.rejects(
      guard.authorize({ kind: 'avatar', model: AVATAR, estUsd: 0.8, ref: 's2' }),
      /Budget exceeded/,
      'call 2 estimating $0.80 must fail because $1.80 + $0.80 = $2.60 > $2.00 cap',
    )
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
  }
})

test('Blocker 3: synthesizeTTS validates body before charging ledger and _billed refunds preTask 4xx', async () => {
  const root = workspace()
  try {
    const baseCat = loadMergedCatalog({ overlay: null })
    const ttsModel = 'minimax/speech-2.8-hd'
    const [ttsSlug, ttsEntry] = Object.entries(baseCat.models).find(([, m]) => m.api_id === ttsModel)
    const badCat = {
      ...baseCat,
      models: {
        ...baseCat.models,
        [ttsSlug]: {
          ...ttsEntry,
          request_map: ['unknown_input=foo'],
        },
      },
    }
    const imgModel = 'wavespeed-ai/z-image/turbo'
    const config = { ...structuredClone(DEFAULT_GUARD), budgetPerRunUsd: 5, dailyCapUsd: 50, allowedModels: [ttsModel, imgModel] }
    const guard1 = new SpendGuard({ config, root, approval: () => ({ ok: true }) })
    const synthBadBody = new AssetSynthesizer({
      cacheManager: new CacheManager({ baseDir: path.join(root, 'c1') }),
      guard: guard1,
      env: { WAVESPEED_API_KEY: 'fake-not-real' },
      fetch: async () => { throw new Error('should not fetch') },
      catalog: badCat,
      probeDeps: { run: async () => ({ code: 1, stdout: '', stderr: '' }) },
    })
    await assert.rejects(
      synthBadBody.synthesizeTTS('hello world', { model: ttsModel, voice: 'default' }, { ref: 's1' }),
    )
    assert.equal(readLedger(root).length, 0, 'invalid body never charges the ledger')
    assert.equal(guard1.budget.totalUsd, 0, 'invalid body never charges BudgetTracker')

    // Now test preTask 4xx refund via runGuarded / _billed.
    const synth400 = new AssetSynthesizer({
      cacheManager: new CacheManager({ baseDir: path.join(root, 'c2') }),
      guard: guard1,
      env: { WAVESPEED_API_KEY: 'fake-not-real' },
      fetch: async () => ({ ok: false, status: 400, text: async () => 'bad input' }),
      catalog: baseCat,
    })
    await assert.rejects(
      synth400.runGuarded({ model: imgModel, body: { prompt: 'x' }, kind: 'image', estUsd: 0.02, ref: 'img-1' }),
      /HTTP 400/,
    )
    assert.equal(guard1.budget.totalUsd, 0, 'preTask 4xx refunds BudgetTracker')
    const rows = readLedger(root)
    assert.equal(rows.at(-1).refundUsd, 0.02, 'preTask 4xx records refundUsd in ledger')
    assert.equal(sumLedgerSince(root, Date.now() - DAY_MS), 0, 'refunded preTask call nets $0')
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
  }
})

test('Important #7: ledger-summary counts repeated calls sharing kind|ref|model and reads actualUsd', () => {
  const ts = new Date().toISOString()
  const rows = [
    { ts, kind: 'image', model: 'm', ref: 'same', estUsd: 0.02, outcome: 'started' },
    { ts, kind: 'image', model: 'm', ref: 'same', actualUsd: 0.03, costSource: 'provider', outcome: 'ok', supersedesStart: true },
    { ts, kind: 'image', model: 'm', ref: 'same', estUsd: 0.02, outcome: 'started' },
    { ts, kind: 'image', model: 'm', ref: 'same', estUsd: 0.04, actualUsd: 0.04, costSource: 'provider', outcome: 'ok', supersedesStart: true },
  ]
  const s = summarizeRows(rows)
  assert.equal(s.calls, 2, 'two calls sharing kind|ref|model must not collapse to 1')
  assert.equal(s.actualCalls, 2)
  assert.equal(s.estimatedCalls, 0)
  assert.equal(s.byKind.image.calls, 2)
  assert.equal(s.byModel.m.calls, 2)
  assert.equal(s.actualUsd, 0.07)
})
