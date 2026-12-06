---
spec_version: V_0-4-0
level: 3
parent_spec:
  name: changes
  url: https://raw.githubusercontent.com/cogNNitive/cogNNitive-web/main/iNNfo/specs/bluepriNNts/changes/spec_NN.md
blueprint_version: V_0-17-0
status: applied
proposal_sha: cc98c41f1ab9c15c6b39c56c07f3bf875e699963dc95674564471575c13e1910
title: Add the business model
author: showcase
atomic: true
workspace_id: brightwater-cooperative
applied_at: 2026-12-06T19:35:06.141Z
batch: brightwater-cooperative_showcase_20261206T193503Z_changes
models:
  Brightwater_business:
    result_version: V_0-5-2
---

# NN index

* [[Change]]

# NN Change

## NN Change: c-01
op:: add_model
target:: Brightwater_business
name:: Brightwater Cooperative 2027 Plan
blueprint_name:: business
blueprint_url:: specs/bluepriNNts/business/spec_NN.md
author:: showcase
evidence:: decision

## NN Change: c-02
op:: update_concept_text
target:: Brightwater_business@Business summary
to:: The assembly's plan for 2027: cut the loss between field and box, and grow to 1,100 households without a fourth van.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_business@concept:business-summary

## NN Change: c-03
op:: add_element
target:: Brightwater_business@Organizational goals
to:: {}
concept:: Organizational goals
name:: Loss Below 6%
slug:: loss-below-6
author:: showcase
evidence:: decision
resolved_slug:: loss-below-6
resolved_target:: Brightwater_business@loss-below-6

## NN Change: c-04
op:: update_element_text
target:: Brightwater_business@loss-below-6
to:: Bring produce written off between intake and delivery from 9% to under 6% by the end of the 2027 season.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_business@loss-below-6&#body

## NN Change: c-05
op:: add_element
target:: Brightwater_business@Organizational goals
to:: {}
concept:: Organizational goals
name:: 1,100 Households on Three Routes
slug:: 1100-households-on-three-routes
author:: showcase
evidence:: decision
resolved_slug:: 1100-households-on-three-routes
resolved_target:: Brightwater_business@1100-households-on-three-routes

## NN Change: c-06
op:: update_element_text
target:: Brightwater_business@1100-households-on-three-routes
to:: Reach 1,100 weekly boxes with the three vans the cooperative already owns.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_business@1100-households-on-three-routes&#body

## NN Change: c-07
op:: add_element
target:: Brightwater_business@Metrics
to:: {"metricValue":"9","metricFormula":"<produce written off / produce received at intake>","metricType":"result","metricUnit":"%"}
concept:: Metrics
name:: Spoilage Rate
slug:: spoilage-rate
author:: showcase
evidence:: decision
resolved_slug:: spoilage-rate
resolved_target:: Brightwater_business@spoilage-rate

## NN Change: c-08
op:: update_element_text
target:: Brightwater_business@spoilage-rate
to:: Measured weekly at intake and at the dock.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_business@spoilage-rate&#body

## NN Change: c-09
op:: add_element
target:: Brightwater_business@Metrics
to:: {"metricValue":"300","metricFormula":"<weekly boxes / delivery routes>","metricType":"result","metricUnit":"boxes/week"}
concept:: Metrics
name:: Boxes Per Route
slug:: boxes-per-route
author:: showcase
evidence:: decision
resolved_slug:: boxes-per-route
resolved_target:: Brightwater_business@boxes-per-route

## NN Change: c-10
op:: update_element_text
target:: Brightwater_business@boxes-per-route
to:: A van fits about 380 boxes; past that a route needs a second run.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_business@boxes-per-route&#body

## NN Change: c-11
op:: update_matrix_cell
target:: Brightwater_business@Metrics-Organizational goals Matrix&spoilage-rate&loss-below-6
to:: Max
author:: showcase
evidence:: decision
resolved_target:: Brightwater_business@metrics-organizational-goals-matrix&spoilage-rate&loss-below-6

## NN Change: c-12
op:: update_matrix_cell
target:: Brightwater_business@Metrics-Organizational goals Matrix&spoilage-rate&1100-households-on-three-routes
to:: Low
author:: showcase
evidence:: decision
resolved_target:: Brightwater_business@metrics-organizational-goals-matrix&spoilage-rate&1100-households-on-three-routes

## NN Change: c-13
op:: update_matrix_cell
target:: Brightwater_business@Metrics-Organizational goals Matrix&boxes-per-route&loss-below-6
to:: Neutral
author:: showcase
evidence:: decision
resolved_target:: Brightwater_business@metrics-organizational-goals-matrix&boxes-per-route&loss-below-6

## NN Change: c-14
op:: update_matrix_cell
target:: Brightwater_business@Metrics-Organizational goals Matrix&boxes-per-route&1100-households-on-three-routes
to:: Max
author:: showcase
evidence:: decision
resolved_target:: Brightwater_business@metrics-organizational-goals-matrix&boxes-per-route&1100-households-on-three-routes
