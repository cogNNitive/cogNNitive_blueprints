---
spec_version: "V_0-7-0"
spec_url: "https://raw.githubusercontent.com/cogNNitive/cogNNitive-web/main/iNNfo/specs/iNNfo_V_0-7-0_NN.md"
knowledge_slug: "brightwater-source-package"
level: 3
parent_spec:
  name: "source-package"
  url: "specs/bluepriNNts/source-package/spec_NN.md"
knowledge_version: "V_0-4-2"
blueprint_version: "V_0-4-1"
title: "Brightwater Cooperative Source Packages"
---

# NN Package
## NN Package: Field Precooling Cuts Leafy-Green Loss
slug:: field-precooling-cuts-leafy-green-loss
title:: Field Precooling Cuts Leafy-Green Loss on Small Farms
canonical_url:: https://growers.example.org/2026/08/field-precooling
source_link:: https://growers.example.org/2026/08/field-precooling
outlet:: Regional Growers Newsletter
author:: Editorial team
published:: 2026-08-18
language:: en
summary:: Three small farms that cooled lettuce within an hour of harvest reported a third less loss at the packhouse.
facts:: Loss fell from 12% to 8% over one season; the trailer was shared by three farms on a rotation.
entities:: forced-air trailer, leafy greens, packhouse intake
attribution:: Regional Growers Newsletter, August 2026
captured_at:: 2026-08-19T07:30:00Z
ingested_at:: 2026-08-19T07:32:00Z
channel:: @regional-growers-newsletter
Read by Alma Reyes as the outside evidence for the precooling pilot.

### NN Transformation: Fetch and Normalise
slug:: fetch-and-normalise
step:: fetch-and-normalise
procedure:: package-a-source
tool:: nn-sources
outputs:: sources/import/field-precooling.md
ran_at:: 2026-08-19T07:31:00Z
outcome:: ok
The article fetched from the feed and converted to Markdown with its sidecar.

# NN Channel
## NN Channel: Regional Growers Newsletter
slug:: regional-growers-newsletter
name:: Regional Growers Newsletter
mechanism:: rss
origin:: https://growers.example.org/feed
procedure:: package-a-source
status:: active
cadence:: weekly
The regional growers' association newsletter, read each Monday for cold-chain and market news.
