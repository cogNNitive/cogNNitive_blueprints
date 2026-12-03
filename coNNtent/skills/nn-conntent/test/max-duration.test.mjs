/**
 * nn-conntent/test/max-duration.test.mjs
 *
 * HD-19: a 60.4 s hook passed a kind with `max_duration:: 12` silently ("no rompe nada").
 * A scene over its kind's `max_duration` is a warning; it is an error when the budget depends
 * on that length (a per-second billed avatar or non-looping i2v Layer in the scene).
 */

import test from 'node:test'
import assert from 'node:assert/strict'

import { checkMaxDurations } from '../scripts/lib/scene-limits.mjs'

const grammar = { kinds: { Apertura: { fields: { max_duration: '12' } }, Libre2: { fields: {} } } }
const durations = [
  { sceneId: 'hook', seconds: 60.4, measured: true },
  { sceneId: 'short', seconds: 9, measured: false },
  { sceneId: 'free', seconds: 90, measured: false },
]

test('a scene over max_duration warns, naming the scene, its length and the limit', () => {
  const findings = checkMaxDurations({
    scenes: [{ id: 'hook', slug: 'apertura', kind: 'Apertura', layers: [{ slug: 'bg', properties: { layer_asset_source: 'map.png' } }] }],
    durations,
    grammar,
  })
  assert.equal(findings.length, 1)
  assert.equal(findings[0].level, 'warning')
  assert.equal(findings[0].code, 'max-duration-exceeded')
  assert.match(findings[0].message, /apertura/)
  assert.match(findings[0].message, /60\.4 s \(measured\)/)
  assert.match(findings[0].message, /max_duration 12 s/)
})

test('within the limit, or a kind with no max_duration, says nothing', () => {
  const findings = checkMaxDurations({
    scenes: [
      { id: 'short', kind: 'Apertura', layers: [] },
      { id: 'free', kind: 'Libre2', layers: [] },
      { id: 'free', kind: '', layers: [] },
    ],
    durations,
    grammar,
  })
  assert.deepEqual(findings, [])
})

test('an overrun the budget depends on is an error: avatar or non-looping i2v', () => {
  const avatar = checkMaxDurations({
    scenes: [{ id: 'hook', kind: 'Apertura', layers: [{ slug: 'host', type: 'avatar', properties: { layer_type: 'avatar' } }] }],
    durations,
    grammar,
  })
  assert.equal(avatar[0].level, 'error')
  assert.equal(avatar[0].code, 'max-duration-billed')
  assert.match(avatar[0].message, /host is billed per second/)

  const i2v = checkMaxDurations({
    scenes: [{ id: 'hook', kind: 'Apertura', layers: [{ slug: 'clip', properties: { layer_motion: 'i2v', layer_video_model: 'm' } }] }],
    durations,
    grammar,
  })
  assert.equal(i2v[0].level, 'error')

  const looped = checkMaxDurations({
    scenes: [{ id: 'hook', kind: 'Apertura', layers: [{ slug: 'clip', properties: { layer_motion: 'i2v', layer_video_model: 'm', layer_loop: true } }] }],
    durations,
    grammar,
  })
  assert.equal(looped[0].level, 'warning', 'a looping clip is billed for a fixed clip, not the overrun')
})
