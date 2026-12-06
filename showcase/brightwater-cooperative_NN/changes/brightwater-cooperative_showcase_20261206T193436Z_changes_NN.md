---
spec_version: V_0-4-0
level: 3
parent_spec:
  name: changes
  url: https://raw.githubusercontent.com/cogNNitive/cogNNitive-web/main/iNNfo/specs/bluepriNNts/changes/spec_NN.md
blueprint_version: V_0-17-0
status: applied
proposal_sha: 11b6307fe8c30d6cf00623ce85ef9c826b54449fc350d2a352f7a98f83c1efa1
title: Add the source-package model
author: showcase
atomic: true
workspace_id: brightwater-cooperative
applied_at: 2026-12-06T19:34:38.562Z
batch: brightwater-cooperative_showcase_20261206T193436Z_changes
models:
  Brightwater_source-package:
    result_version: V_0-4-1
---

# NN index

* [[Change]]

# NN Change

## NN Change: c-01
op:: add_model
target:: Brightwater_source-package
name:: Brightwater Cooperative Source Packages
blueprint_name:: source-package
blueprint_url:: specs/bluepriNNts/source-package/spec_NN.md
author:: showcase
evidence:: decision

## NN Change: c-02
op:: add_element
target:: Brightwater_source-package@Channel
to:: {"name":"Regional Growers Newsletter","mechanism":"rss","origin":"https://growers.example.org/feed","procedure":"package-a-source","status":"active","cadence":"weekly"}
concept:: Channel
name:: Regional Growers Newsletter
slug:: regional-growers-newsletter
author:: showcase
evidence:: decision
resolved_slug:: regional-growers-newsletter
resolved_target:: Brightwater_source-package@regional-growers-newsletter

## NN Change: c-03
op:: update_element_text
target:: Brightwater_source-package@regional-growers-newsletter
to:: The regional growers' association newsletter, read each Monday for cold-chain and market news.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_source-package@regional-growers-newsletter&#body

## NN Change: c-04
op:: add_element
target:: Brightwater_source-package@Package
to:: {"title":"Field Precooling Cuts Leafy-Green Loss on Small Farms","canonical_url":"https://growers.example.org/2026/08/field-precooling","source_link":"https://growers.example.org/2026/08/field-precooling","outlet":"Regional Growers Newsletter","author":"Editorial team","published":"2026-08-18","language":"en","summary":"Three small farms that cooled lettuce within an hour of harvest reported a third less loss at the packhouse.","facts":"Loss fell from 12% to 8% over one season; the trailer was shared by three farms on a rotation.","entities":"forced-air trailer, leafy greens, packhouse intake","attribution":"Regional Growers Newsletter, August 2026","captured_at":"2026-08-19T07:30:00Z","ingested_at":"2026-08-19T07:32:00Z","channel":"@regional-growers-newsletter"}
concept:: Package
name:: Field Precooling Cuts Leafy-Green Loss
slug:: field-precooling-cuts-leafy-green-loss
author:: showcase
evidence:: decision
resolved_slug:: field-precooling-cuts-leafy-green-loss
resolved_target:: Brightwater_source-package@field-precooling-cuts-leafy-green-loss

## NN Change: c-05
op:: update_element_text
target:: Brightwater_source-package@field-precooling-cuts-leafy-green-loss
to:: Read by Alma Reyes as the outside evidence for the precooling pilot.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_source-package@field-precooling-cuts-leafy-green-loss&#body

## NN Change: c-06
op:: add_element
target:: Brightwater_source-package@field-precooling-cuts-leafy-green-loss/Transformation
to:: {"step":"fetch-and-normalise","procedure":"package-a-source","tool":"nn-sources","outputs":"sources/import/field-precooling.md","ran_at":"2026-08-19T07:31:00Z","outcome":"ok"}
concept:: Transformation
name:: Fetch and Normalise
slug:: fetch-and-normalise
author:: showcase
evidence:: decision
resolved_slug:: fetch-and-normalise
resolved_target:: Brightwater_source-package@fetch-and-normalise

## NN Change: c-07
op:: update_element_text
target:: Brightwater_source-package@fetch-and-normalise
to:: The article fetched from the feed and converted to Markdown with its sidecar.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_source-package@fetch-and-normalise&#body
