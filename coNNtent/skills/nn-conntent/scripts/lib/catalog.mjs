/**
 * nn-conntent/scripts/lib/catalog.mjs
 *
 * The merged model catalog: the blueprint's dated reference catalog plus the domaiNN overlay
 * (`<root>/model-catalog_NN.md`), merged per Model slug with the overlay winning. One merged
 * catalog feeds the guard, the estimator, the picklists and the provider routes (design A9/A14,
 * capability video-model-catalog).
 *
 * Parsing goes through the core mirror (`parseKnowledge`); no private reader.
 */

import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { findBlueprintPackage } from './video-scope.mjs'

const require = createRequire(import.meta.url)
const { parseKnowledge } = require('./nn-core.generated.cjs')

/**
 * The packaged layout's catalog: `<blueprint package>/catalog/model-catalog_coNNtent_NN.md`,
 * four directories above this file. That is only one of the layouts a skill can be installed
 * in (`<root>/skills/<name>/`); an install elsewhere (`~/.config/opencode/skills/nn-conntent/`)
 * resolves four directories above to a tree with no `catalog/` at all. Resolution therefore
 * goes through `resolveReferenceCatalog()`, which anchors on the environment, then on the
 * domaiNN that vendors the blueprint, then on this packaged path — and fails loudly.
 */
export const REFERENCE_CATALOG = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  '..',
  '..',
  '..',
  'catalog',
  'model-catalog_coNNtent_NN.md',
)
export const REFERENCE_CATALOG_FILENAME = 'model-catalog_coNNtent_NN.md'
/** The explicit anchor: an absolute path to the blueprint's reference catalog. */
export const REFERENCE_CATALOG_ENV = 'NN_CONTENT_CATALOG'
export const OVERLAY_FILENAME = 'model-catalog_NN.md'
export const DEFAULT_STALE_AFTER_DAYS = 90

/** The Provider field naming the environment variable that holds the credential. */
export const PROVIDER_CREDENTIAL_FIELD = 'env_key'
/** The catalog names no credential variable at all, so no provider call could ever be authorized. */
export const CATALOG_NO_PROVIDER_CREDENTIAL = 'catalog-no-provider-credential'

export class CatalogError extends Error {
  constructor(code, message) {
    super(message)
    this.name = 'CatalogError'
    this.code = code
  }
}

/** Parses a catalog keyed list (`[a=b, c=d]`) into an object; an entry without `=` is an error. */
export function parseKeyedList(value, what) {
  const out = {}
  const items = Array.isArray(value)
    ? value
    : value === undefined || value === null || String(value).trim() === ''
      ? []
      : [value]
  for (const item of items) {
    const text = String(item).trim()
    const eq = text.indexOf('=')
    if (eq <= 0)
      throw new CatalogError(
        'invalid-keyed-list',
        `${what} entry "${text}" is not a key=value pair.`,
      )
    out[text.slice(0, eq).trim()] = text.slice(eq + 1).trim()
  }
  return out
}

const asList = (value) =>
  Array.isArray(value) ? value.map(String) : value === undefined ? [] : [String(value)]

/**
 * Where a workspace vendors the blueprint (`<root>/<blueprints_dir>/coNNtent/catalog/...`).
 * @param {string} domainRoot
 */
function vendoredCatalogPath(domainRoot) {
  const candidates = [
    path.join(
      domainRoot,
      'specs',
      'bluepriNNts',
      'coNNtent',
      'catalog',
      REFERENCE_CATALOG_FILENAME,
    ),
    path.join(
      domainRoot,
      '.agents',
      'bluepriNNts',
      'coNNtent',
      'catalog',
      REFERENCE_CATALOG_FILENAME,
    ),
    path.join(domainRoot, 'bluepriNNts', 'coNNtent', 'catalog', REFERENCE_CATALOG_FILENAME),
  ]
  for (const c of candidates) {
    if (fs.existsSync(c)) return c
  }
  return candidates[0]
}

