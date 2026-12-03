#!/usr/bin/env node

/**
 * nn-conntent/scripts/init-animation.mjs
 *
 * Scaffolds an authored animation that passes BOTH checks it will meet (UP-18f): the
 * engine's mount contract (`animationMountProblems`: a `<template>` wrapping style, markup
 * and scripts, with a fixed absolutely positioned stage) and HyperFrames' own `check`.
 * A person edits the scaffold; the shape is the point, so the first render is not a
 * diagnostic round trip.
 *
 *   node init-animation.mjs <id> [--dir <path>] [--duration <seconds>] [--width <px> --height <px>] [--force]
 *                               [--template title|camera] [--camera <preset>] [--intensity low|medium|high]
 *   node init-animation.mjs --check <dir> [--width <px> --height <px>]
 *
 * `--template camera` scaffolds a camera move on one still given as the `src` input (HD-9).
 * `--check` runs the engine pre-pass (the project mounted as a sub-composition in a scratch
 * root, as the engine mounts it) and then the pinned `hyperframes check` on that root (HD-31).
 *
 * The scaffolded project is a root composition a scene mounts through
 * `asset:: animations/<id>`, so the root declares `data-composition-id` and
 * `data-duration` (seconds) on its own `#root`, exactly as `resolveAnimations` reads them.
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { animationMountProblems, readAuthoredProject } from './lib/animations.mjs';
import { cameraTweenJs, parseCamera } from './lib/camera.mjs';
import { rerootCompositionSrc, runHyperframesCheck } from './hyperframes-render.mjs';

const SKILL_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** The mount-safe stage shape, in pixels. Defaults to the 16:9 canvas. */
const DEFAULT_WIDTH = 1920;
const DEFAULT_HEIGHT = 1080;
const DEFAULT_DURATION = 5;

/** The composition id must be a slug: it names files, host ids and variables. */
const ID_RE = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;

/**
 * The authored-animation template. Kept as a function of the canvas so the scaffold and a
 * test read the same string.
 * @param {{ id?: string, durationSeconds?: number, width?: number, height?: number }} [opts]
 * @returns {string}
 */
export function scaffoldAnimation({ id = 'animation', durationSeconds = DEFAULT_DURATION, width = DEFAULT_WIDTH, height = DEFAULT_HEIGHT, template = 'title', camera = 'dolly-in', intensity = 'medium' } = {}) {
  const name = String(id);
  if (!ID_RE.test(name)) throw new Error(`init-animation: "${name}" is not a valid animation id (letters, digits, ".", "_", "-")`);
  const w = Math.round(Number(width));
  const h = Math.round(Number(height));
  const dur = Number(durationSeconds);
  if (!(w > 0) || !(h > 0)) throw new Error(`init-animation: the canvas needs a positive width and height, got ${width}x${height}`);
  if (!(dur > 0)) throw new Error(`init-animation: the duration needs a positive number of seconds, got ${durationSeconds}`);
  if (!ANIMATION_TEMPLATES.includes(template)) {
    throw new Error(`init-animation: template "${template}" is not one of ${ANIMATION_TEMPLATES.join(', ')}`);
  }
  if (template === 'camera') {
    const parsed = parseCamera({ type: 'media', camera, camera_intensity: intensity }, 'init-animation');
    return CAMERA_TEMPLATE_FOR({ name, w, h, dur, camera: parsed.preset, intensity: parsed.intensity });
  }
  return ANIMATION_TEMPLATE_FOR({ name, w, h, dur });
}

/** Templates `init-animation` can scaffold. */
export const ANIMATION_TEMPLATES = Object.freeze(['title', 'camera']);

/**
 * The camera template (HD-9): one still, given as the `src` input, moved by a camera preset
 * over the whole duration. The still stays an asset (regenerate it from its prompt and the
 * move follows); the preset and intensity are fixed at scaffold time.
 * @param {{ name: string, w: number, h: number, dur: number, camera: string, intensity: string }} p
 * @returns {string}
 */
