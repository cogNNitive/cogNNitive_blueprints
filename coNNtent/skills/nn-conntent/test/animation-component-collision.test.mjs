/**
 * nn-conntent/test/animation-component-collision.test.mjs
 *
 * UP-18a. Two rules that used to be wrong, both of which let a broken title/caption
 * reach a render instead of failing at resolve time:
 *
 *  1. A Layer that MOUNTS a library component (`asset:: component:title`) legitimately
 *     carries that component's slug as its id. The mount and the overlay slot are the
 *     same component, so it is not a collision. Only a DIFFERENT animation reusing a
 *     component's id collides.
 *  2. A component declares which aspect ratios it was authored for. Mounting a `1:1`
 *     component as an animation on a `16:9` canvas is what pushed the Hombre Décimo
 *     title off screen, so it is refused with the aspect named, not rendered hopefully.
 */

import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import {
  AnimationProjectError,
  AnimationIdCollisionError,
  assertAnimationIds,
  assertComponentAspect,
  componentAspectProblems,
  resolveAnimations,
} from '../scripts/lib/animations.mjs'

const entry = (id, extra = {}) => ({ id, durationSeconds: 3, sourceDir: `/a/${id}`, layerSlug: id, ...extra })

test('a Layer mounting the component it names is not a collision', () => {
  assert.equal(
    assertAnimationIds({
      animations: { scene_a: [entry('title', { component: 'title' })] },
      sceneSlugs: [],
      rootId: 'demo',
      componentIds: ['title', 'caption'],
    }),
    true,
  )
})

test('a DIFFERENT animation reusing a component id still collides', () => {
  assert.throws(
    () =>
      assertAnimationIds({
        animations: { scene_a: [entry('title')] },
        sceneSlugs: [],
        rootId: 'demo',
        componentIds: ['title'],
      }),
    (err) => err instanceof AnimationIdCollisionError && /component/.test(err.message),
  )
})

test('an authored project named after a component is a collision too', () => {
  assert.throws(
    () =>
      assertAnimationIds({
        animations: { scene_a: [entry('caption', { component: null })] },
        componentIds: ['caption'],
      }),
    (err) => err instanceof AnimationIdCollisionError,
  )
})

test('a 1:1-only component mounted on 16:9 is refused and the aspect is named', () => {
  const problems = componentAspectProblems({ aspect: ['1:1'], width: 1920, height: 1080 })
  assert.equal(problems.length, 1)
  assert.match(problems[0], /1:1/)
  assert.match(problems[0], /16:9/)
  assert.throws(
    () => assertComponentAspect({ name: 'title', aspect: ['1:1'], width: 1920, height: 1080 }),
    (err) => err instanceof AnimationProjectError && /title/.test(err.message) && /16:9/.test(err.message),
  )
})

test('a component authored for the canvas aspect is accepted, and so is an undeclared aspect', () => {
  assert.deepEqual(componentAspectProblems({ aspect: ['16:9'], width: 1920, height: 1080 }), [])
  assert.deepEqual(componentAspectProblems({ aspect: ['1:1', '16:9'], width: 1920, height: 1080 }), [])
  // No declared aspect means "authored for any canvas" — the reader is old metadata.
  assert.deepEqual(componentAspectProblems({ aspect: undefined, width: 1920, height: 1080 }), [])
  assert.deepEqual(componentAspectProblems({ aspect: [], width: 1920, height: 1080 }), [])
})

test('the aspect comparison tolerates common spellings and the 9:16 vertical canvas', () => {
  assert.deepEqual(componentAspectProblems({ aspect: ['16x9'], width: 1920, height: 1080 }), [])
  assert.deepEqual(componentAspectProblems({ aspect: ['9:16'], width: 1080, height: 1920 }), [])
  assert.equal(componentAspectProblems({ aspect: ['16:9'], width: 1080, height: 1920 }).length, 1)
})

test('resolveAnimations refuses a 1:1 component mounted as an animation on 16:9', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nn-aspect-'))
  try {
    const floor = path.join(dir, 'library', 'components')
    const componentDir = path.join(floor, 'title')
    fs.mkdirSync(componentDir, { recursive: true })
    fs.writeFileSync(
      path.join(componentDir, 'COMPONENT.md'),
      '---\nname: title\nslot: title\naspect: [1:1]\n---\n\n# title\n',
      'utf8',
    )
    fs.writeFileSync(
      path.join(componentDir, 'index.html'),
      '<div id="root" data-composition-id="title"><div id="title-text"></div></div>',
      'utf8',
    )
    const scenes = [
      {
        id: 'scene_a',
        layers: [{ slug: 'title', name: 'Title', type: 'animation', properties: { layer_asset_source: 'component:title' } }],
      },
    ]

    // No canvas declared: the aspect check cannot speak, so the mount is allowed.
    const unrestricted = resolveAnimations({ scenes, scriptDir: dir, packageFloor: floor })
    assert.equal(unrestricted.scene_a[0].component, 'title')

    assert.throws(
      () => resolveAnimations({ scenes, scriptDir: dir, packageFloor: floor, width: 1920, height: 1080 }),
      (err) => err instanceof AnimationProjectError && /1:1/.test(err.message) && /16:9/.test(err.message),
    )

    // The same component on the canvas it was authored for still resolves.
    const square = resolveAnimations({ scenes, scriptDir: dir, packageFloor: floor, width: 1080, height: 1080 })
    assert.equal(square.scene_a[0].id, 'title')
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})
