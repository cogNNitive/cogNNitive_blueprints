---
spec_version: V_0-4-0
level: 3
parent_spec:
  name: changes
  url: https://raw.githubusercontent.com/cogNNitive/cogNNitive-web/main/iNNfo/specs/bluepriNNts/changes/spec_NN.md
blueprint_version: V_0-17-0
status: applied
proposal_sha: 6e6b65f03263e77d82ed1dca11c81c3a415c2d82fc737ad1081e87fd7aa9f112
title: Add the projects model
author: showcase
atomic: true
workspace_id: brightwater-cooperative
applied_at: 2026-12-06T19:34:15.197Z
batch: brightwater-cooperative_showcase_20261206T193414Z_changes
models:
  Brightwater_projects:
    result_version: V_0-4-3
---

# NN index

* [[Change]]

# NN Change

## NN Change: c-01
op:: add_model
target:: Brightwater_projects
name:: Brightwater Cooperative Berry Precooling Project
blueprint_name:: projects
blueprint_url:: specs/bluepriNNts/projects/spec_NN.md
author:: showcase
evidence:: decision

## NN Change: c-02
op:: update_concept_text
target:: Brightwater_projects@Project
to:: The Berry Precooling Project extends the field-side precooling rotation to the cooperative's berry growers. It buys and fits out a second refrigerated trailer, agrees a harvest order with the berry farms, and proves that berries reach the cold room within one hour of picking before the next summer season.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_projects@concept:project

## NN Change: c-03
op:: add_element
target:: Brightwater_projects@Phases
to:: {"phase_status":"completed","start_date":"2026-07-01","end_date":"2026-08-15","tags":"[phase, planning, funding]"}
concept:: Phases
name:: Plan and Grant
slug:: plan-and-grant
author:: showcase
evidence:: decision
resolved_slug:: plan-and-grant
resolved_target:: Brightwater_projects@plan-and-grant

## NN Change: c-04
op:: update_element_text
target:: Brightwater_projects@plan-and-grant
to:: Agree the scope with the berry growers and secure the rural-development grant for half of the trailer.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_projects@plan-and-grant&#body

## NN Change: c-05
op:: add_element
target:: Brightwater_projects@plan-and-grant/Milestone
to:: {"health":"nominal","target_date":"2026-08-15","milestone_status":"achieved","tags":"[milestone, funding]"}
concept:: Milestone
name:: Grant Approved
slug:: grant-approved
author:: showcase
evidence:: decision
resolved_slug:: grant-approved
resolved_target:: Brightwater_projects@grant-approved

## NN Change: c-06
op:: add_element
target:: Brightwater_projects@Phases
to:: {"phase_status":"in_progress","start_date":"2026-08-16","end_date":"2026-10-15","tags":"[phase, equipment, cold-chain]"}
concept:: Phases
name:: Trailer Purchase and Fit-Out
slug:: trailer-purchase-and-fit-out
author:: showcase
evidence:: decision
resolved_slug:: trailer-purchase-and-fit-out
resolved_target:: Brightwater_projects@trailer-purchase-and-fit-out

## NN Change: c-07
op:: update_element_text
target:: Brightwater_projects@trailer-purchase-and-fit-out
to:: Buy a second-hand refrigerated trailer, fit shelving for berry trays and a temperature logger.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_projects@trailer-purchase-and-fit-out&#body

## NN Change: c-08
op:: add_element
target:: Brightwater_projects@trailer-purchase-and-fit-out/Milestone
to:: {"health":"warning","target_date":"2026-10-15","milestone_status":"in_progress","tags":"[milestone, equipment]"}
concept:: Milestone
name:: Trailer Ready for Service
slug:: trailer-ready-for-service
author:: showcase
evidence:: decision
resolved_slug:: trailer-ready-for-service
resolved_target:: Brightwater_projects@trailer-ready-for-service

