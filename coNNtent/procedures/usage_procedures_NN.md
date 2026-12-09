---
level: 3
parent_spec:
  name: "procedures_V_0-9-0"
  url: "https://raw.githubusercontent.com/cogNNitive/cogNNitive-web/main/iNNfo/specs/bluepriNNts/procedures/spec_NN.md"
knowledge_version: "V_0-5-0"
title: "Using the coNNtent Blueprint"
---

# NN Procedure

## NN Procedure: Using the coNNtent Blueprint
slug:: using-the-conntent-blueprint
short_name:: Deliver a first episode
summary:: Walks a person from an empty folder to a delivered episode through six procedures, each run on its own.
inputs_required:: @domaiNN-root
outputs_expected:: @first-episode-walk
Covers the walk from an empty folder to a delivered episode, through six procedures each run
on its own. The six are Set up the Domain, Define a Frame, Define a Character, Create a
Series, Plan an Episode and Produce an Episode. It does not cover the six themselves. It
covers no Deliver procedure: delivery is the automatic last stage of Produce an Episode. It
starts when a domaiNN folder still has to be set up and a first episode still has to be
delivered.

Each of the six is its own procedure document, and every step of this guide calls one of them.
`procedures_catalog_NN.md` lists every one of them with what it consumes and what it produces;
route there, not from a remembered list. In those documents every step declares its `executor`.
`agent` names an agent, which reads, proposes and runs a skill script once per value the run
itself decided. `engine` is a script under `~/.agents/skills/nn-conntent/scripts/`. `human` is
a person's decision, or a person acting in the domaiNN console section the step names.

A kNNowledge document changes only through a changeset. The setup procedures are conversational
wizards. They present consolidated proposal tables with smart defaults implied by the current
domaiNN (confirmable in 1-2 turns, with explicit USD currency on budgets), and summarise before
proposing. Each ends in a sealed `proposed` changeset that a person approves. Library files that
are not kNNowledge documents may be written by the wizard. They stay inert until an applied
changeset references them.

The Create a Series and Define a Character wizards also state how their decisions are written,
field by field: the Series document, the Scene Kind grammar, Chrome and Presets, and the
character folder, poses and voices. Two companion procedures are not steps of this walk:
`configure_cascade_procedures_NN.md` sets one parameter at the domain, series or video scope,
and `produce_video_procedures_NN.md` routes a video request that names no series. A series may
also declare a drafting procedure of its own, which `produce-video` hands off to; this guide
covers the default, `plan-an-episode`.

### NN Work: Set up the Domain
slug:: run-set-up-the-domain
call:: set_up_the_domain_procedures_NN.md
next:: @run-define-a-frame
inputs_required:: @domaiNN-root
outputs_expected:: @domain-setup-changeset
Start a run of Set up the Domain on its own procedure document. This guide only orders the six.

### NN Work: Define a Frame
slug:: run-define-a-frame
call:: define_a_frame_procedures_NN.md
next:: @run-define-a-character
inputs_required:: @domain-setup-changeset
outputs_expected:: @frame-folder
Start a run of Define a Frame on its own procedure document. This guide only orders the six.

### NN Work: Define a Character
slug:: run-define-a-character
call:: define_a_character_procedures_NN.md
next:: @run-create-a-series
inputs_required:: @domain-setup-changeset
outputs_expected:: @character-folder
Start a run of Define a Character on its own procedure document. This guide only orders the six.

### NN Work: Create a Series
slug:: run-create-a-series
call:: create_a_series_procedures_NN.md
next:: @run-plan-an-episode
inputs_required:: @domain-setup-changeset
outputs_expected:: @series-document
Start a run of Create a Series on its own procedure document. This guide only orders the six.

### NN Work: Plan an Episode
slug:: run-plan-an-episode
call:: plan_an_episode_procedures_NN.md
next:: @run-produce-an-episode
inputs_required:: @series-document
outputs_expected:: @sealed-scene-draft
Start a run of Plan an Episode on its own procedure document. This guide only orders the six.

### NN Work: Produce an Episode
slug:: run-produce-an-episode
call:: produce_an_episode_procedures_NN.md
inputs_required:: @sealed-scene-draft
outputs_expected:: @delivered-episode
Start a run of Produce an Episode on its own procedure document. This guide only orders the six.

# NN Artifact

## NN Artifact: First Episode Walk
slug:: first-episode-walk
kind:: changeset
at:: the applied changeset that delivered the episode
verify:: human
The record of one completed walk through the six procedures: the setup applied, the frame, the
character, the series and the sealed draft it produced, and the delivery `produce-an-episode`
assembled. It is the guide's own outcome; the episode itself is `delivered-episode`, which
`produce-an-episode` owns.