/**
 * Locates the blueprint's reference catalog, in order: the explicit `NN_CONTENT_CATALOG`
 * anchor, the domaiNN's own vendored copy, then the packaged layout. A skill installed
 * outside the blueprint package has no packaged catalog four directories above it, so the
 * first two anchors are what make it usable there — and when none resolves, this throws
 * instead of letting a caller run against an empty catalog.
 * @param {{ domainRoot?: string|null }} [options]
 * @returns {string} an existing absolute path
 */
export function resolveReferenceCatalog({ domainRoot = null } = {}) {
  const env = process.env[REFERENCE_CATALOG_ENV]
  /** @type {Array<{ anchor: string, path: string }>} */
  const candidates = []
  if (env && String(env).trim() !== '')
    candidates.push({ anchor: REFERENCE_CATALOG_ENV, path: path.resolve(String(env)) })
  if (domainRoot) candidates.push({ anchor: 'domaiNN', path: vendoredCatalogPath(domainRoot) })
  try {
    const pkg = findBlueprintPackage()
    candidates.push({
      anchor: 'blueprintPackage',
      path: path.join(pkg, 'catalog', REFERENCE_CATALOG_FILENAME),
    })
  } catch {}
  candidates.push({ anchor: 'package', path: REFERENCE_CATALOG })
  for (const candidate of candidates) {
    if (fs.existsSync(candidate.path)) return candidate.path
  }
  throw new CatalogError(
    'reference-catalog-missing',
    'The blueprint reference catalog was not found, and an empty catalog is never used ' +
      '(every provider credential and price would silently resolve to nothing). Tried:\n' +
      candidates.map((c) => `  - ${c.anchor}: ${c.path}`).join('\n') +
      `\nSet ${REFERENCE_CATALOG_ENV} to the blueprint's ${REFERENCE_CATALOG_FILENAME}, ` +
      'or install this skill inside the blueprint package.',
  )
}

/**
 * Reads and parses one catalog document. An unreadable or empty document is a named error:
 * a catalog that parses to no Models would authorize no price and no credential.
 * @param {string} file
 * @param {string} what
 */
function readCatalogDocument(file, what) {
  let text
  try {
    text = fs.readFileSync(file, 'utf8')
  } catch (err) {
    throw new CatalogError(
      'reference-catalog-missing',
      `Cannot read the ${what} at ${file}: ${err.message}`,
    )
  }
  const parsed = parseCatalog(text)
  if (Object.keys(parsed.models).length === 0) {
    throw new CatalogError(
      'reference-catalog-empty',
      `The ${what} at ${file} declares no Model; refusing to run against an empty catalog.`,
    )
  }
  return parsed
}

/** Parses a catalog document into `{ providers, models, voices, allowlistMode }`, keyed by slug. */
export function parseCatalog(text) {
  const parsed = parseKnowledge(String(text ?? ''))
  const collect = (concept) => {
    const out = {}
    for (const element of parsed.elements.get(concept) || []) {
      const fields = element.fields || {}
      const slug = element.slug || element.name
      out[slug] = {
        slug,
        name: element.name,
        ...fields,
        ...(Array.isArray(fields.controls) ? { controls: fields.controls.map(String) } : {}),
        ...(Array.isArray(fields.sizes) ? { sizes: fields.sizes.map(String) } : {}),
        ...(Array.isArray(fields.resolutions)
          ? { resolutions: fields.resolutions.map(String) }
          : {}),
        ...(Array.isArray(fields.prices_by_resolution)
          ? { prices_by_resolution: fields.prices_by_resolution.map(String) }
          : {}),
      }
    }
    return out
  }
  const rawAllowlistMode = parsed.frontmatter?.allowlist_mode ?? parsed.frontmatter?.allowlistMode ?? null
  const allowlistMode =
    rawAllowlistMode !== null && rawAllowlistMode !== undefined && String(rawAllowlistMode).trim() !== ''
      ? String(rawAllowlistMode).trim().toLowerCase()
      : null
  return {
    providers: collect('Provider'),
    models: collect('Model'),
    voices: collect('Voice'),
    allowlistMode,
  }
}

