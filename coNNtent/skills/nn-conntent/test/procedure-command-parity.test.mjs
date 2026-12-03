/**
 * nn-conntent/test/procedure-command-parity.test.mjs
 *
 * PI-17: a procedure step named `sample-character.mjs <slug>` while the script only took a
 * folder and `--text`, so the documented command failed. Every engine command a procedure names
 * must exist and accept the arguments the procedure gives it. Each script is exercised with
 * `--help`, `--dry-run` or its own argument parser against a throwaway fixture; nothing reaches
 * a provider (no credentials are passed and every probe stops before spend).
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const SKILL_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SCRIPTS = path.join(SKILL_DIR, 'scripts');
const PROCEDURES = path.resolve(SKILL_DIR, '..', '..', 'procedures');

const COMMAND = /node\s+"?(?:\$HOME|~)\/\.agents\/skills\/nn-conntent\/scripts\/([a-z0-9-]+\.mjs)"?([^`\n]*)/g;

/** Every engine command named in a procedure: script, procedure file and argument tokens. */
function procedureCommands() {
  const out = [];
  for (const name of fs.readdirSync(PROCEDURES).filter((n) => n.endsWith('.md'))) {
    const text = fs.readFileSync(path.join(PROCEDURES, name), 'utf8');
    for (const m of text.matchAll(COMMAND)) {
      // Optional groups `[--series <slug>]` are documented options: their flags are checked too.
      const tokens = m[2].replace(/[[\]]/g, ' ').trim().split(/\s+/).filter(Boolean);
      out.push({ script: m[1], procedure: name, tokens, line: m[0].trim() });
    }
  }
  return out;
}

/** Replaces `<placeholder>` / `{placeholder}` tokens with fixture values, in order. */
function fill(tokens, values) {
  let i = 0;
  return tokens.map((t) => (/^[<{].*[>}]$/.test(t) ? values[Math.min(i++, values.length - 1)] : t));
}

const ENV = (() => {
  const env = { ...process.env };
  for (const key of Object.keys(env)) if (/API_KEY|API_TOKEN/i.test(key)) delete env[key];
  return env;
})();

function run(script, args, cwd) {
  return spawnSync(process.execPath, [path.join(SCRIPTS, script), ...args], { cwd, encoding: 'utf8', env: ENV, timeout: 60_000 });
}

function domainFixture() {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'proc-parity-')));
  fs.writeFileSync(path.join(root, 'domaiNN_NN.md'), '---\nname: "P"\nworkspace_id: "p"\n---\n\n# NN DomaiNN\n');
  const dir = path.join(root, 'library', 'characters', 'lucas');
  fs.mkdirSync(path.join(dir, 'avatars'), { recursive: true });
  fs.writeFileSync(
    path.join(dir, 'CHARACTER.md'),
    '---\nname: lucas\nvoices: {"es":"friendly-person-es"}\ndefault_pose: front\navatar_model: wavespeed-ai/infinitetalk-fast\n---\n\n# NN Character\n',
  );
  fs.writeFileSync(path.join(dir, 'avatars', 'front.png'), 'png-bytes');
  return root;
}

const usageError = (res) => /Unknown option|Usage:|requires a value/.test(`${res.stdout}\n${res.stderr}`);

/** How each named script is proven runnable with the procedure's own arguments. */
const PROBES = {
  'sample-character.mjs': ({ tokens }, root) => {
    const help = run('sample-character.mjs', ['--help'], root);
    assert.equal(help.status, 0, help.stderr);
    const args = fill(tokens, ['lucas']);
    if (!args.includes('--dry-run')) args.push('--dry-run');
    const res = run('sample-character.mjs', args, root);
    assert.equal(res.status, 0, `${args.join(' ')}\n${res.stderr}`);
  },
  'produce.mjs': async ({ tokens }) => {
    const { parseFlags } = await import('../scripts/produce.mjs');
    const flags = tokens.filter((t) => t.startsWith('--'));
    assert.doesNotThrow(() => parseFlags(flags), `produce.mjs accepts ${flags.join(' ') || '(no flags)'}`);
  },
  'voice-clone.mjs': ({ tokens }, root) => {
    // A missing sample stops before any provider call; the arguments must still parse.
    const res = run('voice-clone.mjs', fill(tokens, ['parity-probe', './no-such-sample.wav', 'es', 'demo']), root);
    assert.ok(!usageError(res), `${tokens.join(' ')}\n${res.stderr}`);
    assert.match(res.stderr, /sample not found/i);
  },
  'ensure-hyperframes.mjs': ({ tokens }, root) => {
    const res = run('ensure-hyperframes.mjs', tokens, root);
    assert.ok([0, 1].includes(res.status), res.stderr);
    assert.match(`${res.stdout}${res.stderr}`, /ensure-hyperframes:/);
  },
  'check-whispercpp.mjs': ({ tokens }, root) => {
    const res = run('check-whispercpp.mjs', tokens, root);
    assert.ok([0, 1].includes(res.status), res.stderr);
    assert.match(`${res.stdout}${res.stderr}`, /check-whispercpp:/);
  },
};

test('every script a procedure names exists and has a parity probe', () => {
  const commands = procedureCommands();
  assert.ok(commands.length > 0, 'the procedures name engine commands');
  for (const { script, procedure } of commands) {
    assert.ok(fs.existsSync(path.join(SCRIPTS, script)), `${procedure} names scripts/${script}, which does not exist`);
    assert.ok(PROBES[script], `${procedure} names ${script}; add a parity probe for it here`);
  }
});

test('every procedure command runs with its documented arguments against a fixture', async () => {
  const root = domainFixture();
  try {
    for (const command of procedureCommands()) {
      try {
        await PROBES[command.script](command, root);
      } catch (err) {
        err.message = `${command.procedure}: \`${command.line}\`\n${err.message}`;
        throw err;
      }
    }
    assert.deepEqual(fs.readdirSync(path.join(root, 'library', 'characters', 'lucas', 'avatars')), ['front.png'], 'no probe wrote a clip');
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
