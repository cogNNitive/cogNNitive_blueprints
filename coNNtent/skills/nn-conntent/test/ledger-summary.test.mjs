/**
 * nn-conntent/test/ledger-summary.test.mjs
 *
 * The ledger summary (UP-19): a human/agent-readable rollup of `.cognnitive/video/ledger.jsonl`
 * that counts every billable call exactly once. A call writes a reservation row (`started`) and a
 * terminal row (`supersedesStart: true`); reading them as independent charges is what made an
 * agent report double billing (cognnitive-video-engine).
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import { appendLedger, ledgerPath, readLedger } from '../scripts/lib/video-guard.mjs';
import { ledgerSummary, summarizeRows } from '../scripts/ledger-summary.mjs';

function workspace() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ledger-summary-'));
  return { root, cleanup: () => fs.rmSync(root, { recursive: true, force: true }) };
}

test('a reservation plus its superseding terminal row counts once, not twice', () => {
  const rows = [
    { ts: '2026-12-02T10:00:00.000Z', kind: 'avatar', model: 'wavespeed-ai/infinitetalk-fast', estUsd: 0.3, ref: 'scene-1', outcome: 'started' },
    { ts: '2026-12-02T10:01:00.000Z', kind: 'avatar', model: 'wavespeed-ai/infinitetalk-fast', estUsd: 0.3, ref: 'scene-1', outcome: 'ok', supersedesStart: true },
  ];
  const summary = summarizeRows(rows);
  assert.equal(summary.chargedUsd, 0.3, 'the terminal row replaces the reservation, never adds to it');
  assert.equal(summary.calls, 1);
  assert.equal(summary.byKind.avatar.usd, 0.3);
});

test('a refunded call settles at zero instead of the reserved amount', () => {
  const rows = [
    { ts: '2026-12-02T10:00:00.000Z', kind: 'avatar', model: 'm', estUsd: 0.5, ref: 'a', outcome: 'started' },
    { ts: '2026-12-02T10:00:30.000Z', kind: 'avatar', model: 'm', estUsd: 0, ref: 'a', outcome: 'refused', supersedesStart: true, refundUsd: 0.5 },
  ];
  const summary = summarizeRows(rows);
  assert.equal(summary.chargedUsd, 0);
  assert.equal(summary.calls, 1);
});

test('a call abandoned mid-flight keeps its reservation (the process died before settling)', () => {
  const rows = [
    { ts: '2026-12-02T10:00:00.000Z', kind: 'tts', model: 'minimax/speech-2.8-hd', estUsd: 0.02, ref: 'line-1', outcome: 'started' },
  ];
  assert.equal(summarizeRows(rows).chargedUsd, 0.02);
});

test('cache hits are reported but never charged', () => {
  const rows = [
    { ts: '2026-12-02T10:00:00.000Z', kind: 'tts', ref: 'l1', estUsd: 0, outcome: 'cache-hit', cacheHit: true },
  ];
  const summary = summarizeRows(rows);
  assert.equal(summary.chargedUsd, 0);
  assert.equal(summary.cacheHits, 1);
});

test('the summary reads the real ledger written by the guard', () => {
  const ws = workspace();
  try {
    appendLedger(ws.root, { kind: 'tts', model: 'minimax/speech-2.8-hd', estUsd: 0.02, ref: 'l1', outcome: 'started' });
    appendLedger(ws.root, { kind: 'tts', model: 'minimax/speech-2.8-hd', estUsd: 0.02, ref: 'l1', outcome: 'ok', supersedesStart: true });
    appendLedger(ws.root, { kind: 'avatar', model: 'wavespeed-ai/infinitetalk-fast', estUsd: 0.15, ref: 's1', outcome: 'started' });
    appendLedger(ws.root, { kind: 'avatar', model: 'wavespeed-ai/infinitetalk-fast', estUsd: 0.15, ref: 's1', outcome: 'ok', supersedesStart: true });
    assert.equal(readLedger(ws.root).length, 4, 'four rows were written...');
    const summary = ledgerSummary(ws.root);
    assert.equal(summary.rows, 4);
    assert.equal(summary.chargedUsd, 0.17, '...but only two calls were charged');
    assert.equal(summary.calls, 2);
    assert.equal(summary.byKind.tts.usd, 0.02);
    assert.equal(summary.byKind.avatar.usd, 0.15);
  } finally {
    ws.cleanup();
  }
});

test('an absent ledger is an empty summary, not an error', () => {
  const ws = workspace();
  try {
    assert.equal(fs.existsSync(ledgerPath(ws.root)), false);
    const summary = ledgerSummary(ws.root);
    assert.equal(summary.chargedUsd, 0);
    assert.equal(summary.rows, 0);
  } finally {
    ws.cleanup();
  }
});
