#!/usr/bin/env node

/**
 * nn-conntent/scripts/ledger-summary.mjs
 *
 * A readable rollup of `<domaiNN>/.cognnitive/video/ledger.jsonl` (UP-19).
 *
 * The ledger is append-only: a billable call writes a reservation row (`outcome:: started`)
 * BEFORE spending and a terminal row afterwards that carries `supersedesStart: true`. Reading
 * those two rows as independent charges is exactly how an agent reported double billing. This
 * summary counts every call once, using the same rule as `sumLedgerSpend` (`spendOfRows`), which
 * is the number the spend guard itself enforces against.
 *
 * Usage:
 *   node ledger-summary.mjs [workspace-or-subdir] [--json]
 *
 * Zero external dependencies. ESM module.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { ledgerPath, readLedger, resolveWorkspace } from './lib/video-guard.mjs';
import { spendOfRows } from './lib/facts.mjs';

const USAGE = 'Usage: node ledger-summary.mjs [workspace-or-subdir] [--json]';

const round = (n) => Math.round(Number(n || 0) * 1e6) / 1e6;

/**
 * Folds ledger rows into a summary that charges each call exactly once.
 *
 * A call is keyed by `kind|ref|model`, the same key `spendOfRows` uses, so the summary and the
 * guard can never disagree. A terminal row (`supersedesStart: true`) closes the reservation its
 * matching `started` row opened; a reservation with no terminal row stays charged, because a
 * process that died mid-flight really did submit the task.
 *
 * @param {Record<string, any>[]} rows Ledger rows, oldest first.
 * PI-14: a terminal row with `costSource: 'provider'` was charged at what the provider reported
 * (`actualUsd`); every other charge (legacy rows without `costSource`, `estimated` rows,
 * reservations that never settled) is an estimate. `estimatedUsd + actualUsd === chargedUsd`.
 *
 * @returns {{ chargedUsd: number, estimatedUsd: number, actualUsd: number, estimatedCalls: number,
 *   actualCalls: number, billedSeconds: number, rows: number, calls: number, cacheHits: number,
 *   byKind: Record<string, { usd: number, calls: number }>, byModel: Record<string, { usd: number, calls: number }> }}
 */
/** Counts logical billable calls using the same open-reservation stack per `kind|ref|model` as `spendOfRows`. */
function countCallsOfRows(rows) {
  let count = 0
  const open = new Map()
  for (const row of rows) {
    if (!row || typeof row !== 'object' || row.cacheHit === true) continue
    const key = String(row.kind || '') + '|' + String(row.ref ?? '') + '|' + String(row.model ?? '')
    if (row.supersedesStart === true) {
      const n = open.get(key) || 0
      if (n > 0) open.set(key, n - 1)
      else count++
      continue
    }
    if (row.outcome === 'started') open.set(key, (open.get(key) || 0) + 1)
    count++
  }
  return count
}

export function summarizeRows(rows) {
  const clean = (rows || []).filter((row) => row && typeof row === 'object' && !Array.isArray(row));
  const byKind = {};
  const byModel = {};
  let cacheHits = 0;

  const ensure = (bucket, key) => {
    const name = String(key || 'unknown');
    bucket[name] ||= { usd: 0, calls: 0 };
  };

  for (const row of clean) {
    if (row.cacheHit === true) {
      cacheHits++;
      continue;
    }
    ensure(byKind, row.kind);
    ensure(byModel, row.model);
  }

  for (const bucket of [byKind, byModel]) {
    for (const [name, entry] of Object.entries(bucket)) {
      const isKind = bucket === byKind;
      const bucketRows = clean.filter((row) => matchesBucket(row, isKind, name));
      entry.usd = round(spendOfRows(bucketRows));
      entry.calls = countCallsOfRows(bucketRows);
    }
  }

  const totalCalls = countCallsOfRows(clean);
  const chargedUsd = round(spendOfRows(clean));
  const provider = clean.filter(
    (row) => row.cacheHit !== true && row.supersedesStart === true && row.costSource === 'provider',
  );
  const actualUsd = round(
    provider.reduce((sum, row) => sum + Math.max(0, Number(row.actualUsd ?? row.estUsd ?? row.est_usd ?? 0) || 0), 0),
  );
  const billedSeconds = round(
    provider.reduce((sum, row) => sum + (Number.isFinite(Number(row.billedSeconds)) ? Number(row.billedSeconds) : 0), 0),
  );
  return {
    chargedUsd,
    estimatedUsd: round(Math.max(0, chargedUsd - actualUsd)),
    actualUsd,
    estimatedCalls: Math.max(0, totalCalls - provider.length),
    actualCalls: provider.length,
    billedSeconds,
    rows: clean.length,
    calls: totalCalls,
    cacheHits,
    byKind,
    byModel,
  };
}

/** True when a row belongs to the per-kind (field `kind`) or per-model (field `model`) bucket `name`. */
function matchesBucket(row, isKind, name) {
  return row.cacheHit !== true && String(row[isKind ? 'kind' : 'model'] || 'unknown') === name;
}

/**
 * Summarizes the ledger under `target` (a workspace root or any directory inside one).
 * A directory that is not inside a domaiNN is read as-is, so a fixture folder still works.
 * @param {string} [target]
 * @returns {ReturnType<typeof summarizeRows>}
 */
export function ledgerSummary(target = process.cwd()) {
  const resolved = path.resolve(String(target || process.cwd()));
  let root = resolved;
  try {
    root = resolveWorkspace(resolved).root;
  } catch {
    root = resolved;
  }
  return summarizeRows(readLedger(root));
}

function main() {
  const argv = process.argv.slice(2);
  const json = argv.includes('--json');
  const unknown = argv.filter((a) => a.startsWith('--') && a !== '--json');
  if (unknown.length > 0) {
    console.error(`Unknown option ${unknown[0]}\n${USAGE}`);
    process.exit(1);
  }
  const target = argv.find((a) => !a.startsWith('--')) || process.cwd();
  const summary = ledgerSummary(target);

  if (json) {
    console.log(JSON.stringify(summary, null, 2));
    return;
  }
  console.log(`ledger: ${summary.chargedUsd.toFixed(4)} USD charged across ${summary.calls} call(s)`);
  console.log(
    `  estimated: ${summary.estimatedUsd.toFixed(4)} USD / ${summary.estimatedCalls} call(s); ` +
      `actual (provider-reported): ${summary.actualUsd.toFixed(4)} USD / ${summary.actualCalls} call(s)` +
      (summary.billedSeconds > 0 ? `, ${summary.billedSeconds} billed second(s)` : ''),
  );
  console.log(`rows: ${summary.rows} (reservations are folded into their terminal row, never double counted)`);
  if (summary.cacheHits > 0) console.log(`cache hits: ${summary.cacheHits} (free)`);
  for (const [kind, entry] of Object.entries(summary.byKind).sort()) {
    console.log(`  ${kind}: ${entry.usd.toFixed(4)} USD / ${entry.calls} call(s)`);
  }
}

const isMain =
  process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url));

if (isMain) {
  main();
}