## NN Change: c-09
op:: add_element
target:: Brightwater_projects@Phases
to:: {"phase_status":"not_started","start_date":"2027-05-01","end_date":"2027-07-31","tags":"[phase, pilot, harvest]"}
concept:: Phases
name:: Rotation Trial
slug:: rotation-trial
author:: showcase
evidence:: decision
resolved_slug:: rotation-trial
resolved_target:: Brightwater_projects@rotation-trial

## NN Change: c-10
op:: update_element_text
target:: Brightwater_projects@rotation-trial
to:: Run the trailer on every berry harvest morning and measure loss at intake and at delivery.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_projects@rotation-trial&#body

## NN Change: c-11
op:: add_element
target:: Brightwater_projects@rotation-trial/Milestone
to:: {"health":"nominal","target_date":"2027-07-31","milestone_status":"planned","tags":"[milestone, outcome]"}
concept:: Milestone
name:: Berry Loss Below Target
slug:: berry-loss-below-target
author:: showcase
evidence:: decision
resolved_slug:: berry-loss-below-target
resolved_target:: Brightwater_projects@berry-loss-below-target

## NN Change: c-12
op:: add_element
target:: Brightwater_projects@Deliverable
to:: {"tags":"[deliverable, funding]"}
concept:: Deliverable
name:: Grant Application
slug:: grant-application
author:: showcase
evidence:: decision
resolved_slug:: grant-application
resolved_target:: Brightwater_projects@grant-application

## NN Change: c-13
op:: update_element_text
target:: Brightwater_projects@grant-application
to:: The rural-development grant application with the trailer quote and the loss figures from the first pilot.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_projects@grant-application&#body

## NN Change: c-14
op:: add_element
target:: Brightwater_projects@Deliverable
to:: {"tags":"[deliverable, equipment, cold-chain]"}
concept:: Deliverable
name:: Fitted Berry Trailer
slug:: fitted-berry-trailer
author:: showcase
evidence:: decision
resolved_slug:: fitted-berry-trailer
resolved_target:: Brightwater_projects@fitted-berry-trailer

## NN Change: c-15
op:: update_element_text
target:: Brightwater_projects@fitted-berry-trailer
to:: A refrigerated trailer with berry-tray shelving and a temperature logger that uploads after each run.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_projects@fitted-berry-trailer&#body

## NN Change: c-16
op:: add_element
target:: Brightwater_projects@Deliverable
to:: {"tags":"[deliverable, schedule]"}
concept:: Deliverable
name:: Berry Harvest Order
slug:: berry-harvest-order
author:: showcase
evidence:: decision
resolved_slug:: berry-harvest-order
resolved_target:: Brightwater_projects@berry-harvest-order

## NN Change: c-17
op:: update_element_text
target:: Brightwater_projects@berry-harvest-order
to:: The order in which the berry farms harvest on trailer mornings, agreed the evening before.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_projects@berry-harvest-order&#body

## NN Change: c-18
op:: add_element
target:: Brightwater_projects@Task
to:: {"health":"nominal","status":"done","priority":"high","duration":"10d","start_date":"2026-07-05","due_date":"2026-07-15","milestone":"@grant-approved","deliverable":"@grant-application","tags":"[task, funding]"}
concept:: Task
name:: Write the Grant Application
slug:: write-the-grant-application
author:: showcase
evidence:: decision
resolved_slug:: write-the-grant-application
resolved_target:: Brightwater_projects@write-the-grant-application

## NN Change: c-19
op:: update_element_text
target:: Brightwater_projects@write-the-grant-application
to:: Assemble the quote, the pilot's loss figures and the member vote into the grant form.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_projects@write-the-grant-application&#body

