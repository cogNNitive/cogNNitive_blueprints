---
level: 3
parent_spec:
  name: "procedures_V_0-14-0"
  url: "https://raw.githubusercontent.com/cogNNitive/cogNNitive-web/main/iNNfo/specs/bluepriNNts/procedures/spec_NN.md"
knowledge_version: "V_0-2-0"
title: "Create a Series"
---

# NN Procedure

## NN Procedure: Create a Series
slug:: create-a-series
short_name:: Create a series
summary:: The wizard that produces the Series anchor `series/<s>/<s>_coNNtent_NN.md` (premise, folders, Kinds, Chrome, Presets, `review_gates`, budgets) and a dry-run test episode, written field by field so the document validates against the coNNtent bluepriNNt.
level:: series
inputs_required:: @domain-setup-changeset
outputs_expected:: @series-document
Covers one series from its identity to a first test episode: its premise, its folders, its Scene
Kinds, its Chrome, its Presets, its gates and its budgets. It does not cover the frame or the
character a series uses, nor the episodes themselves or what their scenes contain. It starts
when `domain-setup-changeset` is applied, the series slug is new in the domaiNN, and the package
`neutral` frame and no character are both valid. Every field it names is a Field Definition of
the bluepriNNt, and a field the bluepriNNt does not define is never written. Each step declares
its `executor`: `agent`, `engine` or `human`, a person deciding or acting in the console section
the step names. Engine commands are relative to the installed `nn-conntent` skill folder
(`skills/nn-conntent/` in the coNNtent bluepriNNt package).

### NN Step: Choose the series identity and language
slug:: choose-the-series-identity-and-language
next:: @choose-the-host-character-and-the-frame
step_type:: decision
executor:: human
decision:: the series slug, its `title`, its `language`, and its premise in two or three sentences (subject, audience, tone)
scope:: internal
The chosen language drives the Chrome lookup, the voice check and the whisper model. The slug
is kebab-case and unique in the domaiNN, and it names the folder and the anchor file. The
premise is prose in the Series element body and guides every episode an agent drafts.

### NN Step: Choose the host character and the frame
slug:: choose-the-host-character-and-the-frame
next:: @create-the-series-folders
step_type:: decision
executor:: human
decision:: the `character::` host and the `frame::` of the series, or the package defaults
scope:: internal
A scene may later bring a guest character, but the series has one host.

### NN Step: Create the series folders
slug:: create-the-series-folders
next:: @define-the-scene-kinds
step_type:: task
executor:: agent
produces:: `series/<s>/` holding `episodes/` (one folder per episode, `series/<s>/episodes/<slug>/`) and `library/` (shared series media such as the bumper, the music bed and logos, under `library/<kind>/`)
scope:: internal
Episodes never live under `series/<s>/assets/`, a legacy layout the folder-contract check
rejects. Chrome media resolve as logical names under `series/<s>/library/media/`.

### NN Step: Define the Scene Kinds
slug:: define-the-scene-kinds
next:: @write-the-chrome-for-each-language
step_type:: decision
executor:: human
decision:: confirm or adjust the consolidated Scene Kinds table (name, role, `max_duration`, `narration` on/off, Chrome slots, presets) in 1-2 turns
scope:: internal
Present a single consolidated table of proposed Scene Kinds with smart defaults (rather than
asking one kind or field per turn), including explicit `max_duration` ceilings in seconds for
opening hook and closing outro kinds. Every episode declares a Kind per scene, or the reserved
`Libre`. Each kind is written as one `## NN Scene Kind: <name>` element with `slug::`, `role::`,
`narration::` (`on` or `off`), `max_duration::`, `fixed::`, `chrome::` and `presets::`. `fixed`
is `none`, `first`, `last` or `after:<kind>`, meaning after the first scene of that kind. When
`fixed` is not `none`, `asset::` is required. It is the media the engine inserts, and the
episode never declares that scene. `chrome` lists any of `watermark`, `cta`, `bumper` and
`music`. `presets` is the kind's only cascade contribution, and a kind carries no other cascade
parameter. With `narration:: on` the narration sets the scene length. With `narration:: off`
the body must be empty, and the scene takes its length from its media or animation. Declare
every kind the series uses: an episode never invents one. The reserved `Libre` takes no chrome,
so no watermark, and is the only escape hatch.

### NN Step: Write the Chrome for each language
slug:: write-the-chrome-for-each-language
next:: @define-the-presets
step_type:: decision
executor:: human
decision:: the watermark, CTA, bumper and music for every language the series produces in
scope:: internal
Each language is written as one `## NN Chrome: <language>` element with `slug::`, `language::`
and the `watermark::`, `cta::`, `bumper::` and `music::` items the kinds list. A series whose
language is `es` needs `es` Chrome. A kind may list a chrome item the Chrome element for the
resolved language does not declare. The dry run then fails before spend and names the item and
the language.

### NN Step: Define the Presets
slug:: define-the-presets
next:: @choose-the-gates-and-the-budgets
step_type:: decision
executor:: human
decision:: the ordered Preset lists for the series, each level's fields (including quality tiers such as `avatar_model` + `avatar_resolution`), and any scene or video override
scope:: internal
Each Preset is written as a `## NN Preset: <name>` element after the Series section, carrying
only fields whose `concept::` lists `Preset` (for example `voice_model`, `transition`, `frame`,
`fit`, `components`, `sounds`, `background_audio`). A Preset has no fields of its own. It may
nest `### NN Layer:` elements that every scene using it inherits. A scene layer with the same
slug replaces the inherited one. Reference a Preset by bare name in an ordered list, as in
`presets:: [Studio Warm]`. The last Preset of a list wins, and an element's explicit fields
beat its own Presets. With a host character, never set `voice` or `avatar` in a Preset. Setting
either raises `CHARACTER_OVERRIDDEN`, and the warning is shown before the proposal. Quality
Presets MAY set both `avatar_model` and `avatar_resolution`.

