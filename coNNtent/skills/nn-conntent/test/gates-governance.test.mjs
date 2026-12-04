import { BLUEPRINT_VERSION } from './helpers/blueprint-version.mjs'

/**
 * nn-conntent/test/gates-governance.test.mjs
 *
 * Round-2 governance of the human gates (CNT-5):
 * - HD-37: verdict order is the apply time `apply_change` records (frontmatter `applied_at`),
 *   never a per-change `applied_at` and never the filename; a changeset whose filename stamp
 *   is later than its own apply time carries an invented timestamp and never counts.
 * - HD-6: intake applies only the pending human console changesets of THIS episode; the
 *   others are listed with path and author and left untouched.
 * - HD-3 / HD-4: every gate state is read before the animatic; the animatic renders only
 *   when an open scene's subject changed since the last animatic; the dry run prints the
 *   script, budget and preview gates.
 * - HD-24: every review stop carries the console deep link (view, episode, gate).
 * - HD-27: stage warnings print once per run, on stdout, with a code.
 */

import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

import { EXIT_DONE, EXIT_REVIEW, ProduceStop, produce } from '../scripts/lib/pipeline.mjs'
import { evaluateGate, readAppliedVerdicts } from '../scripts/lib/gates.mjs'
import { applyPendingHumanChangesets } from '../scripts/lib/changes.mjs'
import { readEpisode } from '../scripts/lib/episode.mjs'
import { sealChangesetText, writeSealedChangeset } from './helpers/console-seal.mjs'

for (const k of ['WAVESPEED_API_KEY', 'REPLICATE_API_TOKEN', 'TTS_PROVIDER', 'MEDIA_PROVIDER']) delete process.env[k]

const SKILL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const BLUEPRINT = path.resolve(SKILL, '..', '..')

const H1 = 'a'.repeat(64)
const H2 = 'b'.repeat(64)
const PLAN = 'c'.repeat(64)

const episodeDoc = ({ review = '[preview]', budget = '1.5' } = {}) => `---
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
budget:: ${budget}
review_gates:: ${review}
output_formats:: [1920x1920]

# NN Scene

## NN Scene: One
slug:: one
kind:: Libre

one two three four five six seven eight nine ten
`

function workspace(doc = episodeDoc()) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nn-governance-'))
  fs.writeFileSync(path.join(root, 'domaiNN_NN.md'), '---\nname: "Probe"\nworkspace_id: "probe"\n---\n\n# NN DomaiNN\n', 'utf8')
  const specDir = path.join(root, 'specs', 'bluepriNNts', 'coNNtent')
  fs.mkdirSync(path.join(specDir, BLUEPRINT_VERSION), { recursive: true })
  fs.copyFileSync(path.join(BLUEPRINT, 'spec_NN.md'), path.join(specDir, 'spec_NN.md'))
  fs.copyFileSync(path.join(BLUEPRINT, 'spec_NN.md'), path.join(specDir, BLUEPRINT_VERSION, 'spec_NN.md'))
  fs.copyFileSync(path.join(BLUEPRINT, 'defaults', 'video-defaults_coNNtent_NN.md'), path.join(root, 'video-defaults_coNNtent_NN.md'))
  fs.writeFileSync(
    path.join(root, 'specs', 'defiNNe_V_0-1-0_NN.md'),
    '---\nspec_version: "V_0-1-0"\nlevel: 0\ntitle: "L0"\n---\n\n# NN DefiNNition\n',
    'utf8',
  )
  fs.mkdirSync(path.join(root, 'changes'), { recursive: true })
  const seriesDir = path.join(root, 'series', 's')
  const episode = path.join(seriesDir, 'episodes', 'e')
  fs.mkdirSync(episode, { recursive: true })
  fs.writeFileSync(
    path.join(seriesDir, 's_coNNtent_NN.md'),
    '---\nlevel: 3\nscope: true\nparent_spec:\n  name: "coNNtent_V_0-15-1"\n  url: "https://example.invalid/coNNtent/spec_NN.md"\ntitle: "S"\n---\n\n# NN Series\n\n## NN Series: S\nslug:: s\nlanguage:: es\n',
    'utf8',
  )
  const scriptPath = path.join(episode, 'e_coNNtent_NN.md')
  fs.writeFileSync(scriptPath, doc, 'utf8')
  return { root, episode, scriptPath }
}

