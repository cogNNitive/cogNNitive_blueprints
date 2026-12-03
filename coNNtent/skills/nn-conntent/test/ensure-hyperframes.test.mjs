import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runEnsureHyperframes, resolveInstalledCli, resolveInstalledGsap, GSAP_PIN } from '../scripts/ensure-hyperframes.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SCRIPT = path.join(__dirname, '..', 'scripts', 'ensure-hyperframes.mjs');

const ready = (over = {}) => ({ resolveCli: () => '0.8.192', resolveGsap: () => '3.14.2', ...over });

test('reports ready (0) when the pinned CLI and GSAP resolve', async () => {
  const lines = [];
  const code = await runEnsureHyperframes({ ...ready(), print: (l) => lines.push(l) });
  assert.equal(code, 0);
  assert.match(lines.join('\n'), /CLI 0\.8\.192 present/);
  assert.match(lines.join('\n'), /GSAP 3\.14\.2 present/);
  assert.match(lines.join('\n'), /vendor\/gsap\.min\.js/);
});

test('a missing CLI exits 1 and prints the fix (installs nothing, no npx)', async () => {
  const lines = [];
  let installed = 0;
  const code = await runEnsureHyperframes({
    ...ready({ resolveCli: () => null }),
    print: (l) => lines.push(l),
    installRuntime: () => {
      installed++;
      return { ok: true, status: 0, detail: '' };
    },
  });
  assert.equal(code, 1);
  assert.equal(installed, 0, 'a readiness check never installs');
  assert.match(lines.join('\n'), /--install/);
});

test('--install installs the pinned runtime once and then reports it', async () => {
  const lines = [];
  const state = { cli: null, gsap: null };
  let installed = 0;
  const code = await runEnsureHyperframes({
    install: true,
    pin: '0.8.192',
    gsapPin: '3.14.2',
    resolveCli: () => state.cli,
    resolveGsap: () => state.gsap,
    print: (l) => lines.push(l),
    installRuntime: () => {
      installed++;
      state.cli = '0.8.192';
      state.gsap = '3.14.2';
      return { ok: true, status: 0, detail: '' };
    },
  });
  assert.equal(installed, 1);
  assert.equal(code, 0);
  assert.match(lines.join('\n'), /CLI 0\.8\.192 present/);
});

test('--install on a ready runtime never touches the network', async () => {
  const lines = [];
  let installed = 0;
  const code = await runEnsureHyperframes({
    ...ready(),
    install: true,
    print: (l) => lines.push(l),
    installRuntime: () => {
      installed++;
      return { ok: true, status: 0, detail: '' };
    },
  });
  assert.equal(installed, 0);
  assert.equal(code, 0);
});

test('a failed install exits 1 and names the command', async () => {
  const lines = [];
  const code = await runEnsureHyperframes({
    ...ready({ resolveCli: () => null }),
    install: true,
    print: (l) => lines.push(l),
    installRuntime: () => ({ ok: false, status: 1, detail: 'ERR_EACCES' }),
  });
  assert.equal(code, 1);
  assert.match(lines.join('\n'), /install failed/);
  assert.match(lines.join('\n'), /--install/);
});

test('a version different from the pin exits 1', async () => {
  const lines = [];
  const code = await runEnsureHyperframes({ ...ready({ resolveCli: () => '9.9.9' }), print: (l) => lines.push(l) });
  assert.equal(code, 1);
  assert.match(lines.join('\n'), /9\.9\.9 ≠ pin 0\.8\.192/);
});

test('a missing or mismatched GSAP exits 1: the project cannot be emitted hermetically', async () => {
  for (const resolveGsap of [() => null, () => '9.9.9']) {
    const lines = [];
    const code = await runEnsureHyperframes({ ...ready({ resolveGsap }), print: (l) => lines.push(l) });
    assert.equal(code, 1);
    assert.match(lines.join('\n'), /GSAP/);
  }
});

test('the GSAP pin is exact (no range) and read from package.json', () => {
  assert.equal(GSAP_PIN, '3.14.2');
  const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'package.json'), 'utf8'));
  assert.equal(pkg.dependencies.gsap, '3.14.2');
});

