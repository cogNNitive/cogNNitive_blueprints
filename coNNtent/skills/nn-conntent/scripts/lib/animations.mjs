/**
 * nn-conntent/scripts/lib/animations.mjs
 *
 * Authored-animation resolution (design D7/D8). An `animation` Layer points at an
 * authored HyperFrames project directory through `asset::`. The pre-pass reads the
 * project's `index.html` root `data-composition-id` (its id) and `data-duration`
 * (its intended length, in seconds) BEFORE any synthesis or render, so a missing
 * project fails loudly with nothing spent, and a scene without narration can take
 * the animation's length (a narrated scene trims or loops it).
 *
 * Convention (documented, no engine precedent): the authored project's ROOT
 * element declares `data-composition-id` and `data-duration` (seconds). The first
 * `data-composition-id`/`data-duration` pair in `index.html` is the root's.
 *
 * Ids must be unique across the emitted root: an authored id equal to a scene
 * slug, the root composition id, a component id or a DIFFERENT project's id is an
 * error naming both (design D8). One project mounted by several scenes is allowed.
 *
 * Data inputs (issue #612 item 4): an `animation` Layer's `inputs` are checked against the
 * variables the project root declares in `data-composition-variables` (the HyperFrames
 * variable contract: `{ id, type, default, options }`) and typed for the mount host's
 * `data-variable-values`. `asset:: component:<name>` names a library component
 * (`components/<name>`, the library walk `fit:: component:<name>` uses) in place of an
 * authored project directory; a component is always checked, so its required inputs must be
 * given. An authored project without `inputs` is mounted as before, unchecked.
 *
 * Pure filesystem module: imports no provider and no HyperFrames module.
 */

import fs from 'node:fs'
import path from 'node:path'

import { resolveLibrary } from './library.mjs'
import { readVariables } from '../overlay-blocks.mjs'

/** Raised when an `animation` Layer's project directory has no readable project. */
export class AnimationProjectError extends Error {
  constructor(message) {
    super(message)
    this.name = 'AnimationProjectError'
  }
}

/** Raised when an `animation` Layer's inputs do not match what its project declares. */
export class AnimationInputError extends Error {
  constructor(message) {
    super(message)
    this.name = 'AnimationInputError'
    this.code = 'animation-input'
  }
}

/** Raised when two root-level composition ids would collide (design D8). */
export class AnimationIdCollisionError extends Error {
  /**
   * @param {{ id: string, other: string, kind: string }} entry
   */
  constructor({ id, other, kind }) {
    super(`animation id "${id}" collides with ${kind} "${other}"`)
    this.name = 'AnimationIdCollisionError'
    this.id = id
    this.other = other
    this.kind = kind
  }
}

