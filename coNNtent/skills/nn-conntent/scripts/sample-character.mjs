#!/usr/bin/env node

/**
 * nn-conntent/scripts/sample-character.mjs
 *
 * Character-level autonomous avatar sampling (UP-13, PI-17, PI-20).
 *
 * Trying a Character's voice or lip-sync model never needs a Series or an Episode. This takes a
 * Character slug (or its folder), speaks one test sentence ONCE (one cached TTS) and runs one
 * lip-sync clip per avatar model and resolution through the same `AssetSynthesizer` (so the same
 * `SpendGuard` caps, model allowlist, cache and ledger apply). Each clip is written as
 * `<character>/avatars/<model>_<measuredRes>_<billedSec>s_<usd>usd.mp4`, the name the procedure
 * step `sample-the-avatar-models` produces.
 *
 * A model the merged catalog does not allow (for example `status:: blocked`) is skipped and
 * listed with the exact `--allow-model <api_id>` that would unlock it; it is never unlocked
 * implicitly.
 *
 * The pose image is chosen the way `produce` chooses it: the requested `--pose`, else the one
 * whose aspect matches the Character's primary `output_formats`, else `default_pose` (UP-17).
 * Derivative PNG exports (`-alpha`, `-ring`, `-frame`) are never treated as poses (UP-16).
 *
 * Zero external dependencies. ESM module.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { AssetSynthesizer } from './asset-synthesizer.mjs';
import { CacheManager } from './cache-manager.mjs';
import { SpendGuard, resolveDefaultCacheDir, resolveWorkspace } from './lib/video-guard.mjs';
import { loadGuardWithVoices } from './lib/guard-config.mjs';
import { loadMergedCatalog, pricesByResolutionOf, resolutionsOf, resolveModel } from './lib/catalog.mjs';
import { CHARACTER_DIR, CHARACTER_FILENAME, loadCharacter, resolvePoseFile, selectPoseForFormat } from './lib/characters.mjs';
import { resolve } from './lib/cascade.mjs';
import { loadCascadeBags } from './lib/video-scope.mjs';

const USAGE = [
  'Usage: node sample-character.mjs <character-slug-or-dir> [options]',
  '  --text "<line>"            line to speak (default: the procedure test sentence with the character name)',
  '  --models all|<a,b>         avatar models to sample, by slug or api_id (default: the character/cascade avatar_model)',
  '  --resolutions <480p,720p>  resolutions to sample (default: every resolution each model declares)',
  '  --allow-model <api_id>     unlock one blocked model for this run (repeatable; never implied)',
  '  --pose <name>              pose image in avatars/ (default: chosen for the primary output format)',
  '  --tts <model>              TTS model id (default: the cascade voice_model)',
  '  --language <code>          voice language (default: the first the character declares)',
  '  --dry-run                  plan and price every clip; no provider call, no spend',
  '  --json                     print the result as JSON',
  '  --help                     print this help',
  'Clips: <character>/avatars/<model>_<measuredRes>_<billedSec>s_<usd>usd.mp4',
].join('\n');

/** Words per second used to estimate the spoken length before any TTS exists. */
const DRY_RUN_WORDS_PER_SECOND = 2.5;

/** The procedure's shared test sentence (`define_a_character_procedures_NN.md`, sample-the-character-models). */
export function defaultSampleText(name) {
  return `Este es el talking avatar del personaje ${name} para poder generar vídeos utilizando Cognitive`;
}

/**
 * The clip file name: model slug, measured resolution (the short side of the real pixels, else the
 * declared label), billed seconds and USD.
 */
export function sampleFileName({ modelSlug, width, height, declaredResolution, billedSeconds, usd }) {
  const measured = width > 0 && height > 0 ? `${Math.min(width, height)}p` : String(declaredResolution || 'default');
  return `${modelSlug}_${measured}_${billedSeconds}s_${formatUsd(usd)}usd.mp4`;
}

function formatUsd(usd) {
  return String(Number((Number(usd) || 0).toFixed(4)));
}

/**
 * Resolves a Character argument to its folder. A path holding `CHARACTER.md` is used as is.
 * A slug is looked up at the domaiNN level (`library/characters/<slug>/`) and in every Series
 * library whose anchor `series/<s>/<s>_coNNtent_NN.md` exists: a Series folder without its anchor
 * document is invisible to the engine (PI-2).
 * @param {string} arg
 * @param {{ cwd?: string }} [options]
 * @returns {string}
 */
