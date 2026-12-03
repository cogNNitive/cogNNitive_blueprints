/**
 * nn-conntent/test/camera-layer.test.mjs
 *
 * HD-9: "las animaciones son bastante estáticas"; `enter_animation`/`exit_animation` move the
 * Layer box, not its content, and a camera move baked into a generated video stops
 * regenerating when `prompt::` changes. `camera:: dolly-in|pull-back|pan-left|ken-burns`
 * (with `camera_intensity:: low|medium|high`) on a `media` Layer is rendered by the engine as
 * a tween on the cached still, so the still can be regenerated from its prompt and the move
 * follows it.
 */

import test from 'node:test'
import assert from 'node:assert/strict'

import { SceneCompiler } from '../scripts/scene-compiler.mjs'
import { buildProject } from '../scripts/scene-project.mjs'
import { CAMERA_PRESETS, cameraKeyframes, cameraTweenJs, CameraError } from '../scripts/lib/camera.mjs'

const lower = (fields) =>
  new SceneCompiler().lowerLayer({ name: 'L', slug: 'l', fields }, 'scene_one', 0, {}).properties

const sceneHtml = (layers, durationInFrames = 300) =>
  buildProject(
    {
      width: 1920,
      height: 1080,
      fps: 30,
      tracks: { scenes: [{ id: 's', slug: 'one', durationInFrames, props: { layers } }], overlays: [] },
      metadata: {},
    },
    {},
  ).compositions[0].html

test('the four presets are the documented ones', () => {
  assert.deepEqual([...CAMERA_PRESETS].sort(), ['dolly-in', 'ken-burns', 'pan-left', 'pull-back'])
})

test('camera:: and camera_intensity:: lower onto a media Layer; absent, nothing changes', () => {
  const p = lower({ type: 'media', prompt: 'a map of Rome', camera: 'dolly-in', camera_intensity: 'high' })
  assert.equal(p.layer_camera, 'dolly-in')
  assert.equal(p.layer_camera_intensity, 'high')
  assert.equal(p.layer_prompt, 'a map of Rome', 'the prompt stays the source of the still')
  const plain = lower({ type: 'media', asset: 'a.png' })
  assert.equal('layer_camera' in plain, false, 'no camera keeps the lowered model and review hash')
  assert.equal('layer_camera_intensity' in plain, false)
})

test('an unknown preset or intensity is refused with the accepted values named', () => {
  assert.throws(() => lower({ type: 'media', asset: 'a.png', camera: 'zoom' }), (e) => e instanceof CameraError && /dolly-in/.test(e.message))
  assert.throws(() => lower({ type: 'media', asset: 'a.png', camera: 'dolly-in', camera_intensity: 'extreme' }), (e) => /low, medium, high/.test(e.message))
  assert.throws(() => lower({ type: 'text', style: 'title', text: 'x', camera: 'dolly-in' }), (e) => /media/.test(e.message))
})

test('keyframes: dolly-in grows, pull-back shrinks, pan-left travels left, intensity scales the move', () => {
  const dolly = cameraKeyframes('dolly-in', 'medium')
  assert.ok(dolly.to.scale > dolly.from.scale)
  const pull = cameraKeyframes('pull-back', 'medium')
  assert.ok(pull.to.scale < pull.from.scale)
  assert.ok(pull.to.scale >= 1, 'the still always covers the frame')
  const pan = cameraKeyframes('pan-left', 'medium')
  assert.ok(pan.to.xPercent < pan.from.xPercent)
  assert.ok(pan.from.scale > 1 + Math.abs(pan.from.xPercent) / 50 - 1e-9, 'scaled enough that no edge shows while panning')
  const ken = cameraKeyframes('ken-burns', 'medium')
  assert.ok(ken.to.scale > ken.from.scale && ken.to.xPercent !== ken.from.xPercent)
  assert.ok(cameraKeyframes('dolly-in', 'high').to.scale > cameraKeyframes('dolly-in', 'low').to.scale)
  assert.deepEqual(cameraKeyframes('dolly-in'), cameraKeyframes('dolly-in', 'medium'), 'medium is the default')
})

test('the emitted scene tweens the still across the whole scene from the cached asset', () => {
  const html = sceneHtml([
    { layer_z_index: 1, layer_type: 'media', layer_asset_source: 'img_abc.png', layer_camera: 'dolly-in' },
  ])
  assert.match(html, /<img id="media-one-1"[^>]*src="assets\/img_abc\.png"/)
  assert.match(html, /tl\.fromTo\("#media-one-1", \{[^}]*"scale":1[,}][^)]*\{[^}]*"scale":1\.15[^}]*"duration":10[^}]*"ease":"none"/)
  assert.equal(html, sceneHtml([{ layer_z_index: 1, layer_type: 'media', layer_asset_source: 'img_abc.png', layer_camera: 'dolly-in' }]), 'deterministic')
})

test('a media Layer without camera emits no tween', () => {
  const html = sceneHtml([{ layer_z_index: 1, layer_type: 'media', layer_asset_source: 'a.png' }])
  assert.doesNotMatch(html, /fromTo\("#media-one-1"/)
})

test('cameraTweenJs is a single fromTo on the selector over the given seconds', () => {
  const js = cameraTweenJs({ selector: '#m', preset: 'pan-left', intensity: 'low', durationSeconds: 4 })
  assert.match(js, /^tl\.fromTo\("#m", /)
  assert.match(js, /"duration":4/)
  assert.match(js, /, 0\);$/)
})
