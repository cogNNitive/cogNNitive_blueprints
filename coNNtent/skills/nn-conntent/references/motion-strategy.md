# Motion strategy for coNNtent videos

Decision recorded for this domaiNN (`coNNtent_NN`) on 2026-12-02. It answers one question:
**where does movement come from in an episode whose visuals are still photographs?**

## Which movement route to use

Three routes exist. They are not alternatives to choose between freely: they form a ladder,
cheapest first, and each one has a different input.

| The beat has | Route | Declared as | Cost |
|---|---|---|---|
| a still image | `camera::` move | `camera:: dolly-in\|pull-back\|pan-left\|ken-burns` + `camera_intensity::` | free |
| HTML/CSS/GSAP content you author | authored composition | `animation` Layer (`init-animation.mjs`) | free |
| real action or a moving subject that no still can convey | generated video | `motion:: i2v` + `video_model::` on a `media` Layer | priced per second |

**Precedence when two routes could apply:**

1. If the beat has a generated still, the move wraps the still (`camera::` first). Never
   regenerate the beat as video to get movement; the still already carries the `prompt::`.
2. A beat that needs authored graphics on top of the still uses an `animation` Layer, which
   mounts the still as its `src` input and adds the composition around it.
3. `motion:: i2v` is only for a beat with no usable still, or where the movement IS the content
   (a subject performing an action). It is the paid path and goes through the spend guard.

All three render through HyperFrames: `camera::` and `transition::` emit GSAP tweens inside the
HyperFrames render pass, and an authored composition is a HyperFrames project mounted as a
sub-composition. There is no second renderer in this domain.

## Decision

Movement on a still comes first from the engine's **`camera::` move on the `media` Layer**
(`dolly-in`, `pull-back`, `pan-left`, `ken-burns`, with `camera_intensity:: low|medium|high`):
a render-time tween on the cached image, free, deterministic, and kept when `prompt::`
regenerates the still (HD-9). Anything richer is an **authored HyperFrames composition mounted as
an `animation` Layer** (`node scripts/init-animation.mjs <id> --template camera` scaffolds one
that takes the still as its `src` input). Generated video is the paid last resort: a `media`
Layer with `motion:: i2v` and `video_model::`, priced at compile and spent only through the
guard (HD-8).

## Why

1. **`animation` Layers are trimmed or looped to the narration length by the engine.** The
   blueprint says so (`spec_NN.md`, "Narration and Scene Duration"): with `narration:: on`, the
   measured narration sets the scene length and "a longer animation is trimmed and a shorter one
   is looped to the narration length". A `media` Layer has no such rule unless it sets
   `loop:: true`: a video shorter than the scene simply ends.
2. **Generated video costs money per second; a camera move costs nothing.** A measured example:
   Pruna `p-video-2-pro/image-to-video` at 768p costs **$0.175 per 5 s** ($0.035/s), while the
   same beat as `camera:: dolly-in` costs **$0**. When a clip is worth it, declare it on the
   Layer (`motion:: i2v`, `video_model::`, usually `loop:: true` so one short clip loops over
   the narration): `compile` prices it from the catalog (`capability:: video`) and registers it
   with the spend guard plan, so `budgetPerRunUsd`, `dailyCapUsd` and the ledger see it. Never
   call a provider's `run_model` (MCP or HTTP) for it out of band.
3. **A mounted composition is deterministic and seekable.** It is HTML, CSS and a paused GSAP
   timeline, so the render can seek it frame by frame and the result re-renders identically.

## Consuming a generated photo without losing `prompt::`

The photograph stays the Layer's `asset`, so the engine keeps owning it: `prompt::` still
regenerates the image on the next run, and the cache key is unchanged by the move. The camera
move is a *separate* wrapper that points at that asset — never a copy of the file, never a
re-generated frame, never an image pasted into the composition.

- The `media`/`image` Layer keeps `asset:: media/<beat>.png` and its `prompt::`, exactly as the
  image stage wrote it.
- The mount unit reads the asset through a relative path (`assets/media/<beat>.png` under the
  render project) and applies the move to that `<img>`. It never embeds a second copy, so a
  regenerated photo shows up in the next render with no extra step.
- Do not delete `prompt::` when adding motion: the prompt is what makes the still reproducible.
  A Layer with `prompt::` and a mounted move is still one asset with one price.
- An `animation` Layer may only be used for a beat that has no generated photo to keep; once a
  beat has a still, the move wraps the still.

## The mount contract (learned the hard way)

`scripts/lib/animations.mjs` refuses a project that sizes `#root` in pixels without a
`<template>` wrapper. The working shape for a project mounted as a sub-composition:

- `<template>` wrapping the style, the markup and the scripts.
- Inside it, an explicitly positioned stage:
  `<div class="stage" style="position:absolute;left:0;top:0;width:1920px;height:1080px">`.
- The root element carries `data-composition-id`, `data-duration`, `data-width` and
  `data-height`; a CSS rule sizing `#root` in pixels is what the guard rejects.
- One paused timeline registered as `window.__timelines["<composition-id>"]`.
- GSAP vendored next to the project (`vendor/gsap.min.js`), never loaded from a CDN.

`hyperframes check` on such a project alone reports `check_runtime_failure: no layout samples
run`, because the browser never instantiates a `<template>`. Check it with
`node scripts/init-animation.mjs --check <dir>` instead: it applies the engine's mount contract,
mounts the project as a sub-composition in a scratch root exactly as the engine does, and runs the
pinned `hyperframes check` on that root (HD-31). Start a new mount unit with
`node scripts/init-animation.mjs <id>` so it has this shape from the first line.

## Ready-made motion

`hyperframes catalog --query <words> --json` searches 448 installable blocks and components;
`hyperframes add <name> --dir=<project>` installs one as editable source. The ones that fit a
photographic beat:

| Item | Motion |
|---|---|
| `camera-dolly-zoom` | the camera travels while the field of view changes |
| `parallax-zoom` | the centre card scales while the neighbours separate |
| `cinemagraph` | a still photograph with a single living region |
| `focus-rack` | focus shifts between two planes |
| `camera-shake` | handheld, telephoto or rig shake for any wrapper |
| `svg-line-draw-loader` | a seekable stroke draw — a route being traced |
| `mk-line-graph` | a drawn series with dots popping along the draw front |

## Which scenes earn movement

The criterion is depth in the frame, a subject that can move, and a reason for the camera to
travel. Applied to a field-reporting episode:

- High: route/pins (05), field observation (01), hands recording (03), landscape (08).
- Medium: annotated map (04), two pairs of hands (07).
- Low: laptop, desk, binoculars — a light parallax is enough.
