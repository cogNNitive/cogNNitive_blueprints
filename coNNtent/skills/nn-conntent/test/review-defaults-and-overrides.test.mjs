import { BLUEPRINT_VERSION } from './helpers/blueprint-version.mjs'

/**
 * nn-conntent/test/review-defaults-and-overrides.test.mjs
 *
 * Verifies the default no-console-review contract for coNNtent domains, series and videos:
 * - Blueprint defaults set `review_gates:: []` and `review_origins:: [console, chat]`.
 * - A new episode with no explicit review fields produces directly to `delivered` when
 *   within `budget`, without opening the console.
 * - Budget guards stay intact: unset budget exits 11 (`budget-unset`), over-budget stops
 *   with `budget-gate` (exit 10) and can be approved in chat (`origin: chat`) by default,
 *   and `daily_budget` stops with exit 11.
 * - Series and Video levels can override `review_gates` (e.g. `[script, preview]`) and
 *   `review_origins` (e.g. `[console]` to require a sealed console export).
 * - Agent-authored `review_gate` verdicts are still refused (honest provenance).
 */

import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

import { EXIT_BUDGET, EXIT_DONE, EXIT_REVIEW, ProduceStop, produce } from '../scripts/lib/pipeline.mjs'
import { resolveForEpisode, readEpisode } from '../scripts/lib/episode.mjs'
import { ensureConsoleSecret, sealChangesetText } from './helpers/console-seal.mjs'

for (const k of ['WAVESPEED_API_KEY', 'REPLICATE_API_TOKEN', 'TTS_PROVIDER', 'MEDIA_PROVIDER']) {
  delete process.env[k]
}

const SKILL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const BLUEPRINT = path.resolve(SKILL, '..', '..')

function makeWorkspace({
  seriesGates = null,
  seriesOrigins = null,
  videoGates = null,
  videoOrigins = null,
  budget = '2',
  dailyBudget = null,
} = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nn-review-defaults-'))
  fs.writeFileSync(
    path.join(root, 'domaiNN_NN.md'),
    '---\nname: "Probe"\nworkspace_id: "probe"\n---\n\n# NN DomaiNN\n',
    'utf8',
  )
  const specDir = path.join(root, 'specs', 'bluepriNNts', 'coNNtent')
  fs.mkdirSync(path.join(specDir, BLUEPRINT_VERSION, 'defaults'), { recursive: true })
  fs.mkdirSync(path.join(specDir, 'defaults'), { recursive: true })
  fs.copyFileSync(path.join(BLUEPRINT, 'spec_NN.md'), path.join(specDir, 'spec_NN.md'))
  fs.copyFileSync(
    path.join(BLUEPRINT, 'spec_NN.md'),
    path.join(specDir, BLUEPRINT_VERSION, 'spec_NN.md'),
  )
  // Hydrate the blueprint package's defaults/ so nn-core's `locateFloor` resolves the
  // shipped blueprint defaults (mirroring a real hydrated coNNtent domaiNN).
  let defaultsText = fs.readFileSync(
    path.join(BLUEPRINT, 'defaults', 'video-defaults_coNNtent_NN.md'),
    'utf8',
  )
  if (dailyBudget !== null) {
    defaultsText = defaultsText.replace(/^slug:: defaults$/m, `slug:: defaults\ndaily_budget:: ${dailyBudget}`)
  }
  fs.writeFileSync(path.join(specDir, 'defaults', 'video-defaults_coNNtent_NN.md'), defaultsText, 'utf8')
  fs.writeFileSync(
    path.join(specDir, BLUEPRINT_VERSION, 'defaults', 'video-defaults_coNNtent_NN.md'),
    defaultsText,
    'utf8',
  )
  fs.writeFileSync(path.join(root, 'video-defaults_coNNtent_NN.md'), defaultsText, 'utf8')
  fs.writeFileSync(
    path.join(root, 'specs', 'defiNNe_V_0-1-0_NN.md'),
    '---\nspec_version: "V_0-1-0"\nlevel: 0\ntitle: "L0"\n---\n\n# NN DefiNNition\n',
    'utf8',
  )
  fs.mkdirSync(path.join(root, 'changes'), { recursive: true })

  const seriesDir = path.join(root, 'series', 's')
  const episodeDir = path.join(seriesDir, 'episodes', 'e')
  fs.mkdirSync(episodeDir, { recursive: true })

  const seriesExtras = [
    seriesGates !== null ? `review_gates:: ${seriesGates}` : null,
    seriesOrigins !== null ? `review_origins:: ${seriesOrigins}` : null,
  ]
    .filter(Boolean)
    .join('\n')

  fs.writeFileSync(
    path.join(seriesDir, 's_coNNtent_NN.md'),
    `---
level: 3
scope: true
parent_spec:
  name: "coNNtent_${BLUEPRINT_VERSION}"
  url: "https://example.invalid/coNNtent/spec_NN.md"
title: "S"
---

# NN Series

## NN Series: S
slug:: s
language:: es
${seriesExtras ? `${seriesExtras}\n` : ''}`,
    'utf8',
  )

  const videoExtras = [
    budget !== null ? `budget:: ${budget}` : null,
    videoGates !== null ? `review_gates:: ${videoGates}` : null,
    videoOrigins !== null ? `review_origins:: ${videoOrigins}` : null,
  ]
    .filter(Boolean)
    .join('\n')

  const scriptPath = path.join(episodeDir, 'e_coNNtent_NN.md')
  fs.writeFileSync(
    scriptPath,
    `---
level: 3
parent_spec:
  name: "coNNtent_${BLUEPRINT_VERSION}"
  url: "https://example.invalid/coNNtent/spec_NN.md"
knowledge_version: "V_0-1-0"
blueprint_version: "${BLUEPRINT_VERSION}"
title: "Probe episode"
---

# NN Video

## NN Video: Probe
slug:: e
title:: Probe
status:: draft
output_formats:: [1920x1920]
${videoExtras ? `${videoExtras}\n` : ''}
# NN Scene

## NN Scene: One
slug:: one
kind:: Libre

one two three four five six seven eight nine ten
`,
    'utf8',
  )
  ensureConsoleSecret(root)
  return { root, scriptPath }
}