export function resolveCharacterDir(arg, { cwd = process.cwd() } = {}) {
  const raw = String(arg ?? '').trim();
  if (!raw) throw new Error('sample-character: name a character slug or folder.');
  const asPath = path.resolve(cwd, raw);
  if (fs.existsSync(path.join(asPath, CHARACTER_FILENAME))) return asPath;

  const root = resolveWorkspace(cwd).root;
  const candidates = [
    path.join(root, 'library', CHARACTER_DIR, raw),
    path.join(root, 'media', CHARACTER_DIR, raw),
  ];
  const seriesRoot = path.join(root, 'series');
  if (fs.existsSync(seriesRoot)) {
    for (const entry of fs.readdirSync(seriesRoot, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const anchor = path.join(seriesRoot, entry.name, `${entry.name}_coNNtent_NN.md`);
      if (fs.existsSync(anchor)) candidates.push(path.join(seriesRoot, entry.name, 'library', CHARACTER_DIR, raw));
    }
  }
  const found = candidates.filter((dir) => fs.existsSync(path.join(dir, CHARACTER_FILENAME)));
  if (found.length === 1) return found[0];
  if (found.length > 1) {
    throw new Error(
      `sample-character: "${raw}" names more than one character (${found.join(', ')}); pass the folder instead.`,
    );
  }
  throw new Error(
    `sample-character: no character "${raw}" (${CHARACTER_FILENAME}) in ${candidates.join(' or ')}. ` +
      'A Series library is read only when its anchor series/<s>/<s>_coNNtent_NN.md exists.',
  );
}

function asList(value) {
  if (value === undefined || value === null || value === '') return [];
  const list = Array.isArray(value) ? value : String(value).split(',');
  return list.map((v) => String(v).trim()).filter(Boolean);
}

function slugOf(catalog, model) {
  return Object.keys(catalog.models).find((slug) => catalog.models[slug] === model) || String(model.api_id);
}

/**
 * Samples a Character's voice and lip-sync avatar models without a Series or Episode.
 *
 * @param {object} options
 * @param {string} [options.character]   Character slug or folder (resolved from `cwd`).
 * @param {string} [options.characterDir] Character folder (kept for callers that pass a path).
 * @param {string} [options.cwd]         Where a slug is resolved from (default: process.cwd()).
 * @param {string} [options.text]        Line to speak (default: the procedure test sentence).
 * @param {string|string[]} [options.models] `all`, or model slugs / api_ids.
 * @param {string|string[]} [options.resolutions] Resolutions to sample.
 * @param {string[]} [options.allowModels] Blocked models explicitly unlocked for this run.
 * @param {string} [options.avatarModel] Single model (legacy `--avatar`).
 * @param {string} [options.resolution]  Single resolution (legacy `--resolution`).
 * @param {string} [options.pose]
 * @param {string} [options.ttsModel]
 * @param {string} [options.language]
 * @param {boolean} [options.dryRun]     Plan and price only; no provider call, no spend.
 * @param {AssetSynthesizer} [options.synth] Injected synthesizer (tests); otherwise built here.
 * @returns {Promise<{ character: string, pose: string, posePath: string, text: string,
 *   plan: object[], skipped: object[], clips: object[], outputs: string[], tts: object|null }>}
 */
export async function sampleCharacter(options = {}) {
  const cwd = options.cwd || process.cwd();
  const characterDir = options.characterDir
    ? path.resolve(String(options.characterDir))
    : resolveCharacterDir(options.character, { cwd });
  if (!fs.existsSync(characterDir)) throw new Error(`sample-character: character directory not found: ${characterDir}`);

  const character = loadCharacter(characterDir);
  const text = String(options.text ?? defaultSampleText(character.name)).trim();
  if (!text) throw new Error('sample-character: --text requires a non-empty line to speak.');

  const language = options.language || Object.keys(character.voices)[0];
  const voice = character.voices[language];
  if (!voice) {
    throw new Error(
      `sample-character: ${character.name} declares no voice for language "${language}" ` +
        `(declared: ${Object.keys(character.voices).join(', ')}).`,
    );
  }

  const pose = selectPoseForFormat(character, { outputFormats: options.outputFormats, requestedPose: options.pose });
  const posePath = resolvePoseFile(characterDir, pose);
  if (!posePath) {
    throw new Error(
      `sample-character: ${character.name} has no pose image for "${pose ?? 'any pose'}" ` +
        'in avatars/ (a lip-sync sample needs one; add avatars/<pose>.png first). Nothing was spent.',
    );
  }

  const dryRun = options.dryRun === true;
  const domainRoot = resolveWorkspace(characterDir).root;
  const catalog = options.catalog || loadMergedCatalog({ domainRoot });
  const allowModels = asList(options.allowModels);

  // Defaults come from the cascade (domaiNN Video Defaults, then the bluepriNNt's): no model id
  // is hardcoded here.
  const bags = options.bags || loadCascadeBags(characterDir);
  const pickModel = (key, fallback) => {
    const raw = resolve(key, bags).value;
    return raw === null || raw === undefined || raw === '' ? fallback : String(raw);
  };
  const ttsModel = options.ttsModel || pickModel('voice_model', null);
  if (!ttsModel) throw new Error('sample-character: no voice_model resolved from the Video Defaults; pass --tts.');

  // Which models: `all` = every avatar model in the merged catalog; else the named ones; else the
  // single model the character or cascade declares.
  const requested = asList(options.models);
  let models;
  if (requested.length === 1 && requested[0].toLowerCase() === 'all') {
    models = Object.values(catalog.models).filter((m) => String(m.capability).trim() === 'avatar');
  } else {
    const ids = requested.length > 0 ? requested : [options.avatarModel || character.avatarModel || pickModel('avatar_model', null)];
    if (!ids[0]) {
      throw new Error(
        'sample-character: no avatar model resolved. Declare `avatar_model` on the Character or ' +
          '`avatar_model::` in the Video Defaults, or pass --models.',
      );
    }
    models = ids.map((id) => resolveModel(catalog, id));
  }
  const requestedResolutions = asList(options.resolutions ?? options.resolution ?? (requested.length === 0 ? character.avatarResolution : null));

  const skipped = [];
  const pairs = [];
  for (const model of models) {
    const modelSlug = slugOf(catalog, model);
    const apiId = String(model.api_id);
    const allowed = (catalog.allowed || []).includes(modelSlug) || allowModels.includes(apiId) || allowModels.includes(modelSlug);
    if (!allowed) {
      skipped.push({ model: apiId, modelSlug, reason: 'blocked', unlock: `--allow-model ${apiId}` });
      continue;
    }
    const declared = resolutionsOf(model);
    const wanted = requestedResolutions.length > 0 ? requestedResolutions : declared.length > 0 ? declared : [undefined];
    for (const resolution of wanted) {
      if (resolution && declared.length > 0 && !declared.includes(resolution)) {
        skipped.push({ model: apiId, modelSlug, resolution, reason: 'unsupported-resolution', declared });
        continue;
      }
      pairs.push({ model, modelSlug, apiId, resolution });
    }
  }

  const rateOf = (model, resolution) => {
    const byRes = pricesByResolutionOf(model);
    const key = String(resolution || '').toLowerCase();
    return Object.hasOwn(byRes, key) ? byRes[key] : Number(model.price) || 0;
  };
  const estSeconds = Math.max(1, Math.ceil(text.split(/\s+/).filter(Boolean).length / DRY_RUN_WORDS_PER_SECOND));
  const plan = pairs.map((p) => {
    const estUsd = Number((estSeconds * rateOf(p.model, p.resolution)).toFixed(6));
    return {
      model: p.apiId,
      modelSlug: p.modelSlug,
      resolution: p.resolution ?? null,
      estSeconds,
      estUsd,
      output: path.join(characterDir, 'avatars', sampleFileName({ modelSlug: p.modelSlug, declaredResolution: p.resolution, billedSeconds: estSeconds, usd: estUsd })),
    };
  });

  const base = { character: character.name, characterDir, pose, posePath, text, plan, skipped };
  if (dryRun || pairs.length === 0) return { ...base, clips: [], outputs: [], tts: null };

  let synth = options.synth;
  if (!synth) {
    const loaded = loadGuardWithVoices(characterDir);
    const cacheManager = options.cacheManager || new CacheManager({ baseDir: resolveDefaultCacheDir(characterDir) });
    synth = new AssetSynthesizer({
      cacheManager,
      guard: new SpendGuard({ config: SpendGuard.withCascadeCaps(loaded.config, (k) => resolve(k, bags).value), root: loaded.root, allowModels, approval: () => ({ ok: true }) }),
      catalog,
      env: options.env || process.env,
      fetch: options.fetch,
      sleep: options.sleep,
      probeDeps: options.probeDeps,
    });
  }

  // One TTS serves every clip: the sentence is spoken once and cached.
  const ref = `sample:${character.name}`;
  const tts = await synth.synthesizeTTS(text, { model: ttsModel, voice, language }, { ref });
  const seconds = Number.isFinite(tts.durationSeconds) && tts.durationSeconds > 0 ? tts.durationSeconds : estSeconds;
  const billedSeconds = Math.ceil(seconds);

  const outDir = path.join(characterDir, 'avatars');
  const clips = [];
  const outputs = [];
  for (const p of pairs) {
    const avatar = await synth.resolveTalkingAvatar(
      posePath,
      tts.assetPath,
      { model: p.apiId, ...(p.resolution ? { resolution: p.resolution } : {}), durationSeconds: seconds },
      { ref, durationSeconds: seconds, cachedAudioKey: tts.sha256 },
    );
    if (!avatar?.assetPath) {
      skipped.push({ model: p.apiId, modelSlug: p.modelSlug, resolution: p.resolution ?? null, reason: 'not-produced' });
      continue;
    }
    const usd = Number((billedSeconds * rateOf(p.model, p.resolution)).toFixed(6));
    const name = sampleFileName({
      modelSlug: p.modelSlug,
      width: avatar.width,
      height: avatar.height,
      declaredResolution: p.resolution || avatar.declaredResolution,
      billedSeconds,
      usd,
    });
    fs.mkdirSync(outDir, { recursive: true });
    const out = path.join(outDir, name);
    fs.copyFileSync(avatar.assetPath, out);
    outputs.push(out);
    clips.push({ model: p.apiId, modelSlug: p.modelSlug, resolution: p.resolution ?? null, billedSeconds, usd, output: out });
  }
  return { ...base, clips, outputs, tts };
}

function parseCli(argv) {
  const flags = { 'allow-model': [] };
  const positional = [];
  const valued = new Set(['--text', '--pose', '--tts', '--avatar', '--models', '--resolution', '--resolutions', '--language', '--allow-model']);
  const booleans = new Set(['--dry-run', '--json', '--help']);
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (!arg.startsWith('--')) {
      positional.push(arg);
      continue;
    }
    const eq = arg.indexOf('=');
    const key = eq === -1 ? arg : arg.slice(0, eq);
    if (booleans.has(key)) {
      if (eq !== -1) throw new Error(`Option ${key} does not take a value\n${USAGE}`);
      flags[key.slice(2)] = true;
      continue;
    }
    if (!valued.has(key)) throw new Error(`Unknown option ${key}\n${USAGE}`);
    const value = eq === -1 ? argv[++i] : arg.slice(eq + 1);
    if (value === undefined || value === '') throw new Error(`Option ${key} requires a value\n${USAGE}`);
    if (key === '--allow-model') flags['allow-model'].push(value);
    else flags[key.slice(2)] = value;
  }
  return { flags, positional };
}

