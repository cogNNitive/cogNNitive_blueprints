---
spec_version: V_0-4-0
level: 3
parent_spec:
  name: changes
  url: https://raw.githubusercontent.com/cogNNitive/cogNNitive-web/main/iNNfo/specs/bluepriNNts/changes/spec_NN.md
blueprint_version: V_0-17-0
status: applied
proposal_sha: 6f4f5010a0a1058973ffb07ea1faf6f33bd63c6c3e5c949f28d8825aa01e8077
title: Add the visual-catalog model
author: showcase
atomic: true
workspace_id: brightwater-cooperative
applied_at: 2026-12-06T19:34:33.147Z
batch: brightwater-cooperative_showcase_20261206T193431Z_changes
models:
  Brightwater_visual-catalog:
    result_version: V_0-3-5
---

# NN index

* [[Change]]

# NN Change

## NN Change: c-01
op:: add_model
target:: Brightwater_visual-catalog
name:: Brightwater Cooperative Packhouse Equipment Catalog
blueprint_name:: visual-catalog
blueprint_url:: specs/bluepriNNts/visual-catalog/spec_NN.md
author:: showcase
evidence:: decision

## NN Change: c-02
op:: add_element
target:: Brightwater_visual-catalog@Entry
to:: {"name":"Cold Room A","category":"@cold-storage","status":"confirmed","confidence":"0.95","tags":"[packhouse, leafy-greens]","attributes":"2 to 4 C, 40 pallet places, leafy greens and herbs"}
concept:: Entry
name:: Cold Room A
slug:: cold-room-a
author:: showcase
evidence:: decision
resolved_slug:: cold-room-a
resolved_target:: Brightwater_visual-catalog@cold-room-a

## NN Change: c-03
op:: update_element_text
target:: Brightwater_visual-catalog@cold-room-a
to:: The larger cold room, nearest the intake door.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_visual-catalog@cold-room-a&#body

## NN Change: c-04
op:: add_element
target:: Brightwater_visual-catalog@Entry
to:: {"name":"Cold Room B","category":"@cold-storage","status":"confirmed","confidence":"0.95","tags":"[packhouse, berries]","attributes":"0 to 2 C, 18 pallet places, berries and stone fruit"}
concept:: Entry
name:: Cold Room B
slug:: cold-room-b
author:: showcase
evidence:: decision
resolved_slug:: cold-room-b
resolved_target:: Brightwater_visual-catalog@cold-room-b

## NN Change: c-05
op:: update_element_text
target:: Brightwater_visual-catalog@cold-room-b
to:: The smaller, colder room; berries go in within an hour of intake.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_visual-catalog@cold-room-b&#body

## NN Change: c-06
op:: add_element
target:: Brightwater_visual-catalog@Entry
to:: {"name":"Refrigerated Van 2","category":"@delivery-fleet","status":"confirmed","confidence":"0.9","tags":"[delivery, cold-chain]","attributes":"3.5 t, 2 temperature zones, north route"}
concept:: Entry
name:: Refrigerated Van 2
slug:: refrigerated-van-2
author:: showcase
evidence:: decision
resolved_slug:: refrigerated-van-2
resolved_target:: Brightwater_visual-catalog@refrigerated-van-2

## NN Change: c-07
op:: update_element_text
target:: Brightwater_visual-catalog@refrigerated-van-2
to:: The van whose door seal was replaced after the August loss audit.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_visual-catalog@refrigerated-van-2&#body

## NN Change: c-08
op:: add_element
target:: Brightwater_visual-catalog@Entry
to:: {"name":"Mobile Precooling Trailer","category":"@cold-storage","status":"candidate","confidence":"0.6","tags":"[pilot, cold-chain]","attributes":"forced-air, 6 pallet places, towed between farms"}
concept:: Entry
name:: Mobile Precooling Trailer
slug:: mobile-precooling-trailer
author:: showcase
evidence:: decision
resolved_slug:: mobile-precooling-trailer
resolved_target:: Brightwater_visual-catalog@mobile-precooling-trailer

