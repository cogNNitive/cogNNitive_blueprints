/**
 * nn-conntent/scripts/lib/preview-subject.mjs
 *
 * The per-scene preview subject the preview gate hashes: what the reviewer heard and
 * saw, never the avatar clip (capability conntent-review-gates; design D-P1).
 *
 * The cache keys come from the SAME helpers the synthesizer uses, so the gate cannot
 * drift from the cache (ttsCacheKeyFor / imageCacheKeyFor).
 *
 * Zero external dependencies. ESM module.
 */

import path from 'node:path';
import { previewSubject, reviewHash } from './review-hash.mjs';
import { evaluateGate } from './gates.mjs';
import { ttsCacheKeyFor } from './avatar-jobs.mjs';
import { imageCacheKeyFor, imageModelsFor } from './image-options.mjs';
import { loadKnowledgeModel } from './knowledge-model.mjs';
import { loadCascadeBags, withScriptPresets } from './video-scope.mjs';
import { lowerEpisode, scriptSubjectsFromScenes } from './review-subject.mjs';
import { resolve as cascadeResolve } from './cascade.mjs';
import { loadGuardWithVoices } from './guard-config.mjs';
import { loadMergedCatalog } from './catalog.mjs';
import { normalizeModelId, resolveDefaultCacheDir, resolveWorkspace } from './video-guard.mjs';
import { CacheManager } from '../cache-manager.mjs';
import { planHashesOf, readPlanFile } from './plan.mjs';

/**
 * The normalized model choices every preview-hash consumer shares (console data module
 * and `produce` pipeline), including effective `imageSize` so image cache keys match
 * compile and the estimator.
 *
 * @param {{ bags?: object, parsed?: object|null, domainRoot?: string|null }} [input]
 * @returns {{ image: string, imageSize?: string, tts: string, avatar: string }}
 */
export function resolvePreviewModels({ bags = {}, parsed = null, domainRoot = null } = {}) {
  let image = normalizeModelId(cascadeResolve('image_model', bags).value);
  let imageSize;
  try {
    const catalog = loadMergedCatalog({ domainRoot });
    const resolved = imageModelsFor({ bags, parsed, catalog });
    image = resolved.image;
    imageSize = resolved.imageSize;
  } catch {
    // Keep the cascaded image model if catalog sizing cannot resolve in read-only views.
  }
  return {
    image,
    ...(imageSize ? { imageSize } : {}),
    tts: normalizeModelId(cascadeResolve('voice_model', bags).value),
    avatar: normalizeModelId(cascadeResolve('avatar_model', bags).value),
  };
}

/**
 * Single shared builder for per-scene preview gate entries, called by BOTH
 * `console-view-conntent.data.mjs` and `pipeline.mjs` (UP-01).
 *
 * Guarantees identical `cascadeBags` (loaded from `episodeDir` + `videoBag`),
 * `guardConfig`, normalized `models`, and per-scene `planHashesOf(persistedPlan)` so
 * preview verdicts exported from the console never drift from `produce`.
 *
 * @param {{ scriptPath: string, model?: object|null, language?: string|null,
 *   sourceHashes?: Record<string, string>, persistedPlan?: object|null,
 *   planHashes?: Record<string, string>|null, cacheDir?: string|null,
 *   cacheManager?: object|null, guardConfig?: object|null, models?: object|null,
 *   alignmentKeys?: Record<string, string|null>, stills?: Record<string, string|null>,
 *   build?: Function }} input
 */
