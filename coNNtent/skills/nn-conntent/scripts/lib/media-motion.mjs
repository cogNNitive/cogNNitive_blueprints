/**
 * nn-conntent/scripts/lib/media-motion.mjs
 *
 * Generated video on a `media` Layer (HD-8): `motion:: i2v` with `video_model:: <catalog id>`
 * animates the Layer's still (its `asset::`, or the image its `prompt::` generates) with an
 * image-to-video Model. It is a billable, per-second call, so it is priced at compile from the
 * merged catalog (capability `video`) and authorized through the spend guard like every other
 * call: the plan pass registers it with `guard.authorize`, so the budget gate and
 * `assertPlanAffordable` see it before anything is spent. Synthesis runs only through the
 * guarded path (AssetSynthesizer + SpendGuard + ledger), never a provider MCP call.
 *
 * `loop:: true` fits the clip to the scene: the engine requests one short clip and loops it
 * over the narration length, instead of paying for the whole scene.
 */

import { findCatalogEntry } from '../asset-cost-estimator.mjs'

export const MEDIA_MOTIONS = Object.freeze(['i2v'])

/** Seconds requested for a looping i2v clip (shorter scenes request their own length). */
export const I2V_LOOP_CLIP_SECONDS = 5

export class MediaMotionError extends Error {
  constructor(message, code = 'media-motion-invalid') {
    super(message)
    this.name = 'MediaMotionError'
    this.code = code
  }
}

const isTrue = (v) => v === true || v === 'true'

/**
 * Validates `motion` / `video_model` on a Layer's fields. Null when the Layer has no motion.
 * @param {{ type?: unknown, motion?: unknown, video_model?: unknown, asset?: unknown, prompt?: unknown, loop?: unknown }} fields
 * @param {string} [where]
 * @returns {{ motion: 'i2v', videoModel: string, loop: boolean } | null}
 */
export function parseMediaMotion(fields = {}, where = 'Layer') {
  const raw = fields.motion
  if (raw === undefined || raw === null || String(raw).trim() === '') {
    if (fields.video_model !== undefined && String(fields.video_model).trim() !== '') {
      throw new MediaMotionError(`${where}: video_model:: needs motion:: i2v`)
    }
    return null
  }
  const motion = String(raw).trim().toLowerCase()
  if (!MEDIA_MOTIONS.includes(motion)) {
    throw new MediaMotionError(`${where}: motion:: ${raw} is not one of ${MEDIA_MOTIONS.join(', ')}`)
  }
  if (fields.type !== undefined && fields.type !== 'media') {
    throw new MediaMotionError(`${where}: motion:: i2v applies to a media Layer only (this one is type:: ${fields.type})`)
  }
  const videoModel = String(fields.video_model ?? '').trim()
  if (!videoModel) {
    throw new MediaMotionError(`${where}: motion:: i2v needs video_model:: <catalog Model with capability video>`)
  }
  const hasStill = String(fields.asset ?? '').trim() !== '' || String(fields.prompt ?? '').trim() !== ''
  if (!hasStill) {
    throw new MediaMotionError(`${where}: motion:: i2v animates a still; give the Layer an asset:: image or a prompt::`)
  }
  return { motion, videoModel, loop: isTrue(fields.loop) }
}

/**
 * Seconds one i2v clip is requested (and billed) for a scene.
 * @param {{ sceneSeconds: number, loop?: boolean }} p
 */
export function i2vRequestSeconds({ sceneSeconds, loop = false }) {
  const scene = Math.max(1, Math.ceil(Number(sceneSeconds) || 0))
  return loop ? Math.min(scene, I2V_LOOP_CLIP_SECONDS) : scene
}

/**
 * USD for one i2v call from the merged catalog. `per_second` prices are multiplied by the
 * billed seconds (raised to `min_billed_seconds`); any other unit is a per-call price. A model
 * the catalog does not price returns `priced: false` so the caller can refuse it: there is no
 * fallback rate for generated video.
 * @param {{ videoModel: string, seconds: number, catalog: object }} p
 * @returns {{ usd: number, priced: boolean, billedSeconds: number, unit: string | null }}
 */
export function estimateI2vUsd({ videoModel, seconds, catalog }) {
  const entry = findCatalogEntry('video', videoModel, catalog)
  const billed = Math.max(Math.ceil(Number(seconds) || 0), entry?.minBilledSeconds || 0)
  if (!entry) return { usd: 0, priced: false, billedSeconds: billed, unit: null }
  const perSecond = entry.unit === 'per_second'
  const rate = perSecond ? Number(entry.unitPricePerSecond) : Number(catalog?.models?.[entry.slug]?.price)
  if (!Number.isFinite(rate)) return { usd: 0, priced: false, billedSeconds: billed, unit: entry.unit || null }
  const usd = perSecond ? rate * billed : rate
  return { usd: Math.round(usd * 1e6) / 1e6, priced: true, billedSeconds: billed, unit: entry.unit || null }
}

/**
 * The i2v calls of an episode, one per `motion:: i2v` media Layer, priced for its scene.
 * @param {{ scenes: Array<{ id: string, layers?: object[] }>, durations: Array<{ sceneId: string, seconds: number }>, catalog: object }} p
 * @returns {Array<{ sceneId: string, layerSlug: string, model: string, seconds: number, loop: boolean, usd: number, priced: boolean }>}
 */
export function planI2vCalls({ scenes, durations, catalog }) {
  const secondsOf = new Map((durations || []).map((d) => [d.sceneId, Number(d.seconds) || 0]))
  const calls = []
  for (const sc of scenes || []) {
    for (const layer of sc.layers || []) {
      const p = layer?.properties || {}
      if (p.layer_motion !== 'i2v') continue
      const loop = p.layer_loop === true
      const seconds = i2vRequestSeconds({ sceneSeconds: secondsOf.get(sc.id), loop })
      const est = estimateI2vUsd({ videoModel: p.layer_video_model, seconds, catalog })
      calls.push({
        sceneId: sc.id,
        layerSlug: layer.slug,
        model: p.layer_video_model,
        seconds: est.billedSeconds || seconds,
        loop,
        usd: est.usd,
        priced: est.priced,
      })
    }
  }
  return calls
}

/**
 * Compile-time pricing hook: registers every i2v call with the (dry-run) plan guard, so the
 * plan total, the budget gate and `assertPlanAffordable` include generated video. An
 * unpriced model is refused before anything is spent.
 * @param {{ scenes: object[], durations: object[], catalog: object, guard: { authorize: Function } }} p
 */
export async function planI2vLayers({ scenes, durations, catalog, guard }) {
  const calls = planI2vCalls({ scenes, durations, catalog })
  for (const call of calls) {
    if (!call.priced) {
      throw new MediaMotionError(
        `scene ${call.sceneId}, Layer "${call.layerSlug}": video_model:: ${call.model} has no price in the catalog ` +
          `(capability video). Add the Model with its price before compiling; nothing was spent.`,
        'i2v-unpriced',
      )
    }
    await guard.authorize({ kind: 'video', model: call.model, estUsd: call.usd, ref: `${call.sceneId}/${call.layerSlug}` })
  }
  return calls
}
