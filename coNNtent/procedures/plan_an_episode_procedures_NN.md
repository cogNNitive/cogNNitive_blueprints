---
level: 3
parent_spec:
  name: "procedures_V_0-14-0"
  url: "https://raw.githubusercontent.com/cogNNitive/cogNNitive-web/main/iNNfo/specs/bluepriNNts/procedures/spec_NN.md"
knowledge_version: "V_0-1-0"
title: "Plan an Episode"
---

# NN Procedure

## NN Procedure: Plan an Episode
slug:: plan-an-episode
short_name:: Plan an episode
summary:: The procedure that turns an idea into a sealed scene draft, reading the active character's prose first.
level:: episode
inputs_required:: @series-document
outputs_expected:: @sealed-scene-draft
Covers one episode from its idea to a sealed scene draft, after the active character's prose is
read. It does not cover producing the episode or its spend gates. It starts when
`series-document` is applied, and when the episode is not sealed yet or one scene was sent back
with a reason.

### NN Step: State the idea
slug:: state-the-idea
next:: @ingest-the-source
step_type:: decision
executor:: human
decision:: confirm the 4-point pre-authoring contract (scope, literal vs adapted text, hook/outro max duration, USD budget and changeset policy), the episode selection from any source URLs, and for a translation its `language` and `translation_of`
scope:: internal
Before drafting any scene or narration, close the **4-point pre-authoring contract** in one turn
with a consolidated table of smart defaults:

1. **Scope**: target level (`domain` vs `series`), series slug, and episode slug.
2. **Text fidelity and the hook** (one block, one answer): `narration_mode:: literal` keeps the
   source text verbatim in the Scene bodies (no rewording, shortening or added closing question);
   `adapted` writes the narration from the source. In both modes the **hook** is an authored
   introduction of at most the hook kind's `max_duration`: it MAY be written even in `literal`
   mode, and it introduces the text rather than summarising it.
3. **Hook / outro max duration**: explicit maximum duration in seconds for opening hook and closing outro scenes.
4. **Budget & changeset policy**: maximum episode budget in **USD**, whether this episode keeps the inherited `review_gates` (default `[]`) and `review_origins` (default `[console, chat]`) or overrides them on the `Video` element (for example `[script, preview]` or `[console]`), and how proposed changesets will be reviewed (OK in chat by default, or in the console).

When the person supplies one or more source URLs (or a feed/index of candidate stories), present
a **numbered episode selection table** (number, candidate title/topic, source URL, proposed angle,
recommended default) so the person picks by number in a single reply - never ask ambiguous
either/or questions as yes/no prompts. The idea names the subject and the angle, and the series
supplies the format.

### NN Step: Ingest the source
slug:: ingest-the-source
next:: @confirm-the-source-entry
step_type:: task
executor:: agent
produces:: the source URL ingested with `nn-sources` (normalized source with its sidecar), and the numbered list of the candidate entries it holds in page order
scope:: internal
A source URL the person supplies is ingested with `nn-sources` before any text is used, so the
narration cites a source with a sidecar instead of an ad hoc fetch. When the page holds several
entries (episodes, articles, chapters), list them numbered **in page order**, as the page shows
them, with each entry's title and first line. Never pick one silently, and never reorder by date
or guess "the latest". With no source URL (an original idea), this step records that the
episode has no `source` and the next step is skipped.

### NN Step: Confirm the source entry
slug:: confirm-the-source-entry
next:: [confirmed → @create-the-episode-with-its-language]
step_type:: decision
executor:: human
decision:: the one entry of the ingested source the episode narrates, by its number in the page-order list
scope:: internal
The confirmed entry becomes `source:: <source path>#<entry>` on the Video. With
`narration_mode:: literal` the Scene bodies quote that entry verbatim, so a wrong pick is a wrong
episode: ask once with the numbered list, and do not draft until the person answers.

### NN Step: Create the episode with its language
slug:: create-the-episode-with-its-language
next:: @verify-the-translation-prerequisites
step_type:: task
executor:: agent
produces:: the episode identity (`slug`, `title`, `description`) with `language`, `narration_mode` and, when there is one, `source` set and, for a translation, `translation_of` pointing at the original
scope:: internal
The episode is created at `series/<s>/episodes/<slug>/`. An existing episode is never
overwritten by this step.

### NN Step: Verify the translation prerequisites
slug:: verify-the-translation-prerequisites
next:: @read-the-character-prose
step_type:: task
executor:: agent
produces:: the confirmation, or a stop naming the missing Chrome or character voice
scope:: internal
Check that the Chrome for the translation's `language` exists. Also check that the active
character has a Voice for that language. A missing item stops the procedure and is named.

### NN Step: Read the character prose
slug:: read-the-character-prose
next:: @draft-the-scenes
step_type:: task
executor:: agent
produces:: the speaking and narrative rules the narration must follow
scope:: internal
Read `CHARACTER.md` for the active character: the host set by the series, plus any guest a
scene brings. Its prose is binding, covering the speaking and narrative style, the things never
said and a few examples. The narration never uses a phrase that prose forbids.

### NN Step: Draft the scenes
slug:: draft-the-scenes
next:: @deliver-the-sealed-scene-draft
step_type:: task
executor:: agent
produces:: the scene draft: Scene Kinds, narration, layers and the Presets that apply
scope:: internal
Draft the scenes as creative work only. The draft carries no `status`, `review::` or verdict;
its content and the agent boundary are owned by `conntent-skill` "Draft Procedure Emits A
Proposed Changeset".

### NN Step: Deliver the sealed scene draft
slug:: deliver-the-sealed-scene-draft
step_type:: task
executor:: agent
output:: @sealed-scene-draft
produces:: a sealed `proposed` changeset written with `writeProposedChangeset`, one `add_element` per Scene and Layer and an `evidence::` line per change
scope:: internal
Redraft only the flagged scene. A scene sent back with a reason gets its own proposal, and the
untouched scenes are not reopened.

# NN Artifact

## NN Artifact: Sealed Scene Draft
slug:: sealed-scene-draft
kind:: element
at:: the episode document under series/<s>/episodes/<slug>/
verify:: element:<episode>
The sealed `proposed` changeset of the episode's Scenes and Layers, one `add_element` each with
an `evidence::` line per change, approved by a person. It becomes `validated` when the
changeset is applied and the episode document carries the scenes.