/** Error codes for catalog Voice validation (D-K6). */
export const VOICE_LANGUAGE_REQUIRED = 'voice-language-required'
export const INVALID_LANGUAGE_CODE = 'invalid-language-code'

/**
 * Validates every catalog Voice carries a required `language` as an ISO 639-1 lowercase
 * two-letter code (conntent-model-catalog "Blueprint Ships A Dated Reference Catalog").
 * @param {{ voices: Record<string, { slug?: string, language?: string }> }} parsed
 * @returns {true}
 */
export function validateCatalogVoices(parsed) {
  for (const [slug, voice] of Object.entries(parsed?.voices || {})) {
    const lang = voice?.language
    if (lang === undefined || lang === null || String(lang).trim() === '') {
      const err = new Error(
        `voice-language-required: catalog Voice "${slug}" must declare a language (ISO 639-1 lowercase two-letter code)`,
      )
      err.code = VOICE_LANGUAGE_REQUIRED
      throw err
    }
    if (!/^[a-z]{2}$/.test(String(lang).trim().toLowerCase())) {
      const err = new Error(
        `invalid-language-code: catalog Voice "${slug}" declares language "${lang}"; use the ISO 639-1 lowercase two-letter code (for example es or en)`,
      )
      err.code = INVALID_LANGUAGE_CODE
      throw err
    }
  }
  return true
}

/** A Model must be complete enough to be priced, allowed and called. */
const REQUIRED_MODEL_FIELDS = [
  'provider',
  'api_id',
  'capability',
  'price',
  'price_unit',
  'price_date',
]

/**
 * Merges Provider maps per slug, reference first. An overlay Provider only wins on the
 * fields it actually sets: a stale overlay copy that predates a field such as env_key
 * must not erase the reference value, or the domain can never authorize a call.
 * @param {Record<string, object>} [reference]
 * @param {Record<string, object>} [overlay]
 */
function mergeProviders(reference, overlay) {
  const out = { ...(reference || {}) }
  for (const [key, provider] of Object.entries(overlay || {})) {
    if (!provider || typeof provider !== 'object') {
      out[key] = provider
      continue
    }
    out[key] = { ...(out[key] || {}), ...provider }
  }
  return out
}

/**
 * Merges reference and overlay per Model slug; the overlay wins and an overlay-only Model must
 * declare every field.
 *
 * Allowlist mode (UP-14):
 * - Default (`extend`): having a domain `model-catalog_NN.md` overlay (for example adding one
 *   voice or overriding one model) extends the reference catalog rather than silently blocking
 *   all reference `status:: active` models. Active reference models remain allowed unless the
 *   overlay explicitly sets `allowed:: false` or `status:: blocked` on them; overlay models are
 *   allowed unless they set `allowed:: false` or `status:: blocked`.
 * - Explicit `strict` (`allowlist_mode: strict` in overlay frontmatter or `{ allowlistMode: 'strict' }`):
 *   only models with `allowed:: true` are allowed.
 *
 * Overlay entries take precedence over reference entries in `resolveModel(catalog, api_id)` even
 * when the overlay uses a different slug for the same `api_id`.
 * @param {object} reference
 * @param {object|null} [overlay]
 * @param {{ allowlistMode?: 'extend' | 'strict' | null }} [options]
 * @returns {{ providers: object, models: object, voices: object, allowed: string[], allowlistMode: 'extend'|'strict', overlayModelSlugs: string[] }}
 */
