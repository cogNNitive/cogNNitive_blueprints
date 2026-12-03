/**
 * nn-conntent/test/sample-character.test.mjs
 *
 * Character-level autonomous avatar sampling (UP-13, PI-17, PI-20). Before this, trying a character's
 * voice or lip-sync model meant creating a throwaway Series and Episode. The sampler takes a
 * Character slug (or directory), speaks the procedure's test sentence once (one cached TTS) and
 * runs one lip-sync clip per avatar model and resolution under the same SpendGuard and ledger,
 * writing `avatars/<model>_<measuredRes>_<billedSec>s_<usd>usd.mp4` beside the character.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import { SpendGuard, readLedger } from '../scripts/lib/video-guard.mjs';
import { loadGuardWithVoices } from '../scripts/lib/guard-config.mjs';
import { CacheManager } from '../scripts/cache-manager.mjs';
import { AssetSynthesizer } from '../scripts/asset-synthesizer.mjs';
import { loadMergedCatalog } from '../scripts/lib/catalog.mjs';
import {
  sampleCharacter,
  resolveCharacterDir,
  defaultSampleText,
  sampleFileName,
} from '../scripts/sample-character.mjs';

const SCRIPT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'scripts', 'sample-character.mjs');
const MP4 = Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from('ftypisom0000')]);
const WAV = Buffer.concat([Buffer.from('RIFF'), Buffer.from([0, 0, 0, 0]), Buffer.from('WAVEfmt ')]);

const approvedOk = () => ({ ok: true });

/** Records every request; never touches the network. */
function fakeProvider() {
  const state = { posts: [], bodies: [] };
  const fetch = async (url, init = {}) => {
    const u = String(url);
    if (init.method === 'POST') {
      state.posts.push(u);
      state.bodies.push(init.body ? JSON.parse(init.body) : null);
      return { ok: true, status: 200, json: async () => ({ data: { id: `task-${state.posts.length}` }, urls: { get: 'https://x/poll' } }) };
    }
    if (u.includes('poll') || u.includes('/predictions/')) {
      return { ok: true, status: 200, json: async () => ({ data: { status: 'completed', outputs: ['https://cdn.fake/out.bin'] } }) };
    }
    const bytes = u.includes('audio') || u.endsWith('.wav') ? WAV : MP4;
    return { ok: true, status: 200, arrayBuffer: async () => new Uint8Array(bytes).buffer };
  };
  return { state, fetch };
}

/** ffprobe stand-in: 2.5 s of audio, 480x480 video. */
const probeDeps = {
  run: async (_cmd, args) => ({ status: 0, stdout: args.join(' ').includes('width') ? '480,480\n' : '2.5\n' }),
};

function fixture({ pose = true } = {}) {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'sample-char-')));
  fs.writeFileSync(path.join(root, 'domaiNN_NN.md'), '---\nname: "P"\nworkspace_id: "p"\n---\n\n# NN DomaiNN\n');
  const dir = path.join(root, 'library', 'characters', 'lucas');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(
    path.join(dir, 'CHARACTER.md'),
    '---\nname: lucas\nvoices: {"es":"Friendly_Person"}\ndefault_pose: front\navatar_model: wavespeed-ai/infinitetalk-fast\n---\n\n# NN Character\n\nDirect.\n',
  );
  if (pose) {
    fs.mkdirSync(path.join(dir, 'avatars'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'avatars', 'front.png'), 'png-bytes');
  }
  return { root, dir, cleanup: () => fs.rmSync(root, { recursive: true, force: true }) };
}

function makeSynth(root, provider, { allowModels = [] } = {}) {
  const catalog = loadMergedCatalog({ domainRoot: root });
  const guard = new SpendGuard({
    config: loadGuardWithVoices(root).config,
    root,
    allowModels,
    approval: approvedOk,
  });
  const cacheManager = new CacheManager({ baseDir: path.join(root, 'cache') });
  const synth = new AssetSynthesizer({
    cacheManager,
    guard,
    env: { WAVESPEED_API_KEY: 'fake-key-not-real' },
    fetch: provider.fetch,
    sleep: async () => {},
    ttsProvider: 'minimax',
    probeDeps,
    catalog,
  });
  return { guard, synth, catalog };
}