test('resolveInstalledCli reports the pin or null, never a wrong version as ready', () => {
  // Machine-independent: a checkout may or may not carry the skill's node_modules.
  const installed = resolveInstalledCli();
  assert.ok(installed === null || installed === '0.8.192', `unexpected installed CLI: ${installed}`);
});

test('resolveInstalledGsap reports the pin or null, never a wrong version as ready', () => {
  const installed = resolveInstalledGsap();
  assert.ok(installed === null || installed === '3.14.2', `unexpected installed GSAP: ${installed}`);
});

test('the provisioner never shells out to a package runner', () => {
  const src = fs.readFileSync(SCRIPT, 'utf8');
  assert.ok(!/\bnpx\b/.test(src), 'the provisioner must not shell out to npx');
});

// HD-29: `hyperframes skills update` hung twice under the pinned CLI. Skills are versioned with
// the CLI, so they are refreshed through the PINNED binary (never npx latest), non-interactively
// (no stdin, CI set, HYPERFRAMES_SKIP_SKILLS removed so it is not a silent no-op) and with a timeout.
test('--skills-update runs the pinned CLI non-interactively with a timeout', async () => {
  const { runSkillsCommand } = await import('../scripts/ensure-hyperframes.mjs');
  const calls = [];
  const res = runSkillsCommand({
    action: 'update',
    timeoutMs: 1234,
    cliPath: '/skill/node_modules/.bin/hyperframes',
    platform: 'linux',
    env: { HYPERFRAMES_SKIP_SKILLS: '1', PATH: '/bin' },
    spawn: (cmd, args, opts) => (calls.push({ cmd, args, opts }), { status: 0, stdout: 'updated 6 skills', stderr: '' }),
  });
  assert.equal(res.ok, true);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].cmd, '/skill/node_modules/.bin/hyperframes', 'the pinned binary, never npx');
  assert.deepEqual(calls[0].args, ['skills', 'update']);
  assert.equal(calls[0].opts.timeout, 1234);
  assert.deepEqual(calls[0].opts.stdio, ['ignore', 'pipe', 'pipe'], 'no stdin: it can never wait for an answer');
  assert.equal(calls[0].opts.env.CI, '1');
  assert.equal('HYPERFRAMES_SKIP_SKILLS' in calls[0].opts.env, false, 'the skip flag would turn update into a no-op');
});

test('a skills update that hangs is killed at the timeout and reported, not retried', async () => {
  const { runSkillsCommand } = await import('../scripts/ensure-hyperframes.mjs');
  let calls = 0;
  const res = runSkillsCommand({
    action: 'update',
    cliPath: 'hf',
    platform: 'linux',
    spawn: () => (calls++, { status: null, signal: 'SIGTERM', error: Object.assign(new Error('spawnSync hf ETIMEDOUT'), { code: 'ETIMEDOUT' }) }),
  });
  assert.equal(res.ok, false);
  assert.equal(res.timedOut, true);
  assert.equal(calls, 1);
  assert.match(res.detail, /timed out after 120 s/);
});

test('--skills-update is opt-in: a plain check or install never touches skills', async () => {
  const lines = [];
  const skillCalls = [];
  const code = await runEnsureHyperframes({
    ...ready(),
    install: true,
    print: (l) => lines.push(l),
    runSkills: (o) => (skillCalls.push(o), { ok: true, status: 0, detail: '' }),
  });
  assert.equal(code, 0);
  assert.equal(skillCalls.length, 0);
  const lines2 = [];
  const code2 = await runEnsureHyperframes({
    ...ready(),
    skillsUpdate: true,
    print: (l) => lines2.push(l),
    runSkills: (o) => (skillCalls.push(o), { ok: false, timedOut: true, status: null, detail: 'timed out after 120 s' }),
  });
  assert.equal(code2, 1);
  assert.equal(skillCalls[0].action, 'update');
  assert.match(lines2.join('\n'), /skills update.*timed out/);
});

test('--skills-update refuses when the pinned CLI is not the installed one (no version drift)', async () => {
  const lines = [];
  let ran = 0;
  const code = await runEnsureHyperframes({
    ...ready({ resolveCli: () => '0.9.0' }),
    skillsUpdate: true,
    print: (l) => lines.push(l),
    runSkills: () => (ran++, { ok: true }),
  });
  assert.equal(code, 1);
  assert.equal(ran, 0, 'skills follow the CLI version; a drifted CLI would install the wrong skills');
});
