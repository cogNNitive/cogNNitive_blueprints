/**
 * nn-conntent/scripts/lib/video-scope.mjs
 *
 * Scope resolution and asset location for the coNNtent skill, powered by
 * nn-core's scope engine (via ./nn-core.generated.cjs).
 *
 * Replaces legacy cascade.mjs and nearest.mjs.
 *
 * The scalar/keyed resolvers (`resolve`/`resolveKeyed`) live in cascade.mjs, the one
 * resolver of the engine (design D-K2); this module supplies only the bag builders and
 * the chain loader they share.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  findDomainRoot,
  findScopeChain,
  loadChain,
} from './nn-core.generated.cjs';
import { resolveWorkspace } from './video-guard.mjs';
import { parseKnowledgeDocument } from './knowledge-model.mjs';
import { loadPresetIndex, lookupPreset, parsePresetList, presetSourceFromFile } from './presets.mjs';

export const SCOPE_ORDER = ['layer', 'scene', 'video', 'kind', 'series', 'domain', 'blueprint'];
export const PROCEDURES_DIR = 'procedures';

/** Levels whose `presets` list expands. `layer` carries explicit fields only. */
export const PRESET_LEVELS = new Set(['domain', 'series', 'kind', 'video', 'scene']);

/** Cascade/Layer fields whose relative filesystem paths resolve against their declaring `.md` file (UP-02). */
export const RELATIVE_PATH_FIELDS = new Set(['background_audio', 'music', 'asset', 'avatar']);

/**
 * Rebases a relative filesystem path declared in `sourceDoc` so that resolving it against
 * `targetDir` lands on the exact same file as resolving it against `path.dirname(sourceDoc)`.
 * Leaves absolute paths, URLs/schemes (e.g. `https:`, `domain:`), bare non-path tokens, and
 * same-directory paths untouched. Returns POSIX forward slashes so downstream path checks stay
 * portable across Windows and Unix.
 * @param {unknown} value
 * @param {string|null|undefined} sourceDoc
 * @param {string|null|undefined} targetDir
 */
export function rebaseRelativePath(value, sourceDoc, targetDir) {
  if (typeof value !== 'string' || !sourceDoc || !targetDir) return value;
  const trimmed = value.trim();
  if (!trimmed) return value;
  if (
    path.isAbsolute(trimmed) ||
    /^[A-Za-z]:[\\/]/.test(trimmed) ||
    /^[a-z][a-z0-9+.-]*:/i.test(trimmed)
  ) {
    return value;
  }
  // Only rebase values that look like relative filesystem paths (./, ../, or containing a slash).
  if (!trimmed.startsWith('./') && !trimmed.startsWith('../') && !trimmed.includes('/') && !trimmed.includes('\\')) {
    return value;
  }
  const sourceDir = path.resolve(path.dirname(sourceDoc));
  const destDir = path.resolve(targetDir);
  if (sourceDir === destDir) return value;
  const abs = path.resolve(sourceDir, trimmed);
  return path.relative(destDir, abs).replace(/\\/g, '/');
}

function rebaseFieldMap(fields, sourceDoc, targetDir) {
  if (!fields || typeof fields !== 'object' || !sourceDoc || !targetDir) return fields;
  let changed = false;
  const out = { ...fields };
  for (const key of RELATIVE_PATH_FIELDS) {
    if (Object.hasOwn(out, key) && typeof out[key] === 'string') {
      const rebased = rebaseRelativePath(out[key], sourceDoc, targetDir);
      if (rebased !== out[key]) {
        out[key] = rebased;
        changed = true;
      }
    }
  }
  return changed ? out : fields;
}

function rebasePresetSource(source, targetDir) {
  if (!source || !source.doc || !targetDir || !source.elements) return source;
  const rebaseList = (list) =>
    Array.isArray(list)
      ? list.map((el) =>
          el && el.fields
            ? { ...el, fields: rebaseFieldMap(el.fields, source.doc, targetDir) }
            : el,
        )
      : list;
  return {
    ...source,
    elements: {
      ...source.elements,
      ...(source.elements.Preset ? { Preset: rebaseList(source.elements.Preset) } : {}),
      ...(source.elements.Layer ? { Layer: rebaseList(source.elements.Layer) } : {}),
    },
  };
}