const CAMERA_TEMPLATE_FOR = ({ name, w, h, dur, camera, intensity }) => `<template>
  <style>
    /* The stage is the canvas: mounted as a sub-composition, #root rules are dropped. */
    .stage { position: absolute; left: 0px; top: 0px; width: ${w}px; height: ${h}px; overflow: hidden; background: #000; }
    .nn-still { position: absolute; left: 0px; top: 0px; width: ${w}px; height: ${h}px; object-fit: cover; transform-origin: 50% 50%; }
  </style>
  <div class="stage">
    <div id="root" data-composition-id="${name}" data-width="${w}" data-height="${h}" data-duration="${dur}"
      data-composition-variables='[{"id":"src","type":"string","label":"Still image","default":""}]'>
      <img id="${name}-still" class="nn-still" data-var-src="src" alt="" />
    </div>
  </div>
</template>

<script>
  // camera:: ${camera} (${intensity}) on the still, over the whole duration.
  window.__timelines = window.__timelines || {};
  const tl = gsap.timeline({ paused: true });
  ${cameraTweenJs({ selector: `#${name}-still`, preset: camera, intensity, durationSeconds: dur })}
  window.__timelines[${JSON.stringify(name)}] = tl;
</script>
`;

/**
 * HD-31: `hyperframes check` on a bare `<template>` project runs no layout samples, because
 * the template is a sub-composition, not a root. This runs the engine pre-pass first: the
 * project is staged under `authored/<id>/` of a scratch ROOT project and mounted there as a
 * sub-composition, exactly as the engine mounts an `animation` Layer, and the pinned CLI checks
 * that root. The engine's own mount contract (`animationMountProblems`) runs before the CLI.
 * @param {{ dir: string, width?: number, height?: number, deps?: { hyperframesCheck?: Function } }} input
 * @returns {Promise<{ ok: boolean, problems: string[], check: object | null, id: string | null }>}
 */
export async function checkAnimationProject({ dir, width = DEFAULT_WIDTH, height = DEFAULT_HEIGHT, deps = {} }) {
  const source = path.resolve(dir);
  const project = readAuthoredProject(source);
  if (!project) {
    return { ok: false, problems: [`no readable index.html in ${source}`], check: null, id: null };
  }
  const html = fs.readFileSync(project.indexPath, 'utf8');
  const problems = animationMountProblems(html);
  if (problems.length > 0) return { ok: false, problems, check: null, id: project.id };

  const host = fs.mkdtempSync(path.join(os.tmpdir(), 'nn-anim-check-'));
  try {
    const staged = path.join(host, 'authored', project.id);
    fs.cpSync(source, staged, { recursive: true, filter: (src) => path.basename(src) !== '.hyperframes' });
    for (const file of fs.readdirSync(staged, { recursive: true })) {
      const full = path.join(staged, String(file));
      if (!/\.html?$/i.test(full) || !fs.statSync(full).isFile()) continue;
      fs.writeFileSync(full, rerootCompositionSrc(fs.readFileSync(full, 'utf8'), `authored/${project.id}/`), 'utf8');
    }
    const w = Math.round(Number(width));
    const h = Math.round(Number(height));
    const dur = project.durationSeconds;
    const gsap = path.join(SKILL_DIR, 'node_modules', 'gsap', 'dist', 'gsap.min.js');
    if (fs.existsSync(gsap)) {
      fs.mkdirSync(path.join(host, 'vendor'), { recursive: true });
      fs.copyFileSync(gsap, path.join(host, 'vendor', 'gsap.min.js'));
    }
    fs.writeFileSync(
      path.join(host, 'index.html'),
      `<!doctype html>
