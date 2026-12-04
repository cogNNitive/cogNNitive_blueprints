---
level: 3
parent_spec:
  name: "coNNtent"
  url: "https://raw.githubusercontent.com/cogNNitive/cogNNitive_blueprints/main/coNNtent/spec_NN.md"
knowledge_version: "V_0-1-0"
blueprint_version: "V_0-36-0"
title: "Model Catalog"
---

# NN Provider

## NN Provider: WaveSpeed
slug:: wavespeed
name:: WaveSpeed
api_base:: https://api.wavespeed.ai/api/v3
env_key:: WAVESPEED_API_KEY
auth_scheme:: Bearer
submit_path:: /{api_id}
poll_path:: /predictions/{id}/result
size_format:: star

## NN Provider: Replicate
slug:: replicate
name:: Replicate
api_base:: https://api.replicate.com
env_key:: REPLICATE_API_TOKEN
auth_scheme:: Token
submit_path:: /v1/predictions
poll_path:: /v1/predictions/{id}
envelope:: [model=version, input=input]
size_format:: aspect_ratio

## NN Provider: Local
slug:: local
name:: Local
api_base:: file://local

# NN Model

## NN Model: minimax-speech-2-8-hd
slug:: minimax-speech-2-8-hd
provider:: wavespeed
api_id:: minimax/speech-2.8-hd
capability:: tts
controls:: [speed, emotion]
request_map:: [language=language_boost]
price:: 0.02
price_unit:: per_1k_chars
price_date:: 2026-11-02
status:: active

## NN Model: minimax-speech-2-8-turbo
slug:: minimax-speech-2-8-turbo
provider:: wavespeed
api_id:: minimax/speech-2.8-turbo
capability:: tts
controls:: [speed, emotion]
request_map:: [language=language_boost]
price:: 0.015
price_unit:: per_1k_chars
price_date:: 2026-11-02
status:: active

## NN Model: infinitetalk-fast
slug:: infinitetalk-fast
provider:: wavespeed
api_id:: wavespeed-ai/infinitetalk-fast
capability:: avatar
controls:: [resolution]
resolutions:: [720p, 480p, 768p]
price:: 0.015
prices_by_resolution:: [480p=0.015, 720p=0.015, 768p=0.015]
price_unit:: per_second
price_date:: 2026-12-02
status:: active
Advisory pixel budget near 0.23 Mpx (`480x480` on square stills, `640x352` on 16:9 stills) regardless of the declared resolution label.

## NN Model: infinitetalk
slug:: infinitetalk
provider:: wavespeed
api_id:: wavespeed-ai/infinitetalk
capability:: avatar
controls:: [resolution]
resolutions:: [480p, 720p]
price:: 0.03
prices_by_resolution:: [480p=0.03, 720p=0.06]
price_unit:: per_second
price_date:: 2026-12-02
status:: blocked
Blocked by default: the non-fast model fired an avatar spend incident (jobs completed and billed in seconds) and costs 2–4x `infinitetalk-fast`. The price above is real and kept for anyone who unlocks it explicitly with `--allow-model`; it is not on the default allowlist.
Measured WaveSpeed outputs on a square still: `480p` yields `624x624` (`$0.03/s`) and `720p` yields `960x960` (`$0.06/s`).

## NN Model: p-video-2-pro-avatar
slug:: p-video-2-pro-avatar
provider:: wavespeed
api_id:: pruna-ai/p-video-2-pro/avatar
capability:: avatar
controls:: [resolution]
resolutions:: [480p, 768p]
price:: 0.02
prices_by_resolution:: [480p=0.02, 768p=0.04]
price_unit:: per_second
price_date:: 2026-12-02
status:: active
Measured WaveSpeed pricing: `480p` is `$0.02/s` and `768p` is `$0.04/s`.

## NN Model: p-video-avatar
slug:: p-video-avatar
provider:: wavespeed
api_id:: pruna-ai/p-video/avatar
capability:: avatar
controls:: [resolution]
resolutions:: [720p]
price:: 0.02
prices_by_resolution:: [720p=0.02]
price_unit:: per_second
price_date:: 2026-12-02
status:: active
WaveSpeed `720p` Pruna avatar variant (`$0.02/s`).

## NN Model: longcat-avatar-1-6
slug:: longcat-avatar-1-6
provider:: wavespeed
api_id:: wavespeed-ai/longcat-avatar-1.6
capability:: avatar
controls:: [resolution]
resolutions:: [480p, 720p]
price:: 0.04
prices_by_resolution:: [480p=0.04, 720p=0.08]
price_unit:: per_second
price_date:: 2026-12-02
status:: active
Measured WaveSpeed pricing: `480p` is `$0.04/s` and `720p` is `$0.08/s`.

