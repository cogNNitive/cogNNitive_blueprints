/**
 * test/console-import-preview-gate.test.mjs
 *
 * HD-2 end to end: the console a real `produce` regenerates publishes the preview hash and
 * plan slice of each scene; a person's approval saved in that console and imported with
 * `nn-mcp.import_console` is the verdict the next `produce` reads, so the preview gate
 * passes on unchanged content and the run goes on to the render.
 *
 * Real pieces: the shared console writer, the coNNtent view data module, nn-mcp
 * `import_console` + `apply_change`, and the produce gate code. Stubbed: synthesis, the
 * animatic, the render, QA and thumbnails (no provider call, no spend, no HyperFrames).
 */

import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { openSession } from './helpers/nn-mcp-session.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const BLUEPRINT = path.resolve(HERE, '..', '..', '..')
const SKILL = path.join(BLUEPRINT, 'skills', 'nn-conntent')
const SERVER = path.join(os.homedir(), '.agents', 'mcp', 'nn-mcp.bundle.js')

const { EXIT_DONE, EXIT_REVIEW, produce } = await import(
  new URL(`file:///${path.join(SKILL, 'scripts', 'lib', 'pipeline.mjs').replace(/\\/g, '/')}`).href
)
const { BLUEPRINT_VERSION } = await import(
  new URL(`file:///${path.join(SKILL, 'test', 'helpers', 'blueprint-version.mjs').replace(/\\/g, '/')}`).href
)

for (const k of ['WAVESPEED_API_KEY', 'REPLICATE_API_TOKEN', 'TTS_PROVIDER', 'MEDIA_PROVIDER']) delete process.env[k]
process.env.INNFO_CONSOLE_NO_OPEN = '1'

function workspace() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nn-console-import-'))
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
  fs.mkdirSync(path.join(root, 'changes'))
  const episode = path.join(root, 'series', 's', 'episodes', 'e')
  fs.mkdirSync(episode, { recursive: true })
  fs.writeFileSync(
    path.join(root, 'series', 's', 's_coNNtent_NN.md'),
    '---\nlevel: 3\nscope: true\nparent_spec:\n  name: "coNNtent_V_0-15-1"\n  url: "https://example.invalid/coNNtent/spec_NN.md"\ntitle: "S"\n---\n\n# NN Series\n\n## NN Series: S\nslug:: s\nlanguage:: es\n',
    'utf8',
  )
  const scriptPath = path.join(episode, 'e_coNNtent_NN.md')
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
budget:: 1.5
review_gates:: [preview]
output_formats:: [1920x1920]

# NN Scene

## NN Scene: One
slug:: one
kind:: Libre

one two three four five six seven eight nine ten
`,
    'utf8',
  )
  return { root, episode, scriptPath }
}

/** Every engine stage that would call a provider or a renderer, stubbed. */
function stageStubs(state) {
  return {
    log: (line) => state.lines.push(line),
    synthesizeEpisodeAssets: async () => ({}),
    alignEpisodeCaptions: async () => {},
    renderAnimatic: async ({ scriptPath }) => {
      state.animatic++
      const out = path.join(path.dirname(scriptPath), 'e_animatic_640x640.mp4')
      fs.writeFileSync(out, 'animatic')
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
    thumbnailBase: 'first-frame.png',
    renderThumbnails: async ({ episodeDir, slug }) => [{ path: path.join(episodeDir, `${slug}_thumbnail_stub.png`) }],
    qa: {
      hyperframesCheck: async () => ({ ok: true }),
      qaOutput: async () => ({ ok: true, checks: [] }),
      qaOutputSet: async () => ({ ok: true, checks: [] }),
    },
  }
}

const SLOT = (id) => new RegExp(`(<script type="application/json" id="${id}">)([\\s\\S]*?)(</script>)`)

test('HD-2: a console preview approval imported with import_console passes the next produce', { skip: !fs.existsSync(SERVER) && 'nn-mcp is not installed' }, async () => {
  const ws = workspace()
  const state = { lines: [], animatic: 0, render: 0 }
  let session = null
  try {
    // 1. A real produce stops at the preview gate and regenerates the console.
    await assert.rejects(
      produce({ episodePath: ws.scriptPath, noOpen: true, deps: stageStubs(state) }),
      (err) => err.code === 'preview-required' && err.exitCode === EXIT_REVIEW,
    )
    const consolePath = path.join(ws.root, 'domaiNN_console.html')
    const html = fs.readFileSync(consolePath, 'utf8')

    // 2. The console publishes the scene's preview hash and plan slice.
    const viewData = JSON.parse(SLOT('nn-view-data').exec(html)[2])
    const scene = viewData.conntent.tree.series[0].episodes[0].scenes.find((s) => s.slug === 'one')
    assert.match(scene.previewHash, /^[0-9a-f]{64}$/)
    assert.match(scene.planHash, /^[0-9a-f]{64}$/)

    // 3. The person approves it in the console and saves: the draft the view proposes
    //    (`proposeVerdict`) lands in the nn-drafts slot of the same file, in the shape the
    //    console store keeps (it requires knowledge_id, element_slug, gate, verdict, hash).
    const drafts = {
      drafts: [{
        id: 'd-1',
        kind: 'verdict',
        element_id: scene.elementId,
        knowledge_id: scene.knowledgeId,
        element_slug: scene.slug,
        gate: 'preview',
        verdict: 'approved',
        reviewed_hash: scene.previewHash,
        plan_hash: scene.planHash,
      }],
      uiState: { reviewer: 'Ana', savedAt: new Date().toISOString() },
    }
    fs.writeFileSync(consolePath, html.replace(SLOT('nn-drafts'), (_, open, __, close) => `${open}${JSON.stringify(drafts)}${close}`), 'utf8')

    // 4. The agent imports it, as SKILL.md says, through nn-mcp.
    session = await openSession({ domainDir: ws.root })
    const imported = await session.call('import_console', { path: 'domaiNN_console.html', apply: true })
    const written = imported.changeset && fs.existsSync(path.join(ws.root, imported.changeset))
      ? fs.readFileSync(path.join(ws.root, imported.changeset), 'utf8')
      : '(no changeset)'
    assert.equal(imported.ok, true, `${JSON.stringify(imported)}\n${written}`)
    assert.ok(imported.changeset, `a changeset was written: ${JSON.stringify(imported)}`)

    // 5. The next produce reads that verdict: the preview gate passes on unchanged content.
    state.lines.length = 0
    const result = await produce({ episodePath: ws.scriptPath, noOpen: true, deps: stageStubs(state) })
    assert.equal(result.code, EXIT_DONE, state.lines.join('\n'))
    assert.ok(state.lines.includes('preview gate: approved'), state.lines.join('\n'))
    assert.equal(state.render, 1)
    assert.equal(state.animatic, 1, 'the approved run renders no second animatic')
  } finally {
    if (session) await session.close()
    fs.rmSync(ws.root, { recursive: true, force: true })
  }
})