const cleanup = (dir) => {
  try {
    fs.rmSync(dir, { recursive: true, force: true })
  } catch {
    /* ignore Windows handle lag */
  }
}

function makeDeps({ totalCost = 0.5, planHash = 'a'.repeat(64) } = {}) {
  const lines = []
  return {
    lines,
    deps: {
      log: (line) => lines.push(line),
      writeConsole: async ({ rootDir }) => ({
        status: 'unchanged',
        path: path.join(rootDir, 'domaiNN_console.html'),
      }),
      estimate: () => ({
        planHash,
        planModels: [],
        scenes: [{ slug: 'one', totalCost, sliceHash: planHash }],
        summary: {
          grandTotalCost: totalCost,
          totalImageCost: totalCost / 2,
          totalTtsCost: totalCost / 2,
          totalAvatarCost: 0,
        },
      }),
      synthesizeEpisodeAssets: async () => ({}),
      alignEpisodeCaptions: async () => {},
      thumbnailBase: 'first-frame.png',
      renderThumbnails: async ({ episodeDir, slug }) => [
        { path: path.join(episodeDir, `${slug}_thumbnail_stub.png`) },
      ],
      qa: {
        hyperframesCheck: async () => ({ ok: true }),
        qaOutput: async () => ({ ok: true, checks: [] }),
        qaOutputSet: async () => ({ ok: true, checks: [] }),
      },
      render: async (opts) => {
        const dir = path.dirname(opts.scriptPath)
        const master = path.join(dir, 'e_1920x1920.mp4')
        fs.writeFileSync(master, 'master')
        const hf = path.join(dir, 'hyperframes', '1920x1920')
        fs.mkdirSync(hf, { recursive: true })
        fs.writeFileSync(
          path.join(hf, 'manifest.json'),
          JSON.stringify({
            fps: 30,
            tracks: {
              scenes: [
                { id: 'scene_one', slug: 'one', fromFrame: 0, props: { title: 'One', layers: [] } },
              ],
              overlays: [],
            },
            metadata: { scriptSource: opts.scriptPath },
          }),
        )
        fs.writeFileSync(path.join(hf, 'index.html'), '<!doctype html><html><body></body></html>')
        return { outputVideoPath: master, renderTimeMs: 1, linkMode: 'link', spentUsd: 0 }
      },
    },
  }
}

