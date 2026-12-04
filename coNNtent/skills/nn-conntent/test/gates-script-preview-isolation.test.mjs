/**
 * nn-conntent/test/gates-script-preview-isolation.test.mjs
 *
 * Reopening a scene must never mix the script verdict with the preview verdict: each
 * (scene, gate) is judged from its own verdicts, hashes and plan hash only.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { evaluateGate } from '../scripts/lib/gates.mjs';
import { scriptGateStates } from '../scripts/lib/review-subject.mjs';
import { previewGateStates } from '../scripts/lib/preview-subject.mjs';

const human = { authorKind: 'human', origin: 'chat', reviewer: 'chat:Ana' };
const verdict = (gate, scene, over = {}) => ({ ...human, gate, scene, verdict: 'approved', reviewedHash: 'h1', planHash: 'p1', ...over });

const scriptSubjects = (hash) => [{ scene: 'one', hash }, { scene: 'two', hash: 'h1' }];
const previewSubjects = (hash, planHash = 'p1') => [{ scene: 'one', hash, planHash }, { scene: 'two', hash: 'h1', planHash }];
const stateOf = (states, scene) => states.find((s) => s.scene === scene);

test('both gates approved: each scene is approved in each gate', () => {
  const verdicts = ['script', 'preview'].flatMap((g) => [verdict(g, 'one'), verdict(g, 'two')]);
  assert.equal(stateOf(scriptGateStates(scriptSubjects('h1'), verdicts), 'one').state, 'approved');
  assert.equal(stateOf(previewGateStates(previewSubjects('h1'), verdicts), 'one').state, 'approved');
});

test('a scene whose script changed reopens in both gates, with the cause of each, and leaves the other scene alone', () => {
  const verdicts = ['script', 'preview'].flatMap((g) => [verdict(g, 'one'), verdict(g, 'two')]);
  const script = scriptGateStates(scriptSubjects('h2'), verdicts);
  const preview = previewGateStates(previewSubjects('h2'), verdicts);
  assert.equal(stateOf(script, 'one').state, 'reopened');
  assert.equal(stateOf(script, 'one').cause.kind, 'content-changed');
  assert.equal(stateOf(preview, 'one').state, 'reopened');
  assert.equal(stateOf(script, 'two').state, 'approved');
  assert.equal(stateOf(preview, 'two').state, 'approved');
});

test('a later preview verdict never replaces the script verdict (nor the reverse)', () => {
  const verdicts = [
    verdict('script', 'one'),
    verdict('preview', 'one', { verdict: 'needs-change', notes: 'too loud' }),
    verdict('script', 'two', { reviewedHash: 'old' }),
    verdict('preview', 'two'),
  ];
  const script = scriptGateStates(scriptSubjects('h1'), verdicts);
  const preview = previewGateStates(previewSubjects('h1'), verdicts);
  assert.equal(stateOf(script, 'one').state, 'approved');
  assert.equal(stateOf(script, 'one').notes, null, 'the preview note never leaks into the script gate');
  assert.equal(stateOf(preview, 'one').state, 'needs-change');
  assert.equal(stateOf(preview, 'one').notes, 'too loud');
  // A stale script verdict does not reopen the preview of the same scene.
  assert.equal(stateOf(script, 'two').state, 'reopened');
  assert.equal(stateOf(preview, 'two').state, 'approved');
});

test('a plan change reopens the preview only; the script verdict carries no plan hash', () => {
  const verdicts = [verdict('script', 'one', { planHash: null }), verdict('preview', 'one')];
  const script = evaluateGate({ gate: 'script', scene: 'one', currentHash: 'h1', planHash: 'p2', verdicts });
  const preview = evaluateGate({ gate: 'preview', scene: 'one', currentHash: 'h1', planHash: 'p2', verdicts });
  assert.equal(script.state, 'approved');
  assert.equal(preview.state, 'reopened');
  assert.equal(preview.cause.kind, 'plan-changed');
});
