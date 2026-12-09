/**
 * nn-conntent/scripts/lib/gates.mjs
 *
 * Gate state is derived, never stored: it comes from the latest applied human verdict for a
 * `(scene, gate)` and the current content hash (capability conntent-review-gates; design
 * D-P1, D-P2, D-P8). A verdict may originate in the console or in a delegated chat approval.
 *
 * Zero document edits live here. Reading a workspace uses the core mirror parser.
 *
 * Zero external dependencies. ESM module.
 */

import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { parseChangeset } = require('./nn-core.generated.cjs');

/** The fixed evaluation order, regardless of the order of `review_gates`. */
export const GATE_ORDER = ['script', 'budget', 'preview'];

/** The console's default pseudonym; it names nobody, so it never counts (Q9). */
export const DEFAULT_REVIEWER = 'reviewer';

/**
 * Which origins may carry a `review_gate` verdict is the domaiNN's `review_origins` policy
 * (blueprint default `[console, chat]`; nn-core fallback `[console]` when undeclared), and
 * the engine's `apply_change` enforces it when it applies the verdict: a console verdict
 * must carry a valid console seal, any other origin must be listed and signed
 * `<origin>:<name>`. This skill only reads verdicts that were applied, so it checks the
 * shape the engine guarantees instead of a hard-coded origin list.
 */

/** The human name behind a reviewer: `chat:Ana` → `Ana`, `Ana` (console) → `Ana`. */
function reviewerName(origin, reviewer) {
  const prefix = `${origin}:`;
  if (origin !== 'console') {
    if (!reviewer.toLowerCase().startsWith(prefix.toLowerCase())) return '';
    return reviewer.slice(prefix.length).trim();
  }
  return reviewer;
}

/**
 * True only for an applied human verdict a named person stands behind.
 */
export function countsAsVerdict(verdict) {
  if (!verdict) return false;
  if (verdict.authorKind !== 'human') return false;
  const origin = typeof verdict.origin === 'string' ? verdict.origin.trim().toLowerCase() : '';
  if (origin === '') return false;
  const reviewer = typeof verdict.reviewer === 'string' ? verdict.reviewer.trim() : '';
  const name = reviewerName(origin, reviewer);
  if (name === '') return false;
  if (name.toLowerCase() === DEFAULT_REVIEWER) return false;
  return true;
}

/** The model id of a `model@element` (or bare `model`) target. */
function modelOf(target) {
  const at = String(target || '').indexOf('@');
  return (at === -1 ? String(target || '') : String(target).slice(0, at)).trim();
}

/** The element slug of a `model@element` target, or null for a bare model. */
function sceneOf(target) {
  const at = String(target || '').indexOf('@');
  return at === -1 ? null : String(target).slice(at + 1).trim();
}

/** Normalized gate identifier (trimmed lowercase string, or null). */
function normalizeGate(gate) {
  if (typeof gate !== 'string') return null;
  const trimmed = gate.trim().toLowerCase();
  return trimmed === '' ? null : trimmed;
}

/** A filename stamp may run this far past the apply time (minor NTP drift) before it is invented. */
export const FILENAME_AFTER_APPLY_TOLERANCE_MS = 5 * 60 * 1000;

/** A filename stamp this far before the apply time is flagged (it still counts). */
export const FILENAME_SKEW_WARN_MS = 30 * 60 * 1000;

/** The `<YYYYMMDD>T<HHMMSS>Z` stamp a changeset filename carries, as epoch ms, or null. */
export function filenameStampMs(name) {
  const m = /(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z/.exec(String(name || ''));
  if (!m) return null;
  const ms = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]);
  return Number.isFinite(ms) ? ms : null;
}

/**
 * How a changeset's filename stamp relates to the apply time `apply_change` recorded
 * (HD-37). A stamp LATER than the apply time cannot come from an honest save (the file
 * existed before it was applied), so the timestamp was invented: `filename-after-apply`.
 * A stamp far BEFORE it is possible (saved, applied later) and only flagged.
 * @returns {'filename-after-apply'|'filename-skew'|null}
 */
export function filenameTimeAnomaly(name, appliedAt) {
  const stamp = filenameStampMs(name);
  const rawApplied = appliedAt == null ? '' : String(appliedAt).trim();
  const applied = rawApplied ? Date.parse(rawApplied) : NaN;
  if (rawApplied && !Number.isFinite(applied)) return 'invalid-applied-at';
  if (stamp !== null && !Number.isFinite(applied)) return 'missing-applied-at';
  if (stamp === null || !Number.isFinite(applied)) return null;
  if (stamp > applied + FILENAME_AFTER_APPLY_TOLERANCE_MS) return 'filename-after-apply';
  if (applied - stamp > FILENAME_SKEW_WARN_MS) return 'filename-skew';
  return null;
}

