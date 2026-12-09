/**
 * nn-conntent/test/changes-pending-chat-origin.test.mjs
 *
 * `applyPendingHumanChangesets` hands every pending human changeset to the engine and lets
 * the domaiNN's `review_origins` policy decide which origins may carry a `review_gate`
 * verdict (default `[console]`). These cases run the real engine (the core mirror) on a
 * real episode, so they pin the whole path: intake → apply_change → gate state.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { applyPendingHumanChangesets } from '../scripts/lib/changes.mjs';
import { countsAsVerdict, readAppliedVerdicts } from '../scripts/lib/gates.mjs';
import { BLUEPRINT_VERSION } from './helpers/blueprint-version.mjs';
import { ensureConsoleSecret, sealChangesetText } from './helpers/console-seal.mjs';

const SKILL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BLUEPRINT = path.resolve(SKILL, '..', '..');
const HASH = 'a'.repeat(64);

/** One pending `review_gate` verdict for the script gate of `s/e@one`. */
const changeset = ({ origin, authorKind = 'human', reviewer }) => `---
spec_version: "V_0-4-0"
level: 3
parent_spec:
  name: changes
  url: "https://example.invalid/changes/spec_NN.md"
blueprint_version: "0.1.0"
status: proposed
title: "Review"
author: "${reviewer}"
author_kind: ${authorKind}
origin: ${origin}
reviewer: "${reviewer}"
---

# NN index

* [[Change]]

# NN Change

## NN Change: fb-001
op:: review_gate
target:: s/e@one
gate:: script
verdict:: approved
reviewed_hash:: ${HASH}
`;

const EPISODE = `---
level: 3
parent_spec:
  name: "coNNtent_${BLUEPRINT_VERSION}"
  url: "https://example.invalid/coNNtent/spec_NN.md"
knowledge_version: "V_0-1-0"
blueprint_version: "${BLUEPRINT_VERSION}"
title: "Probe episode"
---

# NN Video

## NN Video: Probe
slug:: e
title:: Probe
status:: draft
review_gates:: [script]
output_formats:: [1920x1920]

# NN Scene

## NN Scene: One
slug:: one
kind:: Libre

one two three four five six seven eight nine ten
`;

/** A domaiNN with the coNNtent bluepriNNt, series `s` and episode `s/e`. */
function workspace({ seriesOrigins = null } = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nn-pending-origin-'));
  fs.writeFileSync(path.join(root, 'domaiNN_NN.md'), '---\nname: "Probe"\nworkspace_id: "probe"\n---\n\n# NN DomaiNN\n', 'utf8');
  const specDir = path.join(root, 'specs', 'bluepriNNts', 'coNNtent');
  fs.mkdirSync(path.join(specDir, BLUEPRINT_VERSION, 'defaults'), { recursive: true });
  fs.mkdirSync(path.join(specDir, 'defaults'), { recursive: true });
  fs.copyFileSync(path.join(BLUEPRINT, 'spec_NN.md'), path.join(specDir, 'spec_NN.md'));
  fs.copyFileSync(path.join(BLUEPRINT, 'spec_NN.md'), path.join(specDir, BLUEPRINT_VERSION, 'spec_NN.md'));
  fs.copyFileSync(path.join(BLUEPRINT, 'defaults', 'video-defaults_coNNtent_NN.md'), path.join(specDir, 'defaults', 'video-defaults_coNNtent_NN.md'));
  fs.copyFileSync(path.join(BLUEPRINT, 'defaults', 'video-defaults_coNNtent_NN.md'), path.join(specDir, BLUEPRINT_VERSION, 'defaults', 'video-defaults_coNNtent_NN.md'));
  fs.copyFileSync(path.join(BLUEPRINT, 'defaults', 'video-defaults_coNNtent_NN.md'), path.join(root, 'video-defaults_coNNtent_NN.md'));
  fs.writeFileSync(
    path.join(root, 'specs', 'defiNNe_V_0-1-0_NN.md'),
    '---\nspec_version: "V_0-1-0"\nlevel: 0\ntitle: "L0"\n---\n\n# NN DefiNNition\n',
    'utf8',
  );
  fs.mkdirSync(path.join(root, 'changes'), { recursive: true });
  const seriesDir = path.join(root, 'series', 's');
  const episodeDir = path.join(seriesDir, 'episodes', 'e');
  fs.mkdirSync(episodeDir, { recursive: true });
  const origins = seriesOrigins ? `review_origins:: ${seriesOrigins}\n` : '';
  fs.writeFileSync(
    path.join(seriesDir, 's_coNNtent_NN.md'),
    `---\nlevel: 3\nscope: true\nparent_spec:\n  name: "coNNtent_${BLUEPRINT_VERSION}"\n  url: "https://example.invalid/coNNtent/spec_NN.md"\ntitle: "S"\n---\n\n# NN Series\n\n## NN Series: S\nslug:: s\nlanguage:: es\n${origins}`,
    'utf8',
  );
  fs.writeFileSync(path.join(episodeDir, 'e_coNNtent_NN.md'), EPISODE, 'utf8');
  ensureConsoleSecret(root);
  return root;
}

