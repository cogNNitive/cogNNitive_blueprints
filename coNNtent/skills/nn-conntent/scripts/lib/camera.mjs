/**
 * nn-conntent/scripts/lib/camera.mjs
 *
 * Camera moves on a `media` Layer (HD-9): `camera:: dolly-in|pull-back|pan-left|ken-burns`
 * with `camera_intensity:: low|medium|high` (default `medium`). The engine renders the move
 * as one GSAP tween on the emitted media element, over the whole scene, so the still stays
 * a cached asset: regenerating it from `prompt::` keeps the move, and nothing is baked into
 * a paid video. Every preset keeps the still covering its box (scale >= 1, and enough
 * overscan for the travel), so no edge ever shows.
 */

export const CAMERA_PRESETS = Object.freeze(['dolly-in', 'pull-back', 'pan-left', 'ken-burns'])

/** Intensity multipliers; `medium` is the default. */
export const CAMERA_INTENSITIES = Object.freeze({ low: 0.5, medium: 1, high: 1.5 })

export class CameraError extends Error {
  constructor(message) {
    super(message)
    this.name = 'CameraError'
    this.code = 'camera-invalid'
  }
}

const r4 = (n) => Math.round(n * 1e4) / 1e4

/**
 * Validates a Layer's `camera` / `camera_intensity`. Returns the normalized pair, or null
 * when the Layer declares no camera.
 * @param {{ camera?: unknown, camera_intensity?: unknown, type?: unknown }} fields
 * @param {string} [where] names the Layer in the error
 * @returns {{ preset: string, intensity: string } | null}
 */
export function parseCamera(fields = {}, where = 'Layer') {
  const raw = fields.camera
  if (raw === undefined || raw === null || String(raw).trim() === '') {
    if (fields.camera_intensity !== undefined && String(fields.camera_intensity).trim() !== '') {
      throw new CameraError(`${where}: camera_intensity:: needs a camera:: (${CAMERA_PRESETS.join(', ')})`)
    }
    return null
  }
  if (fields.type !== undefined && fields.type !== 'media') {
    throw new CameraError(`${where}: camera:: applies to a media Layer only (this one is type:: ${fields.type})`)
  }
  const preset = String(raw).trim().toLowerCase()
  if (!CAMERA_PRESETS.includes(preset)) {
    throw new CameraError(`${where}: camera:: ${raw} is not a preset; use one of ${CAMERA_PRESETS.join(', ')}`)
  }
  const intensity = String(fields.camera_intensity ?? 'medium').trim().toLowerCase() || 'medium'
  if (!(intensity in CAMERA_INTENSITIES)) {
    throw new CameraError(`${where}: camera_intensity:: ${fields.camera_intensity} is not one of ${Object.keys(CAMERA_INTENSITIES).join(', ')}`)
  }
  return { preset, intensity }
}

/**
 * The start and end transform of a preset at an intensity.
 * @param {string} preset
 * @param {string} [intensity]
 * @returns {{ from: Record<string, number>, to: Record<string, number> }}
 */
export function cameraKeyframes(preset, intensity = 'medium') {
  const k = CAMERA_INTENSITIES[intensity]
  if (k === undefined) throw new CameraError(`camera_intensity "${intensity}" is not one of ${Object.keys(CAMERA_INTENSITIES).join(', ')}`)
  switch (preset) {
    case 'dolly-in':
      return { from: { scale: 1 }, to: { scale: r4(1 + 0.15 * k) } }
    case 'pull-back':
      return { from: { scale: r4(1 + 0.15 * k) }, to: { scale: 1 } }
    case 'pan-left': {
      // Travel p% of the width each way; overscan (s - 1) / 2 >= p / 100 keeps edges hidden.
      const p = 4 * k
      const scale = r4(1 + p / 50 + 0.02)
      return { from: { scale, xPercent: r4(p) }, to: { scale, xPercent: r4(-p) } }
    }
    case 'ken-burns':
      return {
        from: { scale: r4(1 + 0.03 * k), xPercent: 0, yPercent: 0 },
        to: { scale: r4(1 + 0.12 * k), xPercent: r4(-2 * k), yPercent: r4(-1 * k) },
      }
    default:
      throw new CameraError(`camera:: ${preset} is not a preset; use one of ${CAMERA_PRESETS.join(', ')}`)
  }
}

/**
 * One GSAP statement on the scene timeline `tl`: the preset over `durationSeconds`, from 0.
 * @param {{ selector: string, preset: string, intensity?: string, durationSeconds: number }} p
 * @returns {string}
 */
export function cameraTweenJs({ selector, preset, intensity = 'medium', durationSeconds }) {
  const { from, to } = cameraKeyframes(preset, intensity)
  const toVars = { ...to, duration: Number(durationSeconds), ease: 'none' }
  return `tl.fromTo(${JSON.stringify(selector)}, ${JSON.stringify(from)}, ${JSON.stringify(toVars)}, 0);`
}