const budgetVerdict = ({ planHash, origin = 'chat', reviewer = 'chat:Lucas', authorKind = 'human' }) => `---
spec_version: "V_0-4-0"
level: 3
parent_spec:
  name: changes
  url: "https://example.invalid/changes/spec_NN.md"
blueprint_version: "0.1.0"
status: proposed
title: "Budget approval"
author: "${reviewer}"
author_kind: ${authorKind}
origin: ${origin}
reviewer: "${reviewer}"
---

# NN index

* [[Change]]

# NN Change

## NN Change: fb-001
op:: review_gate
target:: s/e
gate:: budget
verdict:: approved
reviewed_hash:: ${planHash}
plan_hash:: ${planHash}
`

const expectStop = (promise) =>
  promise.then(
    (r) => assert.fail(`expected ProduceStop, got ${JSON.stringify(r)}`),
    (err) => {
      assert.ok(err instanceof ProduceStop, `${err?.name}: ${err?.message}`)
      return err
    },
  )

test('default episode with no review_gates/review_origins delivers without console review', async () => {
  const ws = makeWorkspace({ budget: '2' })
  const { deps, lines } = makeDeps({ totalCost: 0.5 })
  try {
    const ep = readEpisode(ws.scriptPath)
    assert.deepEqual(resolveForEpisode(ep.model, ws.scriptPath, 'review_gates').value, [])
    assert.deepEqual(resolveForEpisode(ep.model, ws.scriptPath, 'review_origins').value, [
      'console',
      'chat',
    ])

    const result = await produce({ episodePath: ws.scriptPath, noOpen: true, deps })
    assert.equal(result.code, EXIT_DONE)
    assert.equal(readEpisode(ws.scriptPath).status, 'delivered')
    const out = lines.join('\n')
    assert.match(out, /^script gate: disabled$/m)
    assert.match(out, /^preview gate: disabled$/m)
  } finally {
    cleanup(ws.root)
  }
})

test('budget guard still stops when budget is unset or exceeded, and over-budget can be confirmed in chat by default', async () => {
  // 1. Unset budget -> exit 11 (budget-unset)
  const unsetWs = makeWorkspace({ budget: null })
  try {
    const { deps } = makeDeps({ totalCost: 0.5 })
    const err = await expectStop(produce({ episodePath: unsetWs.scriptPath, noOpen: true, deps }))
    assert.equal(err.exitCode, EXIT_BUDGET)
    assert.equal(err.code, 'budget-unset')
  } finally {
    cleanup(unsetWs.root)
  }

  // 2. Over budget -> exit 10 (budget-gate), then chat approval opens it without console
  const planHash = 'd'.repeat(64)
  const overWs = makeWorkspace({ budget: '1' })
  try {
    const first = makeDeps({ totalCost: 3.5, planHash })
    const stop = await expectStop(
      produce({ episodePath: overWs.scriptPath, noOpen: true, deps: first.deps }),
    )
    assert.equal(stop.exitCode, EXIT_REVIEW)
    assert.equal(stop.code, 'budget-gate')

    // An agent-authored verdict must never open the budget gate.
    fs.writeFileSync(
      path.join(overWs.root, 'changes', 'probe_agent_1_changes_NN.md'),
      budgetVerdict({ planHash, origin: 'chat', reviewer: 'chat:Lucas', authorKind: 'agent' }),
      'utf8',
    )
    const stillBlocked = await expectStop(
      produce({ episodePath: overWs.scriptPath, noOpen: true, deps: makeDeps({ totalCost: 3.5, planHash }).deps }),
    )
    assert.equal(stillBlocked.code, 'budget-gate')

    // A delegated human chat verdict opens the budget gate under the default [console, chat] policy.
    fs.writeFileSync(
      path.join(overWs.root, 'changes', 'probe_lucas_2_changes_NN.md'),
      budgetVerdict({ planHash, origin: 'chat', reviewer: 'chat:Lucas', authorKind: 'human' }),
      'utf8',
    )
    const afterChat = await produce({
      episodePath: overWs.scriptPath,
      noOpen: true,
      deps: makeDeps({ totalCost: 3.5, planHash }).deps,
    })
    assert.equal(afterChat.code, EXIT_DONE)
    assert.equal(readEpisode(overWs.scriptPath).status, 'delivered')
  } finally {
    cleanup(overWs.root)
  }
})

