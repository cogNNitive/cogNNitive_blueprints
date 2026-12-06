---
spec_version: "V_0-6-0"
spec_url: "https://raw.githubusercontent.com/cogNNitive/cogNNitive-web/main/iNNfo/specs/iNNfo_V_0-6-0_NN.md"
knowledge_slug: "brightwater-visual-catalog"
level: 3
parent_spec:
  name: "visual-catalog"
  url: "specs/bluepriNNts/visual-catalog/spec_NN.md"
knowledge_version: "V_0-3-6"
blueprint_version: "V_0-3-5"
title: "Brightwater Cooperative Packhouse Equipment Catalog"
---

# NN Entry
## NN Entry: Cold Room A
slug:: cold-room-a
name:: Cold Room A
category:: @cold-storage
status:: confirmed
confidence:: 0.95
tags:: [packhouse, leafy-greens]
attributes:: 2 to 4 C, 40 pallet places, leafy greens and herbs
The larger cold room, nearest the intake door.

## NN Entry: Cold Room B
slug:: cold-room-b
name:: Cold Room B
category:: @cold-storage
status:: confirmed
confidence:: 0.95
tags:: [packhouse, berries]
attributes:: 0 to 2 C, 18 pallet places, berries and stone fruit
The smaller, colder room; berries go in within an hour of intake.

## NN Entry: Refrigerated Van 2
slug:: refrigerated-van-2
name:: Refrigerated Van 2
category:: @delivery-fleet
status:: confirmed
confidence:: 0.9
tags:: [delivery, cold-chain]
attributes:: 3.5 t, 2 temperature zones, north route
The van whose door seal was replaced after the August loss audit.

## NN Entry: Mobile Precooling Trailer
slug:: mobile-precooling-trailer
name:: Mobile Precooling Trailer
category:: @cold-storage
status:: candidate
confidence:: 0.6
tags:: [pilot, cold-chain]
attributes:: forced-air, 6 pallet places, towed between farms
On loan for the leafy-green precooling pilot; not yet owned by the cooperative.

# NN Category
## NN Category: Cold Storage
slug:: cold-storage
Rooms and units that hold produce below 5 C.

## NN Category: Delivery Fleet
slug:: delivery-fleet
Vehicles that take the weekly boxes to members.

# NN Evidence
## NN Evidence: Packhouse Walkthrough, August 2026
slug:: packhouse-walkthrough-august-2026
captured_at:: 2026-08-28
notes:: Walkthrough before the loss audit; both cold rooms photographed with their door displays.
Taken by Tomas Lind during the intake loss audit.

## NN Evidence: North Route Ride-Along
slug:: north-route-ride-along
captured_at:: 2026-08-29
notes:: Van 2 loaded at the packhouse dock, door seal visible.
Taken on the delivery run that found the worn door seal.

# NN matrices: Entry x Evidence matrix
| Entry \ Evidence | packhouse-walkthrough-august-2026 | north-route-ride-along |
| :--- | :---: | :---: |
| cold-room-a | primary | - |
| cold-room-b | primary | - |
| refrigerated-van-2 | partial | primary |
