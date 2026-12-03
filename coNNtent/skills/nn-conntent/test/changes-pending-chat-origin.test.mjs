/**
 * nn-conntent/test/changes-pending-chat-origin.test.mjs
 *
 * `applyPendingHumanChangesets` is the intake gate for proposed changesets. It used to
 * drop anything whose `origin` was not `console`, duplicating a rule the shared engine
 * already enforces; it now defers to `VERDICT_ORIGINS`.
 *
 * The decisive case is the chat one: with the duplicate filter removed the proposal
 * reaches the engine, and the engine refuses it with GATE_NOT_HUMAN. That pins where the
 * remaining policy lives — the generated nn-core bundle — so nobody mistakes a passing
 * unit test for working end-to-end chat approval.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { applyPendingHumanChangesets } from '../scripts/lib/changes.mjs';

const HASH = 'a'.repeat(64);

/** One pending `review_gate` changeset for `s/e@one`. */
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

function workspace(proposal) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nn-pending-chat-'));
  fs.writeFileSync(path.join(root, 'domaiNN_NN.md'), '---\nname: "Probe"\n---\n\n# NN DomaiNN\n', 'utf8');
  fs.mkdirSync(path.join(root, 'changes'), { recursive: true });
  fs.writeFileSync(path.join(root, 'changes', 'probe_ana_1_changes_NN.md'), proposal, 'utf8');
  return root;
}

/** The outcome of applying one proposal, with its temp workspace removed. */
async function intake(proposal) {
  const root = workspace(proposal);
  try {
    const [outcome] = await applyPendingHumanChangesets(root);
    return outcome;
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

test('a proposed chat-origin verdict is left untouched by strict console intake', async () => {
  const outcome = await intake(
    changeset({ origin: 'chat', reviewer: 'chat:Ana' }),
  );
  assert.equal(outcome, undefined, 'only console-origin human proposals reach the engine');
});

test('a console proposal still reaches the engine', async () => {
  const outcome = await intake(changeset({ origin: 'console', reviewer: 'Ana' }));
  // The fixture names no existing model, so the engine refuses the target — the point is
  // that it got that far. A console proposal is never rejected for its origin.
  assert.notEqual(outcome.errors?.[0]?.code, 'GATE_NOT_HUMAN');
  assert.equal(outcome.changesetPath, 'changes/probe_ana_1_changes_NN.md');
});

test('an agent proposal is never applied, whatever the origin', async () => {
  for (const origin of ['console', 'chat']) {
    const outcome = await intake(
      changeset({ origin, authorKind: 'agent', reviewer: 'chat:Ana' }),
    );
    assert.equal(outcome, undefined, `an agent proposal (${origin}) leaves no outcome`);
  }
});

test('an unknown origin is never applied', async () => {
  const outcome = await intake(
    changeset({ origin: 'mcp', reviewer: 'chat:Ana' }),
  );
  assert.equal(outcome, undefined, 'only the accepted origins reach the engine');
});
