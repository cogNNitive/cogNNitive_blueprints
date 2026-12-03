#!/usr/bin/env node

/**
 * nn-conntent/scripts/ensure-hyperframes.mjs
 *
 * Provisioner for the pinned render runtime: the exact HyperFrames CLI and GSAP build this skill
 * depends on. `--check` only VERIFIES that both resolve from `<skill>/node_modules`. `--install`
 * installs them when they are missing and then verifies, which is what a render needs: the emitted
 * project vendors GSAP and the renderer runs the pinned CLI, so a missing dependency is a dead end
 * discovered after the caller already paid for synthesis.
 *
 *   node ensure-hyperframes.mjs [--check | --install] [--skills-check | --skills-update] [--timeout <s>]
 *
 *   --check          readiness report only; exit 0 if ready, 1 otherwise.
 *   --install        install the pinned dependencies when missing, then verify.
 *   --skills-check   run `hyperframes skills check` with the pinned CLI (read-only).
 *   --skills-update  run `hyperframes skills update` with the pinned CLI: the person's step,
 *                    never run implicitly. Skills are versioned with the CLI, so they are
 *                    refreshed by the pinned binary, never by a floating latest release (HD-29).
 *   --timeout <s>    seconds before a skills command is killed (default 120).
 *
 * A skills command runs non-interactively: no stdin (it can never wait for an answer), `CI=1`,
 * and without `HYPERFRAMES_SKIP_SKILLS` (which would turn `skills update` into a no-op).
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { HYPERFRAMES_PIN, resolveHyperframesCli } from './scene-project.mjs';

const SKILL_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** The exact GSAP version the emitted project loads from `vendor/` (render is hermetic). */
export const GSAP_PIN = (() => {
  try {
    const pkg = JSON.parse(fs.readFileSync(path.join(SKILL_DIR, 'package.json'), 'utf8'));
    return (pkg.dependencies && pkg.dependencies.gsap) || '0.0.0';
  } catch {
    return '0.0.0';
  }
})();

/** Installed HyperFrames version from this skill's node_modules, or null when absent. */
export function resolveInstalledCli(deps = {}) {
  const pkgPath = path.join(SKILL_DIR, 'node_modules', 'hyperframes', 'package.json');
  try {
    return JSON.parse(fs.readFileSync(pkgPath, 'utf8')).version || null;
  } catch {
    return null;
  }
}

/** Installed GSAP version from this skill's node_modules, or null when absent. */
export function resolveInstalledGsap() {
  const pkgPath = path.join(SKILL_DIR, 'node_modules', 'gsap', 'package.json');
  try {
    return JSON.parse(fs.readFileSync(pkgPath, 'utf8')).version || null;
  } catch {
    return null;
  }
}

/**
 * Installs the pinned dependencies in the skill's own package. `npm install --omit=dev` is enough:
 * both HyperFrames and GSAP are runtime `dependencies` of this skill, not devDependencies.
 * @param {{ skillDir?: string, spawn?: Function, platform?: string }} [options]
 * @returns {{ ok: boolean, status: number|null, detail: string }}
 */
export function installRuntime(options = {}) {
  const skillDir = options.skillDir || SKILL_DIR;
  const spawn = options.spawn || spawnSync;
  const platform = options.platform || process.platform;
  const cmd = platform === 'win32' ? 'npm.cmd' : 'npm';
  const res = spawn(cmd, ['install', '--omit=dev', '--no-audit', '--no-fund'], {
    cwd: skillDir,
    encoding: 'utf8',
    // npm on Windows is a .cmd shim: it needs a shell, and its args are not re-expanded here.
    shell: platform === 'win32',
  });
  const detail = String((res && (res.stderr || res.stdout)) || '').trim().slice(-800);
  return { ok: Boolean(res) && res.status === 0, status: res ? res.status : null, detail };
}

/** Default seconds before a skills command is killed. */
export const SKILLS_TIMEOUT_MS = 120_000;

/**
 * Runs `hyperframes skills <action>` with the pinned CLI, non-interactively and with a timeout
 * (HD-29). One attempt: a timeout is reported, never retried.
 * @param {{ action: 'update' | 'check', timeoutMs?: number, cliPath?: string, skillDir?: string,
 *   platform?: string, env?: Record<string, string | undefined>, spawn?: Function }} options
 * @returns {{ ok: boolean, status: number | null, timedOut: boolean, detail: string }}
 */
export function runSkillsCommand(options) {
  const action = options.action === 'check' ? 'check' : 'update';
  const timeoutMs = Number(options.timeoutMs) > 0 ? Number(options.timeoutMs) : SKILLS_TIMEOUT_MS;
  const platform = options.platform || process.platform;
  const cliPath = options.cliPath || resolveHyperframesCli({ skillDir: options.skillDir || SKILL_DIR, platform });
  const spawn = options.spawn || spawnSync;
  const env = { ...(options.env || process.env), CI: '1', HYPERFRAMES_NO_UPDATE_CHECK: '1' };
  delete env.HYPERFRAMES_SKIP_SKILLS;
  const res = spawn(cliPath, ['skills', action], {
    cwd: options.skillDir || SKILL_DIR,
    encoding: 'utf8',
    env,
    stdio: ['ignore', 'pipe', 'pipe'],
    timeout: timeoutMs,
    killSignal: 'SIGTERM',
    // The Windows binary is a .cmd shim: it needs a shell; the args are fixed words.
    shell: platform === 'win32',
  });
  const timedOut = Boolean(res?.error && res.error.code === 'ETIMEDOUT') || (res?.status === null && res?.signal === 'SIGTERM');
  const out = String((res && (res.stdout || '') + (res.stderr ? '\n' + res.stderr : '')) || '').trim().slice(-800);
  const detail = timedOut
    ? `timed out after ${Math.round(timeoutMs / 1000)} s and was stopped${out ? `: ${out}` : ''}`
    : res?.error
      ? String(res.error.message || res.error)
      : out;
  return { ok: !timedOut && !res?.error && res?.status === 0, status: res ? res.status ?? null : null, timedOut, detail };
}

