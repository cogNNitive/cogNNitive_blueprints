/**
 * nn-conntent/test/synthesize-avatar-report.test.mjs
 *
 * The avatar stage end to end on a fixture domaiNN, with a fake provider (never the network):
 *   - PI-11: an overlay-only Model at 768p is planned at the overlay 768p price.
 *   - PI-12: the per-run cap comes from the cascade `budget` (Video `budget:: 3`), not $2.00.
 *   - PI-15: a batch where one job fails still reports every job, and exits 3 (partial).
 *   - PI-14: a provider-reported cost reaches the job result.
 *
 * TTS is seeded with an EMPTY env, so the offline placeholder is used and nothing is billed
 * even when the developer shell carries real provider keys.
 */

import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

import { synthesizeAvatars, AvatarBatchError, formatJobTable } from '../scripts/synthesize-avatar.mjs'
import { synthesizeEpisodeAssets } from '../scripts/lib/compile.mjs'

const MODEL = 'acme/talker-avatar'
const SCRIPT_FILE = fileURLToPath(new URL('../scripts/synthesize-avatar.mjs', import.meta.url))

const OVERLAY = `---
level: 3
title: "Model Catalog"
---

# NN Model

## NN Model: acme-talker-avatar
slug:: acme-talker-avatar
provider:: wavespeed
api_id:: ${MODEL}
capability:: avatar
controls:: [resolution]
resolutions:: [480p, 768p]
price:: 0.05
prices_by_resolution:: [480p=0.05, 768p=0.11]
price_unit:: per_second
price_date:: 2026-12-02
allowed:: true
`

const DEFAULTS = `---
level: 3
title: "Video Defaults"
---

# NN Video Defaults

## NN Video Defaults: Defaults
slug:: defaults
avatar_model:: ${MODEL}
`

const SCRIPT = (budget) => `---
level: 3
title: "Episode"
---

# NN Video
## NN Video: E
slug:: e
language:: es
${budget ? 'budget:: ' + budget + '\n' : ''}
# NN Scene
## NN Scene: One
slug:: one

Primera escena con narración para el presentador.

# NN Layer
## NN Layer: Presenter
type:: avatar
asset:: media/face.png
avatar_resolution:: 768p

# NN Scene
## NN Scene: Two
slug:: two

Segunda escena con otra narración distinta para el presentador.

# NN Layer
## NN Layer: Presenter Two
type:: avatar
asset:: media/face.png
avatar_resolution:: 768p
`

async function fixture({ budget, seedTts = true } = {}) {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'nn-av-report-')))
  fs.writeFileSync(path.join(dir, 'domaiNN_NN.md'), '# NN DomaiNN\n', 'utf8')
  fs.writeFileSync(path.join(dir, 'model-catalog_NN.md'), OVERLAY, 'utf8')
  fs.writeFileSync(path.join(dir, 'video-defaults_NN.md'), DEFAULTS, 'utf8')
  const episodeDir = path.join(dir, 'series', 's', 'assets', 'e')
  fs.mkdirSync(path.join(episodeDir, 'media'), { recursive: true })
  fs.writeFileSync(path.join(episodeDir, 'media', 'face.png'), Buffer.from('img'))
  const scriptPath = path.join(episodeDir, 'e_coNNtent_NN.md')
  fs.writeFileSync(scriptPath, SCRIPT(budget), 'utf8')
  if (!seedTts) return { dir, scriptPath }
  const warn = console.warn
  console.warn = () => {}
  try {
    // Empty env: offline TTS placeholder, never a billed call.
    await synthesizeEpisodeAssets({ scriptPath, synthesizerOptions: { env: {} } })
  } finally {
    console.warn = warn
  }
  return { dir, scriptPath }
}

const MP4 = Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from('ftypisom0000')])

/** Fake provider: the first submitted job fails at the provider, the others complete and report cost. */
function fakeProvider() {
  let posts = 0
  const taskOk = new Map()
  const fetch = async (url, init = {}) => {
    const u = String(url)
    if (init.method === 'POST') {
      posts++
      const id = 'task-' + posts
      taskOk.set(id, posts !== 1)
      return { ok: true, status: 200, json: async () => ({ data: { id } }) }
    }
    const m = u.match(/predictions\/(task-\d+)/)
    if (m) {
      const ok = taskOk.get(m[1])
      return {
        ok: true,
        status: 200,
        json: async () =>
          ok
            ? { data: { status: 'completed', outputs: ['https://cdn.fake/' + m[1] + '.mp4'], cost: 1.54, billed_seconds: 14 } }
            : { data: { status: 'failed', error: 'provider refused the face' } },
      }
    }
    return { ok: true, status: 200, arrayBuffer: async () => new Uint8Array(MP4).buffer }
  }
  return { fetch, posts: () => posts }
}

const seams = {
  measureDuration: async () => 14,
  probeImageSize: async () => ({ width: 1024, height: 1024 }),
  probeDeps: { run: async () => ({ code: 1, stdout: '', stderr: '' }) },
  warn: () => {},
}

