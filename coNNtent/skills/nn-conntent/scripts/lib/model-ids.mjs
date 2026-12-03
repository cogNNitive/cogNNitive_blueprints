/**
 * nn-conntent/scripts/lib/model-ids.mjs
 *
 * Catalog-aware field validator (HD-10, PI-35). A model id field (`image_model`,
 * `avatar_model`, `voice_model`) holds a free string in every document, so a typo such as
 * `wavespace-ai/z-image/turbo` used to pass the proposal and fail late. The pre-compile guard
 * checks every value, at every level (defaults bags, Presets, the document's own elements),
 * against the merged catalog, and names the closest known id.
 *
 * `voice` is not checked here: the cascade already refuses an unknown voice (`unknown-voice`).
 *
 * Zero external dependencies. ESM module.
 */

import { loadMergedCatalog, resolveModel } from './catalog.mjs';
import { normalizeModelId, resolveWorkspace } from './video-guard.mjs';

export const UNKNOWN_MODEL_ID = 'unknown-model-id';

/** Fields whose value must name a catalog Model, with the capability they expect. */
export const MODEL_ID_FIELDS = { image_model: 'image', avatar_model: 'avatar', voice_model: 'tts' };

function distance(a, b) {
  const prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let diag = prev[0];
    prev[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const up = prev[j];
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1));
      diag = up;
    }
  }
  return prev[b.length];
}

/**
 * The closest catalog slug or api_id to `value`, or null when nothing is close enough
 * (edit distance above a third of the value's length, at least 3).
 * @returns {string|null}
 */
export function suggestModelId(catalog, value) {
  const needle = String(value ?? '').trim().toLowerCase();
  if (!needle) return null;
  const known = new Set();
  for (const [slug, model] of Object.entries(catalog?.models || {})) {
    known.add(slug);
    if (model?.api_id) known.add(String(model.api_id));
  }
  let best = null;
  let bestDistance = Infinity;
  for (const id of known) {
    const d = distance(needle, id.toLowerCase());
    if (d < bestDistance) {
      best = id;
      bestDistance = d;
    }
  }
  return bestDistance <= Math.max(3, Math.floor(needle.length / 3)) ? best : null;
}

function isKnown(catalog, value) {
  try {
    resolveModel(catalog, normalizeModelId(String(value).trim()));
    return true;
  } catch {
    return false;
  }
}

function* fieldSources({ model, bags }) {
  for (const [level, bag] of Object.entries(bags || {})) {
    if (level === 'presetIndex' || !bag || typeof bag !== 'object' || Array.isArray(bag)) continue;
    yield { where: `${level} defaults`, fields: bag };
  }
  for (const source of bags?.presetIndex?.sources || []) {
    for (const preset of source?.elements?.Preset || []) {
      yield { where: `Preset "${preset.name}"${source.doc ? ` (${source.doc})` : ''}`, fields: preset.fields || {} };
    }
  }
  for (const [concept, list] of Object.entries(model?.elements || {})) {
    if (concept === 'Preset' || !Array.isArray(list)) continue;
    for (const element of list) yield { where: `${concept} "${element?.name}"`, fields: element?.fields || {} };
  }
}

/**
 * @param {{ model: object, bags?: object, catalog: object }} input
 * @returns {Array<{ code: string, message: string, field: string, value: string, suggestion: string|null }>}
 */
export function validateModelIds({ model, bags = {}, catalog }) {
  if (!catalog?.models) return [];
  const errors = [];
  const seen = new Set();
  for (const { where, fields } of fieldSources({ model, bags })) {
    for (const field of Object.keys(MODEL_ID_FIELDS)) {
      const raw = fields[field];
      if (raw === undefined || raw === null || typeof raw === 'object') continue;
      const value = String(raw).trim();
      if (!value || isKnown(catalog, value)) continue;
      const key = `${field}|${value}|${where}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const suggestion = suggestModelId(catalog, value);
      errors.push({
        code: UNKNOWN_MODEL_ID,
        field,
        value,
        suggestion,
        message:
          `${field}:: ${value} (${where}) is not in the merged catalog` +
          (suggestion ? `; did you mean ${suggestion}?` : '.') +
          ' Nothing was spent.',
      });
    }
  }
  return errors;
}

/** The merged catalog for the domaiNN above `scriptDir`, or null when it cannot be read. */
export function catalogForScriptDir(scriptDir) {
  try {
    return loadMergedCatalog({ domainRoot: resolveWorkspace(scriptDir).root });
  } catch {
    return null;
  }
}