function printResult(result, dryRun) {
  console.log(`character: ${result.character} (${result.characterDir})`);
  console.log(`pose: ${result.pose} (${result.posePath})`);
  console.log(`text: ${result.text}`);
  for (const s of result.skipped) {
    const why = s.reason === 'blocked' ? `${s.unlock}` : s.reason === 'unsupported-resolution' ? `declares ${s.declared.join(', ')}` : 'no clip returned';
    console.log(`skipped ${s.model}${s.resolution ? ` @${s.resolution}` : ''} (${s.reason}): ${why}`);
  }
  if (dryRun) {
    let total = 0;
    for (const p of result.plan) {
      total += p.estUsd;
      console.log(`plan ${p.modelSlug} @${p.resolution ?? 'default'}: ~${p.estSeconds}s ~$${formatUsd(p.estUsd)} -> ${p.output}`);
    }
    console.log(`dry run: ${result.plan.length} clip(s), ~$${formatUsd(total)}; nothing was spent.`);
    return;
  }
  for (const file of result.outputs) console.log(`wrote ${file}`);
}

function main() {
  let parsed;
  try {
    parsed = parseCli(process.argv.slice(2));
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }
  const { flags, positional } = parsed;
  if (flags.help) {
    console.log(USAGE);
    return;
  }
  if (positional.length === 0) {
    console.error(USAGE);
    process.exit(1);
  }
  const dryRun = flags['dry-run'] === true;
  sampleCharacter({
    character: positional[0],
    text: flags.text,
    models: flags.models ?? flags.avatar,
    resolutions: flags.resolutions ?? flags.resolution,
    allowModels: flags['allow-model'],
    pose: flags.pose,
    ttsModel: flags.tts,
    language: flags.language,
    dryRun,
  })
    .then((result) => {
      if (flags.json) console.log(JSON.stringify(result, null, 2));
      else printResult(result, dryRun);
    })
    .catch((err) => {
      console.error(err?.message || err);
      process.exit(1);
    });
}

const isMain =
  process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url));

if (isMain) {
  main();
}
