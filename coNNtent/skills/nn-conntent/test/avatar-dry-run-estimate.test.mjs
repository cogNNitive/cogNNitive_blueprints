/**
 * nn-conntent/test/avatar-dry-run-estimate.test.mjs
 *
 * UP-13: `synthesize-avatar --dry-run` with a cold TTS cache used to refuse ("cannot measure the
 * audio"), which is exactly when a plan most needs a number. It now estimates seconds from the
 * narration word count and marks the value `[estimated]` so it is never mistaken for a measurement.
 *
 * The rate lives in one place (`estimateNarrationSeconds`, 2.5 words/s with a 3 s floor) so the
 * sampler, the avatar stage and the estimator can never disagree.
 */

import assert from 'node:assert/strict';
import test from 'node:test';

import { estimateNarrationSeconds } from '../scripts/lib/avatar-jobs.mjs';

test('estimates speech length from the word count at the documented speaking rate', () => {
  // 2.5 words/second with a 3 s floor.
  assert.equal(estimateNarrationSeconds(new Array(150).fill('word').join(' ')), 60);
  assert.equal(estimateNarrationSeconds('one two three four five'), 3, 'the floor protects a short line');
  assert.equal(estimateNarrationSeconds(''), 0);
});

test('never returns a zero for a non-empty line, so a plan can price it', () => {
  assert.ok(estimateNarrationSeconds('hola') > 0);
  assert.ok(estimateNarrationSeconds('hola mundo') > 0);
});
