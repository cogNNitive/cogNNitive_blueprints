---
level: 3
parent_spec:
  name: "procedures_V_0-14-0"
  url: "https://raw.githubusercontent.com/cogNNitive/cogNNitive-web/main/iNNfo/specs/bluepriNNts/procedures/spec_NN.md"
knowledge_version: "V_0-1-0"
slots:
  - { name: episode, kind: value, required: false, type: string, label: Episode, description: "The episode Produce an Episode runs on, for example series/<s>/episodes/<slug>." }
title: "Produce an Episode"
---

# NN Procedure

## NN Procedure: Produce an Episode
slug:: produce-an-episode
short_name:: Produce an episode
summary:: The procedure that runs the pipeline through its gates to a delivered episode.
level:: episode
inputs_required:: @sealed-scene-draft
outputs_expected:: @delivered-episode
Covers one episode from a sealed scene draft to a delivered episode, through every gate
`review_gates` declares. It does not cover the draft itself, and it approves no gate: every
approval is performed by a person. It starts when `sealed-scene-draft` is validated, or a content
change re-opened an episode, and the declared gates are open.

### NN Step: Run produce to the script gate
slug:: run-produce-to-the-script-gate
next:: @review-the-script
step_type:: task
executor:: engine
command:: node ~/.agents/skills/nn-conntent/scripts/produce.mjs {episode}
exit_codes:: {"10": "waiting", "11": "waiting", "12": "failed"}
scope:: internal
`produce` is the only engine command this procedure runs (on Windows PowerShell, expand `~` via
`$HOME` or `os.homedir()`). Run with `--dry-run` first when previewing: `--dry-run` validates
structure, local assets, cascade, budget (USD), and persisted `plan.json`, and prints the state
of the `script`, `budget` and `preview` gates with no synthesis, no render, and no spend (exit
`10` when one is open). A live run applies the pending console changesets of this episode only
(any other pending file is listed as `intake: foreign pending ...` and left untouched), reads
every gate before it spends or renders, and stops at the first open gate. Exit `0` done, `10` an
unsatisfied gate (or `qa-review`: an inconclusive QA check a person must look at), `11` a spend
stop no verdict can satisfy, `12` `failed_qa`, `1` any other named error. It regenerates the
console data at every exit, and every exit `10` prints the console deep link.

An episode pinned to an older bluepriNNt stops here with `blueprint-version-mismatch`,
`blueprint-version-missing` or `parent-spec-mismatch`. Run
`node ~/.agents/skills/nn-conntent/scripts/produce.mjs {episode} --repin` (add `--dry-run` to read
the proposal first): it proposes a `repin_blueprint` changeset that moves the pin to the
installed version and leaves `parent_spec.name: coNNtent`. Apply it, then run produce again.
Never patch the frontmatter by hand: a hand edit is not a change and leaves no record.

### NN Step: Review the script
slug:: review-the-script
next:: @decide-the-script-verdicts
step_type:: task
executor:: human
section:: Episode > Review
scope:: internal
Always present the clickable `file:///` link `produce` printed,
`domaiNN_console.html#conntent&episode={episode}&gate=script` (the Pipeline view, where verdicts
are given), naming the episode and the open `script` gate (never invent console button labels
without checking the HTML).
Read every scene in order: its Kind, its narration, the estimate (USD) against `budget`, and a
verdict control. A reason is a changeset comment on the scene, never a field. When the person
attaches an exported `domaiNN_console.html`, import it via `nn-mcp.import_console`.

### NN Step: Decide the script verdicts
slug:: decide-the-script-verdicts
next:: [approved → @run-produce-to-the-preview-gate]
step_type:: decision
executor:: human
decision:: `approved` or `needs-change` with a reason for every scene
scope:: internal
Only runs when `script` is in `review_gates`. Approve a scene whose narration and Kind read as
intended. Send it back with a reason when a change is needed. The verdict is a `review_gate`
changeset carrying the scene's `reviewed_hash`. When `chat` is in `review_origins` (the default),
the person can confirm directly in the conversation (and the agent records a delegated changeset
with `author_kind: human`, `origin: chat`, `reviewer: chat:<name>` and the exact `reviewed_hash`
from `produce`) or approve in the console; when `review_origins` is `[console]`, approval happens
only via a sealed console export. Never forge `origin: console`, never invent a hash, and never
record a verdict without the person's explicit confirmation. A verdict signs the scene on disk. A
scene with a pending edit in the same draft therefore offers no verdict. Apply the edit first,
reopen the console or rerun `--dry-run`, then approve.

