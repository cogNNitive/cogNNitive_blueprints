/**
 * nn-conntent/scripts/lib/scene-limits.mjs
 *
 * `max_duration` of a Scene Kind (HD-19). A scene longer than its kind's `max_duration` is a
 * warning; it is an error, before anything is spent, when the budget depends on that length:
 * the scene carries a per-second billed Layer (a talking `avatar`, or a `media` Layer with
 * `motion:: i2v` that does not loop), so the overrun is paid for second by second.
 */

const PER_SECOND_AVATAR = new Set(['avatar', 'presenter', 'talking_avatar'])

/** Whether a lowered Layer is billed per second of the scene it sits in. */
export function billedPerSceneSecond(layer) {
  const p = layer?.properties || {}
  if (PER_SECOND_AVATAR.has(String(layer?.type || '')) || p.layer_type === 'avatar') return true
  return p.layer_motion === 'i2v' && p.layer_loop !== true
}

/**
 * @param {{ scenes: Array<{ id: string, slug?: string, name?: string, kind?: string, layers?: object[] }>,
 *   durations: Array<{ sceneId: string, seconds: number, measured?: boolean }>,
 *   grammar: { kinds?: Record<string, { fields?: Record<string, unknown> }> } }} p
 * @returns {Array<{ level: 'warning' | 'error', code: string, sceneId: string, kind: string, seconds: number, maxDuration: number, measured: boolean, message: string }>}
 */
export function checkMaxDurations({ scenes, durations, grammar }) {
  const byId = new Map((durations || []).map((d) => [d.sceneId, d]))
  const findings = []
  for (const sc of scenes || []) {
    const kind = String(sc.kind || '').trim()
    const raw = kind ? grammar?.kinds?.[kind]?.fields?.max_duration : undefined
    const max = Number(raw)
    if (raw === undefined || raw === null || raw === '' || !Number.isFinite(max) || max <= 0) continue
    const d = byId.get(sc.id)
    const seconds = Number(d?.seconds)
    if (!Number.isFinite(seconds) || seconds <= max) continue
    const billed = (sc.layers || []).filter(billedPerSceneSecond)
    const level = billed.length > 0 ? 'error' : 'warning'
    const how = d?.measured ? 'measured' : 'estimated'
    const label = sc.slug || sc.name || sc.id
    const message =
      `Scene "${label}" (kind:: ${kind}) lasts ${seconds.toFixed(1)} s (${how}), over its max_duration ${max} s` +
      (level === 'error'
        ? `; the budget depends on it: ${billed.map((l) => l.slug || l.name).join(', ')} is billed per second. ` +
          'Shorten the narration, raise max_duration in the kind, or loop the generated video (loop:: true).'
        : '. Shorten the narration or raise max_duration in the kind.')
    findings.push({
      level,
      code: level === 'error' ? 'max-duration-billed' : 'max-duration-exceeded',
      sceneId: sc.id,
      kind,
      seconds: Math.round(seconds * 1000) / 1000,
      maxDuration: max,
      measured: Boolean(d?.measured),
      message,
    })
  }
  return findings
}
