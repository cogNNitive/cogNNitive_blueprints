/**
 * nn-conntent/test/media-i2v-layer.test.mjs
 *
 * HD-8: "el motor no sabe generar vídeo"; the user paid $0.175 for an i2v clip through the
 * provider MCP, outside the ledger. A `media` Layer with `motion:: i2v` + `video_model::` is
 * priced at compile from the catalog (capability `video`) and registered with the spend guard
 * plan, so the budget gate sees it before anything is spent; `loop:: true` requests one short
 * clip and loops it over the narration instead of paying for the whole scene.
 */

import test from 'node:test'
import assert from 'node:assert/strict'

import { SceneCompiler } from '../scripts/scene-compiler.mjs'
import {
  parseMediaMotion,
  i2vRequestSeconds,
  estimateI2vUsd,
  planI2vCalls,
  planI2vLayers,
  I2V_LOOP_CLIP_SECONDS,
  MediaMotionError,
} from '../scripts/lib/media-motion.mjs'

const lower = (fields) =>
  new SceneCompiler().lowerLayer({ name: 'L', slug: 'l', fields }, 'scene_one', 0, {})

const CATALOG = {
  overlayModelSlugs: [],
  models: {
    'p-video-i2v': { slug: 'p-video-i2v', api_id: 'pruna-ai/p-video/image-to-video', capability: 'video', price: 0.035, price_unit: 'per_second', price_date: '2026-12-02' },
    'flat-i2v': { slug: 'flat-i2v', api_id: 'acme/flat-i2v', capability: 'video', price: 0.4, price_unit: 'per_video', price_date: '2026-12-02' },
  },
}

test('motion:: i2v + video_model lower onto a media Layer; absent, nothing changes', () => {
  const p = lower({ type: 'media', prompt: 'a ship at dawn', motion: 'i2v', video_model: 'pruna-ai/p-video/image-to-video', loop: true }).properties
  assert.equal(p.layer_motion, 'i2v')
  assert.equal(p.layer_video_model, 'pruna-ai/p-video/image-to-video')
  assert.equal(p.layer_loop, true)
  const plain = lower({ type: 'media', asset: 'a.png' }).properties
  assert.equal('layer_motion' in plain, false)
  assert.equal('layer_video_model' in plain, false)
})

test('i2v is refused without a video_model, without a still, or on a non-media Layer', () => {
  assert.throws(() => parseMediaMotion({ type: 'media', asset: 'a.png', motion: 'i2v' }), (e) => e instanceof MediaMotionError && /video_model/.test(e.message))
  assert.throws(() => parseMediaMotion({ type: 'media', motion: 'i2v', video_model: 'x' }), /asset:: image or a prompt::/)
  assert.throws(() => parseMediaMotion({ type: 'text', text: 'x', motion: 'i2v', video_model: 'x' }), /media Layer only/)
  assert.throws(() => parseMediaMotion({ type: 'media', asset: 'a.png', motion: 't2v', video_model: 'x' }), /not one of i2v/)
  assert.throws(() => parseMediaMotion({ type: 'media', asset: 'a.png', video_model: 'x' }), /needs motion:: i2v/)
  assert.equal(parseMediaMotion({ type: 'media', asset: 'a.png' }), null)
})

test('loop:: true requests one short clip; without loop the clip covers the scene', () => {
  assert.equal(i2vRequestSeconds({ sceneSeconds: 23.4, loop: true }), I2V_LOOP_CLIP_SECONDS)
  assert.equal(i2vRequestSeconds({ sceneSeconds: 3.2, loop: true }), 4, 'a scene shorter than the clip requests its own length')
  assert.equal(i2vRequestSeconds({ sceneSeconds: 23.4, loop: false }), 24)
})

test('compile pricing: per-second and per-call units; an unpriced model is reported, never guessed', () => {
  assert.deepEqual(estimateI2vUsd({ videoModel: 'pruna-ai/p-video/image-to-video', seconds: 5, catalog: CATALOG }), { usd: 0.175, priced: true, billedSeconds: 5, unit: 'per_second' })
  assert.equal(estimateI2vUsd({ videoModel: 'acme/flat-i2v', seconds: 9, catalog: CATALOG }).usd, 0.4)
  assert.equal(estimateI2vUsd({ videoModel: 'nobody/i2v', seconds: 5, catalog: CATALOG }).priced, false)
})

const scenes = [
  {
    id: 'scene_a',
    layers: [
      { slug: 'clip', properties: { layer_motion: 'i2v', layer_video_model: 'pruna-ai/p-video/image-to-video', layer_loop: true } },
      { slug: 'still', properties: { layer_asset_source: 'a.png' } },
    ],
  },
  { id: 'scene_b', layers: [{ slug: 'clip-b', properties: { layer_motion: 'i2v', layer_video_model: 'pruna-ai/p-video/image-to-video' } }] },
]
const durations = [{ sceneId: 'scene_a', seconds: 20 }, { sceneId: 'scene_b', seconds: 8.2 }]

test('planI2vCalls prices one call per i2v Layer for its scene', () => {
  const calls = planI2vCalls({ scenes, durations, catalog: CATALOG })
  assert.deepEqual(
    calls.map((c) => [c.sceneId, c.layerSlug, c.seconds, c.usd, c.loop]),
    [
      ['scene_a', 'clip', 5, 0.175, true],
      ['scene_b', 'clip-b', 9, 0.315, false],
    ],
  )
})

test('the pricing hook registers every call with the plan guard; an unpriced model stops before spend', async () => {
  const authorized = []
  const guard = { authorize: async (call) => (authorized.push(call), null) }
  await planI2vLayers({ scenes, durations, catalog: CATALOG, guard })
  assert.deepEqual(authorized, [
    { kind: 'video', model: 'pruna-ai/p-video/image-to-video', estUsd: 0.175, ref: 'scene_a/clip' },
    { kind: 'video', model: 'pruna-ai/p-video/image-to-video', estUsd: 0.315, ref: 'scene_b/clip-b' },
  ])
  const unpriced = [{ id: 's', layers: [{ slug: 'x', properties: { layer_motion: 'i2v', layer_video_model: 'nobody/i2v' } }] }]
  const none = []
  await assert.rejects(
    planI2vLayers({ scenes: unpriced, durations: [{ sceneId: 's', seconds: 5 }], catalog: CATALOG, guard: { authorize: async (c) => none.push(c) } }),
    (e) => e.code === 'i2v-unpriced' && /nothing was spent/.test(e.message),
  )
  assert.equal(none.length, 0)
})
