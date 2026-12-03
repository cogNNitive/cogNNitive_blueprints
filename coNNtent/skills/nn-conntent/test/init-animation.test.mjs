/**
 * nn-conntent/test/init-animation.test.mjs
 *
 * UP-18f. `init-animation.mjs` scaffolds an authored animation that a person then edits.
 * The scaffold is only useful if it PASSES the two checks it will meet: the engine's
 * `animationMountProblems` (a `<template>` with a fixed absolutely positioned stage) and
 * HyperFrames' own `check`. That is asserted here, so a template edit cannot silently ship
 * a project that fails at mount time.
 */

import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import { animationMountProblems, resolveAnimations, readAuthoredProject } from '../scripts/lib/animations.mjs'
import { scaffoldAnimation, scaffoldAnimationTo, ANIMATION_TEMPLATE } from '../scripts/init-animation.mjs'

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'nn-init-anim-'))

test('the scaffold passes animationMountProblems by construction', () => {
  assert.deepEqual(animationMountProblems(ANIMATION_TEMPLATE), [])
  assert.match(ANIMATION_TEMPLATE, /<template[\s>]/)
  assert.match(ANIMATION_TEMPLATE, /\.stage\s*\{[^}]*position:\s*absolute[^}]*width:\s*1920px[^}]*height:\s*1080px/)
  // #root sizes nothing: mounted as a sub-composition its width/height rules are dropped,
  // so the stage is the only thing that can anchor the layout. The scaffold declares no
  // `#root` rule at all, which is what makes the mount safe.
  assert.doesNotMatch(ANIMATION_TEMPLATE, /#root\s*\{/)
})

test('the scaffold declares the root composition id and duration a mount needs', () => {
  const html = scaffoldAnimation({ id: 'sistema-autoriza', durationSeconds: 6 })
  const project = readAuthoredProjectFrom(html)
  assert.equal(project.id, 'sistema-autoriza')
  assert.equal(project.durationSeconds, 6)
})

