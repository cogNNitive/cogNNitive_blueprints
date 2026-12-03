/**
 * nn-conntent/test/character-procedure-rules.test.mjs
 *
 * The character procedures state the rules the Personaje Ignacio and Hombre Décimo sessions
 * had to discover: the sampler command and its blocked-model unlock (PI-17, PI-20), the named
 * image derivatives and asking when a request matches none (PI-22), the stills acceptance
 * checklist (PI-41), never recording `specs/` files in a domaiNN changeset (PI-37), and the
 * named avatar quality tiers with the "talking avatar" glossary entry (HD-22).
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const PROCEDURES = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'procedures');
const read = (name) => fs.readFileSync(path.join(PROCEDURES, name), 'utf8');
const author = read('create_character_procedures_NN.md');
const define = read('define_a_character_procedures_NN.md');
const catalog = fs.readFileSync(path.resolve(PROCEDURES, '..', 'catalog', 'model-catalog_coNNtent_NN.md'), 'utf8');

for (const [name, text] of [['Author a Character', author], ['Define a Character', define]]) {
  test(`${name}: the sampler step names the real command, the clip name and the blocked-model unlock`, () => {
    assert.match(text, /sample-character\.mjs <slug> --models all --dry-run/);
    assert.match(text, /avatars\/<model>_<measuredRes>_<billedSec>s_<usd>usd\.mp4/);
    assert.match(text, /--allow-model <api_id>/);
    assert.match(text, /skipped/i);
  });

  test(`${name}: the named image derivatives are defined and an unmatched request is asked`, () => {
    assert.match(text, /`-alpha`[^\n]*cutout/i);
    assert.match(text, /`-ring`[^\n]*circular[^\n]*white ring/i);
    assert.match(text, /`-frame`[^\n]*padded[^\n]*card/i);
    assert.match(text, /matches none[^\n]*ask/i);
  });

  test(`${name}: every still passes the acceptance checklist before it is proposed`, () => {
    assert.match(text, /acceptance checklist/i);
    for (const item of [/wardrobe colour/i, /mouth closed/i, /centred/i, /pure-white background/i]) assert.match(text, item);
  });

  test(`${name}: specs/ files are never recorded in a domaiNN changeset`, () => {
    assert.match(text, /never record[^\n]*`specs\/`/i);
  });

  test(`${name}: talking avatar is the Layer type and quality is a named tier`, () => {
    assert.match(text, /talking avatar[^\n]*`type:: avatar`/i);
    assert.match(text, /avatar quality tier/i);
  });
}

test('the catalog names the avatar quality tiers high | medium | low with a model and a resolution each', () => {
  for (const tier of ['high', 'medium', 'low']) {
    assert.match(catalog, new RegExp(`\\| \`${tier}\` \\| \`[^\`]+\` \\| \`\\d+p\` \\|`), `tier ${tier}`);
  }
  assert.match(catalog, /talking avatar[^\n]*`type:: avatar`/i);
});
