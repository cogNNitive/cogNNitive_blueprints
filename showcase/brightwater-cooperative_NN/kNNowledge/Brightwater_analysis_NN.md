---
spec_version: "V_0-6-0"
spec_url: "https://raw.githubusercontent.com/cogNNitive/cogNNitive-web/main/iNNfo/specs/iNNfo_V_0-6-0_NN.md"
knowledge_slug: "brightwater-analysis"
level: 3
parent_spec:
  name: "analysis"
  url: "specs/bluepriNNts/analysis/spec_NN.md"
knowledge_version: "V_0-4-3"
blueprint_version: "V_0-4-2"
title: "Brightwater Cooperative Precooling Analysis"
---

# NN Assumptions

## NN Assumptions: Cooling Within One Hour Doubles Shelf Life
slug:: cooling-within-one-hour-doubles-shelf-life
tags:: [cold-chain, perishables, *, >, !]
Leafy greens and berries cooled within one hour of harvest keep at least two more days in the member's fridge.

## NN Assumptions: Farms Can Agree a Harvest Order
slug:: farms-can-agree-a-harvest-order
tags:: [coordination, members, *, !]
The farms a trailer serves can agree each evening on the order they harvest the next morning.

# NN Risks

## NN Risks: Trailer Breakdown
slug:: trailer-breakdown
tags:: [equipment, cold-chain, *, >, !]
A trailer that fails on a harvest morning leaves the produce of several farms uncooled for the whole day.

## NN Risks: Energy Cost Outgrows the Savings
slug:: energy-cost-outgrows-the-savings
tags:: [finance, energy, *]
Running two trailers every morning could cost more in energy than the loss it prevents.

# NN Keys

## NN Keys: Reliable Cold Equipment
slug:: reliable-cold-equipment
tags:: [equipment, maintenance, *, >, !]
Every trailer and cold room is serviced before the season and has a logged backup plan.

## NN Keys: Member Agreement
slug:: member-agreement
tags:: [governance, members, *, !]
The growers who share a trailer agree the rotation and the cost split at the assembly.

# NN Suggestions

## NN Suggestions: Log Temperatures Automatically
slug:: log-temperatures-automatically
tags:: [telemetry, cold-chain, +]
Fit every trailer with a temperature logger that uploads after each run, so loss can be traced to a specific morning.

# NN Coherence

## NN Coherence: Fund Covers the Running Cost
slug:: fund-covers-the-running-cost
tags:: [finance, governance, >]
Check that the improvement fund covers the trailers' energy and maintenance without raising the box price.

# NN Experiments

## NN Experiments: Leafy-Green Trailer Pilot
slug:: leafy-green-trailer-pilot
tags:: [pilot, cold-chain, *, >, !]
One trailer on the three largest leafy-green farms for a season, with loss measured at intake and at delivery.

# NN matrices: Assumptions-Risks Matrix
| Assumptions \ Risks | trailer-breakdown | energy-cost-outgrows-the-savings |
| :--- | :---: | :---: |
| cooling-within-one-hour-doubles-shelf-life | High | Slightly High |
| farms-can-agree-a-harvest-order | Very High | Low |

# NN matrices: Experiments-Assumptions Matrix
| Experiments \ Assumptions | cooling-within-one-hour-doubles-shelf-life | farms-can-agree-a-harvest-order |
| :--- | :---: | :---: |
| leafy-green-trailer-pilot | Max | Very High |
