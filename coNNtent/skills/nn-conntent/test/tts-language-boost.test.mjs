/**
 * nn-conntent/test/tts-language-boost.test.mjs
 *
 * PI-7: the TTS request carried no language. The Voice's `language` now reaches the provider,
 * under the field name the catalog Model's `request_map` gives it (`language=language_boost` for
 * MiniMax). A Model with no `request_map` keeps the default body.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import { buildTtsRequestBody } from '../scripts/lib/tts-options.mjs';
import { SpendGuard } from '../scripts/lib/video-guard.mjs';
import { loadGuardWithVoices } from '../scripts/lib/guard-config.mjs';
import { loadMergedCatalog, resolveModel } from '../scripts/lib/catalog.mjs';
import { CacheManager } from '../scripts/cache-manager.mjs';
import { AssetSynthesizer } from '../scripts/asset-synthesizer.mjs';

test('request_map renames language to language_boost with the provider value', () => {
  const body = buildTtsRequestBody({
    text: 'Hola',
    voiceId: 'Friendly_Person',
    language: 'es',
    requestMap: ['language=language_boost'],
  });
  assert.equal(body.language_boost, 'Spanish');
  assert.ok(!('language' in body), 'the engine name is not sent beside the mapped one');
  assert.equal(body.text, 'Hola');
  assert.equal(body.voice_id, 'Friendly_Person');
  assert.equal(body.speed, 1.0);
  assert.equal(body.emotion, 'neutral');
});

test('without a request_map the default body is unchanged', () => {
  assert.deepEqual(buildTtsRequestBody({ text: 'Hi', voiceId: 'Deep_Voice_Man', language: 'en' }), {
    text: 'Hi',
    voice_id: 'Deep_Voice_Man',
    speed: 1.0,
    language: 'English',
    emotion: 'neutral',
  });
  assert.equal(buildTtsRequestBody({ text: 'x', voiceId: 'v' }).language, 'auto');
});

test('a request_map naming an input TTS does not produce fails before any spend', () => {
  assert.throws(() => buildTtsRequestBody({ text: 'x', voiceId: 'v', requestMap: ['image=foo'] }), /request_map/);
});

test('the shipped MiniMax TTS models map language to language_boost', () => {
  const catalog = loadMergedCatalog({ overlay: null });
  for (const id of ['minimax/speech-2.8-hd', 'minimax/speech-2.8-turbo']) {
    const map = resolveModel(catalog, id).request_map;
    assert.ok(String(map).includes('language=language_boost'), `${id} declares language=language_boost`);
  }
});

test("the synthesizer sends the registered Voice's language as language_boost", async () => {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'tts-lang-')));
  try {
    fs.writeFileSync(path.join(root, 'domaiNN_NN.md'), '---\nname: "P"\nworkspace_id: "p"\n---\n\n# NN DomaiNN\n');
    const bodies = [];
    const fetch = async (url, init = {}) => {
      if (init.method === 'POST') {
        bodies.push(JSON.parse(init.body));
        return { ok: true, status: 200, json: async () => ({ data: { id: 't' }, urls: { get: 'https://x/poll' } }) };
      }
      if (String(url).includes('poll') || String(url).includes('/predictions/')) {
        return { ok: true, status: 200, json: async () => ({ data: { status: 'completed', outputs: ['https://cdn.fake/a.mp3'] } }) };
      }
      return { ok: true, status: 200, arrayBuffer: async () => new Uint8Array(Buffer.from('ID3fake')).buffer };
    };
    const loaded = loadGuardWithVoices(root);
    const synth = new AssetSynthesizer({
      cacheManager: new CacheManager({ baseDir: path.join(root, 'cache') }),
      guard: new SpendGuard({ config: loaded.config, root, approval: () => ({ ok: true }) }),
      catalog: loadMergedCatalog({ domainRoot: root }),
      env: { WAVESPEED_API_KEY: 'fake-key-not-real' },
      fetch,
      sleep: async () => {},
      probeDeps: { run: async () => ({ status: 0, stdout: '1.0\n' }) },
    });
    await synth.synthesizeTTS('Hola, soy Lucas.', { model: 'minimax/speech-2.8-hd', voice: 'friendly-person-es' });
    assert.equal(bodies.length, 1);
    assert.equal(bodies[0].language_boost, 'Spanish');
    assert.equal(bodies[0].voice_id, 'Friendly_Person');
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
