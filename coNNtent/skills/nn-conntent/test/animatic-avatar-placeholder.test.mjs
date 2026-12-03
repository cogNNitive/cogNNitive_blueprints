/**
 * nn-conntent/test/animatic-avatar-placeholder.test.mjs
 *
 * UP-18d. An animatic is rendered BEFORE talking-avatar lip-sync clips exist. An avatar
 * Layer at that point carries the character's pose still (or nothing at all, when the
 * clip was not synthesized yet), and `layerMarkup` decided `img` vs `video` from the
 * filename alone. A clip-shaped name with no file behind it emitted `<video
 * src="assets/undefined">`: a black box where the portrait should be, drawn on every
 * animatic that previewed a before-avatar scene.
 *
 * The fix: an avatar placeholder always draws its pose STILL as an `<img>`, and a Layer
 * with no asset at all is not drawn as a media element, so the reviewer sees the pose
 * (or the labelled placeholder from issue #1134) instead of an empty player.
 */

import test from 'node:test'
import assert from 'node:assert/strict'

import { markPlaceholderAvatars } from '../scripts/lib/animatic.mjs'
import { buildProject } from '../scripts/scene-project.mjs'

const manifestOf = (layers) => ({
  width: 640,
  height: 360,
  fps: 15,
  tracks: {
    scenes: [{ id: 's', durationInFrames: 150, props: { layers } }],
    overlays: [],
  },
  metadata: {},
})

const sceneHtml = (layers) => buildProject(markPlaceholderAvatars(manifestOf(layers)), {}).compositions[0].html

test('an animatic avatar with no clip draws its pose still, never an empty video', () => {
  const html = sceneHtml([{ layer_z_index: 1, layer_type: 'avatar', layer_asset_source: 'characters/lucas/pose.png' }])
  assert.match(html, /<img id="media-s-1"[^>]*src="assets\/characters\/lucas\/pose\.png"/, 'the pose is an <img>')
  assert.doesNotMatch(html, /<video/, 'no empty video player')
  assert.match(html, /nn-placeholder-label/, 'and the frame still says it is a still')
})

test('an avatar placeholder named like a clip is still drawn as a still image', () => {
  // A pose file can carry any name; the placeholder flag, not the extension, decides.
  const html = sceneHtml([
    { layer_z_index: 1, layer_type: 'avatar', layer_asset_source: 'characters/lucas/pose.mp4' },
  ])
  assert.doesNotMatch(html, /<video/, 'an avatar placeholder is never a video box')
  assert.match(html, /<img id="media-s-1"/, 'it draws as an image')
})

test('an avatar with no asset at all emits no media element and no undefined source', () => {
  const html = sceneHtml([{ layer_z_index: 1, layer_type: 'avatar' }])
  assert.doesNotMatch(html, /assets\/undefined/, 'never a source built from a missing asset')
  assert.doesNotMatch(html, /<video/, 'never a video player')
  assert.doesNotMatch(html, /<img[^>]*src="assets\/"/, 'never an empty image source')
  assert.match(html, /nn-placeholder-label/, 'the frame still explains the gap')
})

test('a real lip-sync clip still renders as a video', () => {
  const html = sceneHtml([
    { layer_z_index: 1, layer_type: 'video', layer_avatar_origin: true, layer_asset_source: 'clips/a.mp4' },
  ])
  assert.match(html, /<video id="media-s-1"[^>]*src="assets\/clips\/a\.mp4"/)
  assert.doesNotMatch(html, /nn-placeholder-label/, 'a real clip is not a placeholder')
})

test('a narrator pose keeps the composition readable when the scene has no other media', () => {
  const html = sceneHtml([
    { layer_z_index: 0, layer_type: 'image', layer_asset_source: 'bg.jpg' },
    { layer_z_index: 1, layer_type: 'avatar' },
  ])
  assert.match(html, /src="assets\/bg\.jpg"/, 'the scene background still draws')
  assert.match(html, /nn-placeholder-label/, 'and the missing portrait is labelled')
})