test('a slug resolves to the domaiNN-level character folder; a directory is accepted as is', () => {
  const fx = fixture();
  try {
    assert.equal(resolveCharacterDir('lucas', { cwd: fx.root }), fx.dir);
    assert.equal(resolveCharacterDir(fx.dir, { cwd: os.tmpdir() }), fx.dir);
    assert.throws(() => resolveCharacterDir('nadie', { cwd: fx.root }), /nadie/);
  } finally {
    fx.cleanup();
  }
});

test('a slug also resolves inside a Series library, but only when the Series anchor document exists', () => {
  const fx = fixture();
  try {
    const seriesDir = path.join(fx.root, 'series', 'serie-a');
    const guest = path.join(seriesDir, 'library', 'characters', 'ana');
    fs.mkdirSync(guest, { recursive: true });
    fs.writeFileSync(path.join(guest, 'CHARACTER.md'), '---\nname: ana\nvoices: {"es":"Friendly_Person"}\n---\n');
    assert.throws(() => resolveCharacterDir('ana', { cwd: fx.root }), /ana/, 'no anchor: the Series is invisible');
    fs.writeFileSync(path.join(seriesDir, 'serie-a_coNNtent_NN.md'), '---\nscope: true\n---\n');
    assert.equal(resolveCharacterDir('ana', { cwd: fx.root }), guest);
  } finally {
    fx.cleanup();
  }
});

test("the default text is the procedure's test sentence with the character name", () => {
  assert.equal(
    defaultSampleText('lucas'),
    'Este es el talking avatar del personaje lucas para poder generar vídeos utilizando Cognitive',
  );
});

test('the clip name states model slug, measured resolution, billed seconds and USD', () => {
  assert.equal(
    sampleFileName({ modelSlug: 'infinitetalk-fast', width: 640, height: 352, declaredResolution: '480p', billedSeconds: 7, usd: 0.105 }),
    'infinitetalk-fast_352p_7s_0.105usd.mp4',
  );
  assert.equal(
    sampleFileName({ modelSlug: 'p-video-avatar', declaredResolution: '720p', billedSeconds: 3, usd: 0.06 }),
    'p-video-avatar_720p_3s_0.06usd.mp4',
    'an unreadable clip size falls back to the declared resolution',
  );
});

test('a sweep speaks the sentence once and writes one clip per model into avatars/', async () => {
  const fx = fixture();
  try {
    const provider = fakeProvider();
    const { synth, catalog } = makeSynth(fx.root, provider);
    const result = await sampleCharacter({
      character: 'lucas',
      cwd: fx.root,
      models: 'infinitetalk-fast,p-video-2-pro-avatar',
      resolutions: ['480p'],
      synth,
      catalog,
    });

    const names = result.outputs.map((p) => path.relative(fx.dir, p).replace(/\\/g, '/')).sort();
    assert.deepEqual(names, [
      'avatars/infinitetalk-fast_480p_3s_0.045usd.mp4',
      'avatars/p-video-2-pro-avatar_480p_3s_0.06usd.mp4',
    ]);
    assert.ok(names.every((n) => fs.existsSync(path.join(fx.dir, n))), 'the clips exist on disk');
    assert.ok(!fs.existsSync(path.join(fx.dir, 'samples')), 'nothing is written to samples/');

    const ttsPosts = provider.state.bodies.filter((b) => b && typeof b.text === 'string');
    assert.equal(ttsPosts.length, 1, 'one TTS call serves every clip');
    assert.equal(ttsPosts[0].text, defaultSampleText('lucas'));
    assert.equal(provider.state.posts.length, 3, 'one TTS post and one avatar post per clip');
    const ledger = readLedger(fx.root);
    assert.deepEqual([...new Set(ledger.filter((r) => r.kind === 'avatar').map((r) => r.model))].sort(), [
      'pruna-ai/p-video-2-pro/avatar',
      'wavespeed-ai/infinitetalk-fast',
    ], 'every clip is ledgered under its model');
  } finally {
    fx.cleanup();
  }
});

