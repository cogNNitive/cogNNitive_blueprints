/**
 * nn-conntent/test/helpers/console-assets.mjs
 *
 * Console assets belong to the installed cogNNitive bundle, never to this bluepriNNt, so the
 * tests find them the way the pipeline does (`resolveConsoleModulePath`: INNFO_CONSOLE_DIR,
 * ~/.agents/console, or the dev checkout) instead of importing a path of the engine repo.
 */

import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
const { resolveConsoleModulePath } = require('../../scripts/lib/nn-core.generated.cjs');

/** The installed `export-console.mjs`, or null when cogNNitive's console is not installed. */
export function consoleWriterPath() {
  return resolveConsoleModulePath() || null;
}

/** The installed `writeConsole`, or null. */
export async function loadWriteConsole() {
  const modulePath = consoleWriterPath();
  if (!modulePath) return null;
  const mod = await import(pathToFileURL(modulePath).href);
  return typeof mod.writeConsole === 'function' ? mod.writeConsole : null;
}

/**
 * The console UI kit source: a `ui-kit.js` next to the installed writer when that install ships one,
 * else the `ui-kit.js` section of the installed `nn-console.bundle.js` (the bundle composes it as a
 * classic script between its `ui-kit.js` and `review.js` markers). Null when neither exists.
 */
export function uiKitSource() {
  const modulePath = consoleWriterPath();
  if (!modulePath) return null;
  const dir = path.dirname(modulePath);
  const loose = path.join(dir, 'ui-kit.js');
  if (fs.existsSync(loose)) return fs.readFileSync(loose, 'utf8');
  const bundle = path.join(dir, 'nn-console.bundle.js');
  if (!fs.existsSync(bundle)) return null;
  const text = fs.readFileSync(bundle, 'utf8');
  const from = text.indexOf('/* ===== ui-kit.js');
  const to = text.indexOf('/* ===== review.js');
  return from >= 0 && to > from ? text.slice(from, to) : null;
}

export const MISSING_CONSOLE = 'cogNNitive console assets are not installed (export-console.mjs / ui-kit.js)';
