---
spec_version: V_0-4-0
level: 3
parent_spec:
  name: changes
  url: https://raw.githubusercontent.com/cogNNitive/cogNNitive-web/main/iNNfo/specs/bluepriNNts/changes/spec_NN.md
blueprint_version: V_0-17-0
status: applied
proposal_sha: a34bc6649c68ee32f019668066089fc432e72d9dba29b038cee3de64f830e1b1
title: Add the repository model
author: showcase
atomic: true
workspace_id: brightwater-cooperative
applied_at: 2026-12-06T19:34:22.441Z
batch: brightwater-cooperative_showcase_20261206T193421Z_changes
models:
  Brightwater_repository:
    result_version: V_0-3-2
---

# NN index

* [[Change]]

# NN Change

## NN Change: c-01
op:: add_model
target:: Brightwater_repository
name:: Brightwater Cooperative Ordering Page Repository
blueprint_name:: repository
blueprint_url:: specs/bluepriNNts/repository/spec_NN.md
author:: showcase
evidence:: decision

## NN Change: c-02
op:: add_element
target:: Brightwater_repository@Repository
to:: {"name":"brightwater/ordering-page","remote_url":"https://git.example.org/brightwater/ordering-page"}
concept:: Repository
name:: ordering-page
slug:: ordering-page
author:: showcase
evidence:: decision
resolved_slug:: ordering-page
resolved_target:: Brightwater_repository@ordering-page

## NN Change: c-03
op:: update_element_text
target:: Brightwater_repository@ordering-page
to:: The members' ordering page: weekly box changes, the packing cut-off and the packing list.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_repository@ordering-page&#body

## NN Change: c-04
op:: add_element
target:: Brightwater_repository@ordering-page/State
to:: {"status":"active","default_branch":"main","visibility":"private"}
concept:: State
name:: Pilot
slug:: pilot
author:: showcase
evidence:: decision
resolved_slug:: pilot
resolved_target:: Brightwater_repository@pilot

## NN Change: c-05
op:: update_element_text
target:: Brightwater_repository@pilot
to:: Serves the members of one delivery route during the eight-week pilot.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_repository@pilot&#body

## NN Change: c-06
op:: add_element
target:: Brightwater_repository@ordering-page/Releases
to:: {"version":"0.2.0","released_at":"2026-09-01T08:00:00Z","notes":"Shows the packing cut-off time on every page and locks changes after it."}
concept:: Releases
name:: Release 0.2.0
slug:: release-020
author:: showcase
evidence:: decision
resolved_slug:: release-020
resolved_target:: Brightwater_repository@release-020

## NN Change: c-07
op:: add_element
target:: Brightwater_repository@ordering-page/Changes
to:: {"change_type":"feat","scope":"ordering","merged_at":"2026-08-28T16:10:00Z"}
concept:: Changes
name:: Lock Changes After the Cut-Off
slug:: lock-changes-after-the-cut-off
author:: showcase
evidence:: decision
resolved_slug:: lock-changes-after-the-cut-off
resolved_target:: Brightwater_repository@lock-changes-after-the-cut-off

## NN Change: c-08
op:: update_element_text
target:: Brightwater_repository@lock-changes-after-the-cut-off
to:: A box change saved after the packing cut-off is refused with the time of the next cut-off.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_repository@lock-changes-after-the-cut-off&#body

## NN Change: c-09
op:: add_element
target:: Brightwater_repository@ordering-page/Changes
to:: {"change_type":"feat","scope":"packing","merged_at":"2026-08-30T11:40:00Z"}
concept:: Changes
name:: Print the Packing List from the Same Data
slug:: print-the-packing-list-from-the-same-data
author:: showcase
evidence:: decision
resolved_slug:: print-the-packing-list-from-the-same-data
resolved_target:: Brightwater_repository@print-the-packing-list-from-the-same-data

## NN Change: c-10
op:: update_element_text
target:: Brightwater_repository@print-the-packing-list-from-the-same-data
to:: The packing list is generated from the orders the page locked, so the crew never packs from an older copy.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_repository@print-the-packing-list-from-the-same-data&#body

## NN Change: c-11
op:: add_element
target:: Brightwater_repository@ordering-page/Changes
to:: {"change_type":"fix","scope":"ordering","merged_at":"2026-08-31T09:05:00Z"}
concept:: Changes
name:: Fix the Family Box Total
slug:: fix-the-family-box-total
author:: showcase
evidence:: decision
resolved_slug:: fix-the-family-box-total
resolved_target:: Brightwater_repository@fix-the-family-box-total

## NN Change: c-12
op:: update_element_text
target:: Brightwater_repository@fix-the-family-box-total
to:: The family box showed the regular box price after a member removed an item.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_repository@fix-the-family-box-total&#body

## NN Change: c-13
op:: update_matrix_cell
target:: Brightwater_repository@change release relations&lock-changes-after-the-cut-off&release-020
to:: included_in
author:: showcase
evidence:: decision
resolved_target:: Brightwater_repository@change-release-relations&lock-changes-after-the-cut-off&release-020

## NN Change: c-14
op:: update_matrix_cell
target:: Brightwater_repository@change release relations&print-the-packing-list-from-the-same-data&release-020
to:: included_in
author:: showcase
evidence:: decision
resolved_target:: Brightwater_repository@change-release-relations&print-the-packing-list-from-the-same-data&release-020

## NN Change: c-15
op:: update_matrix_cell
target:: Brightwater_repository@change release relations&fix-the-family-box-total&release-020
to:: included_in
author:: showcase
evidence:: decision
resolved_target:: Brightwater_repository@change-release-relations&fix-the-family-box-total&release-020

## NN Change: c-16
op:: update_matrix_cell
target:: Brightwater_repository@state release relations&release-020&pilot
to:: advances_to
author:: showcase
evidence:: decision
resolved_target:: Brightwater_repository@state-release-relations&release-020&pilot