function resolveTargetDir(scriptDir) {
  const resolved = path.resolve(String(scriptDir || '.'));
  try {
    if (fs.existsSync(resolved) && fs.statSync(resolved).isFile()) {
      return path.dirname(resolved);
    }
  } catch {
    // non-existent path: treat as directory
  }
  return resolved;
}

const SKILL_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

export class BlueprintPackageNotFoundError extends Error {
  constructor(searched) {
    super(
      `coNNtent bluepriNNt package not found; searched:\n${searched.map((p) => `  - ${p}`).join('\n')}`,
    );
    this.name = 'BlueprintPackageNotFoundError';
    this.searched = searched;
  }
}

/**
 * Turns cascade bags { layer, scene, video, series, domain, blueprint }
 * into a LoadedChain structure for nn-core's resolve fold.
 *
 * There is no `cli` level: no command-line flag supplies a cascade parameter,
 * and a `cli` key in the bags is ignored.
 *
 * Each level that may carry `presets` expands its list into extra scope nodes
 * placed immediately before that level's own node, in list order: the last
 * Preset of a list wins, the level's explicit fields beat its own Presets, and
 * a nearer level still beats every outer one (design D4).
 */
export function bagsToChain(bags = {}) {
  const floor = bags.blueprint
    ? { id: 'blueprint', kind: 'floor', doc: null, isolate: false, values: bags.blueprint }
    : null;
  const levels = ['domain', 'series', 'kind', 'video', 'scene', 'layer'];
  const nodes = [];
  for (const level of levels) {
    const bag = bags[level];
    if (!bag) continue;
    if (PRESET_LEVELS.has(level)) {
      for (const name of parsePresetList(bag.presets)) {
        const def = lookupPreset(bags.presetIndex, name);
        nodes.push({ id: `${level}:preset:${def.name}`, kind: 'scope', doc: def.doc, isolate: false, values: def.values });
      }
    }
    const { presets: _presets, ...explicit } = bag;
    nodes.push({ id: level, kind: 'scope', doc: null, isolate: false, values: explicit });
  }
  return { floor, nodes };
}

function documentFields(file, concept) {
  if (!fs.existsSync(file)) return null;
  const model = parseKnowledgeDocument(fs.readFileSync(file, 'utf8'));
  const el = (model.elements[concept] || [])[0];
  return el ? el.fields || {} : {};
}

/**
 * The two file names a Video Defaults document may carry: the conforming
 * `<name>_coNNtent_NN.md` first, then the legacy `video-defaults_NN.md` that
 * several shipped domains still hold. A nearer level wins per name, never per
 * content: the conforming name is preferred when both exist.
 */
export const DEFAULTS_DOCUMENT_NAMES = ['video-defaults_coNNtent_NN.md', 'video-defaults_NN.md'];

/** The Video Defaults document of `dir`, conforming name first, or null. */
export function findDefaultsDocument(dir) {
  for (const name of DEFAULTS_DOCUMENT_NAMES) {
    const file = path.join(dir, name);
    if (fs.existsSync(file)) return file;
  }
  return null;
}

/**
 * The blueprint package root, or the skill's grandparent when the package cannot
 * be located (the installed `~/.agents` layout, where `skills/nn-conntent` and
 * `bluepriNNts/coNNtent` are siblings). Its `library/` is the floor for frames
 * and components.
 * @param {string} [skillDir]
 * @returns {string}
 */
export function blueprintFloor(skillDir = SKILL_DIR) {
  try {
    return findBlueprintPackage(skillDir);
  } catch {
    return path.resolve(skillDir, '..', '..');
  }
}

export function findBlueprintPackage(skillDir = SKILL_DIR) {
  const candidates = [
    path.resolve(skillDir, '..', '..'),
    path.resolve(skillDir, '..', '..', 'bluepriNNts', 'coNNtent'),
    path.resolve(skillDir, '..', '..', 'specs', 'bluepriNNts', 'coNNtent'),
    path.resolve(skillDir, '..', '..', '..', 'specs', 'bluepriNNts', 'coNNtent'),
  ];
  for (const candidate of candidates) {
    const spec = path.join(candidate, 'spec_NN.md');
    if (fs.existsSync(spec) && /blueprint_name:\s*"coNNtent"/.test(fs.readFileSync(spec, 'utf8'))) {
      return candidate;
    }
  }
  throw new BlueprintPackageNotFoundError(candidates);
}

