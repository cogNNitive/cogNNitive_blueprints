#!/usr/bin/env node

/**
 * nn-conntent/scripts/detect-state.mjs
 *
 * The runnable entry point for state detection (UP-11): reads a domaiNN's files (never
 * conversation memory) and prints the one procedure that comes next.
 *
 * The detecting logic lives in `lib/detect-state.mjs`; this file only turns it into a command
 * a person or an agent can call without writing a one-off `node -e` wrapper.
 *
 * Usage:
 *   node detect-state.mjs [domaiNN-root] [--json]
 *
 * Exit code 0 always when detection succeeds (the proposal is data, not an error). A usage
 * mistake exits 1.
 *
 * Zero external dependencies. ESM module.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { detectState } from './lib/detect-state.mjs';

const USAGE = 'Usage: node detect-state.mjs [domaiNN-root] [--json]';

function main() {
  const argv = process.argv.slice(2);
  const json = argv.includes('--json');
  const unknown = argv.filter((a) => a.startsWith('--') && a !== '--json');
  if (unknown.length > 0) {
    console.error(`Unknown option ${unknown[0]}\n${USAGE}`);
    process.exit(1);
  }
  const root = argv.find((a) => !a.startsWith('--')) || process.cwd();
  const state = detectState(root);

  if (json) {
    console.log(JSON.stringify(state, null, 2));
    return;
  }
  console.log(`next: ${state.procedure}`);
  console.log(`reason: ${state.reason}`);
  if (state.series) console.log(`series: ${state.series}`);
  if (state.episode) console.log(`episode: ${state.episode}`);
  if (state.skippable) console.log('skippable: yes');
  for (const finding of state.legacy || []) {
    console.log(`legacy-layout: ${finding.path} - ${finding.message}`);
  }
}

const isMain =
  process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url));

if (isMain) {
  main();
}
