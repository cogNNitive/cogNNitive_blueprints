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

/** `ui-kit.js` next to the installed console writer, or null when that install does not ship it. */
export function uiKitPath() {
  const modulePath = consoleWriterPath();
  if (!modulePath) return null;
  const candidate = path.join(path.dirname(modulePath), 'ui-kit.js');
  return fs.existsSync(candidate) ? candidate : null;
}

export const MISSING_CONSOLE = 'cogNNitive console assets are not installed (export-console.mjs / ui-kit.js)';