## NN Change: c-20
op:: add_element
target:: Brightwater_projects@Task
to:: {"health":"warning","status":"in_progress","priority":"critical","depends_on":"@write-the-grant-application","duration":"30d","start_date":"2026-08-20","due_date":"2026-09-30","milestone":"@trailer-ready-for-service","deliverable":"@fitted-berry-trailer","tags":"[task, equipment]"}
concept:: Task
name:: Buy and Fit the Trailer
slug:: buy-and-fit-the-trailer
author:: showcase
evidence:: decision
resolved_slug:: buy-and-fit-the-trailer
resolved_target:: Brightwater_projects@buy-and-fit-the-trailer

## NN Change: c-21
op:: update_element_text
target:: Brightwater_projects@buy-and-fit-the-trailer
to:: The first trailer offered failed the refrigeration test; a second one is being inspected.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_projects@buy-and-fit-the-trailer&#body

## NN Change: c-22
op:: add_element
target:: Brightwater_projects@Task
to:: {"health":"nominal","status":"backlog","priority":"high","depends_on":"@buy-and-fit-the-trailer","duration":"5d","start_date":"2027-04-01","due_date":"2027-04-06","milestone":"@berry-loss-below-target","deliverable":"@berry-harvest-order","tags":"[task, schedule]"}
concept:: Task
name:: Agree the Harvest Order
slug:: agree-the-harvest-order
author:: showcase
evidence:: decision
resolved_slug:: agree-the-harvest-order
resolved_target:: Brightwater_projects@agree-the-harvest-order

## NN Change: c-23
op:: update_element_text
target:: Brightwater_projects@agree-the-harvest-order
to:: Meet the four berry growers and fix the morning order for the trial.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_projects@agree-the-harvest-order&#body

## NN Change: c-24
op:: add_element
target:: Brightwater_projects@Task
to:: {"health":"nominal","status":"backlog","priority":"critical","depends_on":"@agree-the-harvest-order","duration":"90d","start_date":"2027-05-01","due_date":"2027-07-31","milestone":"@berry-loss-below-target","deliverable":"@fitted-berry-trailer","tags":"[task, pilot]"}
concept:: Task
name:: Run the Rotation Trial
slug:: run-the-rotation-trial
author:: showcase
evidence:: decision
resolved_slug:: run-the-rotation-trial
resolved_target:: Brightwater_projects@run-the-rotation-trial

## NN Change: c-25
op:: update_element_text
target:: Brightwater_projects@run-the-rotation-trial
to:: Run the trailer on every berry harvest morning and log loss at intake and at delivery.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_projects@run-the-rotation-trial&#body

## NN Change: c-26
op:: add_element
target:: Brightwater_projects@Risk
to:: {"health":"warning","impact":"high","probability":"medium","mitigation":"Keep the first trailer as a backup on berry mornings and agree a fallback intake slot with the packhouse.","tags":"[risk, equipment]"}
concept:: Risk
name:: Trailer Breakdown on a Harvest Morning
slug:: trailer-breakdown-on-a-harvest-morning
author:: showcase
evidence:: decision
resolved_slug:: trailer-breakdown-on-a-harvest-morning
resolved_target:: Brightwater_projects@trailer-breakdown-on-a-harvest-morning

## NN Change: c-27
op:: add_element
target:: Brightwater_projects@Risk
to:: {"health":"nominal","impact":"medium","probability":"low","mitigation":"The improvement fund advances the grant share and is repaid when the grant arrives.","tags":"[risk, funding]"}
concept:: Risk
name:: Grant Paid Late
slug:: grant-paid-late
author:: showcase
evidence:: decision
resolved_slug:: grant-paid-late
resolved_target:: Brightwater_projects@grant-paid-late

## NN Change: c-28
op:: add_element
target:: Brightwater_projects@Project roles
to:: {"scope":"internal","tags":"[project-role, leadership]"}
concept:: Project roles
name:: Project Owner
slug:: project-owner
author:: showcase
evidence:: decision
resolved_slug:: project-owner
resolved_target:: Brightwater_projects@project-owner