const done = (dir) => fs.rmSync(dir, { recursive: true, force: true })

/** One changeset file; `applied` writes the record `apply_change` leaves behind. */
function changeset({ status = 'applied', appliedAt = null, author = 'Ana', origin = 'console', authorKind = 'human', changes }) {
  return `---
spec_version: "V_0-4-0"
level: 3
parent_spec:
  name: changes
  url: "https://example.invalid/changes/spec_NN.md"
blueprint_version: "0.1.0"
status: ${status}
title: "Probe"
author: "${author}"
author_kind: ${authorKind}
origin: ${origin}
reviewer: ${author}${appliedAt ? `\napplied_at: ${appliedAt}` : ''}
---

# NN index

* [[Change]]

# NN Change

${changes}`
}

const verdictChange = ({ id = 'c-01', target = 's/e@one', gate = 'script', hash = H1, plan = null, extra = '' }) =>
  `## NN Change: ${id}
op:: review_gate
target:: ${target}
gate:: ${gate}
verdict:: approved
reviewed_hash:: ${hash}${plan ? `\nplan_hash:: ${plan}` : ''}${extra}
`

const write = (root, name, text) => writeSealedChangeset(root, path.join(root, 'changes', name), text)

const scriptState = (root, currentHash) =>
  evaluateGate({ gate: 'script', scene: 'one', currentHash, verdicts: readAppliedVerdicts(root, 's/e') })

/* ── HD-37: verdict order ───────────────────────────────────────────────────── */

test('HD-37: the frontmatter apply time orders verdicts; a per-change applied_at is ignored', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nn-hd37-'))
  fs.mkdirSync(path.join(root, 'changes'))
  try {
    // Applied first, but carries a per-change applied_at far in the future (apply_change
    // deletes per-change applied_at, so this one was written by hand).
    write(root, 'ws_ana_20261202T191000Z_changes_NN.md', changeset({
      appliedAt: '2026-12-02T19:10:30.000Z',
      changes: verdictChange({ hash: H2, extra: '\napplied_at:: 2099-01-01T00:00:00.000Z' }),
    }))
    write(root, 'ws_ana_20261202T192000Z_changes_NN.md', changeset({
      appliedAt: '2026-12-02T19:20:30.000Z',
      changes: verdictChange({ hash: H1 }),
    }))
    const state = scriptState(root, H1)
    assert.equal(state.state, 'approved', `the later apply wins: ${JSON.stringify(state.cause)}`)
    assert.equal(state.reviewedHash, H1)
  } finally {
    done(root)
  }
})

test('HD-37: a filename stamp later than its own apply time is invented and never counts', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nn-hd37-'))
  fs.mkdirSync(path.join(root, 'changes'))
  try {
    write(root, 'ws_ana_20261202T190000Z_changes_NN.md', changeset({
      appliedAt: '2026-12-02T19:01:00.000Z',
      changes: verdictChange({ hash: H1 }),
    }))
    // Applied at 19:30 but named 20:00: the name was made up (the forged verdicts of HD-1).
    write(root, 'ws_ana_20261202T200000Z_changes_NN.md', changeset({
      appliedAt: '2026-12-02T19:30:00.000Z',
      changes: verdictChange({ hash: H2 }),
    }))
    const verdicts = readAppliedVerdicts(root, 's/e')
    const forged = verdicts.find((v) => v.changeset.endsWith('T200000Z_changes_NN.md'))
    assert.equal(forged.timeAnomaly, 'filename-after-apply')
    const state = scriptState(root, H1)
    assert.equal(state.state, 'approved', 'the forged later verdict is ignored')
    assert.ok(state.ignored.some((v) => v.reason === 'filename-after-apply'))
  } finally {
    done(root)
  }
})

