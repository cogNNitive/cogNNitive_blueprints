---
spec_version: V_0-4-0
level: 3
parent_spec:
  name: changes
  url: https://raw.githubusercontent.com/cogNNitive/cogNNitive-web/main/iNNfo/specs/bluepriNNts/changes/spec_NN.md
blueprint_version: V_0-17-0
status: applied
proposal_sha: 37e5f77d76b7e15e64e9b72b139b36522b85598cea25d641089dd96e31f6fb12
title: Add the analysis model
author: showcase
atomic: true
workspace_id: brightwater-cooperative
applied_at: 2026-12-06T19:34:17.818Z
batch: brightwater-cooperative_showcase_20261206T193416Z_changes
models:
  Brightwater_analysis:
    result_version: V_0-4-2
---

# NN index

* [[Change]]

# NN Change

## NN Change: c-01
op:: add_model
target:: Brightwater_analysis
name:: Brightwater Cooperative Precooling Analysis
blueprint_name:: analysis
blueprint_url:: specs/bluepriNNts/analysis/spec_NN.md
author:: showcase
evidence:: decision

## NN Change: c-02
op:: update_concept_text
target:: Brightwater_analysis@Analysis
to:: Assessment of whether field-side precooling should become a permanent cooperative service for every perishable crop, not only the leafy-green farms of the first pilot.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_analysis@concept:analysis

## NN Change: c-03
op:: add_element
target:: Brightwater_analysis@Assumptions
to:: {"tags":"[cold-chain, perishables, \"*\", \">\", \"!\"]"}
concept:: Assumptions
name:: Cooling Within One Hour Doubles Shelf Life
slug:: cooling-within-one-hour-doubles-shelf-life
author:: showcase
evidence:: decision
resolved_slug:: cooling-within-one-hour-doubles-shelf-life
resolved_target:: Brightwater_analysis@cooling-within-one-hour-doubles-shelf-life

## NN Change: c-04
op:: update_element_text
target:: Brightwater_analysis@cooling-within-one-hour-doubles-shelf-life
to:: Leafy greens and berries cooled within one hour of harvest keep at least two more days in the member's fridge.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_analysis@cooling-within-one-hour-doubles-shelf-life&#body

## NN Change: c-05
op:: add_element
target:: Brightwater_analysis@Assumptions
to:: {"tags":"[coordination, members, \"*\", \"!\"]"}
concept:: Assumptions
name:: Farms Can Agree a Harvest Order
slug:: farms-can-agree-a-harvest-order
author:: showcase
evidence:: decision
resolved_slug:: farms-can-agree-a-harvest-order
resolved_target:: Brightwater_analysis@farms-can-agree-a-harvest-order

## NN Change: c-06
op:: update_element_text
target:: Brightwater_analysis@farms-can-agree-a-harvest-order
to:: The farms a trailer serves can agree each evening on the order they harvest the next morning.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_analysis@farms-can-agree-a-harvest-order&#body

## NN Change: c-07
op:: add_element
target:: Brightwater_analysis@Risks
to:: {"tags":"[equipment, cold-chain, \"*\", \">\", \"!\"]"}
concept:: Risks
name:: Trailer Breakdown
slug:: trailer-breakdown
author:: showcase
evidence:: decision
resolved_slug:: trailer-breakdown
resolved_target:: Brightwater_analysis@trailer-breakdown

## NN Change: c-08
op:: update_element_text
target:: Brightwater_analysis@trailer-breakdown
to:: A trailer that fails on a harvest morning leaves the produce of several farms uncooled for the whole day.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_analysis@trailer-breakdown&#body

## NN Change: c-09
op:: add_element
target:: Brightwater_analysis@Risks
to:: {"tags":"[finance, energy, \"*\"]"}
concept:: Risks
name:: Energy Cost Outgrows the Savings
slug:: energy-cost-outgrows-the-savings
author:: showcase
evidence:: decision
resolved_slug:: energy-cost-outgrows-the-savings
resolved_target:: Brightwater_analysis@energy-cost-outgrows-the-savings

## NN Change: c-10
op:: update_element_text
target:: Brightwater_analysis@energy-cost-outgrows-the-savings
to:: Running two trailers every morning could cost more in energy than the loss it prevents.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_analysis@energy-cost-outgrows-the-savings&#body

## NN Change: c-11
op:: add_element
target:: Brightwater_analysis@Keys
to:: {"tags":"[equipment, maintenance, \"*\", \">\", \"!\"]"}
concept:: Keys
name:: Reliable Cold Equipment
slug:: reliable-cold-equipment
author:: showcase
evidence:: decision
resolved_slug:: reliable-cold-equipment
resolved_target:: Brightwater_analysis@reliable-cold-equipment

## NN Change: c-12
op:: update_element_text
target:: Brightwater_analysis@reliable-cold-equipment
to:: Every trailer and cold room is serviced before the season and has a logged backup plan.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_analysis@reliable-cold-equipment&#body