## NN Change: c-29
op:: update_element_text
target:: Brightwater_projects@project-owner
to:: Owns the scope, the budget and the trial results. Held by the Operations Lead.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_projects@project-owner&#body

## NN Change: c-30
op:: add_element
target:: Brightwater_projects@Project roles
to:: {"scope":"internal","tags":"[project-role, logistics]"}
concept:: Project roles
name:: Logistics Lead
slug:: logistics-lead
author:: showcase
evidence:: decision
resolved_slug:: logistics-lead
resolved_target:: Brightwater_projects@logistics-lead

## NN Change: c-31
op:: update_element_text
target:: Brightwater_projects@logistics-lead
to:: Schedules the trailer runs and the fallback intake slot. Held by the Logistics Coordinator.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_projects@logistics-lead&#body

## NN Change: c-32
op:: add_element
target:: Brightwater_projects@Project roles
to:: {"scope":"internal","tags":"[project-role, member]"}
concept:: Project roles
name:: Grower Representative
slug:: grower-representative
author:: showcase
evidence:: decision
resolved_slug:: grower-representative
resolved_target:: Brightwater_projects@grower-representative

## NN Change: c-33
op:: update_element_text
target:: Brightwater_projects@grower-representative
to:: Speaks for the berry growers and agrees the harvest order.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_projects@grower-representative&#body

## NN Change: c-34
op:: update_matrix_cell
target:: Brightwater_projects@task-roles matrix&write-the-grant-application&project-owner
to:: Responsible
author:: showcase
evidence:: decision
resolved_target:: Brightwater_projects@task-roles-matrix&write-the-grant-application&project-owner

## NN Change: c-35
op:: update_matrix_cell
target:: Brightwater_projects@task-roles matrix&write-the-grant-application&logistics-lead
to:: Consulted
author:: showcase
evidence:: decision
resolved_target:: Brightwater_projects@task-roles-matrix&write-the-grant-application&logistics-lead

## NN Change: c-36
op:: update_matrix_cell
target:: Brightwater_projects@task-roles matrix&write-the-grant-application&grower-representative
to:: Informed
author:: showcase
evidence:: decision
resolved_target:: Brightwater_projects@task-roles-matrix&write-the-grant-application&grower-representative

## NN Change: c-37
op:: update_matrix_cell
target:: Brightwater_projects@task-roles matrix&buy-and-fit-the-trailer&project-owner
to:: Accountable
author:: showcase
evidence:: decision
resolved_target:: Brightwater_projects@task-roles-matrix&buy-and-fit-the-trailer&project-owner

## NN Change: c-38
op:: update_matrix_cell
target:: Brightwater_projects@task-roles matrix&buy-and-fit-the-trailer&logistics-lead
to:: Responsible
author:: showcase
evidence:: decision
resolved_target:: Brightwater_projects@task-roles-matrix&buy-and-fit-the-trailer&logistics-lead

## NN Change: c-39
op:: update_matrix_cell
target:: Brightwater_projects@task-roles matrix&buy-and-fit-the-trailer&grower-representative
to:: Informed
author:: showcase
evidence:: decision
resolved_target:: Brightwater_projects@task-roles-matrix&buy-and-fit-the-trailer&grower-representative

## NN Change: c-40
op:: update_matrix_cell
target:: Brightwater_projects@task-roles matrix&agree-the-harvest-order&project-owner
to:: Accountable
author:: showcase
evidence:: decision
resolved_target:: Brightwater_projects@task-roles-matrix&agree-the-harvest-order&project-owner

## NN Change: c-41
op:: update_matrix_cell
target:: Brightwater_projects@task-roles matrix&agree-the-harvest-order&logistics-lead
to:: Consulted
author:: showcase
evidence:: decision
resolved_target:: Brightwater_projects@task-roles-matrix&agree-the-harvest-order&logistics-lead