### NN Step: Choose the gates and the budgets
slug:: choose-the-gates-and-the-budgets
next:: @deliver-the-series-proposal
step_type:: decision
executor:: human
decision:: `review_gates` (default `[]` for no mandatory content gates; override with `[script, preview]`, `[script]` or `[preview]` when the series should stop for review), `review_origins` (default `[console, chat]` so approvals work in chat; override with `[console]` to require a sealed console export), `budget` (USD), and whether the domaiNN-level `daily_budget` (USD) is set here
scope:: internal
By default a series inherits `review_gates:: []` and `review_origins:: [console, chat]` from the
blueprint: episodes produce without mandatory console review and any active gate (such as an
over-budget stop) can be confirmed directly in the conversation with the agent. Offer those
defaults explicitly and write `review_gates::` and/or `review_origins::` on the Series element
whenever the person wants stricter review gates (for example `[script, preview]`) or console-only
sign-off (`[console]`). An individual Video can still override either field later.

State currency explicitly as `(USD)` when proposing `budget` (per-episode limit in USD) and
`daily_budget` (rolling 24h domaiNN cap in USD). An unset `budget` makes the budget gate always
ask. Set it when the series has a spending envelope.

`budget` is a series-level field, so this step writes it on the Series element. `daily_budget`
is not: its Field Definition lists it on `Video Defaults` alone, where its scope is `domain`, so
it is never a series field. When the person wants a cap, this step proposes it on the domaiNN
`Video Defaults` document in the same changeset (creating the domain override when the domaiNN
has none), and the console shows it at `Domain > Config`. A `daily_budget` written on a Series
is refused by the field's own `concept::`.

### NN Step: Deliver the series proposal
slug:: deliver-the-series-proposal
next:: @approve-the-series-proposal
step_type:: task
executor:: agent
output:: @series-document
produces:: one sealed `proposed` changeset written with `writeProposedChangeset` holding the series document and the dry-run test episode document
scope:: internal
The series document is the anchor `series/<s>/<s>_coNNtent_NN.md` with frontmatter `level: 3`,
`scope: true` and `title`, and one `## NN Series: <title>` element carrying `slug::`, `title::`,
`language::` and any series-level cascade field (`character`, `frame`, `presets`, `voice`,
`budget`, `output_formats`, `review_gates`, `review_origins`, `captions`), followed by its Scene Kind, Chrome and
Preset elements. The engine recognises the anchor by `scope: true`, never by file name, and a
series folder holds at most one. Legacy names (`series_NN.md`, `<s>_scope_NN.md`) anchor
nothing. With a host character, `character::` is set here and `voice` and `avatar` stay out of
every Preset. One `add_element` covers each Scene Kind, Chrome and Preset, and one
`produce_artifact` covers each created file. Dry-run the changeset. This step never applies it.

### NN Step: Approve the series proposal
slug:: approve-the-series-proposal
next:: @run-the-dry-run-test-episode
step_type:: decision
executor:: human
decision:: approve or reject the proposed changeset by replying OK in chat (default) or in the console (`Series > Config`)
scope:: internal
The apply is performed by the engine. The series and its test episode exist before the dry
run.

### NN Step: Run the dry-run test episode
slug:: run-the-dry-run-test-episode
next:: @keep-or-discard-the-test-episode
step_type:: task
executor:: agent
produces:: the dry-run report of the test episode
scope:: internal
Run `node ~/.agents/skills/nn-conntent/scripts/produce.mjs <test-episode-dir> --dry-run` on the
test episode the applied series proposal created (expanding `~` via `$HOME` / `os.homedir()` on
Windows). Its path is known only inside the run, so it is not a run parameter. `--dry-run` runs
full validation (document structure, local asset existence, cascade resolution, every kind,
Chrome and Preset the test episode uses, Voice, budget, and persisted `plan.json` estimate) and
reports the state of both `script` and `preview` gates: no synthesis, no render, no spend, no
ledger record. It reports every resolved value with its source trace and every library file
path. The pre-compile guard is the series validator, and preflight does not validate a series
grammar, so a green preflight is not proof. A missing item fails and is named: change the kind,
Chrome or Preset the finding names, through a new sealed `proposed` changeset a person approves,
and run the dry run again. The procedure does not complete while the dry run fails.

### NN Step: Keep or discard the test episode
slug:: keep-or-discard-the-test-episode
step_type:: decision
executor:: human
decision:: keep the test episode as the series' first episode, or discard it
scope:: internal
Keeping makes it the first episode and leaves it at `idea` or `draft`, with no spend.
Discarding removes it through an engine changeset and leaves the series with no episodes. No
step follows this one.

# NN Artifact

## NN Artifact: Series Document
slug:: series-document
kind:: file
at:: series/<s>/<s>_coNNtent_NN.md
verify:: element:<s>
The series anchor: frontmatter `level: 3`, `scope: true` and `title`, one `## NN Series:`
element, and its Scene Kind, Chrome and Preset elements. The engine recognises it by
`scope: true`, never by file name, and a series folder holds at most one.

