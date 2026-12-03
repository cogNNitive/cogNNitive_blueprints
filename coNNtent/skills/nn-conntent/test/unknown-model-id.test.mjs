/**
 * nn-conntent/test/unknown-model-id.test.mjs
 *
 * HD-10 / PI-35: `image_model:: wavespace-ai/z-image/turbo` (a typo) was accepted by the
 * documents and only failed deep inside compile. The pre-compile guard now checks every
 * catalog-backed model field (`image_model`, `avatar_model`, `voice_model`) at every level
 * against the merged catalog, and names the closest known id ("did you mean").
 */

import assert from 'node:assert/strict';
import test from 'node:test';

import { loadMergedCatalog } from '../scripts/lib/catalog.mjs';
import { validateModelIds, suggestModelId, UNKNOWN_MODEL_ID } from '../scripts/lib/model-ids.mjs';
import { SceneCompiler, ScriptValidationError } from '../scripts/scene-compiler.mjs';

const catalog = loadMergedCatalog({ overlay: null });

const doc = (videoFields = {}, layerFields = null) => ({
  elements: {
    Video: [{ name: 'Ep', fields: { title: 'Ep', ...videoFields } }],
    Scene: [{ name: 'S', fields: {} }],
    Layer: layerFields ? [{ name: 'L', fields: layerFields }] : [],
  },
});

test('a typo in a model id is refused with the closest known id', () => {
  const errors = validateModelIds({ model: doc({ image_model: 'wavespace-ai/z-image/turbo' }), bags: {}, catalog });
  assert.equal(errors.length, 1);
  assert.equal(errors[0].code, UNKNOWN_MODEL_ID);
  assert.equal(UNKNOWN_MODEL_ID, 'unknown-model-id');
  assert.match(errors[0].message, /image_model:: wavespace-ai\/z-image\/turbo/);
  assert.match(errors[0].message, /Video "Ep"/);
  assert.match(errors[0].message, /did you mean wavespeed-ai\/z-image\/turbo\?/);
});

test('known slugs, api_ids and replicate-prefixed ids pass', () => {
  const model = doc(
    { image_model: 'z-image-turbo', voice_model: 'minimax/speech-2.8-hd' },
    { type: 'avatar', avatar_model: 'wavespeed-ai/infinitetalk-fast' },
  );
  assert.deepEqual(validateModelIds({ model, bags: { domain: { image_model: 'replicate/black-forest-labs/flux-schnell' } }, catalog }), []);
});

test('every level is checked: defaults bags, Presets and Layers', () => {
  const bags = {
    domain: { avatar_model: 'wavespace-ai/infinitetalk-fast' },
    presetIndex: { sources: [{ doc: 'series.md', elements: { Preset: [{ name: 'alta', fields: { voice_model: 'minimax/speech-2.8-hdd' } }] } }] },
  };
  const errors = validateModelIds({ model: doc({}, { type: 'avatar', avatar_model: 'infinitetalk-fastt' }), bags, catalog });
  const messages = errors.map((e) => e.message).join('\n');
  assert.equal(errors.length, 3, messages);
  assert.match(messages, /domain.*did you mean wavespeed-ai\/infinitetalk-fast\?/);
  assert.match(messages, /Preset "alta".*did you mean minimax\/speech-2\.8-hd\?/);
  assert.match(messages, /Layer "L".*did you mean infinitetalk-fast\?/);
});

test('an id far from every known id gets no guess', () => {
  assert.equal(suggestModelId(catalog, 'totally/unrelated-thing-x9'), null);
});

test('checkScript reports unknown-model-id when a catalog is available, before any spend', () => {
  const compiler = new SceneCompiler();
  const result = compiler.checkScript(doc({ image_model: 'wavespace-ai/z-image/turbo' }), { catalog });
  assert.equal(result.ok, false);
  assert.ok(result.errors.some((e) => e.code === 'unknown-model-id'));
  assert.throws(
    () => compiler.compile(doc({ image_model: 'wavespace-ai/z-image/turbo' }), { catalog }),
    (e) => e instanceof ScriptValidationError && e.errors.some((x) => x.code === 'unknown-model-id'),
  );
});