/**
 * The series root: the outermost folder scope link below the domain root, as the
 * nn-core scope chain resolves it. A scope document is recognised by its
 * frontmatter `scope: true`, never by filename, and a chain that is not `ok`
 * (for example DUPLICATE_SCOPE_MARKER) is surfaced instead of swallowed.
 *
 * @param {string} startDir
 * @returns {string|undefined} Absolute path of the series folder, or undefined.
 */
export function findSeriesRoot(startDir) {
  const found = findScopeChain(startDir);
  if (!found.ok && found.code !== 'NO_DOMAIN_ROOT') {
    // A broken chain (a duplicate scope marker) is a real error and is surfaced.
    const detail = found.detail ? `: ${found.detail}` : '';
    throw new Error(`Cannot resolve the series root: ${found.code || 'unreadable scope chain'}${detail}`);
  }
  if (found.ok) {
    const loaded = loadChain(found.chain);
    if (!loaded.ok) {
      const detail = loaded.detail ? `: ${loaded.detail}` : '';
      throw new Error(`Cannot load the scope chain: ${loaded.code || 'unreadable scope chain'}${detail}`);
    }
    const scope = (loaded.loaded.nodes || []).find((node) => node.kind === 'scope');
    if (scope) return path.resolve(found.chain.root, scope.id);
  }
  // Defensive fallback until `add_model` writes `scope: true`: the outermost
  // folder below the domain root holding a single `<series>_coNNtent_NN.md`
  // Series instance model. The marker still wins above.
  return findSeriesRootByDocument(startDir);
}

/** `dir`'s single `_coNNtent_NN.md`, when it is a Series instance model. */
function seriesInstanceModel(dir) {
  let names;
  try {
    names = fs.readdirSync(dir).filter((name) => /_coNNtent_NN\.md$/.test(name));
  } catch {
    return null;
  }
  if (names.length !== 1) return null;
  try {
    const model = parseKnowledgeDocument(fs.readFileSync(path.join(dir, names[0]), 'utf8'));
    return (model.elements.Series || []).length > 0 ? path.join(dir, names[0]) : null;
  } catch {
    return null;
  }
}

function findSeriesRootByDocument(startDir) {
  const start = path.resolve(String(startDir || '.'));
  const root = findDomainRoot(start);
  if (!root) return undefined;
  let current = start;
  let found;
  while (current && current !== root && current.startsWith(root)) {
    if (seriesInstanceModel(current)) found = current;
    const parent = path.dirname(current);
    if (parent === current) break;
    current = parent;
  }
  return found;
}

/**
 * Reads the Series element's fields explicitly by concept (`model.elements.Series[0]`) from a
 * scope document (UP-07 / DUP#2). Never falls back to `elements[0]` (which could be a Preset or
 * Scene Kind when sections are written in non-canonical order). Warns when no `Series` element
 * is present in a scope document that declares other elements.
 * @param {string} file
 * @param {{ warn?: (msg: string) => void }} [opts]
 * @returns {{ found: boolean, fields: Record<string, unknown> }}
 */
export function readSeriesFieldsFromDoc(file, { warn = console.warn } = {}) {
  if (!file || !fs.existsSync(file)) return { found: false, fields: {} };
  const model = parseKnowledgeDocument(fs.readFileSync(file, 'utf8'));
  const series = model.elements?.Series || [];
  if (series.length > 0) {
    return { found: true, fields: series[0].fields || {} };
  }
  warn(
    `[video-scope] warning: scope document "${file}" has no Series element; ignoring non-Series elements instead of falling back to elements[0].`,
  );
  return { found: false, fields: {} };
}

