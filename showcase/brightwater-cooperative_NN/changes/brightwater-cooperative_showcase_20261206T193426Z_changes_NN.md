---
spec_version: V_0-4-0
level: 3
parent_spec:
  name: changes
  url: https://raw.githubusercontent.com/cogNNitive/cogNNitive-web/main/iNNfo/specs/bluepriNNts/changes/spec_NN.md
blueprint_version: V_0-17-0
status: applied
proposal_sha: 3fb26457f75bc740903db97a283fb32ccbcd121b647e8e308e765fd6dfbd759b
title: Add the design-presets model
author: showcase
atomic: true
workspace_id: brightwater-cooperative
applied_at: 2026-12-06T19:34:27.658Z
batch: brightwater-cooperative_showcase_20261206T193426Z_changes
models:
  Brightwater_design-presets:
    result_version: V_0-4-1
---

# NN index

* [[Change]]

# NN Change

## NN Change: c-01
op:: add_model
target:: Brightwater_design-presets
name:: Brightwater Cooperative Design Presets
blueprint_name:: design-presets
blueprint_url:: specs/bluepriNNts/design-presets/spec_NN.md
author:: showcase
evidence:: decision

## NN Change: c-02
op:: add_element
target:: Brightwater_design-presets@DesignPreset
to:: {"name":"Harvest Board","category":"unified","palette":"soil #3B2F2A, leaf #4E7D3A, straw #E9D9A6, sky #CFE3EA, tomato #C8452F","typography_ui":"Source Sans 3, 16px body, 1.5 line height","typography_video_title":"Fraunces SemiBold","typography_video_subtitle":"Source Sans 3 Medium","illustration_prompt_anchor":"hand-drawn farm-market illustration, kraft paper texture, soft daylight","illustration_negative_prompt":"photorealism, neon, glossy plastic"}
concept:: DesignPreset
name:: Harvest Board
slug:: harvest-board
author:: showcase
evidence:: decision
resolved_slug:: harvest-board
resolved_target:: Brightwater_design-presets@harvest-board

## NN Change: c-03
op:: update_element_text
target:: Brightwater_design-presets@harvest-board
to:: The cooperative's everyday look: the weekly box page, the packing list and the members' newsletter.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_design-presets@harvest-board&#body

## NN Change: c-04
op:: add_element
target:: Brightwater_design-presets@DesignPreset
to:: {"name":"Cold Chain Signal","category":"web","palette":"ice #EAF4F8, steel #4A5B66, alert #D9822B, safe #2E8B57","typography_ui":"IBM Plex Sans, 15px body, tabular numbers"}
concept:: DesignPreset
name:: Cold Chain Signal
slug:: cold-chain-signal
author:: showcase
evidence:: decision
resolved_slug:: cold-chain-signal
resolved_target:: Brightwater_design-presets@cold-chain-signal

## NN Change: c-05
op:: update_element_text
target:: Brightwater_design-presets@cold-chain-signal
to:: The packhouse screens: cold-room temperatures and loss at intake, readable from across the room.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_design-presets@cold-chain-signal&#body
