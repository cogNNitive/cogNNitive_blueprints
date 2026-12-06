---
spec_version: "V_0-6-0"
spec_url: "https://raw.githubusercontent.com/cogNNitive/cogNNitive-web/main/iNNfo/specs/iNNfo_V_0-6-0_NN.md"
knowledge_slug: "brightwater-projects"
level: 3
parent_spec:
  name: "projects"
  url: "specs/bluepriNNts/projects/spec_NN.md"
knowledge_version: "V_0-4-3"
blueprint_version: "V_0-4-3"
title: "Brightwater Cooperative Berry Precooling Project"
---

# NN Project
The Berry Precooling Project extends the field-side precooling rotation to the cooperative's berry growers. It buys and fits out a second refrigerated trailer, agrees a harvest order with the berry farms, and proves that berries reach the cold room within one hour of picking before the next summer season.

# NN Phases

## NN Phases: Plan and Grant
slug:: plan-and-grant
phase_status:: completed
start_date:: 2026-07-01
end_date:: 2026-08-15
tags:: [phase, planning, funding]
Agree the scope with the berry growers and secure the rural-development grant for half of the trailer.

### NN Milestone: Grant Approved
slug:: grant-approved
health:: nominal
target_date:: 2026-08-15
milestone_status:: achieved
tags:: [milestone, funding]

## NN Phases: Trailer Purchase and Fit-Out
slug:: trailer-purchase-and-fit-out
phase_status:: in_progress
start_date:: 2026-08-16
end_date:: 2026-10-15
tags:: [phase, equipment, cold-chain]
Buy a second-hand refrigerated trailer, fit shelving for berry trays and a temperature logger.

### NN Milestone: Trailer Ready for Service
slug:: trailer-ready-for-service
health:: warning
target_date:: 2026-10-15
milestone_status:: in_progress
tags:: [milestone, equipment]

## NN Phases: Rotation Trial
slug:: rotation-trial
phase_status:: not_started
start_date:: 2027-05-01
end_date:: 2027-07-31
tags:: [phase, pilot, harvest]
Run the trailer on every berry harvest morning and measure loss at intake and at delivery.

### NN Milestone: Berry Loss Below Target
slug:: berry-loss-below-target
health:: nominal
target_date:: 2027-07-31
milestone_status:: planned
tags:: [milestone, outcome]

# NN Deliverable

## NN Deliverable: Grant Application
slug:: grant-application
tags:: [deliverable, funding]
The rural-development grant application with the trailer quote and the loss figures from the first pilot.

## NN Deliverable: Fitted Berry Trailer
slug:: fitted-berry-trailer
tags:: [deliverable, equipment, cold-chain]
A refrigerated trailer with berry-tray shelving and a temperature logger that uploads after each run.

## NN Deliverable: Berry Harvest Order
slug:: berry-harvest-order
tags:: [deliverable, schedule]
The order in which the berry farms harvest on trailer mornings, agreed the evening before.

# NN Task

## NN Task: Write the Grant Application
slug:: write-the-grant-application
health:: nominal
status:: done
priority:: high
duration:: 10d
start_date:: 2026-07-05
due_date:: 2026-07-15
milestone:: @grant-approved
deliverable:: @grant-application
tags:: [task, funding]
Assemble the quote, the pilot's loss figures and the member vote into the grant form.

## NN Task: Buy and Fit the Trailer
slug:: buy-and-fit-the-trailer
health:: warning
status:: in_progress
priority:: critical
depends_on:: @write-the-grant-application
duration:: 30d
start_date:: 2026-08-20
due_date:: 2026-09-30
milestone:: @trailer-ready-for-service
deliverable:: @fitted-berry-trailer
tags:: [task, equipment]
The first trailer offered failed the refrigeration test; a second one is being inspected.

## NN Task: Agree the Harvest Order
slug:: agree-the-harvest-order
health:: nominal
status:: backlog
priority:: high
depends_on:: @buy-and-fit-the-trailer
duration:: 5d
start_date:: 2027-04-01
due_date:: 2027-04-06
milestone:: @berry-loss-below-target
deliverable:: @berry-harvest-order
tags:: [task, schedule]
Meet the four berry growers and fix the morning order for the trial.

## NN Task: Run the Rotation Trial
slug:: run-the-rotation-trial
health:: nominal
status:: backlog
priority:: critical
depends_on:: @agree-the-harvest-order
duration:: 90d
start_date:: 2027-05-01
due_date:: 2027-07-31
milestone:: @berry-loss-below-target
deliverable:: @fitted-berry-trailer
tags:: [task, pilot]
Run the trailer on every berry harvest morning and log loss at intake and at delivery.

# NN Risk

## NN Risk: Trailer Breakdown on a Harvest Morning
slug:: trailer-breakdown-on-a-harvest-morning
health:: warning
impact:: high
probability:: medium
mitigation:: Keep the first trailer as a backup on berry mornings and agree a fallback intake slot with the packhouse.
tags:: [risk, equipment]

## NN Risk: Grant Paid Late
slug:: grant-paid-late
health:: nominal
impact:: medium
probability:: low
mitigation:: The improvement fund advances the grant share and is repaid when the grant arrives.
tags:: [risk, funding]

# NN Project roles

## NN Project roles: Project Owner
slug:: project-owner
scope:: internal
tags:: [project-role, leadership]
Owns the scope, the budget and the trial results. Held by the Operations Lead.

## NN Project roles: Logistics Lead
slug:: logistics-lead
scope:: internal
tags:: [project-role, logistics]
Schedules the trailer runs and the fallback intake slot. Held by the Logistics Coordinator.

## NN Project roles: Grower Representative
slug:: grower-representative
scope:: internal
tags:: [project-role, member]
Speaks for the berry growers and agrees the harvest order.

# NN matrices: task-roles matrix
| Task \ Project roles | project-owner | logistics-lead | grower-representative |
| :--- | :---: | :---: | :---: |
| write-the-grant-application | Responsible | Consulted | Informed |
| buy-and-fit-the-trailer | Accountable | Responsible | Informed |
| agree-the-harvest-order | Accountable | Consulted | Responsible |
| run-the-rotation-trial | Accountable | Responsible | Consulted |

# NN matrices: task-deliverables matrix
| Task \ Deliverable | grant-application | fitted-berry-trailer | berry-harvest-order |
| :--- | :---: | :---: | :---: |
| write-the-grant-application | Creates | - | - |
| buy-and-fit-the-trailer | - | Creates | - |
| agree-the-harvest-order | - | - | Creates |
| run-the-rotation-trial | - | Validates | Validates |

# NN matrices: risks-milestones matrix
| Risk \ Milestone | berry-loss-below-target | grant-approved | trailer-ready-for-service |
| :--- | :---: | :---: | :---: |
| trailer-breakdown-on-a-harvest-morning | Impacts | - | - |
| grant-paid-late | - | Impacts | MitigatedIn |