test('--models all skips and lists blocked models with the --allow-model unlock, and spends nothing in a dry run', async () => {
  const fx = fixture();
  try {
    const provider = fakeProvider();
    const result = await sampleCharacter({ character: 'lucas', cwd: fx.root, models: 'all', dryRun: true, fetch: provider.fetch, env: {} });
    const skipped = result.skipped.find((s) => s.model === 'wavespeed-ai/infinitetalk');
    assert.ok(skipped, 'the blocked model is listed');
    assert.equal(skipped.reason, 'blocked');
    assert.equal(skipped.unlock, '--allow-model wavespeed-ai/infinitetalk');
    const planned = result.plan.map((p) => `${p.modelSlug}@${p.resolution}`).sort();
    assert.ok(planned.includes('infinitetalk-fast@480p'));
    assert.ok(planned.includes('p-video-2-pro-avatar@768p'), 'every declared resolution of an allowed model is planned');
    assert.ok(!planned.some((p) => p.startsWith('infinitetalk@')), 'the blocked model is not planned');
    assert.ok(result.plan.every((p) => Number.isFinite(p.estUsd) && p.estUsd > 0), 'the dry run quotes a price per clip');
    assert.equal(provider.state.posts.length, 0, 'a dry run sends nothing');
    assert.deepEqual(result.outputs, []);
  } finally {
    fx.cleanup();
  }
});

test('--allow-model unlocks a blocked model for the sweep', async () => {
  const fx = fixture();
  try {
    const result = await sampleCharacter({
      character: 'lucas',
      cwd: fx.root,
      models: 'all',
      allowModels: ['wavespeed-ai/infinitetalk'],
      dryRun: true,
      env: {},
    });
    assert.ok(result.plan.some((p) => p.modelSlug === 'infinitetalk'));
    assert.ok(!result.skipped.some((s) => s.reason === 'blocked'));
  } finally {
    fx.cleanup();
  }
});

test('a resolution a model does not declare is skipped and listed, not sent', async () => {
  const fx = fixture();
  try {
    const result = await sampleCharacter({ character: 'lucas', cwd: fx.root, models: 'p-video-avatar', resolutions: ['480p'], dryRun: true, env: {} });
    assert.deepEqual(result.plan, []);
    assert.equal(result.skipped[0].reason, 'unsupported-resolution');
  } finally {
    fx.cleanup();
  }
});

test('a character with no pose image is refused before any spend', async () => {
  const fx = fixture({ pose: false });
  try {
    const provider = fakeProvider();
    const { synth, catalog } = makeSynth(fx.root, provider);
    await assert.rejects(sampleCharacter({ characterDir: fx.dir, synth, catalog }), /pose/i);
    assert.equal(provider.state.posts.length, 0, 'nothing was sent to the provider');
  } finally {
    fx.cleanup();
  }
});

test('an empty sample text is refused before any spend', async () => {
  const fx = fixture();
  try {
    const provider = fakeProvider();
    const { synth, catalog } = makeSynth(fx.root, provider);
    await assert.rejects(sampleCharacter({ characterDir: fx.dir, text: '   ', synth, catalog }), /text/i);
    assert.equal(provider.state.posts.length, 0);
  } finally {
    fx.cleanup();
  }
});

test('CLI: --help documents the sweep flags; <slug> --dry-run runs from the domaiNN root', () => {
  const help = spawnSync(process.execPath, [SCRIPT, '--help'], { encoding: 'utf8' });
  assert.equal(help.status, 0, help.stderr);
  for (const flag of ['--models', '--resolutions', '--allow-model', '--dry-run', '--text']) {
    assert.ok(help.stdout.includes(flag), `--help names ${flag}`);
  }
  const fx = fixture();
  try {
    const env = { ...process.env };
    delete env.WAVESPEED_API_KEY;
    const run = spawnSync(process.execPath, [SCRIPT, 'lucas', '--models', 'all', '--dry-run'], { cwd: fx.root, encoding: 'utf8', env });
    assert.equal(run.status, 0, run.stderr);
    assert.match(run.stdout, /skipped wavespeed-ai\/infinitetalk \(blocked\): --allow-model wavespeed-ai\/infinitetalk/);
    assert.match(run.stdout, /infinitetalk-fast/);
  } finally {
    fx.cleanup();
  }
});
