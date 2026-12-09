---
level: 3
parent_spec:
  name: "procedures_V_0-9-0"
  url: "https://raw.githubusercontent.com/cogNNitive/cogNNitive-web/main/iNNfo/specs/bluepriNNts/procedures/spec_NN.md"
knowledge_version: "V_0-1-0"
title: "coNNtent Procedure Catalog"
---

# NN Procedure Catalog

Every procedure the coNNtent bluepriNNt ships, what it consumes and what it produces, and
which level it runs at. A caller routes by this table and starts a procedure by its id; the
`path` column is the document, never an address to nest (`<procedure>@<slug>` is not a
procedure).

Read `consumes` and `produces` before routing. A procedure whose `consumes` is not applied
yet is not the next step, however urgent the request is.

| id | short name | path | consumes | produces | level |
|----|-----------|------|----------|----------|-------|
| `set-up-the-domain` | Set up the domaiNN | `set_up_the_domain_procedures_NN.md` | - | `domain-setup-changeset` | domaiNN |
| `define-a-frame` | Define a frame | `define_a_frame_procedures_NN.md` | `domain-setup-changeset` | `frame-folder` | domaiNN or series |
| `define-a-character` | Define a character | `define_a_character_procedures_NN.md` | `domain-setup-changeset` | `character-folder` | domaiNN or series |
| `create-a-series` | Create a series | `create_a_series_procedures_NN.md` | `domain-setup-changeset` | `series-document` | series |
| `configure-cascade` | Set a cascade parameter | `configure_cascade_procedures_NN.md` | `domain-setup-changeset` | `cascade-change` | domaiNN, series or episode |
| `plan-an-episode` | Plan an episode | `plan_an_episode_procedures_NN.md` | `series-document` | `sealed-scene-draft` | episode |
| `produce-an-episode` | Produce an episode | `produce_an_episode_procedures_NN.md` | `sealed-scene-draft` | `delivered-episode` | episode |
| `produce-video` | Route a video request | `produce_video_procedures_NN.md` | `domain-setup-changeset` | `production-hand-off` | domaiNN |

## Order

`set-up-the-domain` is the only entry with no `consumes`. It produces
`domain-setup-changeset`, and every other procedure consumes it, directly or through the
artefact chain below:

```
set-up-the-domain -> domain-setup-changeset
  +-- define-a-frame          -> frame-folder
  +-- define-a-character      -> character-folder
  +-- create-a-series         -> series-document
  |     +-- configure-cascade -> cascade-change
  |     +-- plan-an-episode   -> sealed-scene-draft
  |     |     +-- produce-an-episode -> delivered-episode
  |     +-- produce-video     -> production-hand-off
  +-- configure-cascade       -> cascade-change
```

`define-a-frame`, `define-a-character` and `create-a-series` run in any order after setup;
`create-a-series` may name a frame and a character the domaiNN already holds, and a frame or
a character defined later still reaches a series through the cascade.

## Routes, not alternatives

`plan-an-episode` and `produce-video` both end in `produce-an-episode`. They differ in what a
person already knows:

- A person who names the series and the episode, or asks for the next episode of a known
  series, starts `plan-an-episode`.
- A person who asks for "a video" without naming a series starts `produce-video`, which
  clarifies the goal, lists the series and hands the run off. It spends nothing and writes no
  kNNowledge document.

`produce-video` never drafts. When it hands off to `plan-an-episode`, that procedure drafts;
when it hands off to `produce-an-episode`, the episode already carries a sealed draft. It
hands off to whichever procedure the chosen series declares, so a series that ships its own
drafting procedure sends the run there instead.

`draft-scene-visuals` is one of those series-declared drafting procedures. It owns no place in
the default walk: a series that drafts on captured material ships it under
`series/<s>/procedures/` and names it in the `fills:` of its scope document. A domaiNN that
never ships one never runs it, so the blueprint does not declare it as a route of its own.

## Naming

A procedure id is `kebab-case` and its file name is that id with underscores. The coNNtent
bluepriNNt declares every id above in `spec_NN.md` under `procedures:`, so a procedure that
is shipped but not declared is an authoring defect: `procedure_start` resolves ids from the
declaration, and a copy of a document under another name becomes a second id.

## Terminal artifacts

`delivered-episode`, `frame-folder`, `character-folder`, `cascade-change`, `production-hand-off`, `first-episode-walk`

These end their own walk on purpose and no later procedure consumes them. Listing them keeps a
review from reading a real leaf as a dangling stage. `scene-visuals-draft` is deliberately not
here: it stands in for `sealed-scene-draft` when a series ships its own drafting procedure, and
that substitution is recorded in the series scope document, not in the bluepriNNt.
