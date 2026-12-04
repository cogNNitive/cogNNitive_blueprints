---
spec_version: "V_0-7-0"
spec_url: "https://raw.githubusercontent.com/cogNNitive/cogNNitive-web/main/iNNfo/specs/iNNfo_V_0-7-0_NN.md"
knowledge_slug: "sample-layers"
level: 3
parent_spec:
  name: "coNNtent"
  url: "https://raw.githubusercontent.com/cogNNitive/cogNNitive_blueprints/main/coNNtent/spec_NN.md"
knowledge_version: "V_0-37-0"
blueprint_version: "V_0-37-0"
title: "Sample Layers"
---

# NN Layer
## NN Layer: Kind Watermark
slug:: kind-watermark
type:: text
style:: watermark
text:: Home Gardening Basics
position:: bottom-right

## NN Layer: Presenter
slug:: presenter
type:: avatar
prompt:: A friendly presenter standing in a sunny garden
placement:: inset
position:: bottom-right
avatar_model:: sample/avatar-1
avatar_resolution:: 720p

## NN Layer: Title Card
slug:: title-card
type:: text
style:: title
text:: Home Gardening Basics
position:: top

## NN Layer: Spoken Line
slug:: spoken-line
type:: text
style:: lower-third
text_from:: narration
position:: bottom-left

## NN Layer: Garden Bed
slug:: garden-bed
type:: media
placement:: full
timing:: scene
prompt:: A raised wooden garden bed with rich dark soil
camera:: dolly-in
camera_intensity:: low
fit:: cover

## NN Layer: Seed Packet
slug:: seed-packet
type:: media
placement:: inset
timing:: slot
asset:: library/media/seed-packet.png
camera:: pull-back
camera_intensity:: medium
position:: center

## NN Layer: Growing Soil
slug:: growing-soil
type:: media
placement:: full
timing:: scene
prompt:: Time-lapse of seedlings pushing through soil
motion:: i2v
video_model:: sample/motion-1
loop:: true
camera:: pan-left
camera_intensity:: high

## NN Layer: Leaf Detail
slug:: leaf-detail
type:: media
placement:: full
timing:: scene
asset:: library/media/leaf.jpg
camera:: ken-burns

## NN Layer: Captions
slug:: captions
type:: text
style:: caption
text_from:: narration
position:: bottom

## NN Layer: Tip Quote
slug:: tip-quote
type:: text
style:: quote
text:: Water in the morning, not at noon.
position:: center
enter_animation:: fade
exit_animation:: fade
z_index:: "2"

## NN Layer: Soil Moisture Chart
slug:: soil-moisture-chart
type:: animation
asset:: animations/soil-moisture
inputs:: [mood=calm]