export function mergeCatalog(reference, overlay = null, options = {}) {
  const models = { ...reference.models }
  const overlayModelSlugs = []
  for (const [slug, override] of Object.entries(overlay?.models || {})) {
    let base = models[slug] || null
    if (!base) {
      const slugNoVer = slug
        .replace(/-\d+(?:-\d+)*-/, '-')
        .replace(/[-_.]/g, '')
        .toLowerCase()
      for (const [k, v] of Object.entries(models)) {
        const kNoVer = k
          .replace(/-\d+(?:-\d+)*-/, '-')
          .replace(/[-_.]/g, '')
          .toLowerCase()
        if (kNoVer === slugNoVer) {
          base = v
          break
        }
      }
    }
    const merged = { ...(base || {}), ...override }
    for (const field of REQUIRED_MODEL_FIELDS) {
      const value = merged[field]
      if (value === undefined || value === null || String(value).trim() === '') {
        throw new CatalogError(
          'incomplete-model',
          `Model "${slug}" must declare ${field} (overlay-only models declare every field).`,
        )
      }
    }
    models[slug] = merged
    overlayModelSlugs.push(slug)
  }
  const rawMode =
    options?.allowlistMode ?? overlay?.allowlistMode ?? overlay?.allowlist_mode ?? 'extend'
  const allowlistMode = String(rawMode || 'extend').trim().toLowerCase() === 'strict' ? 'strict' : 'extend'
  const overlaySlugSet = new Set(overlayModelSlugs)
  const allowed = []
  for (const [slug, model] of Object.entries(models)) {
    const explicitlyAllowed = model.allowed === true || model.allowed === 'true'
    const explicitlyDenied = model.allowed === false || model.allowed === 'false'
    const isBlocked = String(model.status || '').trim().toLowerCase() === 'blocked'
    let isAllowed
    if (allowlistMode === 'strict' && overlay) {
      isAllowed = explicitlyAllowed
    } else {
      isAllowed =
        explicitlyAllowed ||
        (!explicitlyDenied &&
          !isBlocked &&
          (model.status === 'active' || overlaySlugSet.has(slug)))
    }
    if (isAllowed) allowed.push(slug)
  }
  allowed.sort()
  return {
    providers: mergeProviders(reference.providers, overlay?.providers),
    models,
    voices: { ...reference.voices, ...(overlay?.voices || {}) },
    allowed,
    allowlistMode,
    overlayModelSlugs,
  }
}

/**
 * Resolves a model slug or api_id; unknown ids fail before any spend.
 * Overlay entries win over reference entries when two slugs share the same `api_id`.
 */
export function resolveModel(catalog, idOrSlug) {
  const key = String(idOrSlug ?? '').trim()
  if (!key) throw new CatalogError('unknown-model', 'No model was resolved.')
  if (catalog.models[key]) return catalog.models[key]
  const overlaySlugs = Array.isArray(catalog.overlayModelSlugs) ? catalog.overlayModelSlugs : []
  for (const slug of overlaySlugs) {
    const m = catalog.models[slug]
    if (m && String(m.api_id) === key) return m
  }
  const byApiId = Object.values(catalog.models).find((m) => String(m.api_id) === key)
  if (byApiId) return byApiId
  throw new CatalogError(
    'unknown-model',
    `Model "${key}" is not in the merged catalog (known: ${Object.keys(catalog.models).sort().join(', ')}).`,
  )
}

const blank = (value) => value === undefined || value === null || String(value).trim() === ''

/** A Provider that needs no credential: the offline/file transport (api_base beginning file:). */
function isLocalProvider(provider) {
  return /^file:/i.test(String(provider?.api_base ?? '').trim())
}

/** Every credential variable the catalog's Providers name (a Provider that names none is skipped). */
export function providerCredentialKeys(catalog) {
  return Object.values(catalog?.providers || {})
    .map((provider) => provider?.[PROVIDER_CREDENTIAL_FIELD])
    .filter((key) => !blank(key))
    .map(String)
}

