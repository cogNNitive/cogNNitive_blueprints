---
spec_version: V_0-4-0
level: 3
parent_spec:
  name: changes
  url: https://raw.githubusercontent.com/cogNNitive/cogNNitive-web/main/iNNfo/specs/bluepriNNts/changes/spec_NN.md
blueprint_version: V_0-17-0
status: applied
proposal_sha: b35d2d2c0ef67536f9453cd9b5b831689245dad95131fab28c3d1cb842eb6c0e
title: Add the organization model
author: showcase
atomic: true
workspace_id: brightwater-cooperative
applied_at: 2026-12-06T19:34:09.690Z
batch: brightwater-cooperative_showcase_20261206T193408Z_changes
models:
  Brightwater_organization:
    result_version: V_0-4-2
---

# NN index

* [[Change]]

# NN Change

## NN Change: c-01
op:: add_model
target:: Brightwater_organization
name:: Brightwater Cooperative Organization Model
blueprint_name:: organization
blueprint_url:: specs/bluepriNNts/organization/spec_NN.md
author:: showcase
evidence:: decision

## NN Change: c-02
op:: update_concept_text
target:: Brightwater_organization@Organization
to:: Brightwater Cooperative is a fictional cooperative of twelve small organic farms. The members own a shared packhouse with two cold rooms and a delivery fleet of three refrigerated vans, and sell a weekly produce box to about 900 households. A small paid staff runs the packhouse and the deliveries; the members govern through an elected board and a yearly assembly.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_organization@concept:organization

## NN Change: c-03
op:: add_element
target:: Brightwater_organization@Roles
to:: {"complexity":"85","scope":"internal","tags":"[leadership, packhouse, cold-chain]"}
concept:: Roles
name:: Operations Lead
slug:: operations-lead
author:: showcase
evidence:: decision
resolved_slug:: operations-lead
resolved_target:: Brightwater_organization@operations-lead

## NN Change: c-04
op:: update_element_text
target:: Brightwater_organization@operations-lead
to:: Runs the packhouse and the cold rooms, sets the weekly packing schedule and chairs the innovation review.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_organization@operations-lead&#body

## NN Change: c-05
op:: add_element
target:: Brightwater_organization@Roles
to:: {"complexity":"75","scope":"internal","tags":"[logistics, delivery, routes]"}
concept:: Roles
name:: Logistics Coordinator
slug:: logistics-coordinator
author:: showcase
evidence:: decision
resolved_slug:: logistics-coordinator
resolved_target:: Brightwater_organization@logistics-coordinator

## NN Change: c-06
op:: update_element_text
target:: Brightwater_organization@logistics-coordinator
to:: Plans the delivery routes, runs the fleet and keeps the pickup points supplied.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_organization@logistics-coordinator&#body

## NN Change: c-07
op:: add_element
target:: Brightwater_organization@Roles
to:: {"complexity":"70","scope":"internal","tags":"[governance, finance, board]"}
concept:: Roles
name:: Treasurer
slug:: treasurer
author:: showcase
evidence:: decision
resolved_slug:: treasurer
resolved_target:: Brightwater_organization@treasurer

## NN Change: c-08
op:: update_element_text
target:: Brightwater_organization@treasurer
to:: Elected by the members; signs off spending from the improvement fund and reports the accounts to the assembly.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_organization@treasurer&#body

## NN Change: c-09
op:: add_element
target:: Brightwater_organization@Roles
to:: {"complexity":"60","scope":"internal","tags":"[member, grower, supply]"}
concept:: Roles
name:: Member Grower
slug:: member-grower
author:: showcase
evidence:: decision
resolved_slug:: member-grower
resolved_target:: Brightwater_organization@member-grower

## NN Change: c-10
op:: update_element_text
target:: Brightwater_organization@member-grower
to:: Grows produce on a member farm, delivers it to the packhouse at intake and votes at the assembly.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_organization@member-grower&#body