test('scaffolding writes index.html and a README into a fresh folder', () => {
  const dir = tmp()
  try {
    const target = path.join(dir, 'animations', 'sistema-autoriza')
    const out = scaffoldAnimationTo({ id: 'sistema-autoriza', durationSeconds: 4, dir: target })
    assert.equal(out.indexPath, path.join(target, 'index.html'))
    const project = readAuthoredProject(target)
    assert.equal(project.id, 'sistema-autoriza')
    assert.equal(project.durationSeconds, 4)
    assert.ok(fs.existsSync(path.join(target, 'README.md')), 'the scaffold explains itself')
    assert.match(fs.readFileSync(path.join(target, 'README.md'), 'utf8'), /<template>/)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})

test('scaffolding refuses to overwrite an authored project without force', () => {
  const dir = tmp()
  try {
    const target = path.join(dir, 'animations', 'a')
    scaffoldAnimationTo({ id: 'a', dir: target })
    assert.throws(() => scaffoldAnimationTo({ id: 'a', dir: target }), /already exists/)
    // Forcing rewrites the file the person asked for.
    const again = scaffoldAnimationTo({ id: 'a', durationSeconds: 9, dir: target, force: true })
    assert.equal(readAuthoredProject(again.indexPath.replace(/index\.html$/, ''))?.durationSeconds, 9)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})

test('the scaffolded project resolves as an animation Layer', () => {
  const dir = tmp()
  try {
    const target = path.join(dir, 'animations', 'rig')
    scaffoldAnimationTo({ id: 'rig', durationSeconds: 5, dir: target })
    const scenes = [
      { id: 'scene_a', layers: [{ slug: 'rig', name: 'Rig', type: 'animation', properties: { layer_asset_source: 'animations/rig' } }] },
    ]
    const animations = resolveAnimations({ scenes, scriptDir: dir })
    assert.equal(animations.scene_a[0].id, 'rig')
    assert.equal(animations.scene_a[0].durationSeconds, 5)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})

test('the scaffold derives the canvas from the target aspect', () => {
  const portrait = scaffoldAnimation({ id: 'v', width: 1080, height: 1920 });
  assert.match(portrait, /width:\s*1080px;\s*height:\s*1920px/);
  assert.match(portrait, /data-width="1080" data-height="1920"/);
  const square = scaffoldAnimation({ id: 's', width: 1080, height: 1080 });
  assert.match(square, /width:\s*1080px;\s*height:\s*1080px/);
});

/** `readAuthoredProject` needs a directory; the pure builder path writes to a temp folder. */
function readAuthoredProjectFrom(html) {
  const dir = tmp();
  try {
    fs.writeFileSync(path.join(dir, 'index.html'), html, 'utf8');
    return readAuthoredProject(dir);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// HD-9: the camera template takes the still as its `src` input, so the still stays a cached
// asset that can be regenerated from its prompt; the move is the scaffold's own GSAP tween.
test('the camera template mounts, declares src as its input and tweens the still', async () => {
  const { readVariables } = await import('../scripts/overlay-blocks.mjs')
  const html = scaffoldAnimation({ id: 'cam', template: 'camera', camera: 'ken-burns', intensity: 'high', durationSeconds: 8 })
  assert.deepEqual(animationMountProblems(html), [])
  assert.deepEqual(readVariables(html).map((v) => v.id), ['src'])
  assert.match(html, /<img id="cam-still"[^>]*data-var-src="src"/)
  assert.match(html, /tl\.fromTo\("#cam-still", /)
  assert.match(html, /"duration":8/)
  assert.throws(() => scaffoldAnimation({ id: 'cam', template: 'camera', camera: 'zoom' }), /dolly-in/)
  assert.throws(() => scaffoldAnimation({ id: 'x', template: 'nope' }), /title, camera/)
  const project = readAuthoredProjectFrom(html)
  assert.equal(project.durationSeconds, 8)
})

// HD-31: `hyperframes check` on a bare <template> project ran no layout samples. The check runs
// the engine pre-pass first: the project is mounted as a sub-composition in a scratch root
// project, exactly as the engine mounts it, and the pinned CLI checks THAT root.
test('checkAnimationProject mounts the project in a scratch root and checks the root with the pinned CLI', async () => {
  const { checkAnimationProject } = await import('../scripts/init-animation.mjs')
  const dir = tmp()
  try {
    const target = path.join(dir, 'animations', 'rig')
    scaffoldAnimationTo({ id: 'rig', durationSeconds: 5, dir: target })
    const seen = []
    const res = await checkAnimationProject({
      dir: target,
      deps: {
        hyperframesCheck: async ({ projectDir }) => {
          const root = fs.readFileSync(path.join(projectDir, 'index.html'), 'utf8')
          seen.push({
            projectDir,
            root,
            staged: fs.existsSync(path.join(projectDir, 'authored', 'rig', 'index.html')),
          })
          return { ok: true }
        },
      },
    })
    assert.equal(res.ok, true, JSON.stringify(res))
    assert.deepEqual(res.problems, [])
    assert.equal(seen.length, 1)
    assert.notEqual(path.resolve(seen[0].projectDir), path.resolve(target), 'the CLI checks the host root, not the bare template')
    assert.match(seen[0].root, /data-composition-src="authored\/rig\/index\.html"/)
    assert.match(seen[0].root, /data-composition-id="rig"/)
    assert.match(seen[0].root, /data-width="1920" data-height="1080"/)
    assert.equal(seen[0].staged, true)
    assert.equal(fs.existsSync(seen[0].projectDir), false, 'the scratch root is removed')
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})

test('checkAnimationProject fails on mount problems before the CLI and reports an unavailable CLI', async () => {
  const { checkAnimationProject } = await import('../scripts/init-animation.mjs')
  const dir = tmp()
  try {
    fs.writeFileSync(path.join(dir, 'index.html'), '<style>#root { width: 1920px; height: 1080px; }</style><div id="root" data-composition-id="bad" data-duration="3"></div>')
    let called = 0
    const bad = await checkAnimationProject({ dir, deps: { hyperframesCheck: async () => (called++, { ok: true }) } })
    assert.equal(bad.ok, false)
    assert.ok(bad.problems.length > 0)
    assert.equal(called, 0)

    const target = path.join(dir, 'ok')
    scaffoldAnimationTo({ id: 'ok', dir: target })
    const missing = await checkAnimationProject({ dir: target, deps: { hyperframesCheck: async () => ({ ok: false, reason: 'hyperframes-missing' }) } })
    assert.equal(missing.ok, false)
    assert.equal(missing.check.reason, 'hyperframes-missing')
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})
