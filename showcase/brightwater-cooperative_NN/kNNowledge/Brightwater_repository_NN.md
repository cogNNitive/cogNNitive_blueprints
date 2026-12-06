---
spec_version: "V_0-6-0"
spec_url: "https://raw.githubusercontent.com/cogNNitive/cogNNitive-web/main/iNNfo/specs/iNNfo_V_0-6-0_NN.md"
knowledge_slug: "brightwater-repository"
level: 3
parent_spec:
  name: "repository"
  url: "specs/bluepriNNts/repository/spec_NN.md"
knowledge_version: "V_0-3-3"
blueprint_version: "V_0-3-2"
title: "Brightwater Cooperative Ordering Page Repository"
---

# NN Repository
## NN Repository: ordering-page
slug:: ordering-page
name:: brightwater/ordering-page
remote_url:: https://git.example.org/brightwater/ordering-page
The members' ordering page: weekly box changes, the packing cut-off and the packing list.

### NN State: Pilot
slug:: pilot
status:: active
default_branch:: main
visibility:: private
Serves the members of one delivery route during the eight-week pilot.

### NN Releases: Release 0.2.0
slug:: release-020
version:: 0.2.0
released_at:: 2026-09-01T08:00:00Z
notes:: Shows the packing cut-off time on every page and locks changes after it.

### NN Changes: Lock Changes After the Cut-Off
slug:: lock-changes-after-the-cut-off
change_type:: feat
scope:: ordering
merged_at:: 2026-08-28T16:10:00Z
A box change saved after the packing cut-off is refused with the time of the next cut-off.

### NN Changes: Print the Packing List from the Same Data
slug:: print-the-packing-list-from-the-same-data
change_type:: feat
scope:: packing
merged_at:: 2026-08-30T11:40:00Z
The packing list is generated from the orders the page locked, so the crew never packs from an older copy.

### NN Changes: Fix the Family Box Total
slug:: fix-the-family-box-total
change_type:: fix
scope:: ordering
merged_at:: 2026-08-31T09:05:00Z
The family box showed the regular box price after a member removed an item.

# NN matrices: change release relations
| Changes \ Releases | release-020 |
| :--- | :---: |
| lock-changes-after-the-cut-off | included_in |
| print-the-packing-list-from-the-same-data | included_in |
| fix-the-family-box-total | included_in |

# NN matrices: state release relations
| Releases \ State | pilot |
| :--- | :---: |
| release-020 | advances_to |
