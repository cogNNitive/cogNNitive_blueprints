/**
 * nn-conntent/test/catalog-ids.test.mjs
 *
 * PI-6: the shipped catalog once carried an invalid `voice_id` (`Friendly_Person_Es`, HTTP 400).
 * Every reference Voice must name a documented provider id (fixture).
 * PI-9: when an overlay and the reference define the same `api_id` under different slugs,
 * `resolveModel(api_id)` returns the overlay element.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { REFERENCE_CATALOG, mergeCatalog, parseCatalog, resolveModel } from '../scripts/lib/catalog.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const documented = JSON.parse(fs.readFileSync(path.join(here, 'fixtures', 'minimax-system-voices.json'), 'utf8')).voice_ids;

test('every reference catalog voice_id is a documented MiniMax system voice id', () => {
  const reference = parseCatalog(fs.readFileSync(REFERENCE_CATALOG, 'utf8'));
  const voices = Object.entries(reference.voices);
  assert.ok(voices.length > 0, 'the reference catalog ships voices');
  for (const [slug, voice] of voices) {
    assert.ok(
      documented.includes(String(voice.voice_id)),
      `Voice "${slug}" has voice_id "${voice.voice_id}", which is not a documented provider id`,
    );
  }
  assert.ok(!documented.includes('Friendly_Person_Es'), 'a language suffix is never a documented id');
});

test('resolveModel(api_id) prefers the overlay element over the reference element', () => {
  const reference = parseCatalog(fs.readFileSync(REFERENCE_CATALOG, 'utf8'));
  const overlay = parseCatalog(
    [
      '---',
      'title: "overlay"',
      '---',
      '',
      '# NN Model',
      '',
      '## NN Model: house-fast',
      'slug:: house-fast',
      'provider:: wavespeed',
      'api_id:: wavespeed-ai/infinitetalk-fast',
      'capability:: avatar',
      'price:: 0.011',
      'price_unit:: per_second',
      'price_date:: 2026-12-03',
      'status:: active',
      '',
    ].join('\n'),
  );
  const merged = mergeCatalog(reference, overlay);
  assert.ok(merged.models['infinitetalk-fast'], 'the reference element is still there');
  const model = resolveModel(merged, 'wavespeed-ai/infinitetalk-fast');
  assert.equal(String(model.price), '0.011', 'the overlay element wins for the shared api_id');
  assert.equal(resolveModel(merged, 'infinitetalk-fast').price, merged.models['infinitetalk-fast'].price, 'a slug still names its own element');
});