/**
 * Series values read from the scope chain of the script (the context resolution
 * layer): every folder scope between the domaiNN root and the document, merged
 * outermost first so a deeper folder wins. The root's own values are NOT a
 * series level and are skipped. `presets` is the one list that is additive
 * across folders: the lists are concatenated outer to inner (design D3).
 *
 * Reads each scope link's `Series` element explicitly by concept (`model.elements.Series[0]`,
 * UP-07) and rebases relative paths (`background_audio`, `music`, `asset`, `avatar`) from each
 * declaring `.md` file to `targetDir` (UP-02).
 * Returns null when the script sits in no chain or the chain holds no folder
 * scope below the root.
 */
function seriesValuesFromScopeChain(scriptDir, targetDir, { warn = console.warn } = {}) {
  const found = findScopeChain(scriptDir);
  if (!found.ok) return null;
  const loaded = loadChain(found.chain);
  if (!loaded.ok) return null;
  const links = (found.chain.links || []).slice(1);
  if (links.length === 0) return null;
  const merged = {};
  const lists = [];
  for (const link of links) {
    if (!link.valuesDoc) continue;
    const file = path.join(found.chain.root, link.valuesDoc);
    const { fields } = readSeriesFieldsFromDoc(file, { warn });
    const rebased = rebaseFieldMap(fields, file, targetDir);
    Object.assign(merged, rebased);
    lists.push(...parsePresetList(rebased.presets));
  }
  if (lists.length > 0) merged.presets = lists;
  else delete merged.presets;
  return merged;
}

/**
 * Preset definitions along the same chain, nearest first (innermost folder,
 * then its parents), so the index can shadow outer definitions (design D3).
 */
function presetSourcesFromScopeChain(scriptDir, targetDir) {
  const found = findScopeChain(scriptDir);
  if (!found.ok) return [];
  const links = (found.chain.links || []).slice(1);
  const files = links
    .map((link) => link.valuesDoc)
    .filter((rel) => typeof rel === 'string' && rel !== '')
    .map((rel) => path.join(found.chain.root, rel));
  return files.reverse().map((file) => rebasePresetSource(presetSourceFromFile(file), targetDir));
}

export function loadCascadeBags(scriptDir, options = {}) {
  const bags = {};
  const targetDir = resolveTargetDir(scriptDir);
  const domainRoot = resolveWorkspace(scriptDir).root;
  const domainFile =
    findDefaultsDocument(domainRoot) ||
    findDefaultsDocument(path.join(domainRoot, 'kNNowledge')) ||
    path.join(domainRoot, DEFAULTS_DOCUMENT_NAMES[0]);
  // The series level comes only from the scope chain: the legacy markers
  // (`series_NN.md`, `series_rules.md`, `script_template.md`) anchor nothing.
  const fromChain = seriesValuesFromScopeChain(scriptDir, targetDir, { warn: options.warn });
  if (fromChain) bags.series = fromChain;
  const domain = documentFields(domainFile, 'Video Defaults');
  if (domain) bags.domain = rebaseFieldMap(domain, domainFile, targetDir);
  const pkg = findBlueprintPackage(options.skillDir || SKILL_DIR);
  const packageDefaults =
    findDefaultsDocument(path.join(pkg, 'defaults')) ||
    path.join(pkg, 'defaults', DEFAULTS_DOCUMENT_NAMES[0]);
  bags.blueprint = documentFields(packageDefaults, 'Video Defaults') || {};
  // One lookup order for every reference: script (prepended by withScriptPresets),
  // then the Series chain innermost to outermost, then the domain defaults.
  bags.presetIndex = loadPresetIndex([
    ...presetSourcesFromScopeChain(scriptDir, targetDir),
    rebasePresetSource(presetSourceFromFile(domainFile), targetDir),
  ]);
  return bags;
}

/**
 * Prepends the script's own Preset definitions to the index, so a Video-local
 * Preset shadows a Series or domain Preset of the same name (design D3).
 */
export function withScriptPresets(bags = {}, model = null, scriptPath = null) {
  const elements = model?.elements || {};
  const sources = [{ doc: scriptPath || null, elements }];
  for (const source of (bags.presetIndex?.sources || [])) sources.push(source);
  return { ...bags, presetIndex: loadPresetIndex(sources) };
}
