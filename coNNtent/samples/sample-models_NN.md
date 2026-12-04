---
spec_version: "V_0-7-0"
spec_url: "https://raw.githubusercontent.com/cogNNitive/cogNNitive-web/main/iNNfo/specs/iNNfo_V_0-7-0_NN.md"
knowledge_slug: "sample-models"
level: 3
parent_spec:
  name: "coNNtent"
  url: "https://raw.githubusercontent.com/cogNNitive/cogNNitive_blueprints/main/coNNtent/spec_NN.md"
knowledge_version: "V_0-37-0"
blueprint_version: "V_0-37-0"
title: "Sample Models"
---

# NN Model
## NN Model: Sample Speech
slug:: sample-speech
provider:: sample-star-provider
api_id:: sample/speech-1
capability:: tts
controls:: [speed, emotion]
request_map:: [language=language_boost]
price:: 0.05
price_unit:: per_1k_chars
price_date:: 2026-01-15
price_source:: blueprint
stale_after_days:: 90
allowed:: true

## NN Model: Sample Image
slug:: sample-image
provider:: sample-star-provider
api_id:: sample/image-1
capability:: image
controls:: [size]
sizes:: [1024x1024, 1920x1080]
price:: 0.01
price_unit:: per_image
price_date:: 2026-01-15
price_source:: invoice
allowed:: true

## NN Model: Sample Avatar
slug:: sample-avatar
provider:: sample-ratio-provider
api_id:: sample/avatar-1
capability:: avatar
controls:: [resolution]
resolutions:: [480p, 720p]
prices_by_resolution:: [480p=0.02, 720p=0.04]
price_unit:: per_second
min_billed_seconds:: 5
price_date:: 2026-01-15
price_source:: blueprint
allowed:: true

## NN Model: Sample Motion
slug:: sample-motion
provider:: sample-ratio-provider
api_id:: sample/motion-1
capability:: video
price:: 0.03
price_unit:: per_second
price_date:: 2026-01-15
price_source:: blueprint
allowed:: false