/**
 * Refuses, before any call, a catalog that cannot authorize one: no Provider names a
 * credential, or the Model's Provider declares no complete transport (its `env_key`).
 * Without this a stale catalog is indistinguishable from "the key happens to be unset", so a
 * TTS run stores silence and the pipeline only fails later, at caption alignment.
 *
 * A complete catalog whose key is merely unset is NOT refused here: that is the documented
 * offline placeholder. `sourcePath` is named because replacing that file is the repair.
 *
 * @param {{ providers?: object, models?: object }} catalog merged catalog
 * @param {string} [idOrSlug] the Model the call names (a model the catalog omits is not refused)
 * @param {string} [sourcePath] the catalog file the merged catalog was read from
 * @returns {string | null} the credential variable the Model resolves, when it is declared
 */
export function assertCredentialResolvable(catalog, idOrSlug, sourcePath = REFERENCE_CATALOG) {
  if (providerCredentialKeys(catalog).length === 0) {
    const providers = Object.values(catalog?.providers || {})
    const offenders = providers.filter((provider) => !isLocalProvider(provider))
    const shape =
      providers.length === 0
        ? 'it declares no Provider element'
        : offenders.length === 0
          ? 'only its local (file:) Provider needs no credential'
          : `its ${providers.length} Provider element(s) name no ${PROVIDER_CREDENTIAL_FIELD} (offending: ${offenders.map((provider) => provider?.slug || provider?.name || '?').join(', ')})`
    throw new CatalogError(
      CATALOG_NO_PROVIDER_CREDENTIAL,
      `The reference catalog ${sourcePath} cannot authorize a provider call: ${shape}, so no credential ` +
        `variable can resolve and every TTS call would store silence instead of speech. Replace that file ` +
        `with the blueprint catalog (bluepriNNts/coNNtent/catalog/model-catalog_coNNtent_NN.md): an installed ` +
        `skill can resolve a stale sibling copy under ~/.agents/catalog/.`,
    )
  }
  let model = null
  try {
    model = resolveModel(catalog, idOrSlug)
  } catch {
    return null
  }
  const provider = (catalog.providers || {})[String(model.provider)]
  if (!provider) return null
  if (blank(provider[PROVIDER_CREDENTIAL_FIELD])) {
    throw new CatalogError(
      'incomplete-provider',
      `Provider "${provider.slug}" must declare ${PROVIDER_CREDENTIAL_FIELD} before any of its models is ` +
        `called (catalog ${sourcePath}).`,
    )
  }
  return String(provider[PROVIDER_CREDENTIAL_FIELD])
}

/** Refuses a model the domaiNN does not allow, before any spend. */
export function assertModelAllowed(catalog, idOrSlug) {
  const model = resolveModel(catalog, idOrSlug)
  if (!catalog.allowed.includes(model.slug)) {
    throw new CatalogError(
      'model-not-allowed',
      `Model "${model.slug}" is not allowed by the domaiNN overlay (allowed: ${catalog.allowed.join(', ')}). Add it to model-catalog_NN.md before spending.`,
    )
  }
  if (String(model.status) === 'blocked') {
    throw new CatalogError(
      'model-blocked',
      `Model "${model.slug}" is status:: blocked in the merged catalog.`,
    )
  }
  if (model.price === undefined || model.price === null || model.price === '') {
    throw new CatalogError(
      'unpriced-model',
      `Model "${model.slug}" has no price in the merged catalog.`,
    )
  }
  return model
}

/**
 * Refuses an `image_size` the resolved image Model does not offer (design A7). A Model with
 * no declared `sizes` is not constrained; a declared list is authoritative.
 */