## NN Change: c-13
op:: add_element
target:: Brightwater_analysis@Keys
to:: {"tags":"[governance, members, \"*\", \"!\"]"}
concept:: Keys
name:: Member Agreement
slug:: member-agreement
author:: showcase
evidence:: decision
resolved_slug:: member-agreement
resolved_target:: Brightwater_analysis@member-agreement

## NN Change: c-14
op:: update_element_text
target:: Brightwater_analysis@member-agreement
to:: The growers who share a trailer agree the rotation and the cost split at the assembly.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_analysis@member-agreement&#body

## NN Change: c-15
op:: add_element
target:: Brightwater_analysis@Suggestions
to:: {"tags":"[telemetry, cold-chain, \"+\"]"}
concept:: Suggestions
name:: Log Temperatures Automatically
slug:: log-temperatures-automatically
author:: showcase
evidence:: decision
resolved_slug:: log-temperatures-automatically
resolved_target:: Brightwater_analysis@log-temperatures-automatically

## NN Change: c-16
op:: update_element_text
target:: Brightwater_analysis@log-temperatures-automatically
to:: Fit every trailer with a temperature logger that uploads after each run, so loss can be traced to a specific morning.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_analysis@log-temperatures-automatically&#body

## NN Change: c-17
op:: add_element
target:: Brightwater_analysis@Coherence
to:: {"tags":"[finance, governance, \">\"]"}
concept:: Coherence
name:: Fund Covers the Running Cost
slug:: fund-covers-the-running-cost
author:: showcase
evidence:: decision
resolved_slug:: fund-covers-the-running-cost
resolved_target:: Brightwater_analysis@fund-covers-the-running-cost

## NN Change: c-18
op:: update_element_text
target:: Brightwater_analysis@fund-covers-the-running-cost
to:: Check that the improvement fund covers the trailers' energy and maintenance without raising the box price.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_analysis@fund-covers-the-running-cost&#body

## NN Change: c-19
op:: add_element
target:: Brightwater_analysis@Experiments
to:: {"tags":"[pilot, cold-chain, \"*\", \">\", \"!\"]"}
concept:: Experiments
name:: Leafy-Green Trailer Pilot
slug:: leafy-green-trailer-pilot
author:: showcase
evidence:: decision
resolved_slug:: leafy-green-trailer-pilot
resolved_target:: Brightwater_analysis@leafy-green-trailer-pilot

## NN Change: c-20
op:: update_element_text
target:: Brightwater_analysis@leafy-green-trailer-pilot
to:: One trailer on the three largest leafy-green farms for a season, with loss measured at intake and at delivery.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_analysis@leafy-green-trailer-pilot&#body

## NN Change: c-21
op:: update_matrix_cell
target:: Brightwater_analysis@Assumptions-Risks Matrix&cooling-within-one-hour-doubles-shelf-life&trailer-breakdown
to:: High
author:: showcase
evidence:: decision
resolved_target:: Brightwater_analysis@assumptions-risks-matrix&cooling-within-one-hour-doubles-shelf-life&trailer-breakdown

## NN Change: c-22
op:: update_matrix_cell
target:: Brightwater_analysis@Assumptions-Risks Matrix&cooling-within-one-hour-doubles-shelf-life&energy-cost-outgrows-the-savings
to:: Slightly High
author:: showcase
evidence:: decision
resolved_target:: Brightwater_analysis@assumptions-risks-matrix&cooling-within-one-hour-doubles-shelf-life&energy-cost-outgrows-the-savings

## NN Change: c-23
op:: update_matrix_cell
target:: Brightwater_analysis@Assumptions-Risks Matrix&farms-can-agree-a-harvest-order&trailer-breakdown
to:: Very High
author:: showcase
evidence:: decision
resolved_target:: Brightwater_analysis@assumptions-risks-matrix&farms-can-agree-a-harvest-order&trailer-breakdown

## NN Change: c-24
op:: update_matrix_cell
target:: Brightwater_analysis@Assumptions-Risks Matrix&farms-can-agree-a-harvest-order&energy-cost-outgrows-the-savings
to:: Low
author:: showcase
evidence:: decision
resolved_target:: Brightwater_analysis@assumptions-risks-matrix&farms-can-agree-a-harvest-order&energy-cost-outgrows-the-savings

## NN Change: c-25
op:: update_matrix_cell
target:: Brightwater_analysis@Experiments-Assumptions Matrix&leafy-green-trailer-pilot&cooling-within-one-hour-doubles-shelf-life
to:: Max
author:: showcase
evidence:: decision
resolved_target:: Brightwater_analysis@experiments-assumptions-matrix&leafy-green-trailer-pilot&cooling-within-one-hour-doubles-shelf-life

## NN Change: c-26
op:: update_matrix_cell
target:: Brightwater_analysis@Experiments-Assumptions Matrix&leafy-green-trailer-pilot&farms-can-agree-a-harvest-order
to:: Very High
author:: showcase
evidence:: decision
resolved_target:: Brightwater_analysis@experiments-assumptions-matrix&leafy-green-trailer-pilot&farms-can-agree-a-harvest-order
