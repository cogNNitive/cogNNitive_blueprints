---
spec_version: V_0-4-0
level: 3
parent_spec:
  name: changes
  url: https://raw.githubusercontent.com/cogNNitive/cogNNitive-web/main/iNNfo/specs/bluepriNNts/changes/spec_NN.md
blueprint_version: V_0-17-0
status: applied
proposal_sha: 7e9417cb99917d3814207b8b6795469ca0c8449bcb1d401effb0c33d68fe4def
title: Add the business-model model
author: showcase
atomic: true
workspace_id: brightwater-cooperative
applied_at: 2026-12-06T19:34:57.363Z
batch: brightwater-cooperative_showcase_20261206T193455Z_changes
models:
  Brightwater_business-model:
    result_version: V_0-4-3
---

# NN index

* [[Change]]

# NN Change

## NN Change: c-01
op:: add_model
target:: Brightwater_business-model
name:: Brightwater Cooperative Business Model
blueprint_name:: business-model
blueprint_url:: specs/bluepriNNts/business-model/spec_NN.md
author:: showcase
evidence:: decision

## NN Change: c-02
op:: update_concept_text
target:: Brightwater_business-model@Business summary
to:: Brightwater is a cooperative of twelve organic farms that pack together and deliver a weekly box to about 900 households. Members own the packhouse, two cold rooms and three refrigerated vans; 2% of box revenue goes into an improvement fund the assembly spends each year.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_business-model@concept:business-summary

## NN Change: c-03
op:: add_element
target:: Brightwater_business-model@Value propositions
to:: {}
concept:: Value propositions
name:: Picked This Week, Cold All the Way
slug:: picked-this-week-cold-all-the-way
author:: showcase
evidence:: decision
resolved_slug:: picked-this-week-cold-all-the-way
resolved_target:: Brightwater_business-model@picked-this-week-cold-all-the-way

## NN Change: c-04
op:: update_element_text
target:: Brightwater_business-model@picked-this-week-cold-all-the-way
to:: Every item was harvested in the last four days and never left the cold chain.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_business-model@picked-this-week-cold-all-the-way&#body

## NN Change: c-05
op:: add_element
target:: Brightwater_business-model@picked-this-week-cold-all-the-way/Problems
to:: {}
concept:: Problems
name:: Supermarket Greens Wilt in Two Days
slug:: supermarket-greens-wilt-in-two-days
author:: showcase
evidence:: decision
resolved_slug:: supermarket-greens-wilt-in-two-days
resolved_target:: Brightwater_business-model@supermarket-greens-wilt-in-two-days

## NN Change: c-06
op:: update_element_text
target:: Brightwater_business-model@supermarket-greens-wilt-in-two-days
to:: Households throw away leafy greens bought at the supermarket before they eat them.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_business-model@supermarket-greens-wilt-in-two-days&#body

## NN Change: c-07
op:: add_element
target:: Brightwater_business-model@Value propositions
to:: {}
concept:: Value propositions
name:: A Fair Price for the Grower
slug:: a-fair-price-for-the-grower
author:: showcase
evidence:: decision
resolved_slug:: a-fair-price-for-the-grower
resolved_target:: Brightwater_business-model@a-fair-price-for-the-grower

## NN Change: c-08
op:: update_element_text
target:: Brightwater_business-model@a-fair-price-for-the-grower
to:: Members keep about 70% of the box price instead of the 25% a wholesaler pays.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_business-model@a-fair-price-for-the-grower&#body

## NN Change: c-09
op:: add_element
target:: Brightwater_business-model@a-fair-price-for-the-grower/Problems
to:: {}
concept:: Problems
name:: Small Farms Cannot Reach Households Alone
slug:: small-farms-cannot-reach-households-alone
author:: showcase
evidence:: decision
resolved_slug:: small-farms-cannot-reach-households-alone
resolved_target:: Brightwater_business-model@small-farms-cannot-reach-households-alone

## NN Change: c-10
op:: update_element_text
target:: Brightwater_business-model@small-farms-cannot-reach-households-alone
to:: One farm cannot run its own cold room, vans and ordering page.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_business-model@small-farms-cannot-reach-households-alone&#body