/** Applies one proposal; returns its outcome and the verdicts the gate reads afterwards. */
async function intake(proposal, options) {
  const root = workspace(options);
  try {
    fs.writeFileSync(path.join(root, 'changes', 'probe_ana_1_changes_NN.md'), proposal, 'utf8');
    const [outcome] = await applyPendingHumanChangesets(root);
    const verdicts = readAppliedVerdicts(root, 's/e');
    return { outcome, verdicts };
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

const codes = (outcome) => (outcome?.errors || []).map((e) => e.code);

test('a chat verdict opens the gate under the blueprint default [console, chat] policy', async () => {
  const { outcome, verdicts } = await intake(changeset({ origin: 'chat', reviewer: 'chat:Ana' }));
  assert.equal(outcome.success, true, JSON.stringify(outcome.errors));
  const counted = verdicts.filter(countsAsVerdict);
  assert.equal(counted.length, 1);
  assert.equal(counted[0].reviewer, 'chat:Ana');
});

test('a chat verdict is refused when the series restricts review_origins to [console]', async () => {
  const { outcome, verdicts } = await intake(changeset({ origin: 'chat', reviewer: 'chat:Ana' }), {
    seriesOrigins: '[console]',
  });
  assert.equal(outcome.success, false);
  assert.ok(codes(outcome).includes('GATE_ORIGIN_NOT_ALLOWED'), JSON.stringify(outcome.errors));
  assert.equal(verdicts.filter(countsAsVerdict).length, 0);
});

test('a chat verdict without the chat: reviewer prefix is refused even when chat is allowed', async () => {
  const { outcome } = await intake(changeset({ origin: 'chat', reviewer: 'Ana' }), {
    seriesOrigins: '[console, chat]',
  });
  assert.equal(outcome.success, false);
  assert.ok(codes(outcome).includes('GATE_REVIEWER_REQUIRED'), JSON.stringify(outcome.errors));
});

test('a sealed console verdict is applied and counts', async () => {
  const { outcome, verdicts } = await intake(sealChangesetText(changeset({ origin: 'console', reviewer: 'Ana' })));
  assert.equal(outcome.success, true, JSON.stringify(outcome.errors));
  assert.equal(verdicts.filter(countsAsVerdict).length, 1);
});

test('an unsealed console verdict is refused', async () => {
  const { outcome } = await intake(changeset({ origin: 'console', reviewer: 'Ana' }));
  assert.equal(outcome.success, false);
  assert.ok(codes(outcome).includes('CONSOLE_PROVENANCE_UNSEALED'), JSON.stringify(outcome.errors));
});

test('an agent proposal is never applied, whatever the origin', async () => {
  for (const origin of ['console', 'chat']) {
    const { outcome } = await intake(changeset({ origin, authorKind: 'agent', reviewer: 'chat:Ana' }), {
      seriesOrigins: '[console, chat]',
    });
    assert.equal(outcome, undefined, `an agent proposal (${origin}) leaves no outcome`);
  }
});

test('an origin the domaiNN does not list is refused by the engine', async () => {
  const { outcome } = await intake(changeset({ origin: 'mcp', reviewer: 'mcp:Ana' }), {
    seriesOrigins: '[console, chat]',
  });
  assert.equal(outcome.success, false);
  assert.ok(codes(outcome).includes('GATE_ORIGIN_NOT_ALLOWED'), JSON.stringify(outcome.errors));
});