test('HD-37: a filename stamp far before the apply time still counts and is flagged', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nn-hd37-'))
  fs.mkdirSync(path.join(root, 'changes'))
  try {
    write(root, 'ws_ana_20261202T150000Z_changes_NN.md', changeset({
      appliedAt: '2026-12-02T16:20:00.000Z',
      changes: verdictChange({ hash: H1 }),
    }))
    const [verdict] = readAppliedVerdicts(root, 's/e')
    assert.equal(verdict.timeAnomaly, 'filename-skew')
    assert.equal(scriptState(root, H1).state, 'approved')
  } finally {
    done(root)
  }
})

/* ── HD-6: intake scope ─────────────────────────────────────────────────────── */

test('HD-6: intake applies only this episode and leaves a foreign pending changeset untouched', async () => {
  const ws = workspace(episodeDoc({ review: '[]' }))
  const foreignName = 'ws_bea_20261202T210740Z_changes_NN.md'
  try {
    write(ws.root, 'ws_ana_20261202T100000Z_changes_NN.md', changeset({
      status: 'proposed',
      changes: '## NN Change: c-01\nop:: update_field\ntarget:: s/e@e&title\nto:: Mine\nevidence:: decision\n',
    }))
    const foreign = sealChangesetText(changeset({
      status: 'proposed',
      author: 'Bea',
      changes: '## NN Change: c-01\nop:: update_field\ntarget:: other/x@x&title\nto:: Theirs\nevidence:: decision\n',
    }))
    write(ws.root, foreignName, foreign)

    const outcomes = await applyPendingHumanChangesets(ws.root, { modelId: 's/e' })
    const mine = outcomes.find((o) => o.changeset.includes('T100000Z'))
    const theirs = outcomes.find((o) => o.changeset === foreignName)
    assert.equal(mine.success, true)
    assert.equal(theirs.foreign, true)
    assert.equal(theirs.author, 'Bea')
    assert.equal(fs.readFileSync(path.join(ws.root, 'changes', foreignName), 'utf8'), foreign, 'byte-identical')
    assert.equal(readEpisode(ws.scriptPath).fields.title, 'Mine')
  } finally {
    done(ws.root)
  }
})

