---
spec_version: V_0-4-0
level: 3
parent_spec:
  name: changes
  url: https://raw.githubusercontent.com/cogNNitive/cogNNitive-web/main/iNNfo/specs/bluepriNNts/changes/spec_NN.md
blueprint_version: V_0-17-0
status: applied
proposal_sha: 6cc8a3e77ea4ecd0aef77ba27ae3930418e6b9c329b7820db73910f7cf50280f
title: Add the innovation model
author: showcase
atomic: true
workspace_id: brightwater-cooperative
applied_at: 2026-12-06T19:34:06.690Z
batch: brightwater-cooperative_showcase_20261206T193405Z_changes
models:
  Brightwater_innovation:
    result_version: V_0-4-1
---

# NN index

* [[Change]]

# NN Change

## NN Change: c-01
op:: add_model
target:: Brightwater_innovation
name:: Brightwater Cooperative Innovation Portfolio Model
blueprint_name:: innovation
blueprint_url:: specs/bluepriNNts/innovation/spec_NN.md
author:: showcase
evidence:: decision

## NN Change: c-02
op:: add_element
target:: Brightwater_innovation@Program
to:: {"programName":"Shared Packhouse Innovation Program","programObjectives":"Cut post-harvest losses at the shared packhouse by a third, shorten the time from field to member box, and keep every improvement affordable for the smallest member farm.","programScope":"Cold-chain handling, packhouse scheduling, delivery routing and the member ordering channel.","programIndicators":"Post-harvest loss (% of intake weight), field-to-box time (hours), cold-room temperature excursions per week, and member order errors per 1,000 boxes.","programGovernance":"Monthly innovation review chaired by the Operations Lead, with budget sign-off by the Treasurer and a member vote for any initiative over 10,000 EUR.","programFunding":"40,000 EUR yearly from the cooperative's improvement fund (2% of member box revenue), plus a regional rural-development grant for cold-chain equipment.","programStages":"Idea Intake → Feasibility Check → Pilot on One Route → Member Vote → Rollout.","programReporting":"Quarterly portfolio report presented at the member assembly and published in the members' newsletter.","programDefaultOpportunityStatuses":"Identified, Under Review, Feasibility Studied, Prioritized, Archived","programDefaultInitiativeTypes":"Cold Chain, Packhouse Process, Logistics, Member Channel","tags":"[program, packhouse, cooperative, innovation]"}
concept:: Program
name:: Shared Packhouse Innovation Program
slug:: shared-packhouse-innovation-program
author:: showcase
evidence:: decision
resolved_slug:: shared-packhouse-innovation-program
resolved_target:: Brightwater_innovation@shared-packhouse-innovation-program

## NN Change: c-03
op:: update_element_text
target:: Brightwater_innovation@shared-packhouse-innovation-program
to:: The single program that governs every improvement to the packhouse, the cold chain and the delivery of member boxes at Brightwater Cooperative, a fictional cooperative of small organic farms that share one packhouse and one delivery fleet.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_innovation@shared-packhouse-innovation-program&#body

## NN Change: c-04
op:: add_element
target:: Brightwater_innovation@Person
to:: {"personId":"PER-001","personName":"Alma Reyes","personDescription":"Operations Lead who runs the shared packhouse, the cold rooms and the weekly packing schedule.","personRole":"Operations Lead","tags":"[staff, operations, packhouse]"}
concept:: Person
name:: Alma Reyes
slug:: alma-reyes
author:: showcase
evidence:: decision
resolved_slug:: alma-reyes
resolved_target:: Brightwater_innovation@alma-reyes

## NN Change: c-05
op:: update_element_text
target:: Brightwater_innovation@alma-reyes
to:: Chairs the monthly innovation review and owns the cold-chain initiatives.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_innovation@alma-reyes&#body