## NN Change: c-11
op:: add_element
target:: Brightwater_business-model@Offerings
to:: {"pricing_model":"subscription, about 28 EUR a week","components_list":"seasonal vegetables, fruit, one bunch of herbs"}
concept:: Offerings
name:: Weekly Box
slug:: weekly-box
author:: showcase
evidence:: decision
resolved_slug:: weekly-box
resolved_target:: Brightwater_business-model@weekly-box

## NN Change: c-12
op:: update_element_text
target:: Brightwater_business-model@weekly-box
to:: The standard box for a household of two to three.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_business-model@weekly-box&#body

## NN Change: c-13
op:: add_element
target:: Brightwater_business-model@Offerings
to:: {"pricing_model":"subscription, about 41 EUR a week","components_list":"the weekly box plus potatoes, eggs and a second fruit"}
concept:: Offerings
name:: Family Box
slug:: family-box
author:: showcase
evidence:: decision
resolved_slug:: family-box
resolved_target:: Brightwater_business-model@family-box

## NN Change: c-14
op:: update_element_text
target:: Brightwater_business-model@family-box
to:: For households of four or more.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_business-model@family-box&#body

## NN Change: c-15
op:: update_concept_text
target:: Brightwater_business-model@Mission
to:: Get food from our farms to our neighbours' tables within four days of harvest, at a price that keeps both sides in the cooperative.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_business-model@concept:mission

## NN Change: c-16
op:: update_concept_text
target:: Brightwater_business-model@Vision
to:: A region where a small organic farm can live from what it grows because it shares everything that is expensive to own alone.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_business-model@concept:vision

## NN Change: c-17
op:: add_element
target:: Brightwater_business-model@Activities
to:: {}
concept:: Activities
name:: Weekly Packing
slug:: weekly-packing
author:: showcase
evidence:: decision
resolved_slug:: weekly-packing
resolved_target:: Brightwater_business-model@weekly-packing

## NN Change: c-18
op:: update_element_text
target:: Brightwater_business-model@weekly-packing
to:: Intake on Monday and Tuesday, packing on Wednesday, delivery on Thursday and Friday.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_business-model@weekly-packing&#body

## NN Change: c-19
op:: add_element
target:: Brightwater_business-model@Activities
to:: {}
concept:: Activities
name:: Cold-Chain Upkeep
slug:: cold-chain-upkeep
author:: showcase
evidence:: decision
resolved_slug:: cold-chain-upkeep
resolved_target:: Brightwater_business-model@cold-chain-upkeep

## NN Change: c-20
op:: update_element_text
target:: Brightwater_business-model@cold-chain-upkeep
to:: Servicing the cold rooms and vans, and logging their temperatures.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_business-model@cold-chain-upkeep&#body

## NN Change: c-21
op:: add_element
target:: Brightwater_business-model@Resources
to:: {}
concept:: Resources
name:: Shared Packhouse
slug:: shared-packhouse
author:: showcase
evidence:: decision
resolved_slug:: shared-packhouse
resolved_target:: Brightwater_business-model@shared-packhouse

## NN Change: c-22
op:: update_element_text
target:: Brightwater_business-model@shared-packhouse
to:: The packhouse with its two cold rooms, owned by the members.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_business-model@shared-packhouse&#body

## NN Change: c-23
op:: add_element
target:: Brightwater_business-model@Resources
to:: {}
concept:: Resources
name:: Refrigerated Vans
slug:: refrigerated-vans
author:: showcase
evidence:: decision
resolved_slug:: refrigerated-vans
resolved_target:: Brightwater_business-model@refrigerated-vans

## NN Change: c-24
op:: update_element_text
target:: Brightwater_business-model@refrigerated-vans
to:: Three vans, one per delivery route.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_business-model@refrigerated-vans&#body

## NN Change: c-25
op:: add_element
target:: Brightwater_business-model@Revenue
to:: {}
concept:: Revenue
name:: Box Subscriptions
slug:: box-subscriptions
author:: showcase
evidence:: decision
resolved_slug:: box-subscriptions
resolved_target:: Brightwater_business-model@box-subscriptions

## NN Change: c-26
op:: update_element_text
target:: Brightwater_business-model@box-subscriptions
to:: About 900 boxes a week; the only regular income.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_business-model@box-subscriptions&#body

## NN Change: c-27
op:: add_element
target:: Brightwater_business-model@Costs
to:: {}
concept:: Costs
name:: Packhouse Energy
slug:: packhouse-energy
author:: showcase
evidence:: decision
resolved_slug:: packhouse-energy
resolved_target:: Brightwater_business-model@packhouse-energy

