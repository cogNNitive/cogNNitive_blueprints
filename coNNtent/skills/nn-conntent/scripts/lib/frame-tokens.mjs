/**
 * nn-conntent/scripts/lib/frame-tokens.mjs
 *
 * Reads a HyperFrames frame design-token document (`FRAME.md` — palette +
 * typography + spacing + components) and reduces it to the tokens the emitter can
 * apply to overlays and the thumbnail renderer. The frame is truth for color and
 * type; overlay geometry stays the engine's decision (design D18, D-K3).
 *
 * The frontmatter is parsed by nn-core's YAML parser (via the shared mirror), the
 * same parser every other document uses, so nested `components:` maps survive and
 * no third divergent parser exists (verification G11).
 *
 * In Slice 1b the frame is still a single `<name>.md` file (`library/frames/<name>.md`
 * under the new layout); the folder form (`FRAME.md` + `caption-skin.html`) lands in
 * the Frame slice. This module only reads and parses the file it is handed.
 *
 * Zero external dependencies. ESM module.
 */

import fs from 'node:fs';
import path from 'node:path';
import { parseYaml } from './nn-core.generated.cjs';

/** Extract the YAML frontmatter block of a document. */
const FENCE = /^---\s*\r?\n([\s\S]*?)\r?\n---\s*(?:$|\r?\n)/;

/** Frontmatter keys a catalog frame may carry besides palette, type and radii. */
export const FRAME_OPTIONAL_KEYS = Object.freeze([
  'status',
  'tier',
  'inspired_by',
  'license_note',
  'preview',
  'sound',
]);

/**
 * Parse a `frame.md` document into design tokens. Returns null when the document
 * carries no frontmatter or no colors/typography. Sections other than
 * colors/typography/radii are ignored, except the optional catalog metadata, which is
 * preserved so a catalogued frame validates (UP-18b).
 * @param {string} text
 * @returns {{ name?: string, colors: Record<string,string>, typography: Record<string, Record<string,string>>, radii: Record<string,string> } | null}
 */
export function parseFrameTokens(text) {
  const m = String(text ?? '').match(FENCE);
  if (!m) return null;
  const fm = parseYaml(m[1]);
  if (!fm || typeof fm !== 'object') return null;

  const tokens = { colors: {}, typography: {}, radii: {} };
  if (typeof fm.name === 'string' && fm.name) tokens.name = fm.name;
  for (const key of FRAME_OPTIONAL_KEYS) {
    const v = fm[key];
    if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') tokens[key] = v;
  }
  if (fm.colors && typeof fm.colors === 'object') {
    for (const [k, v] of Object.entries(fm.colors)) {
      if (typeof v === 'string') tokens.colors[k] = v;
    }
  }
  if (fm.typography && typeof fm.typography === 'object') {
    tokens.typography = Object.fromEntries(
      Object.entries(fm.typography).filter(([, v]) => v && typeof v === 'object'),
    );
  }
  if (fm.radii && typeof fm.radii === 'object') {
    for (const [k, v] of Object.entries(fm.radii)) {
      if (typeof v === 'string' || typeof v === 'number') tokens.radii[k] = String(v);
    }
  }

  if (!Object.keys(tokens.colors).length && !Object.keys(tokens.typography).length) return null;
  return tokens;
}

/**
 * Reads and parses one frame document. A path that does not exist yields
 * `tokens: null`; callers locate the file first, so a missing path is a bug,
 * never a silent fallback.
 * @param {string} filePath
 * @returns {{ path: string, tokens: object | null }}
 */
export function loadFrame(filePath) {
  if (!filePath || !fs.existsSync(filePath)) return { path: filePath, tokens: null };
  return { path: filePath, tokens: parseFrameTokens(fs.readFileSync(filePath, 'utf8')) };
}

/**
 * Flatten frame tokens into the CSS declarations an overlay may inherit: the
 * brand typeface and text color, plus the accent for rules/highlights. Layout and
 * legibility surfaces (card fills) stay the emitter's call.
 * `fontCss` is empty when the series declares no frame — the emitter then keeps
 * its own defaults (never an implicit serif).
 * @param {object | null | undefined} tokens
 * @returns {{ fontCss: string, textColor: string | null, accent: string | null, fontFamily: string | null }}
 */