## NN Change: c-06
op:: add_element
target:: Brightwater_innovation@Person
to:: {"personId":"PER-002","personName":"Tomas Lind","personDescription":"Logistics Coordinator responsible for the delivery fleet, the route plan and the pickup points.","personRole":"Logistics Coordinator","tags":"[staff, logistics, delivery]"}
concept:: Person
name:: Tomas Lind
slug:: tomas-lind
author:: showcase
evidence:: decision
resolved_slug:: tomas-lind
resolved_target:: Brightwater_innovation@tomas-lind

## NN Change: c-07
op:: update_element_text
target:: Brightwater_innovation@tomas-lind
to:: Plans delivery routes and runs the route pilots.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_innovation@tomas-lind&#body

## NN Change: c-08
op:: add_element
target:: Brightwater_innovation@Person
to:: {"personId":"PER-003","personName":"Nadia Okafor","personDescription":"Elected Treasurer and member farmer who signs off the improvement fund and reports spending to the assembly.","personRole":"Treasurer","tags":"[member, governance, finance]"}
concept:: Person
name:: Nadia Okafor
slug:: nadia-okafor
author:: showcase
evidence:: decision
resolved_slug:: nadia-okafor
resolved_target:: Brightwater_innovation@nadia-okafor

## NN Change: c-09
op:: update_element_text
target:: Brightwater_innovation@nadia-okafor
to:: Approves budgets and checks that each initiative stays affordable for the smallest member farm.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_innovation@nadia-okafor&#body

## NN Change: c-10
op:: add_element
target:: Brightwater_innovation@Person
to:: {"personId":"PER-004","personName":"Jonah Whitfield","personDescription":"Member farmer who grows leafy greens and berries, the most perishable produce the packhouse handles.","personRole":"Member Farmer","tags":"[member, grower, field-feedback]"}
concept:: Person
name:: Jonah Whitfield
slug:: jonah-whitfield
author:: showcase
evidence:: decision
resolved_slug:: jonah-whitfield
resolved_target:: Brightwater_innovation@jonah-whitfield

## NN Change: c-11
op:: update_element_text
target:: Brightwater_innovation@jonah-whitfield
to:: Brings field-side feedback on harvest timing and produce condition at intake.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_innovation@jonah-whitfield&#body

## NN Change: c-12
op:: add_element
target:: Brightwater_innovation@Opportunity
to:: {"opportunityId":"OPP-001","opportunityName":"Shorter Time from Field to Cold Room","opportunityDescription":"Bring leafy greens and berries into the cold room within one hour of harvest instead of waiting for the afternoon intake slot.","opportunityProblem":"Produce harvested in the morning waits in the field or on the farm truck until the single afternoon intake, and leafy greens lose shelf life in that wait.","opportunitySource":"Packhouse intake log and member feedback at the spring assembly","opportunityStakeholders":"Member farmers, packhouse crew, delivery crew","opportunityProposerId":"@jonah-whitfield","opportunityPriority":"high","opportunityStatus":"prioritized","opportunityDateIdentified":"2026-04-02","opportunityLastUpdated":"2026-05-14","tags":"[opportunity, cold-chain, perishables]"}
concept:: Opportunity
name:: Shorter Time from Field to Cold Room
slug:: shorter-time-from-field-to-cold-room
author:: showcase
evidence:: decision
resolved_slug:: shorter-time-from-field-to-cold-room
resolved_target:: Brightwater_innovation@shorter-time-from-field-to-cold-room

## NN Change: c-13
op:: update_element_text
target:: Brightwater_innovation@shorter-time-from-field-to-cold-room
to:: Leafy greens and berries lose most of their shelf life in the hours between harvest and cooling.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_innovation@shorter-time-from-field-to-cold-room&#body

