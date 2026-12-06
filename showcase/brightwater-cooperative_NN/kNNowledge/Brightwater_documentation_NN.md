---
spec_version: "V_0-6-0"
spec_url: "https://raw.githubusercontent.com/cogNNitive/cogNNitive-web/main/iNNfo/specs/iNNfo_V_0-6-0_NN.md"
knowledge_slug: "brightwater-documentation"
level: 3
parent_spec:
  name: "documentation"
  url: "specs/bluepriNNts/documentation/spec_NN.md"
knowledge_version: "V_0-4-3"
blueprint_version: "V_0-4-2"
title: "Brightwater Cooperative Members' Handbook"
---

# NN DocSite
## NN DocSite: Members' Handbook
slug:: members-handbook
site_title:: Brightwater Cooperative Members' Handbook
site_description:: How the weekly box, the packhouse and the improvement fund work, for members and for the packing crew.
base_path:: handbook/
nav_enabled:: "true"

# NN Section
## NN Section: The Weekly Box
slug:: the-weekly-box
section_order:: "1"
parent:: @members-handbook

## NN Section: The Packhouse
slug:: the-packhouse
section_order:: "2"
parent:: @members-handbook

# NN Page
## NN Page: Changing Your Box
slug:: changing-your-box
title:: Changing Your Box
source_file:: weekly-box/changing-your-box.md
route:: weekly-box/changing-your-box
order:: "10"
parent:: @the-weekly-box
tags:: [members, ordering]
Change the box until the packing cut-off on Tuesday at 18:00; after that the page locks it.

## NN Page: Cold Room Rules
slug:: cold-room-rules
title:: Cold Room Rules
source_file:: packhouse/cold-room-rules.md
route:: packhouse/cold-room-rules
order:: "10"
parent:: @the-packhouse
tags:: [packhouse, cold-chain]
Which crops go in which room, and the most each room may wait before a pallet goes in.

# NN NavbarItem
## NN NavbarItem: Ordering Page
slug:: ordering-page-link
label:: Ordering Page
url:: https://order.example.org
order:: "1"
parent:: @members-handbook
