/**
 * nn-conntent/test/compile-avatar-estimate.test.mjs
 *
 * HD-18: `compile --dry-run` printed "Uncached billable calls: 0 / Estimated total: $0.0000"
 * while two avatar clips were still to be produced, and the user was told the cost was zero.
 * compile never prices avatars (produce does), so its estimate now says so: either
 * "avatars (priced by produce): N layers, ~$X" or "total excludes avatars".
 */

import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

import { compileVideo } from '../scripts/lib/compile.mjs'

const COMPILE = fileURLToPath(new URL('../scripts/lib/compile.mjs', import.meta.url))
const MODEL = 'acme/talker-avatar'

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

const SCRIPT = (withAvatar) => `---
level: 3
title: "Episode"
---

# NN Video
## NN Video: E
slug:: e
language:: es

# NN Scene
## NN Scene: One
slug:: one

Primera escena con narración para el presentador.
${withAvatar ? '\n# NN Layer\n## NN Layer: Presenter\ntype:: avatar\nasset:: media/face.png\navatar_resolution:: 768p\n' : ''}`

function fixture(withAvatar) {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'nn-compile-avatar-')))
  fs.writeFileSync(path.join(dir, 'domaiNN_NN.md'), '# NN DomaiNN\n', 'utf8')
  fs.writeFileSync(path.join(dir, 'model-catalog_NN.md'), OVERLAY, 'utf8')
  fs.writeFileSync(path.join(dir, 'video-defaults_NN.md'), DEFAULTS, 'utf8')
  const episodeDir = path.join(dir, 'series', 's', 'assets', 'e')
  fs.mkdirSync(path.join(episodeDir, 'media'), { recursive: true })
  fs.writeFileSync(path.join(episodeDir, 'media', 'face.png'), Buffer.from('img'))
  const scriptPath = path.join(episodeDir, 'e_coNNtent_NN.md')
  fs.writeFileSync(scriptPath, SCRIPT(withAvatar), 'utf8')
  return { dir, scriptPath }
}

function keyless() {
  const env = { ...process.env }
  delete env.WAVESPEED_API_KEY
  delete env.REPLICATE_API_TOKEN
  return env
}

test('the dry-run plan prices the pending avatar layers from the merged catalog', async () => {
  const { dir, scriptPath } = fixture(true)
  try {
    const warn = console.warn
    console.warn = () => {}
    let result
    try {
      result = await compileVideo({ scriptPath, dryRun: true, synthesizerOptions: { env: {} } })
    } finally {
      console.warn = warn
    }
    assert.equal(result.plan.avatars.layers, 1)
    assert.equal(result.plan.avatars.pending, 1)
    // 7 words at 2.5 words/s with the 3 s floor -> 3 s x $0.11 (768p overlay row).
    assert.equal(result.plan.avatars.estUsd, 0.33)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})

test('compile --dry-run prints the avatar line instead of a silent total', () => {
  const { dir, scriptPath } = fixture(true)
  try {
    const run = spawnSync(process.execPath, [COMPILE, 'compile', scriptPath, '--dry-run'], { encoding: 'utf8', env: keyless() })
    assert.equal(run.status, 0, run.stderr)
    assert.match(run.stdout, /avatars \(priced by produce\): 1 layers?, ~\$0\.33/)
    assert.doesNotMatch(run.stderr, /has no price in the catalog/, 'an overlay-priced allowed model is not reported unpriced')
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})

test('an episode without avatars prints no avatar line', () => {
  const { dir, scriptPath } = fixture(false)
  try {
    const run = spawnSync(process.execPath, [COMPILE, 'compile', scriptPath, '--dry-run'], { encoding: 'utf8', env: keyless() })
    assert.equal(run.status, 0, run.stderr)
    assert.doesNotMatch(run.stdout, /avatars/)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})