## NN Change: c-14
op:: add_element
target:: Brightwater_innovation@Opportunity
to:: {"opportunityId":"OPP-002","opportunityName":"Fewer Errors in Member Orders","opportunityDescription":"Replace the shared spreadsheet that members use to change their weekly box with a simple ordering page that locks at the packing cut-off.","opportunityProblem":"Members edit the spreadsheet after the packing list is printed, so boxes go out with the wrong contents and the crew repacks them by hand.","opportunitySource":"Complaint log and packing-crew overtime records","opportunityStakeholders":"Members, packing crew, Logistics Coordinator","opportunityProposerId":"@tomas-lind","opportunityPriority":"medium","opportunityStatus":"under_review","opportunityDateIdentified":"2026-05-20","opportunityLastUpdated":"2026-06-03","tags":"[opportunity, member-channel, ordering]"}
concept:: Opportunity
name:: Fewer Errors in Member Orders
slug:: fewer-errors-in-member-orders
author:: showcase
evidence:: decision
resolved_slug:: fewer-errors-in-member-orders
resolved_target:: Brightwater_innovation@fewer-errors-in-member-orders

## NN Change: c-15
op:: update_element_text
target:: Brightwater_innovation@fewer-errors-in-member-orders
to:: Late changes to the weekly box cause repacking and wrong deliveries.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_innovation@fewer-errors-in-member-orders&#body

## NN Change: c-16
op:: add_element
target:: Brightwater_innovation@Initiative
to:: {"initiativeId":"INI-001","initiativeName":"Field-Side Precooling Trailer","initiativeType":"Cold Chain","initiativePhase":"Implementation","initiativeManagerId":"@alma-reyes","initiativeOpportunityId":"@shorter-time-from-field-to-cold-room","initiativeUser":"Member farmers growing leafy greens and berries","initiativeProblem":"Harvested produce waits up to six hours before it reaches the cold room.","initiativeSolution":"A shared refrigerated trailer that rotates between the three largest leafy-green farms on harvest mornings.","initiativeValueProposition":"Produce starts cooling within one hour of harvest without each farm buying its own cold room.","initiativeSolutionHypothesis":"Cooling within one hour of harvest adds at least two days of shelf life to leafy greens.","initiativeGoals":"Cut post-harvest loss of leafy greens from 12% to 6% of intake weight.","initiativeObjective":"Run the trailer on every harvest morning for one season and measure loss at intake and at delivery.","initiativeResults":"Six weeks into the pilot, measured loss for leafy greens dropped to 7% on the farms the trailer serves.","initiativeLearnings":"The rotation only works when the farms agree on harvest order the evening before.","initiativeDecision":"Persevere","initiativeDecisionJustification":"Loss fell close to target, and the participating farms asked to keep the trailer.","initiativeNextSteps":"Extend the rotation to berry growers and put the harvest-order agreement in the weekly schedule.","initiativeBudget":"18,000 EUR","initiativeResources":"Second-hand refrigerated trailer, packhouse tractor, one crew member on harvest mornings.","initiativeRisks":"A breakdown on a harvest morning leaves produce uncooled for the whole day.","initiativeDateRegistered":"2026-05-15","initiativeStartDate":"2026-06-01","initiativeEndDate":"2026-10-31","initiativeLastUpdated":"2026-07-15","initiativeNotes":"Grant application for a second trailer submitted on 2026-07-10.","tags":"[initiative, cold-chain, pilot]"}
concept:: Initiative
name:: Field-Side Precooling Trailer
slug:: field-side-precooling-trailer
author:: showcase
evidence:: decision
resolved_slug:: field-side-precooling-trailer
resolved_target:: Brightwater_innovation@field-side-precooling-trailer