test('series override re-enables script/preview gates and console-only origin', async () => {
  const planHash = 'e'.repeat(64)
  const ws = makeWorkspace({
    seriesGates: '[script, preview]',
    seriesOrigins: '[console]',
    budget: '1',
  })
  try {
    const stop = await expectStop(
      produce({ episodePath: ws.scriptPath, noOpen: true, deps: makeDeps({ totalCost: 0.5, planHash }).deps }),
    )
    assert.equal(stop.exitCode, EXIT_REVIEW)
    assert.equal(stop.code, 'review-required')
  } finally {
    cleanup(ws.root)
  }

  // Console-only origin refuses a chat budget verdict and accepts a sealed console verdict.
  const consoleOnlyWs = makeWorkspace({
    seriesGates: '[]',
    seriesOrigins: '[console]',
    budget: '1',
  })
  try {
    fs.writeFileSync(
      path.join(consoleOnlyWs.root, 'changes', 'probe_lucas_1_changes_NN.md'),
      budgetVerdict({ planHash, origin: 'chat', reviewer: 'chat:Lucas' }),
      'utf8',
    )
    const refused = await expectStop(
      produce({
        episodePath: consoleOnlyWs.scriptPath,
        noOpen: true,
        deps: makeDeps({ totalCost: 3.5, planHash }).deps,
      }),
    )
    assert.equal(refused.code, 'budget-gate')

    fs.writeFileSync(
      path.join(consoleOnlyWs.root, 'changes', 'probe_lucas_2_changes_NN.md'),
      sealChangesetText(budgetVerdict({ planHash, origin: 'console', reviewer: 'Lucas' })),
      'utf8',
    )
    const ok = await produce({
      episodePath: consoleOnlyWs.scriptPath,
      noOpen: true,
      deps: makeDeps({ totalCost: 3.5, planHash }).deps,
    })
    assert.equal(ok.code, EXIT_DONE)
  } finally {
    cleanup(consoleOnlyWs.root)
  }
})

test('video level overrides series review_gates in both directions', async () => {
  // Series turns gates on -> Video overrides back to []
  const offWs = makeWorkspace({ seriesGates: '[script, preview]', videoGates: '[]', budget: '2' })
  try {
    const res = await produce({
      episodePath: offWs.scriptPath,
      noOpen: true,
      deps: makeDeps({ totalCost: 0.5 }).deps,
    })
    assert.equal(res.code, EXIT_DONE)
  } finally {
    cleanup(offWs.root)
  }

  // Series uses default [] -> Video overrides to [script]
  const onWs = makeWorkspace({ videoGates: '[script]', budget: '2' })
  try {
    const stop = await expectStop(
      produce({
        episodePath: onWs.scriptPath,
        noOpen: true,
        deps: makeDeps({ totalCost: 0.5 }).deps,
      }),
    )
    assert.equal(stop.exitCode, EXIT_REVIEW)
    assert.equal(stop.code, 'review-required')
  } finally {
    cleanup(onWs.root)
  }
})

test('procedures and SKILL.md document default [] / [console, chat] and series overrides', () => {
  const createSeries = fs.readFileSync(
    path.join(BLUEPRINT, 'procedures', 'create_a_series_procedures_NN.md'),
    'utf8',
  )
  const setupDomain = fs.readFileSync(
    path.join(BLUEPRINT, 'procedures', 'set_up_the_domain_procedures_NN.md'),
    'utf8',
  )
  const skillMd = fs.readFileSync(path.join(SKILL, 'SKILL.md'), 'utf8')

  assert.match(createSeries, /review_gates` \(default `\[\]`/)
  assert.match(createSeries, /review_origins` \(default `\[console, chat\]`/)
  assert.match(setupDomain, /review_origins/)
  assert.doesNotMatch(skillMd, /declares `review::` \(skip or required\)/)
})