## NN Change: c-28
op:: update_element_text
target:: Brightwater_business-model@packhouse-energy
to:: Cold rooms run day and night; energy is the largest cost after grower payments.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_business-model@packhouse-energy&#body

## NN Change: c-29
op:: add_element
target:: Brightwater_business-model@Costs
to:: {}
concept:: Costs
name:: Spoilage
slug:: spoilage
author:: showcase
evidence:: decision
resolved_slug:: spoilage
resolved_target:: Brightwater_business-model@spoilage

## NN Change: c-30
op:: update_element_text
target:: Brightwater_business-model@spoilage
to:: About 9% of produce is written off between intake and delivery.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_business-model@spoilage&#body

## NN Change: c-31
op:: add_element
target:: Brightwater_business-model@Challenges
to:: {}
concept:: Challenges
name:: Loss Between Field and Packhouse
slug:: loss-between-field-and-packhouse
author:: showcase
evidence:: decision
resolved_slug:: loss-between-field-and-packhouse
resolved_target:: Brightwater_business-model@loss-between-field-and-packhouse

## NN Change: c-32
op:: update_element_text
target:: Brightwater_business-model@loss-between-field-and-packhouse
to:: Produce that waits uncooled on the farm loses shelf life before it reaches the cold room.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_business-model@loss-between-field-and-packhouse&#body

## NN Change: c-33
op:: update_matrix_cell
target:: Brightwater_business-model@Problems-Value propositions Matrix&supermarket-greens-wilt-in-two-days&picked-this-week-cold-all-the-way
to:: Max
author:: showcase
evidence:: decision
resolved_target:: Brightwater_business-model@problems-value-propositions-matrix&supermarket-greens-wilt-in-two-days&picked-this-week-cold-all-the-way

## NN Change: c-34
op:: update_matrix_cell
target:: Brightwater_business-model@Problems-Value propositions Matrix&supermarket-greens-wilt-in-two-days&a-fair-price-for-the-grower
to:: Low
author:: showcase
evidence:: decision
resolved_target:: Brightwater_business-model@problems-value-propositions-matrix&supermarket-greens-wilt-in-two-days&a-fair-price-for-the-grower

## NN Change: c-35
op:: update_matrix_cell
target:: Brightwater_business-model@Problems-Value propositions Matrix&small-farms-cannot-reach-households-alone&picked-this-week-cold-all-the-way
to:: Neutral
author:: showcase
evidence:: decision
resolved_target:: Brightwater_business-model@problems-value-propositions-matrix&small-farms-cannot-reach-households-alone&picked-this-week-cold-all-the-way

## NN Change: c-36
op:: update_matrix_cell
target:: Brightwater_business-model@Problems-Value propositions Matrix&small-farms-cannot-reach-households-alone&a-fair-price-for-the-grower
to:: Max
author:: showcase
evidence:: decision
resolved_target:: Brightwater_business-model@problems-value-propositions-matrix&small-farms-cannot-reach-households-alone&a-fair-price-for-the-grower

## NN Change: c-37
op:: update_matrix_cell
target:: Brightwater_business-model@Activities-Resources Matrix&weekly-packing&shared-packhouse
to:: Max
author:: showcase
evidence:: decision
resolved_target:: Brightwater_business-model@activities-resources-matrix&weekly-packing&shared-packhouse

## NN Change: c-38
op:: update_matrix_cell
target:: Brightwater_business-model@Activities-Resources Matrix&weekly-packing&refrigerated-vans
to:: High
author:: showcase
evidence:: decision
resolved_target:: Brightwater_business-model@activities-resources-matrix&weekly-packing&refrigerated-vans

## NN Change: c-39
op:: update_matrix_cell
target:: Brightwater_business-model@Activities-Resources Matrix&cold-chain-upkeep&shared-packhouse
to:: Very High
author:: showcase
evidence:: decision
resolved_target:: Brightwater_business-model@activities-resources-matrix&cold-chain-upkeep&shared-packhouse

## NN Change: c-40
op:: update_matrix_cell
target:: Brightwater_business-model@Activities-Resources Matrix&cold-chain-upkeep&refrigerated-vans
to:: Very High
author:: showcase
evidence:: decision
resolved_target:: Brightwater_business-model@activities-resources-matrix&cold-chain-upkeep&refrigerated-vans