## NN Model: z-image-turbo
slug:: z-image-turbo
provider:: wavespeed
api_id:: wavespeed-ai/z-image/turbo
capability:: image
controls:: [size]
sizes:: [1024x1024, 1344x768, 1280x720]
price:: 0.005
price_unit:: per_image
price_date:: 2026-12-02
status:: active
WaveSpeed accepts each side between 256 and 1536 px, so a 1920x1080 primary format derives `1280x720`.

## NN Model: flux-schnell
slug:: flux-schnell
provider:: replicate
api_id:: black-forest-labs/flux-schnell
capability:: image
controls:: [size]
sizes:: [1024x1024, 1344x768, 1280x720]
price:: 0.003
price_unit:: per_image
price_date:: 2026-12-02
status:: active

## NN Model: luma-uni-v1-text-to-image
slug:: luma-uni-v1-text-to-image
provider:: wavespeed
api_id:: luma/uni-v1/text-to-image
capability:: image
controls:: [size]
sizes:: [1024x1024, 1344x768, 1280x720]
price:: 0.043
price_unit:: per_image
price_date:: 2026-12-02
status:: active

## NN Model: flux-3-text-to-image
slug:: flux-3-text-to-image
provider:: wavespeed
api_id:: black-forest-labs/flux-3/text-to-image
capability:: image
controls:: [size]
sizes:: [1024x1024, 1344x768, 1280x720]
price:: 0.05
price_unit:: per_image
price_date:: 2026-12-02
status:: active

## NN Model: minimax-h3-image-edit
slug:: minimax-h3-image-edit
provider:: wavespeed
api_id:: wavespeed-ai/minimax-h3/image-edit
capability:: image
controls:: [size]
sizes:: [1024x1024, 1344x768, 1280x720]
price:: 0.035
price_unit:: per_image
price_date:: 2026-12-02
status:: active

## NN Model: p-image-upscale
slug:: p-image-upscale
provider:: wavespeed
api_id:: pruna-ai/p-image/upscale
capability:: image
price:: 0.01
price_unit:: per_image
price_date:: 2026-12-02
status:: active
WaveSpeed 2 MP upscaler that preserves facial identity without reimagining photographic details.

## NN Model: image-background-remover
slug:: image-background-remover
provider:: wavespeed
api_id:: wavespeed-ai/image-background-remover
capability:: image
price:: 0.01
price_unit:: per_image
price_date:: 2026-12-02
status:: active
WaveSpeed alpha-matte background remover for character cutouts; preserves hair edges cleanly.

# NN Voice

## NN Voice: friendly-person
slug:: friendly-person
model:: minimax-speech-2-8-hd
voice_id:: Friendly_Person
language:: en

## NN Voice: deep-voice-man
slug:: deep-voice-man
model:: minimax-speech-2-8-hd
voice_id:: Deep_Voice_Man
language:: en

## NN Voice: friendly-person-es
slug:: friendly-person-es
model:: minimax-speech-2-8-hd
voice_id:: Friendly_Person
language:: es

## NN Voice: deep-voice-man-es
slug:: deep-voice-man-es
model:: minimax-speech-2-8-hd
voice_id:: Deep_Voice_Man
language:: es

The dated reference catalog shipped by the `coNNtent` bluepriNNt. Prices were verified on
`2026-12-02` against WaveSpeed (TTS rates recorded on `2026-11-02`); a domaiNN SHOULD override
them with invoice values in its `model-catalog_NN.md` overlay. MiniMax system voice IDs
(`Friendly_Person`, `Deep_Voice_Man`) carry no language suffix — appending `_Es` returns HTTP 400.
A model the domaiNN does not allow is refused before spend.

### Avatar quality tiers

A *talking avatar* is a Layer with `type:: avatar`: a paid lip-sync clip of the character speaking
the Scene narration. It is a concept, not a model name. Its quality is chosen by **avatar quality
tier**; each tier names one `avatar_model` + `avatar_resolution` pair, written together in a
quality Preset (or on the Character). "Calidad alta / media / baja" names the tier.

| Tier | avatar_model | avatar_resolution | USD/s | Notes |
| --- | --- | --- | --- | --- |
| `high` | `pruna-ai/p-video-2-pro/avatar` | `768p` | 0.04 | alias `alta` |
| `medium` | `pruna-ai/p-video-2-pro/avatar` | `480p` | 0.02 | alias `media` |
| `low` | `wavespeed-ai/infinitetalk-fast` | `480p` | 0.015 | alias `baja`; advisory ~0.23 Mpx output (`480x480` square, `640x352` 16:9) |

`wavespeed-ai/infinitetalk` (`$0.03/s` at `480p`, `$0.06/s` at `720p`, measured `624x624` / `960x960`
square) is in no tier: it is `status:: blocked` by default; unlock it deliberately with
`--allow-model wavespeed-ai/infinitetalk` when its quality justifies 2–4x the fast model.