### NN Step: Run produce to the preview gate
slug:: run-produce-to-the-preview-gate
next:: @review-the-animatic
step_type:: task
executor:: engine
command:: node ~/.agents/skills/nn-conntent/scripts/produce.mjs {episode}
scope:: internal
`produce` synthesizes TTS and images in parallel, aligns captions, builds the animatic, and
stops at the `preview` gate. No avatar call is made before it. The animatic is built only while
a scene is open and changed since the last animatic: a rerun with nothing changed reuses it and
stops in seconds, and a preview whose every scene is signed builds none.

### NN Step: Review the animatic
slug:: review-the-animatic
next:: @approve-the-avatar-spend
step_type:: task
executor:: human
section:: Episode > Review
scope:: internal
Always present the clickable `file:///` link `produce` printed,
`domaiNN_console.html#conntent&episode={episode}&gate=preview`, naming the episode and the open
`preview` gate. Review the low-resolution animatic with real audio and the
scene stills. A scene whose `reviewed_hash` no longer matches is refused with "content changed
since you reviewed it; reopen the console". When the person attaches an exported
`domaiNN_console.html`, import it via `nn-mcp.import_console`.

### NN Step: Approve the avatar spend
slug:: approve-the-avatar-spend
next:: @run-produce-to-delivered
step_type:: decision
executor:: human
decision:: approve the `preview` gate (each scene slice hash) or the `budget` gate (`plan_hash`) that `produce` lists
scope:: internal
With `preview` on, the preview approval authorizes the avatar spend and no second approval is
asked. With `review_gates:: []` (the default), a `budget` gate still appears whenever the plan
exceeds `budget` (USD). When `chat` is in `review_origins` (the default), either gate can be
confirmed in the conversation (`origin: chat`, `reviewer: chat:<name>`) or in the console.

### NN Step: Run produce to delivered
slug:: run-produce-to-delivered
next:: @read-the-result
step_type:: task
executor:: engine
output:: @delivered-episode
command:: node ~/.agents/skills/nn-conntent/scripts/produce.mjs {episode}
scope:: internal
`produce` synthesizes the avatars, compiles once, links assets and renders every output format
natively. It runs `hyperframes check` and QA on each format, plus a cross-format timeline
check. It writes the thumbnails and the description, delivers under `deliveries/v<N>/`, and
sets `status:: delivered`. Delivery is automatic once QA passes and is the final outcome of
this run, not a step of its own.

### NN Step: Read the result
slug:: read-the-result
step_type:: task
executor:: human
section:: Episode > Status
scope:: internal
Read the lifecycle position, the QA result and the delivery version in
`domaiNN_console.html#conntent-delivery`. When QA fails the episode is `failed_qa` (exit 12) and
no delivery is assembled. When QA is only inconclusive, `produce` stops with `qa-review` (exit
10), the frame path of each check and the link with `gate=qa`: the person looks at the frame and
waives the check in the console or asks for a change; the agent never waives it. Fix the failing checkpoint here and run `produce` again. When a
delivered episode changes, the first changed gate re-opens for the affected scenes, and `produce`
stops there again.

A gate absent from `review_gates` is skipped, and the stages around it still run in order.
The blueprint defaults to `review_gates:: []` and `review_origins:: [console, chat]`: with
`review_gates:: []` and a plan within `budget`, the run reaches `delivered` with no human step
and no console visit. Every gate approval is a `review_gate` changeset authorized by a person:
an agent never self-approves, never forges `origin: console` or `console_seal`, and never invents
a hash. When `chat` is in `review_origins` and the person explicitly confirms a gate in the
conversation, the agent may record that delegated verdict (`author_kind: human`, `origin: chat`,
`reviewer: chat:<name>`) with the exact hashes reported by `produce` and apply it via
`apply_change` (or let the next `produce` run apply it).

The agent never writes an unconfirmed `review_gate` change and never says a gate passed unless
`produce` printed `<gate> gate: approved` in this run. On an `open`, `needs-change` or `reopened`
gate, print each scene's `cause` as `produce` printed it, give the console deep link (plus the
chat confirmation option when `chat` is in `review_origins`), and stop. A blocked turn opens with
one question that offers the unblocking options; it does not repeat the explanation.

# NN Artifact

## NN Artifact: Delivered Episode
slug:: delivered-episode
kind:: file
at:: series/<s>/episodes/<slug>/deliveries/v<N>/
verify:: file:series/*/episodes/*/deliveries/v*/
One delivered version of the episode: the rendered output of every entry in `output_formats`,
the thumbnails and the description, written under `deliveries/v<N>/` once QA passed. The
`Video` element carries `delivered_version` and `status:: delivered` for it.

