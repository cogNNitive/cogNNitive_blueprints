---
spec_version: "V_0-6-0"
spec_url: "https://raw.githubusercontent.com/cogNNitive/cogNNitive-web/main/iNNfo/specs/iNNfo_V_0-6-0_NN.md"
knowledge_slug: "member-households"
level: 3
parent_spec:
  name: "stakeholders"
  url: "specs/bluepriNNts/stakeholders/spec_NN.md"
knowledge_version: "V_0-1-0"
blueprint_version: "V_0-1-0"
title: "Member Households"
---

# NN Stakeholder
## NN Stakeholder: Member Households
slug:: member-households

# NN Segmentation criteria

## NN Segmentation criteria: Household Size
slug:: household-size
criterion_type:: Demographic
Decides between the weekly and the family box.

## NN Segmentation criteria: Ordering Habit
slug:: ordering-habit
criterion_type:: Behavioral
How often the household changes the box before the cut-off.

# NN Segment

## NN Segment: Weekly Box Households
slug:: weekly-box-households
market_size:: about 900 households on three routes
priority:: High
target_range:: 1,100 households by the end of 2027
Households of two to four that take the standard or family box every week.

### NN Profile: Box Subscriber
slug:: box-subscriber
decision_role:: Economic Buyer
pain_points:: Greens that wilt before the weekend; missing the Tuesday cut-off.
Orders and pays for the household's box, usually on Sunday evening.

# NN matrices: Criteria-Profiles Matrix
| Segmentation criteria \ Profile | box-subscriber |
| :--- | :---: |
| household-size | High |
| ordering-habit | Very High |