test('HD-6: produce lists a foreign pending changeset with path and author and never reports it rejected', async () => {
  const ws = workspace(episodeDoc({ review: '[]' }))
  const lines = []
  try {
    write(ws.root, 'ws_bea_20261202T210740Z_changes_NN.md', changeset({
      status: 'proposed',
      author: 'Bea',
      changes: '## NN Change: c-01\nop:: update_field\ntarget:: other/x@missing&title\nto:: Theirs\n',
    }))
    const result = await produce({
      episodePath: ws.scriptPath,
      dryRun: true,
      noOpen: true,
      deps: { log: (line) => lines.push(line), writeConsole: async () => ({ status: 'unchanged', path: 'console' }) },
    })
    assert.equal(result.code, EXIT_DONE)
    const text = lines.join('\n')
    assert.match(text, /intake: foreign pending changes\/ws_bea_20261202T210740Z_changes_NN\.md \(author Bea/)
    assert.doesNotMatch(text, /rejected/)
  } finally {
    done(ws.root)
  }
})

/* ── HD-3 / HD-4 / HD-24: gates before the animatic ─────────────────────────── */

const stubs = (state) => ({
  thumbnailBase: 'first-frame.png',
  renderThumbnails: async ({ episodeDir, slug }) => [{ path: path.join(episodeDir, `${slug}_thumbnail_stub.png`) }],
  writeConsole: async ({ rootDir }) => ({ status: 'unchanged', path: path.join(rootDir, 'domaiNN_console.html') }),
  qa: {
    hyperframesCheck: async () => ({ ok: true }),
    qaOutput: async () => ({ ok: true, checks: [] }),
    qaOutputSet: async () => ({ ok: true, checks: [] }),
  },
  synthesizeEpisodeAssets: async () => {
    state.synth++
    state.events.push('synth')
    return {}
  },
  alignEpisodeCaptions: async () => {},
  renderAnimatic: async ({ scriptPath }) => {
    state.animatic++
    state.events.push('animatic')
    const out = path.join(path.dirname(scriptPath), 'e_animatic_640x640.mp4')
    fs.writeFileSync(out, `animatic-${state.animatic}`)
    return { outputVideoPath: out }
  },
  render: async (opts) => {
    state.render++
    const dir = path.dirname(opts.scriptPath)
    const master = path.join(dir, 'e_1920x1920.mp4')
    fs.writeFileSync(master, 'master')
    const hf = path.join(dir, 'hyperframes', '1920x1920')
    fs.mkdirSync(hf, { recursive: true })
    fs.writeFileSync(path.join(hf, 'manifest.json'), JSON.stringify({
      fps: 30,
      tracks: { scenes: [{ id: 'scene_one', slug: 'one', fromFrame: 0, props: { title: 'One', layers: [] } }], overlays: [] },
      metadata: { scriptSource: opts.scriptPath },
    }))
    fs.writeFileSync(path.join(hf, 'index.html'), '<!doctype html><html><body></body></html>')
    return { outputVideoPath: master, renderTimeMs: 1, linkMode: 'link', spentUsd: 0 }
  },
  previewSubjects: () => [{ scene: 'one', hash: state.hash, planHash: PLAN, subject: {} }],
  log: (line) => {
    state.lines.push(line)
    if (/^(script|budget|preview) gate:/.test(line)) state.events.push(line.split(':')[0])
  },
})

const freshState = (hash = H1) => ({ hash, synth: 0, animatic: 0, render: 0, events: [], lines: [] })

const stopOf = (promise) =>
  promise.then(
    (r) => assert.fail(`expected a stop, got ${JSON.stringify(r)}`),
    (err) => {
      assert.ok(err instanceof ProduceStop, `${err?.name}: ${err?.message}`)
      return err
    },
  )

test('HD-3: the gate states are read before the animatic, and an unchanged open scene reuses it', async () => {
  const ws = workspace()
  const state = freshState(H1)
  try {
    const first = await stopOf(produce({ episodePath: ws.scriptPath, noOpen: true, deps: stubs(state) }))
    assert.equal(first.exitCode, EXIT_REVIEW)
    assert.equal(first.code, 'preview-required')
    assert.equal(state.animatic, 1, 'the first open run renders the animatic')
    assert.ok(state.events.indexOf('preview gate') < state.events.indexOf('animatic'), state.events.join(','))

    const second = await stopOf(produce({ episodePath: ws.scriptPath, noOpen: true, deps: stubs(state) }))
    assert.equal(second.exitCode, EXIT_REVIEW)
    assert.equal(state.animatic, 1, 'same subject hash: the cached animatic is reused')
    assert.equal(state.synth, 1, 'a blocked run with a cached animatic spends nothing')
    assert.match(state.lines.join('\n'), /animatic: reusing .*e_animatic_640x640\.mp4/)

    state.hash = H2
    await stopOf(produce({ episodePath: ws.scriptPath, noOpen: true, deps: stubs(state) }))
    assert.equal(state.animatic, 2, 'the open scene changed: a new animatic')
  } finally {
    done(ws.root)
  }
})

test('HD-3: an approved preview gate renders no animatic and reaches the render', async () => {
  const ws = workspace()
  const state = freshState(H1)
  try {
    write(ws.root, 'ws_ana_1_changes_NN.md', changeset({ changes: verdictChange({ gate: 'preview', hash: H1, plan: PLAN }) }))
    const result = await produce({ episodePath: ws.scriptPath, noOpen: true, deps: stubs(state) })
    assert.equal(result.code, EXIT_DONE)
    assert.equal(state.animatic, 0)
    assert.equal(state.render, 1)
  } finally {
    done(ws.root)
  }
})

test('HD-4: the dry run prints the script, budget and preview gates and exits 10 when one is open', async () => {
  const ws = workspace(episodeDoc({ review: '[script, preview]' }))
  const state = freshState(H1)
  try {
    const result = await produce({ episodePath: ws.scriptPath, dryRun: true, noOpen: true, deps: stubs(state) })
    assert.equal(result.code, EXIT_REVIEW)
    const text = state.lines.join('\n')
    assert.match(text, /^script gate: open/m)
    assert.match(text, /^budget gate: /m)
    assert.match(text, /^preview gate: open/m)
    assert.equal(state.animatic + state.synth + state.render, 0)
  } finally {
    done(ws.root)
  }
})

test('HD-24: every review stop carries the console deep link with view, episode and gate', async () => {
  const ws = workspace()
  const state = freshState(H1)
  try {
    const err = await stopOf(produce({ episodePath: ws.scriptPath, noOpen: true, deps: stubs(state) }))
    assert.match(err.message, /file:\/\/\/.*domaiNN_console\.html#conntent&episode=s\/e&gate=preview/)
    // The approval buttons live in the editable Pipeline view (`conntent`), never in the
    // read-only Delivery view.
    assert.doesNotMatch(err.message, /#conntent-delivery/)
  } finally {
    done(ws.root)
  }
})

/* ── HD-27: warnings ────────────────────────────────────────────────────────── */

test('HD-27: a stage warning prints once per run on stdout with a code', async () => {
  const ws = workspace(episodeDoc({ review: '[]' }))
  const state = freshState(H1)
  const deps = stubs(state)
  const original = console.warn
  const stderr = []
  console.warn = (...args) => stderr.push(args.join(' '))
  const restored = console.warn
  try {
    deps.synthesizeEpisodeAssets = async () => {
      console.warn('[scene-compiler] WARNING: unpriced model foo')
      console.warn('[scene-compiler] WARNING: unpriced model foo')
      console.warn('MODEL_WITHOUT_RECORD: e_coNNtent_NN.md has no record')
      return {}
    }
    const result = await produce({ episodePath: ws.scriptPath, noOpen: true, deps })
    assert.equal(result.code, EXIT_DONE)
    const warnings = state.lines.filter((line) => line.startsWith('warning['))
    assert.deepEqual(warnings, [
      'warning[SCENE_COMPILER] [scene-compiler] WARNING: unpriced model foo',
      'warning[MODEL_WITHOUT_RECORD] MODEL_WITHOUT_RECORD: e_coNNtent_NN.md has no record',
    ])
    assert.deepEqual(stderr, [], 'nothing reaches stderr')
    assert.equal(console.warn, restored, 'console.warn is restored after the run')
  } finally {
    console.warn = original
    done(ws.root)
  }
})

/* ── HD-5 integration (CNT-8): a waivable QA result stops for a human ───────── */

const inconclusiveQa = (seen) => async (input) => {
  seen.push(input.qaWaivers)
  const waived = (input.qaWaivers || []).includes('S1')
  const check = {
    id: 'overlay-inconclusive',
    status: waived ? 'waived' : 'inconclusive',
    format: '1920x1920',
    found: 'weak edge evidence',
    framePath: 'D:/frames/1920x1920_title_2s.png',
    waiver: { gate: 'qa', subject: 'S1' },
  }
  return { ok: waived, checks: [check], inconclusive: waived ? [] : [check], waivable: !waived }
}

test('HD-5: an unwaived inconclusive QA check stops for review with its frame and link, never failed_qa', async () => {
  const ws = workspace(episodeDoc({ review: '[]' }))
  const state = freshState(H1)
  const seen = []
  const deps = stubs(state)
  deps.qa = { ...deps.qa, qaOutput: inconclusiveQa(seen) }
  try {
    const err = await stopOf(produce({ episodePath: ws.scriptPath, noOpen: true, deps }))
    assert.equal(err.exitCode, EXIT_REVIEW)
    assert.equal(err.code, 'qa-review')
    assert.match(err.message, /D:\/frames\/1920x1920_title_2s\.png/)
    assert.match(err.message, /#conntent&episode=s\/e&gate=qa/)
    assert.notEqual(readEpisode(ws.scriptPath).status, 'failed_qa')
    assert.deepEqual(seen, [[]])
  } finally {
    done(ws.root)
  }
})

test('HD-5: an approved human qa waiver reaches qaOutput as qaWaivers and the run delivers', async () => {
  const ws = workspace(episodeDoc({ review: '[]' }))
  const state = freshState(H1)
  const seen = []
  const deps = stubs(state)
  deps.qa = { ...deps.qa, qaOutput: inconclusiveQa(seen) }
  try {
    write(ws.root, 'ws_ana_1_changes_NN.md', changeset({ changes: verdictChange({ target: 's/e', gate: 'qa', hash: 'S1' }) }))
    const result = await produce({ episodePath: ws.scriptPath, noOpen: true, deps })
    assert.equal(result.code, EXIT_DONE)
    assert.deepEqual(seen, [['S1']])
  } finally {
    done(ws.root)
  }
})

test('HD-27: console export warnings (MODEL_WITHOUT_RECORD) take the same once-per-run stdout channel', async () => {
  const ws = workspace(episodeDoc({ review: '[]' }))
  const state = freshState(H1)
  const deps = stubs(state)
  deps.writeConsole = async ({ rootDir, warn }) => {
    assert.equal(typeof warn, 'function', 'produce hands the writer its warning channel')
    warn('MODEL_WITHOUT_RECORD: model "s" is named by no applied change')
    warn('MODEL_WITHOUT_RECORD: model "s" is named by no applied change')
    return { status: 'unchanged', path: path.join(rootDir, 'domaiNN_console.html') }
  }
  try {
    const result = await produce({ episodePath: ws.scriptPath, dryRun: true, noOpen: true, deps })
    assert.equal(result.code, EXIT_DONE)
    assert.deepEqual(state.lines.filter((line) => line.startsWith('warning[')), [
      'warning[MODEL_WITHOUT_RECORD] [export-console] MODEL_WITHOUT_RECORD: model "s" is named by no applied change',
    ])
  } finally {
    done(ws.root)
  }
})

test('Blocker 1 + Important #4/#5: numeric appliedAt order, invalid/missing applied_at rejection, case-insensitive model matching, and revocable qa waivers', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nn-blk1-'))
  fs.mkdirSync(path.join(root, 'changes'))
  try {
    // Mixed ISO format: '...30Z' (before) vs '...30.500Z' (after); lexicographically 'Z' > '.' would invert!
    write(root, 'ws_ana_20261202T191000Z_changes_NN.md', changeset({
      appliedAt: '2026-12-02T19:10:30Z',
      changes: verdictChange({ target: 'S/E@one', hash: H2 }),
    }))
    write(root, 'ws_ana_20261202T191000Z_b_changes_NN.md', changeset({
      appliedAt: '2026-12-02T19:10:30.500Z',
      changes: verdictChange({ target: 'S/E@one', hash: H1 }),
    }))
    // Timestamped changeset missing applied_at must be flagged and ignored.
    write(root, 'ws_ana_20261202T192000Z_changes_NN.md', changeset({
      appliedAt: null,
      changes: verdictChange({ target: 'S/E@one', hash: H2 }),
    }))
    const verdicts = readAppliedVerdicts(root, 's/e')
    assert.equal(verdicts.length, 3, 'case-insensitive model matching finds all S/E verdicts')
    const missing = verdicts.find((v) => v.changeset.endsWith('T192000Z_changes_NN.md'))
    assert.equal(missing.timeAnomaly, 'missing-applied-at')
    const state = evaluateGate({ gate: 'script', scene: 'one', currentHash: H1, verdicts })
    assert.equal(state.state, 'approved')
    assert.equal(state.reviewedHash, H1)
    assert.ok(state.ignored.some((v) => v.reason === 'missing-applied-at'))
  } finally {
    done(root)
  }

  // Revocable QA waiver: qa approved followed by qa needs-change revokes the waiver.
  const ws = workspace(episodeDoc({ review: '[]' }))
  const state = freshState(H1)
  const seen = []
  const deps = stubs(state)
  deps.qa = { ...deps.qa, qaOutput: inconclusiveQa(seen) }
  try {
    write(ws.root, 'ws_ana_20261202T100000Z_changes_NN.md', changeset({
      appliedAt: '2026-12-02T10:00:10.000Z',
      changes: verdictChange({ target: 's/e', gate: 'qa', hash: 'S1' }),
    }))
    write(ws.root, 'ws_ana_20261202T110000Z_changes_NN.md', changeset({
      appliedAt: '2026-12-02T11:00:10.000Z',
      changes: `## NN Change: c-02\nop:: review_gate\ntarget:: s/e\ngate:: qa\nverdict:: needs-change\nreviewed_hash:: S1\n`,
    }))
    const err = await stopOf(produce({ episodePath: ws.scriptPath, noOpen: true, deps }))
    assert.equal(err.code, 'qa-review', 'revoked QA waiver must stop for review again')
    assert.deepEqual(seen, [[]])
  } finally {
    done(ws.root)
  }
})

test('Important #6: reusableAnimatic invalidates when a scene is deleted or local asset bytes change', async () => {
  const twoScenes = episodeDoc({ review: '[preview]' }) + `\n## NN Scene: Two\nslug:: two\nkind:: Libre\n\nsecond scene narration\n\n### NN Layer: Still\ntype:: media\nasset:: assets/still.png\n`
  const ws = workspace(twoScenes)
  const assetDir = path.join(path.dirname(ws.scriptPath), 'assets')
  fs.mkdirSync(assetDir, { recursive: true })
  const assetPath = path.join(assetDir, 'still.png')
  fs.writeFileSync(assetPath, 'png-v1')
  const state = freshState(H1)
  const sceneHashes = { one: H1, two: H1 }
  const customDeps = () => ({
    ...stubs(state),
    previewSubjects: () => Object.entries(sceneHashes).map(([scene, hash]) => ({ scene, hash, planHash: PLAN, subject: {} })),
  })
  try {
    await stopOf(produce({ episodePath: ws.scriptPath, noOpen: true, deps: customDeps() }))
    assert.equal(state.animatic, 1)

    // Unchanged run reuses animatic.
    await stopOf(produce({ episodePath: ws.scriptPath, noOpen: true, deps: customDeps() }))
    assert.equal(state.animatic, 1)

    // In-place local asset edit invalidates animatic even when scene previewSubjects hash is unchanged.
    fs.writeFileSync(assetPath, 'png-v2')
    await stopOf(produce({ episodePath: ws.scriptPath, noOpen: true, deps: customDeps() }))
    assert.equal(state.animatic, 2, 'editing local asset file invalidates cached animatic')

    // Deleting a scene invalidates animatic.
    delete sceneHashes.two
    fs.writeFileSync(ws.scriptPath, episodeDoc({ review: '[preview]' }), 'utf8')
    await stopOf(produce({ episodePath: ws.scriptPath, noOpen: true, deps: customDeps() }))
    assert.equal(state.animatic, 3, 'deleting a scene invalidates cached animatic')
  } finally {
    done(ws.root)
  }
})