<html>
<head><meta charset="utf-8"><style>html, body { margin: 0; background: #000; }</style></head>
<body>
<div id="root" data-composition-id="animation-check" data-width="${w}" data-height="${h}" data-duration="${dur}" style="position:relative;width:${w}px;height:${h}px;overflow:hidden;">
  <div id="mount-${project.id}" class="clip" data-composition-id="${project.id}" data-composition-src="authored/${project.id}/index.html" data-start="0" data-duration="${dur}" data-track-index="1" data-track-kind="graphics"></div>
</div>
<script src="vendor/gsap.min.js"></script>
<script>window.__timelines = window.__timelines || {}; window.__timelines["animation-check"] = gsap.timeline({ paused: true });</script>
</body>
</html>
`,
      'utf8',
    );
    const run = deps.hyperframesCheck || runHyperframesCheck;
    const check = await run({ projectDir: host });
    return { ok: Boolean(check?.ok), problems: [], check, id: project.id };
  } finally {
    fs.rmSync(host, { recursive: true, force: true });
  }
}


/**
 * The template body. A sub-composition drops the rules scoped to `#root`, so `#root` sizes
 * nothing: the fixed `.stage` inside the `<template>` is what anchors the layout.
 * @param {{ name: string, w: number, h: number, dur: number }} p
 * @returns {string}
 */
const ANIMATION_TEMPLATE_FOR = ({ name, w, h, dur }) => `<template>
  <style>
    /* The stage is the canvas: mounted as a sub-composition, #root rules are dropped, so
       every position is anchored to this fixed, absolutely placed box. */
    .stage { position: absolute; left: 0px; top: 0px; width: ${w}px; height: ${h}px; overflow: hidden; background: #000; }
    .nn-line { position: absolute; left: 10%; top: 42%; width: 80%; text-align: center;
      font-family: var(--font-heading, Inter), sans-serif; font-size: ${Math.round(h * 0.08)}px;
      font-weight: 800; color: #fff; opacity: 0; }
  </style>
  <div class="stage">
    <div id="root" data-composition-id="${name}" data-width="${w}" data-height="${h}" data-duration="${dur}">
      <div id="${name}-title" class="nn-line" data-var-text="text"></div>
    </div>
  </div>
</template>

<script>
  // HyperFrames registers one paused GSAP timeline per composition root.
  window.__timelines = window.__timelines || {};
  const tl = gsap.timeline({ paused: true });
  tl.fromTo('#${name}-title', { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.6, ease: 'power2.out' }, 0);
  tl.to('#${name}-title', { opacity: 0, duration: 0.4, ease: 'power1.in' }, Math.max(0.6, ${dur} - 0.4));
  window.__timelines[${JSON.stringify(name)}] = tl;
</script>
`;

/** The default template, so a test and a reader can assert the shape. */
export const ANIMATION_TEMPLATE = scaffoldAnimation({});

/**
 * Writes the scaffold into `dir` (default `./animations/<id>`).
 * @param {{ id: string, durationSeconds?: number, width?: number, height?: number, dir?: string, force?: boolean }} input
 * @returns {{ indexPath: string, readmePath: string, html: string }}
 */
export function scaffoldAnimationTo({ id, durationSeconds = DEFAULT_DURATION, width = DEFAULT_WIDTH, height = DEFAULT_HEIGHT, dir, force = false, template = 'title', camera, intensity } = {}) {
  const html = scaffoldAnimation({ id, durationSeconds, width, height, template, ...(camera ? { camera } : {}), ...(intensity ? { intensity } : {}) });
  const target = path.resolve(dir || path.join('animations', String(id)));
  const indexPath = path.join(target, 'index.html');
  if (fs.existsSync(indexPath) && !force) {
    throw new Error(`init-animation: ${indexPath} already exists; pass --force to overwrite it`);
  }
  fs.mkdirSync(target, { recursive: true });
  fs.writeFileSync(indexPath, html, 'utf8');
  const readmePath = path.join(target, 'README.md');
  fs.writeFileSync(readmePath, readmeFor({ id: String(id), durationSeconds, width, height }), 'utf8');
  return { indexPath, readmePath, html };
}

/**
 * The README the scaffold drops beside `index.html`: the mount shape and the two commands
 * that prove it.
 * @param {{ id: string, durationSeconds: number, width: number, height: number }} p
 */
function readmeFor({ id, durationSeconds, width, height }) {
  return `# ${id}

An authored animation, scaffolded by \`scripts/init-animation.mjs\`.

## Mount it

Point an \`animation\` Layer at this folder:

\`\`\`
asset:: animations/${id}
\`\`\`

The root declares \`data-composition-id="${id}"\` and \`data-duration="${durationSeconds}"\` on its
own \`#root\`, which is what the engine reads before anything is spent.

## Why the shape

An authored project is mounted as a SUB-composition, so rules scoped to \`#root\` are dropped.
Everything inside \`<template>\` is anchored to the fixed \`.stage\` box (${width}x${height}px),
which is why \`#root\` sizes nothing itself. Do not move layout onto \`#root\`.

## Check it

\`\`\`
node scripts/init-animation.mjs --check <path to this folder>
\`\`\`

A bare \`<template>\` is a sub-composition, so \`hyperframes check\` run on this folder alone
samples no layout. \`--check\` runs the engine pre-pass instead: it applies the mount contract
(\`animationMountProblems\`), mounts the project in a scratch root exactly as the engine does, and
runs the pinned \`hyperframes check\` on that root, so a shape that passes here passes both.
`;
}

/**
 * `--key value` / `--flag` / positional id.
 * @param {string[]} argv
 */
export function parseArgs(argv) {
  const opts = { id: undefined, dir: undefined, durationSeconds: DEFAULT_DURATION, width: DEFAULT_WIDTH, height: DEFAULT_HEIGHT, force: false };
  const rest = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const take = () => argv[++i];
    if (a === '--dir') opts.dir = take();
    else if (a === '--duration') opts.durationSeconds = Number(take());
    else if (a === '--width') opts.width = Number(take());
    else if (a === '--height') opts.height = Number(take());
    else if (a === '--force') opts.force = true;
    else if (a === '--template') opts.template = take();
    else if (a === '--camera') opts.camera = take();
    else if (a === '--intensity') opts.intensity = take();
    else if (a === '--check') opts.check = take();
    else if (a === '--help' || a === '-h') opts.help = true;
    else rest.push(a);
  }
  opts.id = rest[0];
  return opts;
}

