---
spec_version: V_0-4-0
level: 3
parent_spec:
  name: changes
  url: https://raw.githubusercontent.com/cogNNitive/cogNNitive-web/main/iNNfo/specs/bluepriNNts/changes/spec_NN.md
blueprint_version: V_0-17-0
status: applied
proposal_sha: 2e6d1b8d6bad155bc0618e518591da445e98b441a9b1116d826718c83dfe4b3a
title: Add the documentation model
author: showcase
atomic: true
workspace_id: brightwater-cooperative
applied_at: 2026-12-06T19:34:44.207Z
batch: brightwater-cooperative_showcase_20261206T193442Z_changes
models:
  Brightwater_documentation:
    result_version: V_0-4-2
---

# NN index

* [[Change]]

# NN Change

## NN Change: c-01
op:: add_model
target:: Brightwater_documentation
name:: Brightwater Cooperative Members' Handbook
blueprint_name:: documentation
blueprint_url:: specs/bluepriNNts/documentation/spec_NN.md
author:: showcase
evidence:: decision

## NN Change: c-02
op:: add_element
target:: Brightwater_documentation@DocSite
to:: {"site_title":"Brightwater Cooperative Members' Handbook","site_description":"How the weekly box, the packhouse and the improvement fund work, for members and for the packing crew.","base_path":"handbook/","nav_enabled":"true"}
concept:: DocSite
name:: Members' Handbook
slug:: members-handbook
author:: showcase
evidence:: decision
resolved_slug:: members-handbook
resolved_target:: Brightwater_documentation@members-handbook

## NN Change: c-03
op:: add_element
target:: Brightwater_documentation@Section
to:: {"section_order":"1","parent":"@members-handbook"}
concept:: Section
name:: The Weekly Box
slug:: the-weekly-box
author:: showcase
evidence:: decision
resolved_slug:: the-weekly-box
resolved_target:: Brightwater_documentation@the-weekly-box

## NN Change: c-04
op:: add_element
target:: Brightwater_documentation@Section
to:: {"section_order":"2","parent":"@members-handbook"}
concept:: Section
name:: The Packhouse
slug:: the-packhouse
author:: showcase
evidence:: decision
resolved_slug:: the-packhouse
resolved_target:: Brightwater_documentation@the-packhouse

## NN Change: c-05
op:: add_element
target:: Brightwater_documentation@Page
to:: {"title":"Changing Your Box","source_file":"weekly-box/changing-your-box.md","route":"weekly-box/changing-your-box","order":"10","parent":"@the-weekly-box","tags":"[members, ordering]"}
concept:: Page
name:: Changing Your Box
slug:: changing-your-box
author:: showcase
evidence:: decision
resolved_slug:: changing-your-box
resolved_target:: Brightwater_documentation@changing-your-box

## NN Change: c-06
op:: update_element_text
target:: Brightwater_documentation@changing-your-box
to:: Change the box until the packing cut-off on Tuesday at 18:00; after that the page locks it.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_documentation@changing-your-box&#body

## NN Change: c-07
op:: add_element
target:: Brightwater_documentation@Page
to:: {"title":"Cold Room Rules","source_file":"packhouse/cold-room-rules.md","route":"packhouse/cold-room-rules","order":"10","parent":"@the-packhouse","tags":"[packhouse, cold-chain]"}
concept:: Page
name:: Cold Room Rules
slug:: cold-room-rules
author:: showcase
evidence:: decision
resolved_slug:: cold-room-rules
resolved_target:: Brightwater_documentation@cold-room-rules

## NN Change: c-08
op:: update_element_text
target:: Brightwater_documentation@cold-room-rules
to:: Which crops go in which room, and the most each room may wait before a pallet goes in.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_documentation@cold-room-rules&#body

## NN Change: c-09
op:: add_element
target:: Brightwater_documentation@NavbarItem
to:: {"label":"Ordering Page","url":"https://order.example.org","order":"1","parent":"@members-handbook"}
concept:: NavbarItem
name:: Ordering Page
slug:: ordering-page-link
author:: showcase
evidence:: decision
resolved_slug:: ordering-page-link
resolved_target:: Brightwater_documentation@ordering-page-link
