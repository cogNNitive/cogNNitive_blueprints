---
spec_version: V_0-4-0
level: 3
parent_spec:
  name: changes
  url: https://raw.githubusercontent.com/cogNNitive/cogNNitive-web/main/iNNfo/specs/bluepriNNts/changes/spec_NN.md
blueprint_version: V_0-17-0
status: applied
proposal_sha: 07e38984a9372156fcc415a39766d3de5d80a68e58c6dd7e67f456db0d3b870e
title: Add the member-households stakeholder
author: showcase
atomic: true
workspace_id: brightwater-cooperative
applied_at: 2026-12-06T19:35:16.321Z
batch: brightwater-cooperative_showcase_20261206T193513Z_changes
models:
  member-households:
    result_version: V_0-1-0
---

# NN index

* [[Change]]

# NN Change

## NN Change: c-01
op:: add_model
target:: member-households
concept:: Stakeholder
name:: Member Households
blueprint_name:: stakeholders
blueprint_url:: specs/bluepriNNts/stakeholders/spec_NN.md
author:: showcase
evidence:: decision

## NN Change: c-02
op:: add_element
target:: member-households@Segment
to:: {"market_size":"about 900 households on three routes","priority":"High","target_range":"1,100 households by the end of 2027"}
concept:: Segment
name:: Weekly Box Households
slug:: weekly-box-households
author:: showcase
evidence:: decision
resolved_slug:: weekly-box-households
resolved_target:: member-households@weekly-box-households

## NN Change: c-03
op:: update_element_text
target:: member-households@weekly-box-households
to:: Households of two to four that take the standard or family box every week.
author:: showcase
evidence:: decision
resolved_target:: member-households@weekly-box-households&#body

## NN Change: c-04
op:: add_element
target:: member-households@weekly-box-households/Profile
to:: {"decision_role":"Economic Buyer","pain_points":"Greens that wilt before the weekend; missing the Tuesday cut-off."}
concept:: Profile
name:: Box Subscriber
slug:: box-subscriber
author:: showcase
evidence:: decision
resolved_slug:: box-subscriber
resolved_target:: member-households@box-subscriber

## NN Change: c-05
op:: update_element_text
target:: member-households@box-subscriber
to:: Orders and pays for the household's box, usually on Sunday evening.
author:: showcase
evidence:: decision
resolved_target:: member-households@box-subscriber&#body

## NN Change: c-06
op:: add_element
target:: member-households@Segmentation criteria
to:: {"criterion_type":"Demographic"}
concept:: Segmentation criteria
name:: Household Size
slug:: household-size
author:: showcase
evidence:: decision
resolved_slug:: household-size
resolved_target:: member-households@household-size

## NN Change: c-07
op:: update_element_text
target:: member-households@household-size
to:: Decides between the weekly and the family box.
author:: showcase
evidence:: decision
resolved_target:: member-households@household-size&#body

## NN Change: c-08
op:: add_element
target:: member-households@Segmentation criteria
to:: {"criterion_type":"Behavioral"}
concept:: Segmentation criteria
name:: Ordering Habit
slug:: ordering-habit
author:: showcase
evidence:: decision
resolved_slug:: ordering-habit
resolved_target:: member-households@ordering-habit

## NN Change: c-09
op:: update_element_text
target:: member-households@ordering-habit
to:: How often the household changes the box before the cut-off.
author:: showcase
evidence:: decision
resolved_target:: member-households@ordering-habit&#body

## NN Change: c-10
op:: update_matrix_cell
target:: member-households@Criteria-Profiles Matrix&household-size&box-subscriber
to:: High
author:: showcase
evidence:: decision
resolved_target:: member-households@criteria-profiles-matrix&household-size&box-subscriber

## NN Change: c-11
op:: update_matrix_cell
target:: member-households@Criteria-Profiles Matrix&ordering-habit&box-subscriber
to:: Very High
author:: showcase
evidence:: decision
resolved_target:: member-households@criteria-profiles-matrix&ordering-habit&box-subscriber