export function frameCss(tokens) {
  const colors = tokens?.colors || {};
  const typography = tokens?.typography || {};
  const heading = typography.heading || {};
  const body = typography.body || typography.base || {};
  const fontFamily = body.fontFamily || tokens?.fontFamily || null;
  // `accent` is the named token for rules and highlights; `primary` is the fallback for
  // frames that predate it (UP-18b).
  const accent = colors.accent || colors.primary || null;
  const textColor = colors.text || colors.foreground || null;
  const fontCss = fontFamily ? `font-family:'${String(fontFamily).replace(/'/g, "\\'")}',sans-serif` : '';
  const headingFamily = heading.fontFamily ? String(heading.fontFamily) : fontFamily;
  return { fontCss, textColor, accent, fontFamily, headingFamily };
}

/** A CSS font stack for a family name, quoted so multi-word families survive. */
const stack = (family) => `'${String(family).replace(/'/g, "\\'")}',sans-serif`;

/**
 * The frame's design tokens as CSS custom properties for the emitted project root, which
 * mounted components inherit: `--accent`, `--color-primary|bg|text`, `--font-heading`,
 * `--font-body` and the legacy `--font` alias. A token the frame does not declare is
 * omitted, so the component's own fallback wins rather than a hardcoded one (UP-18b).
 * @param {object | null | undefined} tokens
 * @returns {string} declarations, e.g. `--accent:#4d0e4e;...` (empty when there is no frame)
 */
export function frameCssVariables(tokens) {
  if (!tokens) return '';
  const { accent, textColor, fontFamily, headingFamily } = frameCss(tokens);
  const colors = tokens.colors || {};
  const decls = [];
  if (accent) decls.push(`--accent:${accent}`);
  if (colors.primary) decls.push(`--color-primary:${colors.primary}`);
  if (colors.bg || colors.background) decls.push(`--color-bg:${colors.bg || colors.background}`);
  if (textColor) decls.push(`--color-text:${textColor}`);
  if (headingFamily) decls.push(`--font-heading:${stack(headingFamily)}`);
  if (fontFamily) {
    decls.push(`--font-body:${stack(fontFamily)}`);
    decls.push(`--font:${stack(fontFamily)}`);
  }
  const radii = tokens.radii || {};
  for (const [k, v] of Object.entries(radii)) decls.push(`--radius-${k}:${v}`);
  return decls.join(';');
}

/**
 * `@font-face` rules for the frame's `fonts/` directory, so components reference a family
 * by name instead of inlining a base64 data URI (UP-18b). Paths are relative to the
 * emitted project root (`fonts/<file>`), where `emitHyperframesFrame` puts them.
 * @param {Array<{ family: string, file: string, weight?: string|number, style?: string, display?: string }> | null | undefined} faces
 * @returns {string} CSS rules, empty when there are none
 */
export function frameFontFaces(faces) {
  if (!Array.isArray(faces) || faces.length === 0) return '';
  return faces
    .filter((f) => f && f.family && f.file)
    .map((f) => {
      const format = /\.woff2$/i.test(f.file) ? 'woff2' : /\.woff$/i.test(f.file) ? 'woff' : 'truetype';
      const weight = f.weight === undefined || f.weight === null ? '400' : String(f.weight);
      const style = f.style || 'normal';
      const display = f.display || 'swap';
      return (
        `@font-face { font-family:'${String(f.family).replace(/'/g, "\\'")}'; ` +
        `src:url('fonts/${String(f.file).replace(/'/g, "\\'")}') format('${format}'); ` +
        `font-weight:${weight}; font-style:${style}; font-display:${display}; }`
      );
    })
    .join('\n');
}

/**
 * Derives the `@font-face` list from a frame folder (`loadFrameFolder().fonts`): every
 * `.woff2`/`.woff`/`.ttf`/`.otf` file, its family read from the filename
 * (`SpaceGrotesk-Bold.woff2` → `Space Grotesk`, weight 700).
 * @param {string[]} files
 * @returns {Array<{ family: string, file: string, weight: number }>}
 */