export function assertImageSize(catalog, idOrSlug, size) {
  const model = resolveModel(catalog, idOrSlug)
  const sizes = sizesOf(model)
  const value = String(size)
  if (sizes.length > 0 && !sizes.includes(value)) {
    throw new CatalogError(
      'unsupported-size',
      `image_size "${value}" is not offered by ${model.slug} (sizes: ${sizes.join(', ')}).`,
    )
  }
  return value
}
/** True when a price dated `priceDate` is older than `staleAfterDays`. */
export function isPriceStale(
  priceDate,
  { now = new Date(), staleAfterDays = DEFAULT_STALE_AFTER_DAYS } = {},
) {
  const then = Date.parse(String(priceDate))
  if (Number.isNaN(then)) return true
  return now.getTime() - then > staleAfterDays * 24 * 3600 * 1000
}

/** Reads the domaiNN overlay next to the domain root, when present. */
export function loadOverlay(domainRoot) {
  if (!domainRoot) return null
  const file = path.join(domainRoot, OVERLAY_FILENAME)
  if (!fs.existsSync(file)) return null
  return parseCatalog(fs.readFileSync(file, 'utf8'))
}

/**
 * Loads the merged catalog for a workspace.
 * @param {{ domainRoot?: string, referencePath?: string, overlay?: object|null }} [options]
 */
export function loadMergedCatalog({ domainRoot, referencePath, overlay } = {}) {
  const reference = readCatalogDocument(
    referencePath || resolveReferenceCatalog({ domainRoot }),
    'reference catalog',
  )
  const overlayDoc = overlay === undefined ? loadOverlay(domainRoot) : overlay
  return mergeCatalog(reference, overlayDoc)
}

/** The merged catalog's voices as the registry the TTS layer expects (slug -> voice). */
export function voiceRegistryOf(catalog) {
  const out = {}
  for (const [slug, voice] of Object.entries((catalog && catalog.voices) || {})) {
    if (!voice || !voice.voice_id) continue
    out[slug] = { voice_id: voice.voice_id, language: voice.language, pending: false }
  }
  return out
}

/** Error code when a catalog model declares `capability:: video` (D-K7). */
export const UNSUPPORTED_CAPABILITY = 'unsupported-capability'

/** Error codes for voice-language validation (D-K6). */
export const LANGUAGE_VOICE_MISMATCH = 'voice-language-mismatch'
export const UNKNOWN_VOICE = 'unknown-voice'
export const MISSING_VOICE = 'missing-voice'

/**
 * Enforces that a narrated scene has a resolved Voice before spend; there is no package
 * default `voice` (Q4). A scene with no narration needs no voice.
 * @param {{ narration?: string, voiceSlug: string | null | undefined }} input
 * @returns {true}
 */
export function assertVoiceResolved({ narration, voiceSlug }) {
  const hasNarration = String(narration || '').trim() !== ''
  const hasVoice = typeof voiceSlug === 'string' && String(voiceSlug).trim() !== ''
  if (hasNarration && !hasVoice) {
    const err = new Error(
      'missing-voice: the scene has narration but no resolved voice; declare `voice::` on the scene, series, character or domain before spend',
    )
    err.code = MISSING_VOICE
    throw err
  }
  return true
}

/**
 * Validates the resolved Voice against the episode's language before spend: the Voice's
 * `language` MUST equal the episode `language`, and the slug MUST exist in the catalog.
 * (capability conntent-model-catalog "Voices Carry A Language And Must Match The
 * Episode".)
 * @param {{ voices: Record<string, { slug?: string, language?: string }>, language: string, voiceSlug: string }} input
 * @returns {true}
 */
export function validateVoiceLanguage({ voices, language, voiceSlug }) {
  const entry = voices && Object.hasOwn(voices, voiceSlug) ? voices[voiceSlug] : null
  if (!entry) {
    const err = new Error(`unknown-voice: no Voice "${voiceSlug}" in the merged catalog`)
    err.code = UNKNOWN_VOICE
    throw err
  }
  const voiceLang = String(entry.language || '')
    .toLowerCase()
    .trim()
  const epLang = String(language || '')
    .toLowerCase()
    .trim()
  if (voiceLang !== epLang) {
    const err = new Error(
      `voice-language-mismatch: Voice "${voiceSlug}" is ${voiceLang || '(no language)'} but the episode is ${epLang}`,
    )
    err.code = LANGUAGE_VOICE_MISMATCH
    throw err
  }
  return true
}