/**
 * Every `review_gate` change of every APPLIED changeset for one model, in applied
 * order: the frontmatter `applied_at` that `apply_change` records (monotonic), then the
 * batch name only to break an exact tie. A per-change `applied_at` is never read:
 * `apply_change` deletes it, so one that survives was written by hand (HD-37). A proposed
 * or rejected changeset is invisible; so is a conflicting change.
 *
 * @param {string} rootDir
 * @param {string} modelSlug
 * @returns {Array<Record<string, unknown>>}
 */
export function readAppliedVerdicts(rootDir, modelSlug) {
  const dir = path.join(rootDir, 'changes');
  if (!fs.existsSync(dir)) return [];
  const found = [];
  for (const entry of fs.readdirSync(dir).sort()) {
    if (!entry.endsWith('.md') || entry.endsWith('_spec_NN.md')) continue;
    let doc;
    try {
      doc = parseChangeset(fs.readFileSync(path.join(dir, entry), 'utf8'));
    } catch {
      continue;
    }
    const status = doc.frontmatter?.status;
    if (status !== 'applied' && status !== 'partially_applied') continue;
    const appliedAt = doc.frontmatter?.applied_at || '';
    for (const change of doc.changes || []) {
      if (change.op !== 'review_gate') continue;
      if (modelOf(change.target).toLowerCase() !== String(modelSlug || '').toLowerCase()) continue;
      if (change.status !== undefined && change.status !== 'applied') continue;
      found.push({
        scene: sceneOf(change.target),
        gate: normalizeGate(change.gate),
        verdict: change.verdict ?? null,
        reviewedHash: change.reviewed_hash ?? null,
        planHash: change.plan_hash ?? null,
        notes: change.notes ?? null,
        reviewer: doc.frontmatter?.reviewer ?? null,
        authorKind: doc.frontmatter?.author_kind ?? null,
        origin: doc.frontmatter?.origin ?? null,
        appliedAt,
        timeAnomaly: filenameTimeAnomaly(entry, appliedAt),
        changeset: `changes/${entry}`,
      });
    }
  }
  // Applied order: numeric epoch ms (unparseable/missing last or before valid timestamps), then ISO tie-break and batch name.
  return found.sort((a, b) => {
    const ta = Date.parse(String(a.appliedAt || ''));
    const tb = Date.parse(String(b.appliedAt || ''));
    const fa = Number.isFinite(ta);
    const fb = Number.isFinite(tb);
    if (fa !== fb) return fa ? 1 : -1;
    if (fa && fb && ta !== tb) return ta - tb;
    const byTime = String(a.appliedAt).localeCompare(String(b.appliedAt));
    return byTime !== 0 ? byTime : a.changeset.localeCompare(b.changeset);
  });
}

/**
 * The state of one `(scene, gate)`.
 *
 * @param {{ gate: string, scene?: string|null, currentHash: string,
 *   planHash?: string|null, verdicts?: Array<Record<string, unknown>> }} input
 * @returns {{ gate: string, scene: string|null, state: 'open'|'approved'|'needs-change'|'reopened',
 *   currentHash: string, reviewedHash: string|null, reviewer: string|null, notes: string|null,
 *   cause: { kind: string, detail?: string }|null, ignored: Array<Record<string, unknown>> }}
 */
export function evaluateGate({ gate, scene = null, currentHash, planHash = null, verdicts = [] }) {
  const targetGate = normalizeGate(gate);
  const relevant = verdicts.filter(
    (v) => normalizeGate(v?.gate) === targetGate && (v.scene ?? null) === (scene ?? null),
  );
  const ignored = [];
  const usable = [];
  for (const v of relevant) {
    if (!countsAsVerdict(v)) {
      ignored.push({ ...v, reason: 'not-human' });
      continue;
    }
    if (
      v.timeAnomaly === 'filename-after-apply' ||
      v.timeAnomaly === 'missing-applied-at' ||
      v.timeAnomaly === 'invalid-applied-at'
    ) {
      ignored.push({ ...v, reason: v.timeAnomaly });
      continue;
    }
    if ((targetGate === 'preview' || targetGate === 'budget') && !v.planHash) {
      ignored.push({ ...v, reason: 'missing-plan-hash' });
      continue;
    }
    usable.push(v);
  }

  const base = {
    gate,
    scene,
    state: 'open',
    currentHash,
    reviewedHash: null,
    reviewer: null,
    notes: null,
    cause: null,
    ignored,
  };
  const latest = usable[usable.length - 1];
  if (!latest) return base;

  const withVerdict = {
    ...base,
    reviewedHash: latest.reviewedHash ?? null,
    reviewer: latest.reviewer ?? null,
    notes: latest.notes ?? null,
  };

  if ((targetGate === 'preview' || targetGate === 'budget') && latest.planHash !== planHash) {
    return {
      ...withVerdict,
      state: 'reopened',
      cause: { kind: 'plan-changed', detail: `approved ${latest.planHash}, current ${planHash}` },
    };
  }
  if (latest.reviewedHash !== currentHash) {
    return {
      ...withVerdict,
      state: 'reopened',
      cause: {
        kind: 'content-changed',
        detail: `approved ${latest.reviewedHash}, current ${currentHash}`,
      },
    };
  }
  return { ...withVerdict, state: latest.verdict === 'needs-change' ? 'needs-change' : 'approved' };
}

