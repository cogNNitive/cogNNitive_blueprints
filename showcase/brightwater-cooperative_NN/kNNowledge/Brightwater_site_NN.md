---
spec_version: "V_0-6-0"
spec_url: "https://raw.githubusercontent.com/cogNNitive/cogNNitive-web/main/iNNfo/specs/iNNfo_V_0-6-0_NN.md"
knowledge_slug: "brightwater-site"
level: 3
parent_spec:
  name: "site"
  url: "specs/bluepriNNts/site/spec_NN.md"
knowledge_version: "V_0-1-1"
blueprint_version: "V_0-1-0"
title: "Brightwater Cooperative Public Site"
---

# NN Site
## NN Site: Brightwater Cooperative
slug:: brightwater-cooperative
site_name:: Brightwater Cooperative
site_url:: https://brightwater.example.org
tagline:: Twelve organic farms, one packhouse, a box at your door every week.
primary_preset:: nordic-warm-editorial
analytics_provider:: none
contact_endpoint:: mailto:hello@brightwater.example.org
The cooperative's public face: what the weekly box is, where it goes and how to join.

# NN Page
## NN Page: Home
slug:: home
page_path:: /
page_title:: A Weekly Box from Twelve Farms
page_purpose:: A visitor can tell what is in this week's box, what it costs and whether their street is on a route.

## NN Page: Join
slug:: join
page_path:: /join
page_title:: Join the Cooperative
page_purpose:: A household can sign up for a box and pick its delivery day.
preset_override:: nn-shad-cn

# NN Section
## NN Section: This Week's Box
slug:: this-weeks-box
section_kind:: hero
section_heading:: This week: lettuce, strawberries, new potatoes

## NN Section: From the Farms
slug:: from-the-farms
section_kind:: proof
section_heading:: Cooled within an hour of harvest

## NN Section: Sign Up
slug:: sign-up
section_kind:: cta
section_heading:: About 28 EUR a week, delivered

# NN Component
## NN Component: Route Checker
slug:: route-checker
component_type:: form
component_source:: components/contact.md
Postcode in, delivery day out.
