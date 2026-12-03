/**
 * nn-conntent/test/episode-narration-mode.test.mjs
 *
 * HD-20 / HD-21: an Episode records whether its narration is the source text verbatim
 * (`narration_mode:: literal`) or written from it (`adapted`), and which source it comes from
 * (`source::`). Both are Video record fields: they never cascade and the engine does not read
 * them; the Plan an Episode procedure does.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { consumerOf } from '../scripts/lib/field-consumers.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const registry = JSON.parse(fs.readFileSync(path.join(here, '..', 'scripts', 'lib', 'field-registry.generated.json'), 'utf8'));
const procedure = fs.readFileSync(path.resolve(here, '..', '..', '..', 'procedures', 'plan_an_episode_procedures_NN.md'), 'utf8');

test('narration_mode is a Video record select of literal | adapted', () => {
  const field = registry.fields.narration_mode;
  assert.ok(field, 'narration_mode is declared');
  assert.deepEqual(field.concepts, ['Video']);
  assert.equal(field.scope, 'record');
  assert.equal(field.type, 'select');
  assert.deepEqual(field.options, ['literal', 'adapted']);
  assert.equal(field.cascade, false);
});

test('source is a Video record field', () => {
  const field = registry.fields.source;
  assert.ok(field, 'source is declared');
  assert.deepEqual(field.concepts, ['Video']);
  assert.equal(field.scope, 'record');
  assert.equal(field.cascade, false);
});

test('both fields name who reads them', () => {
  assert.ok(consumerOf('narration_mode'));
  assert.ok(consumerOf('source'));
});

test('Plan an Episode asks literal vs adapted and the hook role in one block, and confirms the source entry', () => {
  assert.match(procedure, /narration_mode/);
  assert.match(procedure, /literal/);
  assert.match(procedure, /adapted/);
  assert.match(procedure, /hook/i);
  assert.match(procedure, /nn-sources/);
  assert.match(procedure, /page order/);
});