const invokedDirectly = process.argv[1] && path.basename(process.argv[1]) === 'init-animation.mjs';
if (invokedDirectly) {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.check) {
    checkAnimationProject({ dir: opts.check, width: opts.width, height: opts.height }).then(
      (res) => {
        if (res.problems.length > 0) process.stderr.write(`mount contract: ${res.problems.join(' ')}\n`);
        else if (!res.ok) {
          const detail = res.check?.detail ? `: ${res.check.detail}` : '';
          process.stderr.write(`hyperframes check on the mounted root failed: ${res.check?.reason || 'failed'}${detail}\n`);
        } else process.stdout.write(`ok: ${res.id} mounts and passes hyperframes check as a sub-composition\n`);
        process.exit(res.ok ? 0 : 1);
      },
      (err) => {
        process.stderr.write(`${err?.message || err}\n`);
        process.exit(1);
      },
    );
  } else if (opts.help || !opts.id) {
    process.stdout.write(
      'usage: node init-animation.mjs <id> [--dir <path>] [--duration <s>] [--width <px> --height <px>] [--force]\n' +
        '                               [--template title|camera] [--camera <preset>] [--intensity low|medium|high]\n' +
        '       node init-animation.mjs --check <dir> [--width <px> --height <px>]\n',
    );
    process.exit(opts.help ? 0 : 1);
  } else {
    try {
      const { indexPath } = scaffoldAnimationTo(opts);
      process.stdout.write(`scaffolded ${indexPath}\nnext: node scripts/init-animation.mjs --check ${path.dirname(indexPath)}\n`);
    } catch (err) {
      process.stderr.write(`${err?.message || err}\n`);
      process.exit(1);
    }
  }
}