## NN Change: c-09
op:: update_element_text
target:: Brightwater_visual-catalog@mobile-precooling-trailer
to:: On loan for the leafy-green precooling pilot; not yet owned by the cooperative.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_visual-catalog@mobile-precooling-trailer&#body

## NN Change: c-10
op:: add_element
target:: Brightwater_visual-catalog@Category
to:: {}
concept:: Category
name:: Cold Storage
slug:: cold-storage
author:: showcase
evidence:: decision
resolved_slug:: cold-storage
resolved_target:: Brightwater_visual-catalog@cold-storage

## NN Change: c-11
op:: update_element_text
target:: Brightwater_visual-catalog@cold-storage
to:: Rooms and units that hold produce below 5 C.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_visual-catalog@cold-storage&#body

## NN Change: c-12
op:: add_element
target:: Brightwater_visual-catalog@Category
to:: {}
concept:: Category
name:: Delivery Fleet
slug:: delivery-fleet
author:: showcase
evidence:: decision
resolved_slug:: delivery-fleet
resolved_target:: Brightwater_visual-catalog@delivery-fleet

## NN Change: c-13
op:: update_element_text
target:: Brightwater_visual-catalog@delivery-fleet
to:: Vehicles that take the weekly boxes to members.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_visual-catalog@delivery-fleet&#body

## NN Change: c-14
op:: add_element
target:: Brightwater_visual-catalog@Evidence
to:: {"captured_at":"2026-08-28","notes":"Walkthrough before the loss audit; both cold rooms photographed with their door displays."}
concept:: Evidence
name:: Packhouse Walkthrough, August 2026
slug:: packhouse-walkthrough-august-2026
author:: showcase
evidence:: decision
resolved_slug:: packhouse-walkthrough-august-2026
resolved_target:: Brightwater_visual-catalog@packhouse-walkthrough-august-2026

## NN Change: c-15
op:: update_element_text
target:: Brightwater_visual-catalog@packhouse-walkthrough-august-2026
to:: Taken by Tomas Lind during the intake loss audit.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_visual-catalog@packhouse-walkthrough-august-2026&#body

## NN Change: c-16
op:: add_element
target:: Brightwater_visual-catalog@Evidence
to:: {"captured_at":"2026-08-29","notes":"Van 2 loaded at the packhouse dock, door seal visible."}
concept:: Evidence
name:: North Route Ride-Along
slug:: north-route-ride-along
author:: showcase
evidence:: decision
resolved_slug:: north-route-ride-along
resolved_target:: Brightwater_visual-catalog@north-route-ride-along

## NN Change: c-17
op:: update_element_text
target:: Brightwater_visual-catalog@north-route-ride-along
to:: Taken on the delivery run that found the worn door seal.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_visual-catalog@north-route-ride-along&#body

## NN Change: c-18
op:: update_matrix_cell
target:: Brightwater_visual-catalog@Entry x Evidence matrix&cold-room-a&packhouse-walkthrough-august-2026
to:: primary
author:: showcase
evidence:: decision
resolved_target:: Brightwater_visual-catalog@entry-x-evidence-matrix&cold-room-a&packhouse-walkthrough-august-2026

## NN Change: c-19
op:: update_matrix_cell
target:: Brightwater_visual-catalog@Entry x Evidence matrix&cold-room-b&packhouse-walkthrough-august-2026
to:: primary
author:: showcase
evidence:: decision
resolved_target:: Brightwater_visual-catalog@entry-x-evidence-matrix&cold-room-b&packhouse-walkthrough-august-2026

## NN Change: c-20
op:: update_matrix_cell
target:: Brightwater_visual-catalog@Entry x Evidence matrix&refrigerated-van-2&packhouse-walkthrough-august-2026
to:: partial
author:: showcase
evidence:: decision
resolved_target:: Brightwater_visual-catalog@entry-x-evidence-matrix&refrigerated-van-2&packhouse-walkthrough-august-2026

## NN Change: c-21
op:: update_matrix_cell
target:: Brightwater_visual-catalog@Entry x Evidence matrix&refrigerated-van-2&north-route-ride-along
to:: primary
author:: showcase
evidence:: decision
resolved_target:: Brightwater_visual-catalog@entry-x-evidence-matrix&refrigerated-van-2&north-route-ride-along