export function computePreviewEntries({
  scriptPath,
  model = null,
  language = null,
  sourceHashes = {},
  persistedPlan = undefined,
  planHashes = null,
  cacheDir = null,
  cacheManager = null,
  guardConfig = null,
  models = null,
  alignmentKeys = {},
  stills = {},
  build = previewSubjectsFromScenes,
} = {}) {
  const resolvedScriptPath = path.resolve(scriptPath);
  const episodeDir = path.dirname(resolvedScriptPath);
  const resolvedModel = model || loadKnowledgeModel(resolvedScriptPath);
  const baseBags = withScriptPresets(loadCascadeBags(episodeDir), resolvedModel, resolvedScriptPath);
  const videoBag = (resolvedModel.elements?.Video || [])[0]?.fields || {};
  const cascadeBags = { ...baseBags, video: { ...(baseBags.video || {}), ...videoBag } };
  const parsed = lowerEpisode({ model: resolvedModel, bags: cascadeBags, scriptDir: episodeDir });
  const resolvedLanguage = language ?? cascadeResolve('language', cascadeBags).value ?? null;
  const scriptEntries = scriptSubjectsFromScenes(parsed.scenes || [], resolvedLanguage, {}, sourceHashes);
  const scriptByScene = Object.fromEntries(scriptEntries.map((entry) => [entry.scene, entry]));
  const loadedGuard = guardConfig
    ? { config: guardConfig, root: resolveWorkspace(episodeDir).root }
    : loadGuardWithVoices(episodeDir);
  const config = loadedGuard.config;
  const resolvedModels =
    models || resolvePreviewModels({ bags: cascadeBags, parsed, domainRoot: loadedGuard.root });
  const resolvedCacheManager =
    cacheManager ||
    new CacheManager({ baseDir: cacheDir || resolveDefaultCacheDir(episodeDir), readOnly: true });
  const resolvedPlan = persistedPlan !== undefined ? persistedPlan : readPlanFile(episodeDir);
  const resolvedPlanHashes = planHashes || planHashesOf(resolvedPlan);
  const previewEntries = build(parsed.scenes || [], scriptByScene, {
    cacheManager: resolvedCacheManager,
    config,
    models: resolvedModels,
    bags: cascadeBags,
    alignmentKeys,
    stills,
    planHashes: resolvedPlanHashes,
  });
  return {
    bags: cascadeBags,
    parsed,
    language: resolvedLanguage,
    scriptEntries,
    scriptByScene,
    config,
    models: resolvedModels,
    cacheManager: resolvedCacheManager,
    persistedPlan: resolvedPlan,
    planHashes: resolvedPlanHashes,
    previewEntries,
  };
}

/**
 * @param {Array<Record<string, any>>} scenes lowered scenes
 * @param {Record<string, { hash?: string }>} scriptByScene scene slug → script subject entry
 * @param {{ cacheManager: { computeHash: Function }, config?: object, models?: object,
 *   bags?: object, alignmentKeys?: Record<string, string|null>,
 *   stills?: Record<string, string|null> }} options
 * @returns {Array<{ scene: string, subject: object, hash: string }>}
 */
export function previewSubjectsFromScenes(scenes = [], scriptByScene = {}, options = {}) {
  const {
    cacheManager,
    config = {},
    models = {},
    bags = {},
    alignmentKeys = {},
    stills = {},
    planHashes = {},
  } = options;

  return scenes.map((scene) => {
    const slug = String(scene.slug || scene.id || '');
    const script = scriptByScene[slug] || {};
    const imageKeys = (scene.layers || [])
      .map((layer) => imageCacheKeyFor(scene, layer, { cacheManager, models }))
      .filter(Boolean);
    const subject = previewSubject({
      scriptHash: script.hash ?? null,
      ttsKey: ttsCacheKeyFor(scene, { cacheManager, config, models, bags }) ?? null,
      imageKeys,
      alignmentKey: alignmentKeys[slug] ?? null,
      still: stills[slug] ?? null,
    });
    return { scene: slug, subject, hash: reviewHash(subject), planHash: planHashes[slug] ?? null };
  });
}

/** The `preview` gate state of every subject, against the applied verdicts. */
export function previewGateStates(subjects = [], verdicts = []) {
  return subjects.map((entry) =>
    evaluateGate({ gate: 'preview', scene: entry.scene, currentHash: entry.hash, planHash: entry.planHash ?? null, verdicts }),
  );
}
