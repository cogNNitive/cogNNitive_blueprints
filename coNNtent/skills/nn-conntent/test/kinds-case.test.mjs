/**
 * nn-conntent/test/kinds-case.test.mjs
 *
 * PI-33: `kind:: cierre` failed against a Series declaring `Cierre`. A Scene's `kind::` matches
 * a Scene Kind case-insensitively, by name or by slug, and every kind lookup agrees.
 */

import assert from 'node:assert/strict';
import test from 'node:test';

import { validateSceneKinds, kindBagOf, kindLayersOf, chromeItemsOf, resolveKindName } from '../scripts/lib/kinds.mjs';

const grammar = {
  kinds: {
    Cierre: { name: 'Cierre', slug: 'cierre', fields: { presets: ['outro'], chrome: ['cta'] }, layers: [{ name: 'L' }] },
    'Apertura Fuerte': { name: 'Apertura Fuerte', slug: 'apertura-fuerte', fields: { presets: ['intro'] }, layers: [] },
  },
  chrome: {},
};

const doc = (kind) => ({ frontmatter: { blueprint_version: 'V_0-15-0' }, elements: { Scene: [{ name: 'S', fields: { kind } }] } });

test('kind:: matches a Scene Kind by name or slug, ignoring case', () => {
  for (const kind of ['Cierre', 'cierre', 'CIERRE', 'apertura-fuerte', 'apertura fuerte', 'Apertura-Fuerte', 'libre', 'LIBRE']) {
    assert.deepEqual(validateSceneKinds(doc(kind), grammar), [], `kind:: ${kind} is accepted`);
  }
  assert.equal(resolveKindName(grammar, 'cierre'), 'Cierre');
  assert.equal(resolveKindName(grammar, 'APERTURA-FUERTE'), 'Apertura Fuerte');
  assert.equal(resolveKindName(grammar, 'libre'), 'Libre');
});

test('every kind lookup uses the same match', () => {
  assert.deepEqual(kindBagOf(grammar, 'cierre'), { presets: ['outro'] });
  assert.equal(kindLayersOf(grammar, 'CIERRE').length, 1);
  assert.deepEqual(chromeItemsOf(grammar, 'cierre'), ['cta']);
  assert.deepEqual(kindBagOf(grammar, 'apertura-fuerte'), { presets: ['intro'] });
  assert.equal(kindBagOf(grammar, 'libre'), null);
});

test('an unknown kind is still refused with the available names', () => {
  const [error] = validateSceneKinds(doc('nada'), grammar);
  assert.equal(error.code, 'unknown-kind');
  assert.match(error.message, /available: Apertura Fuerte, Cierre, Libre/);
});