test('dry run prices an overlay-only model at its 768p row and uses the cascade budget (PI-11, PI-12)', async () => {
  const { dir, scriptPath } = await fixture({ budget: 3.5 })
  try {
    const res = await synthesizeAvatars({ scriptPath, dryRun: true, ...seams })
    assert.equal(res.jobs.length, 2)
    for (const j of res.jobs) {
      assert.equal(j.resolution, '768p')
      assert.equal(j.estUsd, 1.54, '14 s x $0.11/s from the overlay 768p entry, not $1.40 fallback')
    }
    assert.equal(res.plan.budgetUsd, 3.5, 'Video budget:: 3.5 is the per-run cap')
    assert.equal(res.plan.withinBudget, true, '$3.08 fits the cascade budget though it is over the $2.00 default')
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})

test('without a cascade budget the per-run cap is the guard default', async () => {
  const { dir, scriptPath } = await fixture()
  try {
    const res = await synthesizeAvatars({ scriptPath, dryRun: true, ...seams })
    assert.equal(res.plan.budgetUsd, 2)
    assert.equal(res.plan.withinBudget, false, '2 x $1.54 is over the $2.00 default')
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})

test('a partial batch reports every job and exits 3; the success carries the provider cost (PI-14, PI-15)', async () => {
  const { dir, scriptPath } = await fixture({ budget: 5 })
  try {
    const provider = fakeProvider()
    let caught
    try {
      await synthesizeAvatars({
        scriptPath,
        ...seams,
        env: { WAVESPEED_API_KEY: 'fake-not-real' },
        fetch: provider.fetch,
        sleep: async () => {},
        pollWindowMs: 60_000,
      })
    } catch (err) {
      caught = err
    }
    assert.ok(caught instanceof AvatarBatchError, 'one failed job still raises the batch error')
    assert.equal(caught.exitCode, 3, 'partial success is exit 3')
    assert.equal(caught.jobs.length, 2, 'every job is reported, not only the failure')
    const statuses = caught.jobs.map((j) => j.status).sort()
    assert.deepEqual(statuses, ['failed', 'synthesized'])
    const ok = caught.jobs.find((j) => j.status === 'synthesized')
    assert.equal(ok.actualUsd, 1.54)
    assert.equal(ok.billedSeconds, 14)
    assert.equal(ok.costSource, 'provider')
    const bad = caught.jobs.find((j) => j.status === 'failed')
    assert.match(bad.error, /provider refused the face/)
    const table = formatJobTable(caught.jobs)
    assert.match(table, /synthesized/)
    assert.match(table, /failed/)
    assert.match(table, /provider refused the face/)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})

test('a batch where every job fails with nothing resumable exits 1', () => {
  const err = new AvatarBatchError([{ sceneIds: ['one'], error: new Error('x') }], {
    jobs: [{ sceneIds: ['one'], status: 'failed', error: 'x' }],
  })
  assert.equal(err.exitCode, 1)
  const resumable = new AvatarBatchError([{ sceneIds: ['one'], error: new Error('t'), resumeCommand: 'node x --resume t' }])
  assert.equal(resumable.exitCode, 3, 'a resumable failure keeps exit 3')
})

test('--json prints one parseable document, also when the run is refused', async () => {
  // The CLI has no probe seam: the placeholder audio is unmeasurable here, so the run is
  // refused before any spend. The JSON contract must hold on that path too.
  const { dir, scriptPath } = await fixture({ budget: 3 })
  try {
    const env = { ...process.env }
    delete env.WAVESPEED_API_KEY
    delete env.REPLICATE_API_TOKEN
    const run = spawnSync(process.execPath, [SCRIPT_FILE, scriptPath, '--dry-run', '--json'], { encoding: 'utf8', env })
    const doc = JSON.parse(run.stdout)
    assert.equal(doc.dryRun, true)
    assert.ok(Array.isArray(doc.jobs))
    assert.ok(Array.isArray(doc.failures))
    assert.equal(doc.exitCode, run.status, 'the document states the process exit code')
    if (run.status !== 0) assert.match(doc.failures[0].error, /audio duration|TTS/)
    else assert.equal(doc.plan.budgetUsd, 3)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})

test('the avatar image aspect is checked against the episode primary output format', async () => {
  const { dir, scriptPath } = await fixture({ budget: 5 })
  try {
    const warnings = []
    await synthesizeAvatars({
      scriptPath,
      dryRun: true,
      ...seams,
      probeImageSize: async () => ({ width: 300, height: 1000 }),
      warn: (m) => warnings.push(m),
    })
    assert.ok(
      warnings.some((w) => /primary output format/.test(w)),
      'a 300x1000 still must warn against the primary format: ' + JSON.stringify(warnings),
    )
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})

test('Important #10: video daily_budget is ignored and plan.withinBudget reflects dailyCapUsd', async () => {
  const { dir, scriptPath } = await fixture({ budget: 5 })
  try {
    fs.appendFileSync(scriptPath, 'daily_budget:: 999\n', 'utf8')
    // Set domain daily_budget low enough that 2 x $1.54 ($3.08) exceeds it while budget (5) allows it.
    fs.appendFileSync(path.join(dir, 'video-defaults_NN.md'), 'daily_budget:: 2.5\n', 'utf8')
    const res = await synthesizeAvatars({ scriptPath, dryRun: true, ...seams })
    assert.equal(res.plan.dailyCapUsd, 2.5, 'video daily_budget must not override domain daily_budget')
    assert.equal(res.plan.withinBudget, false, '$3.08 exceeds $2.50 dailyCapUsd even though <= $5 budgetUsd')
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})