## NN Change: c-42
op:: update_matrix_cell
target:: Brightwater_projects@task-roles matrix&agree-the-harvest-order&grower-representative
to:: Responsible
author:: showcase
evidence:: decision
resolved_target:: Brightwater_projects@task-roles-matrix&agree-the-harvest-order&grower-representative

## NN Change: c-43
op:: update_matrix_cell
target:: Brightwater_projects@task-roles matrix&run-the-rotation-trial&project-owner
to:: Accountable
author:: showcase
evidence:: decision
resolved_target:: Brightwater_projects@task-roles-matrix&run-the-rotation-trial&project-owner

## NN Change: c-44
op:: update_matrix_cell
target:: Brightwater_projects@task-roles matrix&run-the-rotation-trial&logistics-lead
to:: Responsible
author:: showcase
evidence:: decision
resolved_target:: Brightwater_projects@task-roles-matrix&run-the-rotation-trial&logistics-lead

## NN Change: c-45
op:: update_matrix_cell
target:: Brightwater_projects@task-roles matrix&run-the-rotation-trial&grower-representative
to:: Consulted
author:: showcase
evidence:: decision
resolved_target:: Brightwater_projects@task-roles-matrix&run-the-rotation-trial&grower-representative

## NN Change: c-46
op:: update_matrix_cell
target:: Brightwater_projects@task-deliverables matrix&write-the-grant-application&grant-application
to:: Creates
author:: showcase
evidence:: decision
resolved_target:: Brightwater_projects@task-deliverables-matrix&write-the-grant-application&grant-application

## NN Change: c-47
op:: update_matrix_cell
target:: Brightwater_projects@task-deliverables matrix&buy-and-fit-the-trailer&fitted-berry-trailer
to:: Creates
author:: showcase
evidence:: decision
resolved_target:: Brightwater_projects@task-deliverables-matrix&buy-and-fit-the-trailer&fitted-berry-trailer

## NN Change: c-48
op:: update_matrix_cell
target:: Brightwater_projects@task-deliverables matrix&agree-the-harvest-order&berry-harvest-order
to:: Creates
author:: showcase
evidence:: decision
resolved_target:: Brightwater_projects@task-deliverables-matrix&agree-the-harvest-order&berry-harvest-order

## NN Change: c-49
op:: update_matrix_cell
target:: Brightwater_projects@task-deliverables matrix&run-the-rotation-trial&fitted-berry-trailer
to:: Validates
author:: showcase
evidence:: decision
resolved_target:: Brightwater_projects@task-deliverables-matrix&run-the-rotation-trial&fitted-berry-trailer

## NN Change: c-50
op:: update_matrix_cell
target:: Brightwater_projects@task-deliverables matrix&run-the-rotation-trial&berry-harvest-order
to:: Validates
author:: showcase
evidence:: decision
resolved_target:: Brightwater_projects@task-deliverables-matrix&run-the-rotation-trial&berry-harvest-order

## NN Change: c-51
op:: update_matrix_cell
target:: Brightwater_projects@risks-milestones matrix&trailer-breakdown-on-a-harvest-morning&berry-loss-below-target
to:: Impacts
author:: showcase
evidence:: decision
resolved_target:: Brightwater_projects@risks-milestones-matrix&trailer-breakdown-on-a-harvest-morning&berry-loss-below-target

## NN Change: c-52
op:: update_matrix_cell
target:: Brightwater_projects@risks-milestones matrix&grant-paid-late&grant-approved
to:: Impacts
author:: showcase
evidence:: decision
resolved_target:: Brightwater_projects@risks-milestones-matrix&grant-paid-late&grant-approved

## NN Change: c-53
op:: update_matrix_cell
target:: Brightwater_projects@risks-milestones matrix&grant-paid-late&trailer-ready-for-service
to:: MitigatedIn
author:: showcase
evidence:: decision
resolved_target:: Brightwater_projects@risks-milestones-matrix&grant-paid-late&trailer-ready-for-service
