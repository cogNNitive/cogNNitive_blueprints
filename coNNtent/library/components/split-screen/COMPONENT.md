---
name: split-screen
slot: b-roll
variables:
  - { name: text, type: string, default: "" }
  - { name: src, type: string, default: "" }
  - { name: left_src, type: string, default: "" }
  - { name: right_src, type: string, default: "" }
  - { name: left_text, type: string, default: "" }
  - { name: right_text, type: string, default: "" }
  - { name: position, type: string, default: "" }
  - { name: enter, type: string, default: "" }
  - { name: exit, type: string, default: "" }
  - { name: font, type: string, default: "" }
  - { name: accent, type: string, default: "" }
duration: scene
aspect: [16:9, 1:1, 9:16]
source: local
tokens: [colors.primary, colors.accent]
---

# split-screen

## When to use

Two subjects, one frame: before/after, two speakers, a comparison. Use it for a `media`
Layer whose `fit:: component:split-screen` names it, or as an `animation` Layer's
`asset:: component:split-screen`; it accepts every canvas, so pass it the assets rather
than an authored project.

## Variant prompt

A split variant with a full-bleed left panel and a caption-only right panel.