/**
 * The state of every target, in the fixed order `script`, `budget`, `preview`.
 * @param {{ targets: Array<{ gate: string, scene?: string|null, currentHash: string, planHash?: string|null }>,
 *   verdicts?: Array<Record<string, unknown>> }} input
 */
export function gateState({ targets = [], verdicts = [] }) {
  const order = (gate) => {
    const index = GATE_ORDER.indexOf(gate);
    return index === -1 ? GATE_ORDER.length : index;
  };
  return [...targets]
    .sort((a, b) => order(a.gate) - order(b.gate) || String(a.scene ?? '').localeCompare(String(b.scene ?? '')))
    .map((target) => evaluateGate({ ...target, verdicts }));
}

/** The engine's message for a verdict applied after its content changed (C7). */
export const STALE_APPROVAL_MESSAGE =
  'content changed since you reviewed it; reopen the console';

/* ── Re-open causes (design D-P2) ───────────────────────────────────────────── */

/** The machine-local record directory; gitignored, absence only degrades a cause. */
export function reviewsDir(rootDir) {
  return path.join(rootDir, '.cognnitive', 'video', 'reviews');
}

/** `<root>/.cognnitive/video/reviews/<series>__<episode>.json`. */
export function reviewSnapshotPath(rootDir, series, episode) {
  return path.join(reviewsDir(rootDir), `${series}__${episode}.json`);
}

/** The last stored review record of one episode, or an empty one. */
export function readReviewSnapshot(rootDir, series, episode) {
  try {
    const parsed = JSON.parse(fs.readFileSync(reviewSnapshotPath(rootDir, series, episode), 'utf8'));
    return { scenes: parsed?.scenes && typeof parsed.scenes === 'object' ? parsed.scenes : {} };
  } catch {
    return { scenes: {} };
  }
}

/** Overwrites the episode's record in place (never appended, never committed). */
export function writeReviewSnapshot(rootDir, series, episode, scenes) {
  fs.mkdirSync(reviewsDir(rootDir), { recursive: true });
  fs.writeFileSync(
    reviewSnapshotPath(rootDir, series, episode),
    JSON.stringify({ scenes }, null, 2),
    'utf8',
  );
}

/** The first differing key between two field objects, in insertion order. */
function firstChangedKey(previous = {}, current = {}) {
  for (const key of Object.keys(current)) {
    if (JSON.stringify(previous[key]) !== JSON.stringify(current[key])) return key;
  }
  for (const key of Object.keys(previous)) {
    if (!(key in current)) return key;
  }
  return null;
}

/**
 * The cause of a re-open: kind and detail, or null when the subject did not change.
 * `sources` maps a resolved parameter to the level that supplied it, so a cause can
 * say "series voice changed" (design D-P2).
 *
 * @param {{ previous?: object|null, current: object, sources?: Record<string, string> }} input
 * @returns {{ kind: string, detail?: string }|null}
 */
export function reopenCause({ previous, current, sources = {} }) {
  if (!previous) return { kind: 'unknown' };
  if (previous.narration !== current.narration) return { kind: 'narration-changed' };

  const previousLayers = previous.layers || [];
  const currentLayers = current.layers || [];
  if (previousLayers.length !== currentLayers.length) {
    return { kind: 'layer-changed', detail: 'layers' };
  }
  for (let index = 0; index < currentLayers.length; index++) {
    if (JSON.stringify(previousLayers[index]) !== JSON.stringify(currentLayers[index])) {
      const label = currentLayers[index]?.name || currentLayers[index]?.slug || `layer ${index + 1}`;
      return { kind: 'layer-changed', detail: String(label) };
    }
  }

  const changedParam = firstChangedKey(previous.params || {}, current.params || {});
  if (changedParam) {
    const level = sources[changedParam];
    return { kind: 'param-changed', detail: level ? `${level} ${changedParam}` : changedParam };
  }
  return null;
}