## NN Change: c-17
op:: add_element
target:: Brightwater_innovation@Initiative
to:: {"initiativeId":"INI-002","initiativeName":"Packing Cut-Off on the Ordering Page","initiativeType":"Member Channel","initiativePhase":"Planning","initiativeManagerId":"@tomas-lind","initiativeOpportunityId":"@fewer-errors-in-member-orders","initiativeUser":"Members who change their weekly box","initiativeProblem":"Box changes made after the packing list is printed are lost or packed by hand.","initiativeSolution":"A members' ordering page that closes changes at the packing cut-off and prints the packing list from the same data.","initiativeValueProposition":"The packing list is always the last version members saw, so no box is repacked.","initiativeSolutionHypothesis":"Locking changes at the cut-off removes most repacking without upsetting members.","initiativeGoals":"Bring order errors below 5 per 1,000 boxes.","initiativeObjective":"Pilot the ordering page with the members of one delivery route for eight weeks.","initiativeResults":"Not started; the route and the pilot members are chosen.","initiativeLearnings":"Members asked to see the cut-off time on the page before agreeing to the pilot.","initiativeDecision":"Persevere","initiativeDecisionJustification":"The repacking cost justifies a pilot, and the members of the chosen route agreed to it.","initiativeNextSteps":"Set up the page for the pilot route and announce the cut-off time in the newsletter.","initiativeBudget":"4,500 EUR","initiativeResources":"Logistics Coordinator, a volunteer member who builds web pages, the existing member list.","initiativeRisks":"Members who do not use the page keep sending changes by phone.","initiativeDateRegistered":"2026-06-05","initiativeStartDate":"2026-09-01","initiativeEndDate":"2026-10-31","initiativeLastUpdated":"2026-07-15","initiativeNotes":"Waiting for the member vote at the September assembly.","tags":"[initiative, member-channel, planning]"}
concept:: Initiative
name:: Packing Cut-Off on the Ordering Page
slug:: packing-cut-off-on-the-ordering-page
author:: showcase
evidence:: decision
resolved_slug:: packing-cut-off-on-the-ordering-page
resolved_target:: Brightwater_innovation@packing-cut-off-on-the-ordering-page

## NN Change: c-18
op:: update_matrix_cell
target:: Brightwater_innovation@program-initiatives matrix&shared-packhouse-innovation-program&field-side-precooling-trailer
to:: Govern
author:: showcase
evidence:: decision
resolved_target:: Brightwater_innovation@program-initiatives-matrix&shared-packhouse-innovation-program&field-side-precooling-trailer

## NN Change: c-19
op:: update_matrix_cell
target:: Brightwater_innovation@program-initiatives matrix&shared-packhouse-innovation-program&packing-cut-off-on-the-ordering-page
to:: Govern
author:: showcase
evidence:: decision
resolved_target:: Brightwater_innovation@program-initiatives-matrix&shared-packhouse-innovation-program&packing-cut-off-on-the-ordering-page

## NN Change: c-20
op:: update_matrix_cell
target:: Brightwater_innovation@opportunity-initiative matrix&shorter-time-from-field-to-cold-room&field-side-precooling-trailer
to:: Address
author:: showcase
evidence:: decision
resolved_target:: Brightwater_innovation@opportunity-initiative-matrix&shorter-time-from-field-to-cold-room&field-side-precooling-trailer

## NN Change: c-21
op:: update_matrix_cell
target:: Brightwater_innovation@opportunity-initiative matrix&fewer-errors-in-member-orders&packing-cut-off-on-the-ordering-page
to:: Address
author:: showcase
evidence:: decision
resolved_target:: Brightwater_innovation@opportunity-initiative-matrix&fewer-errors-in-member-orders&packing-cut-off-on-the-ordering-page

## NN Change: c-22
op:: update_matrix_cell
target:: Brightwater_innovation@person-initiative matrix&alma-reyes&field-side-precooling-trailer
to:: Manages
author:: showcase
evidence:: decision
resolved_target:: Brightwater_innovation@person-initiative-matrix&alma-reyes&field-side-precooling-trailer

## NN Change: c-23
op:: update_matrix_cell
target:: Brightwater_innovation@person-initiative matrix&alma-reyes&packing-cut-off-on-the-ordering-page
to:: Participates
author:: showcase
evidence:: decision
resolved_target:: Brightwater_innovation@person-initiative-matrix&alma-reyes&packing-cut-off-on-the-ordering-page

## NN Change: c-24
op:: update_matrix_cell
target:: Brightwater_innovation@person-initiative matrix&tomas-lind&field-side-precooling-trailer
to:: Participates
author:: showcase
evidence:: decision
resolved_target:: Brightwater_innovation@person-initiative-matrix&tomas-lind&field-side-precooling-trailer

