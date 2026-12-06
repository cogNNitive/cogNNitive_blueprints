---
spec_version: V_0-4-0
level: 3
parent_spec:
  name: changes
  url: https://raw.githubusercontent.com/cogNNitive/cogNNitive-web/main/iNNfo/specs/bluepriNNts/changes/spec_NN.md
blueprint_version: V_0-17-0
status: applied
proposal_sha: ce7693d8d108e2a83ff861a09f2f775d1ac63a7e17461c4b174dc6b1f5536c59
title: Add the site model
author: showcase
atomic: true
workspace_id: brightwater-cooperative
applied_at: 2026-12-06T19:34:50.519Z
batch: brightwater-cooperative_showcase_20261206T193448Z_changes
models:
  Brightwater_site:
    result_version: V_0-1-0
---

# NN index

* [[Change]]

# NN Change

## NN Change: c-01
op:: add_model
target:: Brightwater_site
name:: Brightwater Cooperative Public Site
blueprint_name:: site
blueprint_url:: specs/bluepriNNts/site/spec_NN.md
author:: showcase
evidence:: decision

## NN Change: c-02
op:: add_element
target:: Brightwater_site@Site
to:: {"site_name":"Brightwater Cooperative","site_url":"https://brightwater.example.org","tagline":"Twelve organic farms, one packhouse, a box at your door every week.","primary_preset":"nordic-warm-editorial","analytics_provider":"none","contact_endpoint":"mailto:hello@brightwater.example.org"}
concept:: Site
name:: Brightwater Cooperative
slug:: brightwater-cooperative
author:: showcase
evidence:: decision
resolved_slug:: brightwater-cooperative
resolved_target:: Brightwater_site@brightwater-cooperative

## NN Change: c-03
op:: update_element_text
target:: Brightwater_site@brightwater-cooperative
to:: The cooperative's public face: what the weekly box is, where it goes and how to join.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_site@brightwater-cooperative&#body

## NN Change: c-04
op:: add_element
target:: Brightwater_site@Page
to:: {"page_path":"/","page_title":"A Weekly Box from Twelve Farms","page_purpose":"A visitor can tell what is in this week's box, what it costs and whether their street is on a route."}
concept:: Page
name:: Home
slug:: home
author:: showcase
evidence:: decision
resolved_slug:: home
resolved_target:: Brightwater_site@home

## NN Change: c-05
op:: add_element
target:: Brightwater_site@Page
to:: {"page_path":"/join","page_title":"Join the Cooperative","page_purpose":"A household can sign up for a box and pick its delivery day.","preset_override":"nn-shad-cn"}
concept:: Page
name:: Join
slug:: join
author:: showcase
evidence:: decision
resolved_slug:: join
resolved_target:: Brightwater_site@join

## NN Change: c-06
op:: add_element
target:: Brightwater_site@Section
to:: {"section_kind":"hero","section_heading":"This week: lettuce, strawberries, new potatoes"}
concept:: Section
name:: This Week's Box
slug:: this-weeks-box
author:: showcase
evidence:: decision
resolved_slug:: this-weeks-box
resolved_target:: Brightwater_site@this-weeks-box

## NN Change: c-07
op:: add_element
target:: Brightwater_site@Section
to:: {"section_kind":"proof","section_heading":"Cooled within an hour of harvest"}
concept:: Section
name:: From the Farms
slug:: from-the-farms
author:: showcase
evidence:: decision
resolved_slug:: from-the-farms
resolved_target:: Brightwater_site@from-the-farms

## NN Change: c-08
op:: add_element
target:: Brightwater_site@Section
to:: {"section_kind":"cta","section_heading":"About 28 EUR a week, delivered"}
concept:: Section
name:: Sign Up
slug:: sign-up
author:: showcase
evidence:: decision
resolved_slug:: sign-up
resolved_target:: Brightwater_site@sign-up

## NN Change: c-09
op:: add_element
target:: Brightwater_site@Component
to:: {"component_type":"form","component_source":"components/contact.md"}
concept:: Component
name:: Route Checker
slug:: route-checker
author:: showcase
evidence:: decision
resolved_slug:: route-checker
resolved_target:: Brightwater_site@route-checker

## NN Change: c-10
op:: update_element_text
target:: Brightwater_site@route-checker
to:: Postcode in, delivery day out.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_site@route-checker&#body
