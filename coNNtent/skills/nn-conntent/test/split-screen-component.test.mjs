/**
 * nn-conntent/test/split-screen-component.test.mjs
 *
 * UP-18f. A split-screen preset has to work out of the box, which means a component that
 * exists in the library, declares the slot contract, accepts every canvas, and mounts as an
 * authored animation without tripping the aspect rule. The divider is drawn by the
 * component itself, so a preset that wants no divider simply does not use it.
 */

import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { componentAspectProblems, animationMountProblems, readComponentAspect } from '../scripts/lib/animations.mjs'
import { readVariableIds, assertSlotContract } from '../scripts/overlay-blocks.mjs'
import { validateComponent } from '../scripts/lib/component-portfolio.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const SKILL = path.resolve(HERE, '..')
const PACKAGE = path.resolve(SKILL, '..', '..')
const DIR = path.join(PACKAGE, 'library', 'components', 'split-screen')
const SLOT = path.join(SKILL, 'slots', 'split-screen.html')

test('split-screen is a valid library component with the two-panel variables', () => {
  const c = validateComponent(DIR)
  assert.equal(c.name, 'split-screen')
  const ids = c.variables.map((v) => v.name)
  for (const id of ['left_src', 'right_src', 'left_text', 'right_text', 'accent', 'font']) {
    assert.ok(ids.includes(id), `declares ${id}`)
  }
})

test('split-screen declares every canvas it can be mounted on', () => {
  const { aspect } = readComponentAspect(DIR)
  for (const canvas of [
    [1920, 1080],
    [1080, 1080],
    [1080, 1920],
  ]) {
    assert.deepEqual(componentAspectProblems({ aspect, width: canvas[0], height: canvas[1] }), [])
  }
})

test('split-screen declares a superset of its slot variables', () => {
  const html = fs.readFileSync(path.join(DIR, 'index.html'), 'utf8')
  assert.doesNotThrow(() => assertSlotContract('b-roll', { path: path.join(DIR, 'index.html'), html, contractHtml: html }))
  assert.ok(readVariableIds(html).includes('text'), 'keeps the slot contract variable')
})

test('split-screen mounts as an authored animation', () => {
  const html = fs.readFileSync(path.join(DIR, 'index.html'), 'utf8')
  assert.deepEqual(animationMountProblems(html), [])
})

test('the divider belongs to the component, never to a preset or the engine', () => {
  const html = fs.readFileSync(path.join(DIR, 'index.html'), 'utf8')
  assert.match(html, /border-left:\s*2px solid var\(--accent/)
  assert.match(html, /nn-pos-stack/, 'a vertical canvas stacks the panels')
  // The packaged slot twin is byte-identical, so the parity check stays honest.
  assert.equal(fs.readFileSync(SLOT, 'utf8'), html)
})
