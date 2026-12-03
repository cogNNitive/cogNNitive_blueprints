#!/usr/bin/env node

/**
 * nn-conntent/scripts/hyperframes.mjs
 *
 * One wrapper around the PINNED HyperFrames CLI (UP-18f). On Windows, `npx hyperframes`
 * re-resolves the package before every call (slow, and a later npm release can satisfy
 * it) and the CLI loads its skill catalogue unless told not to. This wrapper resolves the
 * local `node_modules/.bin/hyperframes(.cmd)` through the same `resolveHyperframesCli`
 * the renderer uses — one place names the binary — forwards the arguments untouched, and
 * defaults `HYPERFRAMES_SKIP_SKILLS=1`.
 *
 *   node hyperframes.mjs <command> [...args]
 *   node hyperframes.mjs check --json
 *   node hyperframes.mjs render --help
 *
 * Exit status and stdio are the CLI's own: it is a pass-through, not a re-implementation.
 */

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import { resolveHyperframesCli } from './scene-project.mjs';

const SKILL_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** The variable that keeps the CLI from loading its own skill catalogue. */
export const HYPERFRAMES_SKIP_SKILLS = 'HYPERFRAMES_SKIP_SKILLS';

/**
 * The command, arguments and environment one CLI call needs. Throws (instead of spawning
 * nothing) when the pinned binary is absent, naming the provisioner that installs it.
 * @param {string[]} argv arguments after the wrapper's own, forwarded verbatim
 * @param {{ skillDir?: string, platform?: string, env?: Record<string, string | undefined> }} [opts]
 * @returns {{ command: string, args: string[], env: Record<string, string | undefined> }}
 */
export function buildHyperframesInvocation(argv, { skillDir = SKILL_DIR, platform = process.platform, env = process.env } = {}) {
  const command = resolveHyperframesCli({ skillDir, platform });
  if (!fs.existsSync(command)) {
    throw new Error(
      `the pinned HyperFrames CLI is not installed at ${command}; run ` +
        `"node scripts/ensure-hyperframes.mjs --install" in the nn-conntent skill, then retry`,
    );
  }
  return {
    command,
    args: [...(argv || [])],
    env: { ...env, [HYPERFRAMES_SKIP_SKILLS]: env?.[HYPERFRAMES_SKIP_SKILLS] ?? '1' },
  };
}

/**
 * A one-line description of the resolved binary for a message or a log line.
 * @param {{ skillDir?: string, platform?: string }} [opts]
 * @returns {string}
 */
export function describeHyperframesCli({ skillDir = SKILL_DIR, platform = process.platform } = {}) {
  const command = resolveHyperframesCli({ skillDir, platform });
  return fs.existsSync(command) ? `pinned HyperFrames CLI: ${command}` : `missing HyperFrames CLI: ${command}`;
}

/**
 * Runs the wrapper end to end and returns the CLI's own exit status.
 * @param {string[]} argv
 * @param {{ skillDir?: string, platform?: string, env?: Record<string, string | undefined>, spawn?: Function }} [opts]
 * @returns {number}
 */
export function runHyperframes(argv, opts = {}) {
  const { command, args, env } = buildHyperframesInvocation(argv, opts);
  // npm's `.cmd` shims need a shell on Windows to be executable; the argument array is still
  // passed as a list, so a path with spaces survives (see lib/spawn-tool.mjs for the shim rule).
  const spawn = opts.spawn || spawnSync;
  const result = spawn(command, args, { stdio: 'inherit', env, shell: process.platform === 'win32' });
  if (result?.error) throw result.error;
  return typeof result?.status === 'number' ? result.status : 1;
}

const invokedDirectly = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (invokedDirectly) {
  try {
    process.exit(runHyperframes(process.argv.slice(2)));
  } catch (err) {
    process.stderr.write(`${err?.message || err}\n`);
    process.exit(1);
  }
}
