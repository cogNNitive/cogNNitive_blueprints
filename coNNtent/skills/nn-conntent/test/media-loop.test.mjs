/**
 * nn-conntent/test/media-loop.test.mjs
 *
 * UP-18e. `loop:: true` on a `media` Layer whose asset is a video is documented in the
 * field registry ("loops the video to span the scene duration instead of ending early"),
 * but the compiler never lowered it and the emitter never set the attribute, so a short
 * clip on a long scene froze on its last frame. The lowered flag is what carries the
 * intent from the script to the `<video>` element.
 */

import test from 'node:test'
import assert from 'node:assert/strict'

import { SceneCompiler } from '../scripts/scene-compiler.mjs'
import { buildProject } from '../scripts/scene-project.mjs'

const lower = (fields) =>
  new SceneCompiler().lowerLayer({ name: 'L', slug: 'l', fields }, 'scene_one', 0, {}).properties

const manifestOf = (layers) => ({
  width: 1920,
  height: 1080,
  fps: 30,
  tracks: {
    scenes: [{ id: 's', slug: 'one', durationInFrames: 300, props: { layers } }],
    overlays: [],
  },
  metadata: {},
})

const sceneHtml = (layers) => buildProject(manifestOf(layers), {}).compositions[0].html

test('loop:: true lowers to layer_loop on a media Layer', () => {
  assert.equal(lower({ type: 'media', asset: 'clips/a.mp4', loop: true }).layer_loop, true)
  assert.equal(lower({ type: 'media', asset: 'clips/a.mp4', loop: 'true' }).layer_loop, true)
})

test('an absent or false loop stays out of the lowered model, keeping the review hash', () => {
  assert.equal('layer_loop' in lower({ type: 'media', asset: 'clips/a.mp4' }), false)
  assert.equal('layer_loop' in lower({ type: 'media', asset: 'clips/a.mp4', loop: false }), false)
})

test('a looping video Layer emits a looping muted video element', () => {
  const html = sceneHtml([{ layer_z_index: 1, layer_type: 'media', layer_asset_source: 'clips/a.mp4', layer_loop: true }])
  assert.match(html, /<video id="media-one-1"[^>]*\bloop\b[^>]*src="assets\/clips\/a\.mp4"/)
  assert.match(html, /<video id="media-one-1"[^>]*\bmuted\b/, 'a looping background never plays its own audio')
})

test('a non-looping video Layer emits exactly what it emitted before', () => {
  const html = sceneHtml([{ layer_z_index: 1, layer_type: 'media', layer_asset_source: 'clips/a.mp4' }])
  assert.match(html, /<video id="media-one-1"/)
  assert.doesNotMatch(html, /\bloop\b/)
})

test('loop on an image Layer draws nothing extra: an image cannot loop', () => {
  const html = sceneHtml([{ layer_z_index: 1, layer_type: 'media', layer_asset_source: 'a.png', layer_loop: true }])
  assert.match(html, /<img id="media-one-1"/)
  assert.doesNotMatch(html, /\bloop\b/)
})