## NN Change: c-25
op:: update_matrix_cell
target:: Brightwater_innovation@person-initiative matrix&tomas-lind&packing-cut-off-on-the-ordering-page
to:: Manages
author:: showcase
evidence:: decision
resolved_target:: Brightwater_innovation@person-initiative-matrix&tomas-lind&packing-cut-off-on-the-ordering-page

## NN Change: c-26
op:: update_matrix_cell
target:: Brightwater_innovation@person-initiative matrix&nadia-okafor&field-side-precooling-trailer
to:: Sponsors
author:: showcase
evidence:: decision
resolved_target:: Brightwater_innovation@person-initiative-matrix&nadia-okafor&field-side-precooling-trailer

## NN Change: c-27
op:: update_matrix_cell
target:: Brightwater_innovation@person-initiative matrix&nadia-okafor&packing-cut-off-on-the-ordering-page
to:: Sponsors
author:: showcase
evidence:: decision
resolved_target:: Brightwater_innovation@person-initiative-matrix&nadia-okafor&packing-cut-off-on-the-ordering-page

## NN Change: c-28
op:: update_matrix_cell
target:: Brightwater_innovation@person-initiative matrix&jonah-whitfield&field-side-precooling-trailer
to:: Participates
author:: showcase
evidence:: decision
resolved_target:: Brightwater_innovation@person-initiative-matrix&jonah-whitfield&field-side-precooling-trailer

## NN Change: c-29
op:: update_matrix_cell
target:: Brightwater_innovation@person-opportunity matrix&alma-reyes&shorter-time-from-field-to-cold-room
to:: Champions
author:: showcase
evidence:: decision
resolved_target:: Brightwater_innovation@person-opportunity-matrix&alma-reyes&shorter-time-from-field-to-cold-room

## NN Change: c-30
op:: update_matrix_cell
target:: Brightwater_innovation@person-opportunity matrix&alma-reyes&fewer-errors-in-member-orders
to:: Evaluates
author:: showcase
evidence:: decision
resolved_target:: Brightwater_innovation@person-opportunity-matrix&alma-reyes&fewer-errors-in-member-orders

## NN Change: c-31
op:: update_matrix_cell
target:: Brightwater_innovation@person-opportunity matrix&tomas-lind&shorter-time-from-field-to-cold-room
to:: Evaluates
author:: showcase
evidence:: decision
resolved_target:: Brightwater_innovation@person-opportunity-matrix&tomas-lind&shorter-time-from-field-to-cold-room

## NN Change: c-32
op:: update_matrix_cell
target:: Brightwater_innovation@person-opportunity matrix&tomas-lind&fewer-errors-in-member-orders
to:: Proposes
author:: showcase
evidence:: decision
resolved_target:: Brightwater_innovation@person-opportunity-matrix&tomas-lind&fewer-errors-in-member-orders

## NN Change: c-33
op:: update_matrix_cell
target:: Brightwater_innovation@person-opportunity matrix&nadia-okafor&shorter-time-from-field-to-cold-room
to:: Evaluates
author:: showcase
evidence:: decision
resolved_target:: Brightwater_innovation@person-opportunity-matrix&nadia-okafor&shorter-time-from-field-to-cold-room

## NN Change: c-34
op:: update_matrix_cell
target:: Brightwater_innovation@person-opportunity matrix&nadia-okafor&fewer-errors-in-member-orders
to:: Evaluates
author:: showcase
evidence:: decision
resolved_target:: Brightwater_innovation@person-opportunity-matrix&nadia-okafor&fewer-errors-in-member-orders

## NN Change: c-35
op:: update_matrix_cell
target:: Brightwater_innovation@person-opportunity matrix&jonah-whitfield&shorter-time-from-field-to-cold-room
to:: Proposes
author:: showcase
evidence:: decision
resolved_target:: Brightwater_innovation@person-opportunity-matrix&jonah-whitfield&shorter-time-from-field-to-cold-room