## NN Change: c-11
op:: add_element
target:: Brightwater_organization@Roles
to:: {"scope":"external","tags":"[customer, household, subscription]"}
concept:: Roles
name:: Box Subscriber
slug:: box-subscriber
author:: showcase
evidence:: decision
resolved_slug:: box-subscriber
resolved_target:: Brightwater_organization@box-subscriber

## NN Change: c-12
op:: update_element_text
target:: Brightwater_organization@box-subscriber
to:: A household that receives the weekly produce box and can change its contents before the packing cut-off.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_organization@box-subscriber&#body

## NN Change: c-13
op:: add_element
target:: Brightwater_organization@Functions
to:: {"complexity":"85","tags":"[core-function, packhouse, cold-chain]"}
concept:: Functions
name:: Packhouse and Cold Chain
slug:: packhouse-and-cold-chain
author:: showcase
evidence:: decision
resolved_slug:: packhouse-and-cold-chain
resolved_target:: Brightwater_organization@packhouse-and-cold-chain

## NN Change: c-14
op:: update_element_text
target:: Brightwater_organization@packhouse-and-cold-chain
to:: Intake, grading, cooling, packing and storage of member produce.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_organization@packhouse-and-cold-chain&#body

## NN Change: c-15
op:: add_element
target:: Brightwater_organization@Functions
to:: {"complexity":"70","tags":"[core-function, logistics, fleet]"}
concept:: Functions
name:: Delivery and Pickup Points
slug:: delivery-and-pickup-points
author:: showcase
evidence:: decision
resolved_slug:: delivery-and-pickup-points
resolved_target:: Brightwater_organization@delivery-and-pickup-points

## NN Change: c-16
op:: update_element_text
target:: Brightwater_organization@delivery-and-pickup-points
to:: Route planning, van loading, home delivery and the supply of the pickup points.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_organization@delivery-and-pickup-points&#body

## NN Change: c-17
op:: add_element
target:: Brightwater_organization@Functions
to:: {"complexity":"65","tags":"[support-function, governance, finance]"}
concept:: Functions
name:: Member Governance and Finance
slug:: member-governance-and-finance
author:: showcase
evidence:: decision
resolved_slug:: member-governance-and-finance
resolved_target:: Brightwater_organization@member-governance-and-finance

## NN Change: c-18
op:: update_element_text
target:: Brightwater_organization@member-governance-and-finance
to:: The board, the yearly assembly, the improvement fund and the cooperative's accounts.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_organization@member-governance-and-finance&#body

## NN Change: c-19
op:: add_element
target:: Brightwater_organization@Functions
to:: {"complexity":"60","tags":"[core-function, supply, planning]"}
concept:: Functions
name:: Growing and Harvest Planning
slug:: growing-and-harvest-planning
author:: showcase
evidence:: decision
resolved_slug:: growing-and-harvest-planning
resolved_target:: Brightwater_organization@growing-and-harvest-planning

## NN Change: c-20
op:: update_element_text
target:: Brightwater_organization@growing-and-harvest-planning
to:: The crop plan the member farms agree each season, and the harvest order that feeds the packing schedule.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_organization@growing-and-harvest-planning&#body

## NN Change: c-21
op:: add_element
target:: Brightwater_organization@Position
to:: {"complexity":"85","tags":"[staff, leadership]"}
concept:: Position
name:: Operations Lead
slug:: operations-lead-position
author:: showcase
evidence:: decision
resolved_slug:: operations-lead-position
resolved_target:: Brightwater_organization@operations-lead-position

## NN Change: c-22
op:: update_element_text
target:: Brightwater_organization@operations-lead-position
to:: Full-time staff seat that leads the packhouse.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_organization@operations-lead-position&#body