const ID_RE = /data-composition-id\s*=\s*["']([^"']+)["']/
const DURATION_RE = /data-duration\s*=\s*["']([0-9.]+)["']/

/**
 * Reads an authored project's root composition id and duration (seconds).
 * @param {string} projectDir
 * @returns {{ id: string, durationSeconds: number, indexPath: string, projectDir: string } | null}
 *   null when `index.html` is absent or declares no `data-composition-id`.
 */
export function readAuthoredProject(projectDir) {
  const indexPath = path.join(projectDir, 'index.html')
  if (!fs.existsSync(indexPath)) return null
  let html
  try {
    html = fs.readFileSync(indexPath, 'utf8')
  } catch {
    return null
  }
  const idMatch = ID_RE.exec(html)
  if (!idMatch) return null
  const durMatch = DURATION_RE.exec(html)
  const durationSeconds = durMatch ? Number(durMatch[1]) : 0
  return { id: idMatch[1], durationSeconds, indexPath, projectDir }
}

const COMPONENT_RE = /^component:([A-Za-z0-9][A-Za-z0-9._-]*)$/

/** Raised when a component is mounted on a canvas aspect it was not authored for (UP-18a). */
export class AnimationAspectError extends AnimationProjectError {
  /**
   * @param {{ name: string, aspect: string[], canvas: string }} entry
   */
  constructor({ name, aspect, canvas }) {
    super(
      `component "${name}" is authored for ${aspect.join(', ')} but is mounted as an animation on a ` +
        `${canvas} canvas; a component authored for one aspect fills its own canvas, so the mount ` +
        `would push its text off screen. Author the animation for ${canvas}, or mount it in the ` +
        `format it declares.`,
    )
    this.name = 'AnimationAspectError'
    this.code = 'animation-aspect'
    this.component = name
    this.aspect = aspect
    this.canvas = canvas
  }
}

/**
 * Normalises an aspect declaration (`'16:9'`, `['1:1', '16x9']`) to canonical `W:H` labels.
 * Accepts `:` or `x`/`X` as the separator.
 * @param {unknown} aspect
 * @returns {string[]}
 */
export function normalizeAspect(aspect) {
  const list = Array.isArray(aspect) ? aspect : aspect === undefined || aspect === null || aspect === '' ? [] : [aspect]
  const out = []
  for (const item of list) {
    const m = /^\s*(\d+(?:\.\d+)?)\s*[:xX]\s*(\d+(?:\.\d+)?)\s*$/.exec(String(item ?? ''))
    if (!m) continue
    out.push(`${Number(m[1])}:${Number(m[2])}`)
  }
  return out
}

/**
 * The canonical label of a canvas's aspect ratio, e.g. `1920x1080` → `16:9`.
 * @param {number} width
 * @param {number} height
 * @returns {string | null} null when either side is not a positive number.
 */
export function canvasAspect(width, height) {
  const w = Number(width)
  const h = Number(height)
  if (!(w > 0) || !(h > 0)) return null
  const gcd = (a, b) => (b ? gcd(b, a % b) : a)
  // Round to whole pixels first: the engine emits whole-number canvases.
  const iw = Math.round(w)
  const ih = Math.round(h)
  const d = gcd(iw, ih) || 1
  return `${iw / d}:${ih / d}`
}

/**
 * The problems of mounting a component with a declared `aspect` on a canvas: none when
 * the component declares no aspect (metadata older than this rule, or "any canvas") or
 * names the canvas's own aspect.
 * @param {{ aspect?: unknown, width?: number, height?: number }} input
 * @returns {string[]}
 */
export function componentAspectProblems({ aspect, width, height }) {
  const declared = normalizeAspect(aspect)
  if (declared.length === 0) return []
  const canvas = canvasAspect(width, height)
  if (!canvas) return []
  if (declared.includes(canvas)) return []
  return [
    `authored for ${declared.join(', ')}, not for the ${canvas} canvas; ` +
      `the component would overflow off screen.`,
  ]
}

/**
 * Refuses a component mounted on a canvas aspect it was not authored for (UP-18a).
 * @param {{ name: string, aspect?: unknown, width?: number, height?: number }} input
 * @returns {true}
 */
export function assertComponentAspect({ name, aspect, width, height }) {
  const problems = componentAspectProblems({ aspect, width, height })
  if (problems.length === 0) return true
  throw new AnimationAspectError({
    name,
    aspect: normalizeAspect(aspect),
    canvas: canvasAspect(width, height),
  })
}

/**
 * Checks a Layer's inputs against the declared variables and types them for the mount.
 * Every given input must be declared; a declared variable with no `default` is required; a
 * `number` must be finite, a `boolean` `true` or `false`, an `enum` one of its option values.
 * The result holds every declared variable that has a value (given, else its default).
 * @param {Record<string, string>} inputs
 * @param {Array<{ id: string, type?: string, default?: unknown, options?: Array<{ value: unknown }> }>} declared
 * @param {string} where names the Layer and its project in every error
 * @returns {Record<string, unknown>}
 */
export function checkAnimationInputs(inputs, declared, where) {
  const byId = new Map(declared.map((v) => [v.id, v]))
  for (const name of Object.keys(inputs)) {
    if (!byId.has(name)) {
      throw new AnimationInputError(
        `${where}: input "${name}" is not declared (declared: ${declared.map((v) => v.id).join(', ') || 'none'})`,
      )
    }
  }
  const values = {}
  for (const variable of declared) {
    if (!Object.hasOwn(inputs, variable.id)) {
      if (!Object.hasOwn(variable, 'default'))
        throw new AnimationInputError(`${where}: required input "${variable.id}" is not given`)
      values[variable.id] = variable.default
      continue
    }
    const raw = inputs[variable.id]
    if (variable.type === 'number') {
      const n = Number(raw)
      if (raw.trim() === '' || !Number.isFinite(n)) {
        throw new AnimationInputError(
          `${where}: input "${variable.id}" must be a number, got "${raw}"`,
        )
      }
      values[variable.id] = n
    } else if (variable.type === 'boolean') {
      if (raw !== 'true' && raw !== 'false') {
        throw new AnimationInputError(
          `${where}: input "${variable.id}" must be true or false, got "${raw}"`,
        )
      }
      values[variable.id] = raw === 'true'
    } else if (variable.type === 'enum') {
      const allowed = (variable.options || []).map((o) => String(o?.value))
      if (!allowed.includes(raw)) {
        throw new AnimationInputError(
          `${where}: input "${variable.id}" must be one of ${allowed.join(', ')}, got "${raw}"`,
        )
      }
      values[variable.id] = raw
    } else {
      values[variable.id] = raw
    }
  }
  return values
}

/**
 * The mount problems of an authored project, checked before anything is spent.
 *
 * An authored project is mounted as a SUB-COMPOSITION (`data-composition-src`). In that mount
 * the rules scoped to `#root` are dropped, so a document that sizes `#root` in pixels and puts
 * its markup inside it renders against the viewport instead of the composition: displaced and
 * clipped, and only reported later as a layout QA failure (`text_occluded` / `content_overlap`).
 * The working shape is a `<template>` wrapping style, markup and scripts, with an explicit
 * absolutely positioned stage of a fixed pixel size inside it.
 * @param {string} html
 * @returns {string[]} one problem per violation; empty means the project can be mounted
 */
export function animationMountProblems(html) {
  const text = String(html)
  if (/<template[\s>]/i.test(text)) return []
  const problems = []
  const rootRule = /#root\s*\{([^}]*)\}/i.exec(text)?.[1] || ''
  const rootTag = /<div\b[^>]*\bid\s*=\s*["']root["'][^>]*>/i.exec(text)?.[0] || ''
  const sizesRoot =
    /\bwidth\s*:\s*[0-9.]+px/i.test(rootRule) ||
    /\bheight\s*:\s*[0-9.]+px/i.test(rootRule) ||
    /\bdata-width\s*=/i.test(rootTag)
  if (sizesRoot) {
    problems.push(
      'no <template> wrapper and #root is sized in pixels: mounted as a sub-composition the #root ' +
        'rules are dropped and the children resolve against the viewport. Wrap style, markup and ' +
        'scripts in <template> and anchor <div class="stage" style="position:absolute;left:0;top:0;' +
        'width:1920px;height:1080px"> inside it (references/overlay-slots.md).',
    )
  }
  return problems
}

/**
 * The project directory an `animation` Layer mounts: an authored directory relative to the
 * script, or the folder of the library component `component:<name>` names.
 */
function projectDirOf(layer, asset, { scriptDir, workspaceRoot, packageFloor }) {
  const component = COMPONENT_RE.exec(String(asset).trim())
  if (!component)
    return {
      projectDir: path.isAbsolute(asset) ? asset : path.resolve(scriptDir, asset),
      component: null,
    }
  const name = component[1]
  const { file, searched } = resolveLibrary({
    kind: 'components',
    ref: `components/${name}`,
    fromDir: scriptDir,
    root: workspaceRoot,
    packageFloor,
    throwOnMiss: false,
  })
  if (!file) {
    throw new AnimationProjectError(
      `animation Layer "${layer.name}": component "${name}" not found; searched:\n${(searched || []).map((p) => `  - ${p}`).join('\n')}`,
    )
  }
  return {
    projectDir: fs.statSync(file).isDirectory() ? file : path.dirname(file),
    component: name,
  }
}

/**
 * Reads the `aspect` a library component declares in its `COMPONENT.md` frontmatter.
 * Returns `{ aspect: [] }` when the document or the key is absent, which the aspect check
 * reads as "authored for any canvas" (metadata older than the rule).
 * @param {string} projectDir
 * @returns {{ aspect: string[] }}
 */
export function readComponentAspect(projectDir) {
  const mdPath = path.join(projectDir, 'COMPONENT.md')
  let text = null
  try {
    text = fs.readFileSync(mdPath, 'utf8')
  } catch {
    return { aspect: [] }
  }
  const fence = /^---\s*\r?\n([\s\S]*?)\r?\n---/.exec(text)
  if (!fence) return { aspect: [] }
  // A minimal, dependency-free read: `aspect: [1:1]`, `aspect: ["1:1", "16:9"]` or a
  // block list. The frontmatter is not re-serialised, so only this key is inspected.
  const body = fence[1]
  const inline = /^aspect\s*:\s*(.+)$/m.exec(body)
  if (inline) {
    const raw = inline[1].trim()
    if (/^\[.*\]$/.test(raw)) {
      return { aspect: raw.slice(1, -1).split(',').map((s) => s.replace(/^['"\s]+|['"\s]+$/g, '')).filter(Boolean) }
    }
    return { aspect: raw ? [raw.replace(/^['"]|['"]$/g, '')] : [] }
  }
  const block = /^aspect\s*:\s*$\r?\n((?:[ \t]*-[^\n]*\r?\n?)+)/m.exec(body)
  if (block) {
    const items = block[1]
      .split(/\r?\n/)
      .map((l) => /^\s*-\s*(.+)$/.exec(l)?.[1])
      .filter(Boolean)
      .map((s) => s.replace(/^['"\s]+|['"\s]+$/g, ''))
    return { aspect: items }
  }
  return { aspect: [] }
}

/**
 * Resolves every `animation` Layer to its authored project or library component, keyed by
 * scene id, and checks its inputs. A project directory with no readable `index.html` fails
 * loudly, and so does a component the library walk does not find.
 * @param {{ scenes: Array<{ id: string, layers?: object[] }>, scriptDir: string, workspaceRoot?: string, packageFloor?: string, width?: number, height?: number }} params
 *   `packageFloor` is the blueprint's `library/components` folder, the last library level.
 *   `width`/`height` are the target canvas: given them, a component mounted as an animation
 *   is checked against the aspect it declares (UP-18a). Omitted, the check cannot speak.
 * @returns {Record<string, Array<{ id: string, durationSeconds: number, sourceDir: string, layerSlug: string, component?: string, values?: Record<string, unknown> }>>}
 */
export function resolveAnimations({ scenes, scriptDir, workspaceRoot, packageFloor, width, height }) {
  /** @type {Record<string, Array<{ id: string, durationSeconds: number, sourceDir: string, layerSlug: string }>>} */
  const byScene = {}
  for (const sc of scenes || []) {
    const layers = (sc.layers || []).filter((l) => l.type === 'animation')
    if (layers.length === 0) continue
    const entries = []
    for (const layer of layers) {
      const asset = layer.properties?.layer_asset_source
      if (!asset) {
        throw new AnimationProjectError(`animation Layer "${layer.name}" has no asset::`)
      }
      const { projectDir, component } = projectDirOf(layer, asset, {
        scriptDir,
        workspaceRoot,
        packageFloor,
      })
      const project = readAuthoredProject(projectDir)
      if (!project) {
        throw new AnimationProjectError(
          `animation project not found for Layer "${layer.name}": expected ${path.join(projectDir, 'index.html')}`,
        )
      }
      const projectHtml = fs.readFileSync(project.indexPath, 'utf8')
      // UP-18a: a component declares `aspect` in its COMPONENT.md. Mounting a 1:1 title on a
      // 16:9 canvas is what pushed Hombre Décimo's title off screen, so it is refused here.
      if (component) assertComponentAspect({ name: component, ...readComponentAspect(projectDir), width, height })
      const mountProblems = animationMountProblems(projectHtml)
      if (mountProblems.length > 0) {
        throw new AnimationProjectError(
          `animation Layer "${layer.name}" (${project.indexPath}) cannot be mounted: ${mountProblems.join(' ')}`,
        )
      }
      const inputs = layer.properties?.layer_inputs
      // A component is always checked; an authored project only when the Layer gives inputs,
      // so a Layer without inputs mounts its project exactly as before.
      const values =
        inputs || component
          ? checkAnimationInputs(
              inputs || {},
              readVariables(projectHtml),
              `animation Layer "${layer.name}" (${project.indexPath})`,
            )
          : null
      entries.push({
        id: project.id,
        durationSeconds: project.durationSeconds,
        sourceDir: projectDir,
        layerSlug: layer.slug,
        // Kept so `assertAnimationIds` can tell "a mount of the component it names"
        // from "a different animation reusing a component's id" (UP-18a).
        ...(component ? { component } : {}),
        ...(values ? { values } : {}),
      })
    }
    byScene[sc.id] = entries
  }
  return byScene
}

/**
 * Asserts every authored id is unique across the emitted root (design D8): it must
 * differ from every scene slug, the root composition id, every component id and
 * every other animation id.
 * @param {{ animations: Record<string, Array<{ id: string }>>, sceneSlugs?: string[], rootId?: string | null, componentIds?: string[] }} params
 * @returns {true}
 */
export function assertAnimationIds({
  animations,
  sceneSlugs = [],
  rootId = null,
  componentIds = [],
}) {
  const sceneSet = new Set(sceneSlugs)
  const componentSet = new Set(componentIds)
  const seen = new Map()
  for (const [sceneId, entries] of Object.entries(animations || {})) {
    for (const entry of entries || []) {
      const { id } = entry
      if (rootId && id === rootId) {
        throw new AnimationIdCollisionError({ id, other: rootId, kind: 'root composition' })
      }
      if (sceneSet.has(id)) {
        throw new AnimationIdCollisionError({ id, other: id, kind: 'scene slug' })
      }
      // A Layer that MOUNTS a library component legitimately carries that component's id:
      // the mount and the overlay slot are the same component, not two different things.
      // Only a DIFFERENT animation reusing a component's id is a collision (UP-18a).
      if (componentSet.has(id) && entry.component !== id) {
        throw new AnimationIdCollisionError({ id, other: id, kind: 'component' })
      }
      // The SAME project mounted by several scenes is one staged copy with one
      // namespaced host per mount; two DIFFERENT projects sharing an id collide.
      const prior = seen.get(id)
      if (
        prior &&
        !(
          entry.sourceDir &&
          prior.sourceDir &&
          path.resolve(entry.sourceDir) === path.resolve(prior.sourceDir)
        )
      ) {
        throw new AnimationIdCollisionError({ id, other: prior.sceneId, kind: 'animation' })
      }
      if (!prior) seen.set(id, { sceneId, sourceDir: entry.sourceDir })
    }
  }
  return true
}
