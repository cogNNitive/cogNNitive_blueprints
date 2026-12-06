---
spec_version: "V_0-6-0"
spec_url: "https://raw.githubusercontent.com/cogNNitive/cogNNitive-web/main/iNNfo/specs/iNNfo_V_0-6-0_NN.md"
knowledge_slug: "brightwater-organization"
level: 3
parent_spec:
  name: "organization"
  url: "specs/bluepriNNts/organization/spec_NN.md"
knowledge_version: "V_0-4-2"
blueprint_version: "V_0-4-2"
title: "Brightwater Cooperative Organization Model"
---

# NN Organization
Brightwater Cooperative is a fictional cooperative of twelve small organic farms. The members own a shared packhouse with two cold rooms and a delivery fleet of three refrigerated vans, and sell a weekly produce box to about 900 households. A small paid staff runs the packhouse and the deliveries; the members govern through an elected board and a yearly assembly.

# NN Roles

## NN Roles: Operations Lead
slug:: operations-lead
complexity:: 85
scope:: internal
tags:: [leadership, packhouse, cold-chain]
Runs the packhouse and the cold rooms, sets the weekly packing schedule and chairs the innovation review.

## NN Roles: Logistics Coordinator
slug:: logistics-coordinator
complexity:: 75
scope:: internal
tags:: [logistics, delivery, routes]
Plans the delivery routes, runs the fleet and keeps the pickup points supplied.

## NN Roles: Treasurer
slug:: treasurer
complexity:: 70
scope:: internal
tags:: [governance, finance, board]
Elected by the members; signs off spending from the improvement fund and reports the accounts to the assembly.

## NN Roles: Member Grower
slug:: member-grower
complexity:: 60
scope:: internal
tags:: [member, grower, supply]
Grows produce on a member farm, delivers it to the packhouse at intake and votes at the assembly.

## NN Roles: Box Subscriber
slug:: box-subscriber
scope:: external
tags:: [customer, household, subscription]
A household that receives the weekly produce box and can change its contents before the packing cut-off.

# NN Functions

## NN Functions: Packhouse and Cold Chain
slug:: packhouse-and-cold-chain
complexity:: 85
tags:: [core-function, packhouse, cold-chain]
Intake, grading, cooling, packing and storage of member produce.

## NN Functions: Delivery and Pickup Points
slug:: delivery-and-pickup-points
complexity:: 70
tags:: [core-function, logistics, fleet]
Route planning, van loading, home delivery and the supply of the pickup points.

## NN Functions: Member Governance and Finance
slug:: member-governance-and-finance
complexity:: 65
tags:: [support-function, governance, finance]
The board, the yearly assembly, the improvement fund and the cooperative's accounts.

## NN Functions: Growing and Harvest Planning
slug:: growing-and-harvest-planning
complexity:: 60
tags:: [core-function, supply, planning]
The crop plan the member farms agree each season, and the harvest order that feeds the packing schedule.

# NN Position

## NN Position: Operations Lead
slug:: operations-lead-position
complexity:: 85
tags:: [staff, leadership]
Full-time staff seat that leads the packhouse.

## NN Position: Logistics Coordinator
slug:: logistics-coordinator-position
complexity:: 75
tags:: [staff, logistics]
Full-time staff seat that leads deliveries.

## NN Position: Board Treasurer
slug:: board-treasurer
complexity:: 65
tags:: [board, elected]
Elected board seat with a two-year term.

## NN Position: Member Farm Representative
slug:: member-farm-representative
complexity:: 55
tags:: [member, elected]
One seat per member farm at the assembly; it votes on the crop plan and on initiatives over 10,000 EUR.

# NN Person

## NN Person: Alma Reyes
slug:: alma-reyes
position_ref:: @operations-lead-position
compensation:: Staff salary on the cooperative pay scale.
contributions:: Set up the shared cold rooms and leads the precooling trailer pilot.
tags:: [staff, operations]
Alma Reyes has run the packhouse since the cooperative bought it.

## NN Person: Tomas Lind
slug:: tomas-lind
position_ref:: @logistics-coordinator-position
compensation:: Staff salary on the cooperative pay scale.
contributions:: Redesigned the delivery routes around the pickup points and leads the ordering page pilot.
tags:: [staff, logistics]
Tomas Lind plans every delivery route and runs the three vans.

## NN Person: Nadia Okafor
slug:: nadia-okafor
position_ref:: @board-treasurer
compensation:: Unpaid board seat; she is paid for her produce as a member grower.
contributions:: Introduced the improvement fund (2% of box revenue).
tags:: [member, board, finance]
Nadia Okafor grows root vegetables and has kept the cooperative's books for three years.

## NN Person: Jonah Whitfield
slug:: jonah-whitfield
position_ref:: @member-farm-representative
compensation:: Paid for his produce as a member grower.
contributions:: Raised the shelf-life problem of leafy greens at the spring assembly.
tags:: [member, grower]
Jonah Whitfield grows leafy greens and berries, the most perishable produce the packhouse handles.

# NN Skills

## NN Skills: Cold-Chain Handling
slug:: cold-chain-handling
complexity:: 75
tags:: [applied, packhouse, food-safety]
Keeping produce at the right temperature from harvest to the member's door, and logging every excursion.

## NN Skills: Route Planning
slug:: route-planning
complexity:: 65
tags:: [applied, logistics]
Building delivery routes that respect van capacity, delivery windows and pickup point hours.

## NN Skills: Cooperative Bookkeeping
slug:: cooperative-bookkeeping
complexity:: 60
tags:: [applied, finance, governance]
Keeping member accounts, the improvement fund and the yearly report the assembly approves.

## NN Skills: Organic Crop Planning
slug:: organic-crop-planning
complexity:: 70
tags:: [applied, growing]
Planning rotations and harvest dates so the weekly box stays varied across the season.

# NN matrices: positions-roles matrix
| Position \ Roles | operations-lead | logistics-coordinator | treasurer | member-grower |
| :--- | :---: | :---: | :---: | :---: |
| operations-lead-position | Assumes | - | - | - |
| logistics-coordinator-position | - | Assumes | - | - |
| board-treasurer | - | - | Assumes | Assumes |
| member-farm-representative | - | - | - | Assumes |

# NN matrices: persons-positions matrix
| Person \ Position | operations-lead-position | logistics-coordinator-position | board-treasurer | member-farm-representative |
| :--- | :---: | :---: | :---: | :---: |
| alma-reyes | Occupies | - | - | - |
| tomas-lind | - | Occupies | - | - |
| nadia-okafor | - | - | Occupies | - |
| jonah-whitfield | - | - | - | Occupies |

# NN matrices: Functions-Positions Matrix
| Functions \ Position | operations-lead-position | logistics-coordinator-position | board-treasurer | member-farm-representative |
| :--- | :---: | :---: | :---: | :---: |
| packhouse-and-cold-chain | Assumes | - | - | - |
| delivery-and-pickup-points | - | Assumes | - | - |
| member-governance-and-finance | - | - | Assumes | Assumes |
| growing-and-harvest-planning | Assumes | - | - | Assumes |