/**
 * @param {{ check?: boolean, install?: boolean, skillsUpdate?: boolean, skillsCheck?: boolean,
 *   timeoutMs?: number, runSkills?: Function, skillDir?: string, spawn?: Function, pin?: string,
 *   gsapPin?: string, resolveCli?: () => string | null, resolveGsap?: () => string | null,
 *   print?: (line: string) => void, installRuntime?: Function }} [options]
 * @returns {Promise<0|1>}
 */
export async function runEnsureHyperframes(options = {}) {
  const resolveCli = options.resolveCli || resolveInstalledCli;
  const resolveGsap = options.resolveGsap || resolveInstalledGsap;
  const print = options.print || ((line) => console.log(line));
  const pin = options.pin || HYPERFRAMES_PIN;
  const gsapPin = options.gsapPin || GSAP_PIN;

  const ready = () => resolveCli() === pin && resolveGsap() === gsapPin;

  // Install first when asked, so the report below describes the state that matters. A run that
  // already has both dependencies never touches the network.
  if (options.install && !ready()) {
    const doInstall = options.installRuntime || installRuntime;
    print(`… ensure-hyperframes: installing the pinned runtime in ${options.skillDir || SKILL_DIR}.`);
    const res = doInstall({ skillDir: options.skillDir || SKILL_DIR, spawn: options.spawn });
    if (!res || !res.ok) {
      print(
        `❌ ensure-hyperframes: install failed${res && res.detail ? `: ${res.detail}` : ''}. ` +
          `Run: node ${path.join(SKILL_DIR, 'scripts', 'ensure-hyperframes.mjs')} --install`,
      );
      return 1;
    }
  }

  let code = 0;
  const installed = resolveCli();
  if (installed && installed === pin) {
    print(`✅ ensure-hyperframes: HyperFrames CLI ${installed} present (pin ${pin}).`);
  } else if (installed) {
    print(`❌ ensure-hyperframes: HyperFrames ${installed} ≠ pin ${pin}. Fix: node scripts/ensure-hyperframes.mjs --install`);
    code = 1;
  } else {
    print(`❌ ensure-hyperframes: pinned HyperFrames CLI ${pin} not found in node_modules. Fix: node scripts/ensure-hyperframes.mjs --install`);
    code = 1;
  }

  // Render is hermetic: the project loads GSAP from `vendor/`, so the pinned build must be
  // installed for a project to be emitted at all.
  const gsap = resolveGsap();
  if (gsap && gsap === gsapPin) {
    print(`✅ ensure-hyperframes: GSAP ${gsap} present (pin ${gsapPin}), vendored as vendor/gsap.min.js.`);
  } else if (gsap) {
    print(`❌ ensure-hyperframes: GSAP ${gsap} ≠ pin ${gsapPin}. Fix: node scripts/ensure-hyperframes.mjs --install`);
    code = 1;
  } else {
    print(`❌ ensure-hyperframes: pinned GSAP ${gsapPin} not found in node_modules. Fix: node scripts/ensure-hyperframes.mjs --install`);
    code = 1;
  }

  // Skills follow the CLI: they are touched only on request, and only with the pinned CLI in
  // place, so the installed skills always match the version that renders (HD-29).
  if (options.skillsUpdate || options.skillsCheck) {
    const action = options.skillsUpdate ? 'update' : 'check';
    if (!installed || installed !== pin) {
      print(`❌ ensure-hyperframes: skills ${action} needs the pinned CLI ${pin} first. Fix: node scripts/ensure-hyperframes.mjs --install`);
      return 1;
    }
    const run = options.runSkills || runSkillsCommand;
    const res = run({ action, timeoutMs: options.timeoutMs, skillDir: options.skillDir, spawn: options.spawn });
    if (res && res.ok) {
      print(`✅ ensure-hyperframes: hyperframes skills ${action} (CLI ${pin}) finished${res.detail ? `: ${res.detail}` : '.'}`);
    } else {
      print(
        `❌ ensure-hyperframes: hyperframes skills ${action} (CLI ${pin}) ${res?.timedOut ? '' : 'failed: '}${res?.detail || 'no output'}. ` +
          'It is not retried; run it again yourself when the network is available.',
      );
      code = 1;
    }
  }
  return code;
}

async function main() {
  const t = process.argv.indexOf('--timeout');
  const code = await runEnsureHyperframes({
    check: process.argv.includes('--check'),
    install: process.argv.includes('--install'),
    skillsUpdate: process.argv.includes('--skills-update'),
    skillsCheck: process.argv.includes('--skills-check'),
    timeoutMs: t > 0 ? Number(process.argv[t + 1]) * 1000 : undefined,
  });
  process.exit(code);
}

const isMain =
  process.argv[1] &&
  fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url));

if (isMain) {
  main();
}