## NN Change: c-23
op:: add_element
target:: Brightwater_organization@Position
to:: {"complexity":"75","tags":"[staff, logistics]"}
concept:: Position
name:: Logistics Coordinator
slug:: logistics-coordinator-position
author:: showcase
evidence:: decision
resolved_slug:: logistics-coordinator-position
resolved_target:: Brightwater_organization@logistics-coordinator-position

## NN Change: c-24
op:: update_element_text
target:: Brightwater_organization@logistics-coordinator-position
to:: Full-time staff seat that leads deliveries.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_organization@logistics-coordinator-position&#body

## NN Change: c-25
op:: add_element
target:: Brightwater_organization@Position
to:: {"complexity":"65","tags":"[board, elected]"}
concept:: Position
name:: Board Treasurer
slug:: board-treasurer
author:: showcase
evidence:: decision
resolved_slug:: board-treasurer
resolved_target:: Brightwater_organization@board-treasurer

## NN Change: c-26
op:: update_element_text
target:: Brightwater_organization@board-treasurer
to:: Elected board seat with a two-year term.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_organization@board-treasurer&#body

## NN Change: c-27
op:: add_element
target:: Brightwater_organization@Position
to:: {"complexity":"55","tags":"[member, elected]"}
concept:: Position
name:: Member Farm Representative
slug:: member-farm-representative
author:: showcase
evidence:: decision
resolved_slug:: member-farm-representative
resolved_target:: Brightwater_organization@member-farm-representative

## NN Change: c-28
op:: update_element_text
target:: Brightwater_organization@member-farm-representative
to:: One seat per member farm at the assembly; it votes on the crop plan and on initiatives over 10,000 EUR.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_organization@member-farm-representative&#body

## NN Change: c-29
op:: add_element
target:: Brightwater_organization@Person
to:: {"position_ref":"@operations-lead-position","compensation":"Staff salary on the cooperative pay scale.","contributions":"Set up the shared cold rooms and leads the precooling trailer pilot.","tags":"[staff, operations]"}
concept:: Person
name:: Alma Reyes
slug:: alma-reyes
author:: showcase
evidence:: decision
resolved_slug:: alma-reyes
resolved_target:: Brightwater_organization@alma-reyes

## NN Change: c-30
op:: update_element_text
target:: Brightwater_organization@alma-reyes
to:: Alma Reyes has run the packhouse since the cooperative bought it.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_organization@alma-reyes&#body

## NN Change: c-31
op:: add_element
target:: Brightwater_organization@Person
to:: {"position_ref":"@logistics-coordinator-position","compensation":"Staff salary on the cooperative pay scale.","contributions":"Redesigned the delivery routes around the pickup points and leads the ordering page pilot.","tags":"[staff, logistics]"}
concept:: Person
name:: Tomas Lind
slug:: tomas-lind
author:: showcase
evidence:: decision
resolved_slug:: tomas-lind
resolved_target:: Brightwater_organization@tomas-lind

## NN Change: c-32
op:: update_element_text
target:: Brightwater_organization@tomas-lind
to:: Tomas Lind plans every delivery route and runs the three vans.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_organization@tomas-lind&#body

## NN Change: c-33
op:: add_element
target:: Brightwater_organization@Person
to:: {"position_ref":"@board-treasurer","compensation":"Unpaid board seat; she is paid for her produce as a member grower.","contributions":"Introduced the improvement fund (2% of box revenue).","tags":"[member, board, finance]"}
concept:: Person
name:: Nadia Okafor
slug:: nadia-okafor
author:: showcase
evidence:: decision
resolved_slug:: nadia-okafor
resolved_target:: Brightwater_organization@nadia-okafor

## NN Change: c-34
op:: update_element_text
target:: Brightwater_organization@nadia-okafor
to:: Nadia Okafor grows root vegetables and has kept the cooperative's books for three years.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_organization@nadia-okafor&#body