/**
 * Builds the merged catalog from model arrays and rejects any `capability:: video`
 * model before spend. (capability conntent-model-catalog "Video Capability Is Not
 * Supported Yet".) Each model is `{ slug, capability, ... }`.
 * @param {{ reference?: Array<{slug: string, capability: string}> , overlay?: Array<{slug: string, capability: string}> }} input
 */
export function buildMergedCatalog({ reference = [], overlay = [] } = {}) {
  for (const model of [...reference, ...overlay]) {
    if (String(model.capability || '').toLowerCase() === 'video') {
      const err = new Error(
        `generated video clips are not supported yet: model "${model.slug}" declares capability:: video. ` +
          `Remove it from the catalog or use a tts/image/avatar model.`,
      )
      err.code = UNSUPPORTED_CAPABILITY
      throw err
    }
  }
  const toModels = (arr) =>
    arr.reduce((acc, m) => {
      acc[m.slug] = { ...m }
      return acc
    }, {})
  return mergeCatalog(
    { models: toModels(reference), providers: {}, voices: {} },
    { models: toModels(overlay), providers: {}, voices: {} },
  )
}

/** The catalog's `sizes` for an image model, used to validate `image_size`. */
export function sizesOf(model) {
  return asList(model?.sizes)
}

/**
 * The catalog's `resolutions` for an avatar model, used to validate `avatar_resolution`.
 * The first declared value is the model's default.
 */
export function resolutionsOf(model) {
  return asList(model?.resolutions)
}

/**
 * Optional per-resolution pricing table on a catalog Model (`prices_by_resolution:: [480p=0.02, 768p=0.04]`).
 * Returns a map of lowercase resolution label -> finite non-negative USD number.
 * @param {object | null | undefined} model
 * @returns {Record<string, number>}
 */
export function pricesByResolutionOf(model) {
  const raw = model?.prices_by_resolution
  if (raw === undefined || raw === null || raw === '') return {}
  let entries
  if (typeof raw === 'object' && !Array.isArray(raw)) {
    entries = Object.entries(raw)
  } else {
    let items
    if (Array.isArray(raw)) {
      items = raw
    } else {
      const text = String(raw).trim()
      const inner = text.startsWith('[') && text.endsWith(']') ? text.slice(1, -1) : text
      items = inner.split(',').map((s) => s.trim()).filter(Boolean)
    }
    entries = Object.entries(parseKeyedList(items, 'prices_by_resolution'))
  }
  const out = {}
  for (const [res, priceRaw] of entries) {
    const key = String(res).trim().toLowerCase()
    const num = Number(priceRaw)
    if (!key || !Number.isFinite(num) || num < 0) {
      throw new CatalogError(
        'invalid-price-by-resolution',
        `prices_by_resolution entry "${res}=${priceRaw}" must map a resolution to a non-negative number.`,
      )
    }
    out[key] = num
  }
  return out
}

/**
 * Optional provider minimum billing on a catalog Model (`min_billed_seconds:: 5`, PI-40): a
 * per-second Model bills a shorter clip as this many seconds. Returns 0 when undeclared.
 * @param {object | null | undefined} model
 * @returns {number}
 */
export function minBilledSecondsOf(model) {
  const raw = model?.min_billed_seconds
  if (raw === undefined || raw === null || String(raw).trim() === '') return 0
  const num = Number(raw)
  if (!Number.isFinite(num) || num < 0) {
    throw new CatalogError(
      'invalid-min-billed-seconds',
      `min_billed_seconds "${raw}" on Model "${model?.slug || model?.api_id || '?'}" must be a non-negative number.`,
    )
  }
  return num
}
