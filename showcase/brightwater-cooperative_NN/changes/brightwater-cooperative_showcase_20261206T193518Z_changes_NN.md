---
spec_version: V_0-4-0
level: 3
parent_spec:
  name: changes
  url: https://raw.githubusercontent.com/cogNNitive/cogNNitive-web/main/iNNfo/specs/bluepriNNts/changes/spec_NN.md
blueprint_version: V_0-17-0
status: applied
proposal_sha: 2352abaf83d3f27e11ceaca108bc380fd68af9b2024600760d61150afb863f12
title: Add the member-growers stakeholder
author: showcase
atomic: true
workspace_id: brightwater-cooperative
applied_at: 2026-12-06T19:35:21.693Z
batch: brightwater-cooperative_showcase_20261206T193518Z_changes
models:
  member-growers:
    result_version: V_0-1-0
---

# NN index

* [[Change]]

# NN Change

## NN Change: c-01
op:: add_model
target:: member-growers
concept:: Stakeholder
name:: Member Growers
blueprint_name:: stakeholders
blueprint_url:: specs/bluepriNNts/stakeholders/spec_NN.md
author:: showcase
evidence:: decision

## NN Change: c-02
op:: add_element
target:: member-growers@Segment
to:: {"market_size":"5 of the 12 member farms","priority":"High","target_range":"all 5 on the precooling rotation by 2027"}
concept:: Segment
name:: Leafy-Green and Berry Farms
slug:: leafy-green-and-berry-farms
author:: showcase
evidence:: decision
resolved_slug:: leafy-green-and-berry-farms
resolved_target:: member-growers@leafy-green-and-berry-farms

## NN Change: c-03
op:: update_element_text
target:: member-growers@leafy-green-and-berry-farms
to:: The farms whose crops lose most between field and packhouse.
author:: showcase
evidence:: decision
resolved_target:: member-growers@leafy-green-and-berry-farms&#body

## NN Change: c-04
op:: add_element
target:: member-growers@leafy-green-and-berry-farms/Profile
to:: {"decision_role":"Executive Sponsor","pain_points":"Harvest that waits in the sun for the van; paying for loss they cannot see."}
concept:: Profile
name:: Member Grower
slug:: member-grower
author:: showcase
evidence:: decision
resolved_slug:: member-grower
resolved_target:: member-growers@member-grower

## NN Change: c-05
op:: update_element_text
target:: member-growers@member-grower
to:: Votes at the assembly on how the improvement fund is spent.
author:: showcase
evidence:: decision
resolved_target:: member-growers@member-grower&#body

## NN Change: c-06
op:: add_element
target:: member-growers@Segmentation criteria
to:: {"criterion_type":"Operational"}
concept:: Segmentation criteria
name:: Crop Perishability
slug:: crop-perishability
author:: showcase
evidence:: decision
resolved_slug:: crop-perishability
resolved_target:: member-growers@crop-perishability

## NN Change: c-07
op:: update_element_text
target:: member-growers@crop-perishability
to:: How fast the farm's main crops lose shelf life uncooled.
author:: showcase
evidence:: decision
resolved_target:: member-growers@crop-perishability&#body

## NN Change: c-08
op:: update_matrix_cell
target:: member-growers@Criteria-Profiles Matrix&crop-perishability&member-grower
to:: Max
author:: showcase
evidence:: decision
resolved_target:: member-growers@criteria-profiles-matrix&crop-perishability&member-grower