## NN Change: c-35
op:: add_element
target:: Brightwater_organization@Person
to:: {"position_ref":"@member-farm-representative","compensation":"Paid for his produce as a member grower.","contributions":"Raised the shelf-life problem of leafy greens at the spring assembly.","tags":"[member, grower]"}
concept:: Person
name:: Jonah Whitfield
slug:: jonah-whitfield
author:: showcase
evidence:: decision
resolved_slug:: jonah-whitfield
resolved_target:: Brightwater_organization@jonah-whitfield

## NN Change: c-36
op:: update_element_text
target:: Brightwater_organization@jonah-whitfield
to:: Jonah Whitfield grows leafy greens and berries, the most perishable produce the packhouse handles.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_organization@jonah-whitfield&#body

## NN Change: c-37
op:: add_element
target:: Brightwater_organization@Skills
to:: {"complexity":"75","tags":"[applied, packhouse, food-safety]"}
concept:: Skills
name:: Cold-Chain Handling
slug:: cold-chain-handling
author:: showcase
evidence:: decision
resolved_slug:: cold-chain-handling
resolved_target:: Brightwater_organization@cold-chain-handling

## NN Change: c-38
op:: update_element_text
target:: Brightwater_organization@cold-chain-handling
to:: Keeping produce at the right temperature from harvest to the member's door, and logging every excursion.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_organization@cold-chain-handling&#body

## NN Change: c-39
op:: add_element
target:: Brightwater_organization@Skills
to:: {"complexity":"65","tags":"[applied, logistics]"}
concept:: Skills
name:: Route Planning
slug:: route-planning
author:: showcase
evidence:: decision
resolved_slug:: route-planning
resolved_target:: Brightwater_organization@route-planning

## NN Change: c-40
op:: update_element_text
target:: Brightwater_organization@route-planning
to:: Building delivery routes that respect van capacity, delivery windows and pickup point hours.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_organization@route-planning&#body

## NN Change: c-41
op:: add_element
target:: Brightwater_organization@Skills
to:: {"complexity":"60","tags":"[applied, finance, governance]"}
concept:: Skills
name:: Cooperative Bookkeeping
slug:: cooperative-bookkeeping
author:: showcase
evidence:: decision
resolved_slug:: cooperative-bookkeeping
resolved_target:: Brightwater_organization@cooperative-bookkeeping

## NN Change: c-42
op:: update_element_text
target:: Brightwater_organization@cooperative-bookkeeping
to:: Keeping member accounts, the improvement fund and the yearly report the assembly approves.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_organization@cooperative-bookkeeping&#body

## NN Change: c-43
op:: add_element
target:: Brightwater_organization@Skills
to:: {"complexity":"70","tags":"[applied, growing]"}
concept:: Skills
name:: Organic Crop Planning
slug:: organic-crop-planning
author:: showcase
evidence:: decision
resolved_slug:: organic-crop-planning
resolved_target:: Brightwater_organization@organic-crop-planning

## NN Change: c-44
op:: update_element_text
target:: Brightwater_organization@organic-crop-planning
to:: Planning rotations and harvest dates so the weekly box stays varied across the season.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_organization@organic-crop-planning&#body

## NN Change: c-45
op:: update_matrix_cell
target:: Brightwater_organization@positions-roles matrix&operations-lead-position&operations-lead
to:: Assumes
author:: showcase
evidence:: decision
resolved_target:: Brightwater_organization@positions-roles-matrix&operations-lead-position&operations-lead

## NN Change: c-46
op:: update_matrix_cell
target:: Brightwater_organization@positions-roles matrix&logistics-coordinator-position&logistics-coordinator
to:: Assumes
author:: showcase
evidence:: decision
resolved_target:: Brightwater_organization@positions-roles-matrix&logistics-coordinator-position&logistics-coordinator

## NN Change: c-47
op:: update_matrix_cell
target:: Brightwater_organization@positions-roles matrix&board-treasurer&treasurer
to:: Assumes
author:: showcase
evidence:: decision
resolved_target:: Brightwater_organization@positions-roles-matrix&board-treasurer&treasurer