export function fontFacesFromFiles(files) {
  const WEIGHT = { thin: 100, extralight: 200, light: 300, regular: 400, medium: 500, semibold: 600, bold: 700, extrabold: 800, black: 900 };
  return (files || [])
    .filter((f) => /\.(woff2|woff|ttf|otf)$/i.test(f))
    .map((file) => {
      const stem = file.replace(/\.[^.]+$/, '');
      const parts = stem.split(/[-_]/);
      const last = parts.length > 1 ? parts[parts.length - 1].toLowerCase() : '';
      const weight = WEIGHT[last] ?? 400;
      const familyStem = weight === 400 && parts.length > 1 ? parts.slice(0, -1).join(' ') : parts.join(' ');
      const family = familyStem
        .replace(/([a-z])([A-Z])/g, '$1 $2')
        .replace(/[-_]/g, ' ')
        .trim();
      return { family, file, weight };
    });
}

/**
 * Parses the full FRAME.md frontmatter (every key, preserved), for the frame folder
 * loader that must keep `spacing`, `components` and any DESIGN.md extra keys.
 * Returns null when there is no frontmatter.
 * @param {string} text
 * @returns {object | null}
 */
export function parseFrameFrontmatter(text) {
  const m = String(text ?? '').match(FENCE);
  if (!m) return null;
  const fm = parseYaml(m[1]);
  return fm && typeof fm === 'object' ? fm : null;
}

/**
 * Loads a frame **folder** (`library/frames/<name>/`): the required `FRAME.md`, an
 * optional `caption-skin.html` and an optional `fonts/` directory. The frontmatter is
 * parsed by nn-core's YAML parser, so nested `components:` maps survive (verification
 * G11). (capability conntent-frame "A Frame Is A Folder With FRAME.md".)
 * @param {{ frameDir: string }} input
 * @returns {{ frameDir: string, FRAME: string|null, name: string|null, frontmatter: object|null, tokens: object|null, skin: string|null, fonts: string[] }}
 */
export function loadFrameFolder({ frameDir }) {
  const FRAME_PATH = path.join(frameDir, 'FRAME.md');
  let FRAME = null;
  try {
    FRAME = fs.readFileSync(FRAME_PATH, 'utf8');
  } catch {
    FRAME = null;
  }
  const frontmatter = FRAME ? parseFrameFrontmatter(FRAME) : null;
  const tokens = frontmatter ? { ...frontmatter } : null;
  let skin = null;
  try {
    skin = fs.readFileSync(path.join(frameDir, 'caption-skin.html'), 'utf8');
  } catch {
    skin = null;
  }
  let fonts = [];
  try {
    fonts = fs.readdirSync(path.join(frameDir, 'fonts')).filter((f) => f !== '.DS_Store').sort();
  } catch {
    fonts = [];
  }
  return {
    frameDir,
    FRAME,
    name: frontmatter?.name ?? null,
    frontmatter,
    tokens,
    skin,
    fonts,
  };
}

/**
 * Emits a resolved frame into the HyperFrames project: copies `FRAME.md` unchanged to
 * `hyperframes/frame.md`, the optional `caption-skin.html` to `hyperframes/caption-skin.html`,
 * and the `fonts/` files to `hyperframes/fonts/`. (capability conntent-frame "Frame Is
 * Emitted As frame.md In The HyperFrames Project".) A per-format project
 * (`hyperframes/<W>x<H>/`) passes its own folder as `outDir`, which is used as is.
 * @param {{ frameDir: string, projectDir: string, outDir?: string }} input
 */
export function emitHyperframesFrame({ frameDir, projectDir, outDir }) {
  const out = outDir || (path.basename(projectDir) === 'hyperframes' ? projectDir : path.join(projectDir, 'hyperframes'));
  fs.mkdirSync(out, { recursive: true });
  const src = path.join(frameDir, 'FRAME.md');
  if (fs.existsSync(src)) fs.copyFileSync(src, path.join(out, 'frame.md'));
  const skin = path.join(frameDir, 'caption-skin.html');
  if (fs.existsSync(skin)) fs.copyFileSync(skin, path.join(out, 'caption-skin.html'));
  const fonts = path.join(frameDir, 'fonts');
  if (fs.existsSync(fonts)) {
    const outFonts = path.join(out, 'fonts');
    fs.mkdirSync(outFonts, { recursive: true });
    for (const f of fs.readdirSync(fonts)) {
      const p = path.join(fonts, f);
      if (fs.statSync(p).isFile()) fs.copyFileSync(p, path.join(outFonts, f));
    }
  }
}