## NN Change: c-48
op:: update_matrix_cell
target:: Brightwater_organization@positions-roles matrix&board-treasurer&member-grower
to:: Assumes
author:: showcase
evidence:: decision
resolved_target:: Brightwater_organization@positions-roles-matrix&board-treasurer&member-grower

## NN Change: c-49
op:: update_matrix_cell
target:: Brightwater_organization@positions-roles matrix&member-farm-representative&member-grower
to:: Assumes
author:: showcase
evidence:: decision
resolved_target:: Brightwater_organization@positions-roles-matrix&member-farm-representative&member-grower

## NN Change: c-50
op:: update_matrix_cell
target:: Brightwater_organization@persons-positions matrix&alma-reyes&operations-lead-position
to:: Occupies
author:: showcase
evidence:: decision
resolved_target:: Brightwater_organization@persons-positions-matrix&alma-reyes&operations-lead-position

## NN Change: c-51
op:: update_matrix_cell
target:: Brightwater_organization@persons-positions matrix&tomas-lind&logistics-coordinator-position
to:: Occupies
author:: showcase
evidence:: decision
resolved_target:: Brightwater_organization@persons-positions-matrix&tomas-lind&logistics-coordinator-position

## NN Change: c-52
op:: update_matrix_cell
target:: Brightwater_organization@persons-positions matrix&nadia-okafor&board-treasurer
to:: Occupies
author:: showcase
evidence:: decision
resolved_target:: Brightwater_organization@persons-positions-matrix&nadia-okafor&board-treasurer

## NN Change: c-53
op:: update_matrix_cell
target:: Brightwater_organization@persons-positions matrix&jonah-whitfield&member-farm-representative
to:: Occupies
author:: showcase
evidence:: decision
resolved_target:: Brightwater_organization@persons-positions-matrix&jonah-whitfield&member-farm-representative

## NN Change: c-54
op:: update_matrix_cell
target:: Brightwater_organization@Functions-Positions Matrix&packhouse-and-cold-chain&operations-lead-position
to:: Assumes
author:: showcase
evidence:: decision
resolved_target:: Brightwater_organization@functions-positions-matrix&packhouse-and-cold-chain&operations-lead-position

## NN Change: c-55
op:: update_matrix_cell
target:: Brightwater_organization@Functions-Positions Matrix&delivery-and-pickup-points&logistics-coordinator-position
to:: Assumes
author:: showcase
evidence:: decision
resolved_target:: Brightwater_organization@functions-positions-matrix&delivery-and-pickup-points&logistics-coordinator-position

## NN Change: c-56
op:: update_matrix_cell
target:: Brightwater_organization@Functions-Positions Matrix&member-governance-and-finance&board-treasurer
to:: Assumes
author:: showcase
evidence:: decision
resolved_target:: Brightwater_organization@functions-positions-matrix&member-governance-and-finance&board-treasurer

## NN Change: c-57
op:: update_matrix_cell
target:: Brightwater_organization@Functions-Positions Matrix&member-governance-and-finance&member-farm-representative
to:: Assumes
author:: showcase
evidence:: decision
resolved_target:: Brightwater_organization@functions-positions-matrix&member-governance-and-finance&member-farm-representative

## NN Change: c-58
op:: update_matrix_cell
target:: Brightwater_organization@Functions-Positions Matrix&growing-and-harvest-planning&operations-lead-position
to:: Assumes
author:: showcase
evidence:: decision
resolved_target:: Brightwater_organization@functions-positions-matrix&growing-and-harvest-planning&operations-lead-position

## NN Change: c-59
op:: update_matrix_cell
target:: Brightwater_organization@Functions-Positions Matrix&growing-and-harvest-planning&member-farm-representative
to:: Assumes
author:: showcase
evidence:: decision
resolved_target:: Brightwater_organization@functions-positions-matrix&growing-and-harvest-planning&member-farm-representative
