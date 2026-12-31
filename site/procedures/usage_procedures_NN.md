---
level: 3
parent_spec:
  name: "procedures_V_0-14-1"
  url: "https://raw.githubusercontent.com/cogNNitive/cogNNitive-web/main/iNNfo/specs/bluepriNNts/procedures/spec_NN.md"
knowledge_version: "V_0-2-0"
title: "Using the Site Blueprint"
slots:
  - name: model
    kind: value
    required: true
    type: string
    label: Site model
    description: Path of the kNNowledge document this run builds on the Site bluepriNNt, under kNNowledge/.
---

# NN Procedure

## NN Procedure: Using the Site Blueprint
slug:: using-the-site-blueprint
short_name:: Using the site blueprint
summary:: Getting started with the Site blueprint: choose the preset that carries every visual decision, declare the routes and their sections, then generate the pages with the generator that ships inside this same package.

It starts when: Something has to be published as a website — a product, a course, a personal page — and the decision to make it look like something is still open.

### NN Step: Choose the Preset
slug:: choose-the-preset
step_type:: decision
next:: @declare-the-routes
output:: @site-preset
tool:: @console
executor:: human
decision:: Which of the six shipped presets carries this site? Open demo/ and compare them side by side rather than reading the token files one at a time; the choice sets every colour, type scale and spacing step the site will use.
Precondition: one preset file in `presets/` matches the tone the site needs. Record the answer in `primary_preset` on the `Site` element. Do not restate a colour, a font or a spacing value anywhere in the model: if a token is wrong, the preset file is wrong and the fix belongs there.

### NN Step: Declare the Routes
slug:: declare-the-routes
step_type:: task
next:: @generate-and-verify
input:: @site-preset
output:: @site-structure
output_status:: verified
tool:: @ai-agent
executor:: agent
Create one `Page` per route, with `page_path` in posix form and `page_purpose` written as a test the finished page must pass. Under each page, add the `Section` elements in reading order, then the `Component` elements each section is built from, with `component_source` pointing into `components/` of the embedded skill rather than at a file you invented.
A page whose `page_purpose` cannot be checked by a reader is not declared yet.

### NN Step: Generate and Verify
slug:: generate-and-verify
step_type:: task
input:: @site-structure
output:: @generated-site
output_status:: verified
tool:: @ai-agent
executor:: agent
Precondition: every page resolves its preset and every `component_source` exists. Generate the pages from the model with the `nn-site-generator` skill embedded in this package — one generated file per `Page`, sections in declaration order, tokens read from the preset named by `primary_preset` or by `preset_override`.
Then verify the result against the schema rather than against the previous render: every route in the model exists on disk, no route exists that the model does not declare, and no generated page carries an analytics tag while `analytics_provider` is `none`.

# NN Artifact

## NN Artifact: Site Preset
slug:: site-preset
kind:: element
verify:: human
The `Site` element of `{model}` with its `primary_preset` recorded.

## NN Artifact: Site Structure
slug:: site-structure
kind:: element
verify:: human
The `Page`, `Section` and `Component` elements of `{model}`.

## NN Artifact: Generated Site
slug:: generated-site
kind:: file
verify:: human
The generated pages, one file per `Page`.

# NN Tools

## NN Tools: Console
slug:: console
The domaiNN console, where a person records the preset.

## NN Tools: AI Agent
slug:: ai-agent
The agent that declares the structure and runs the `nn-site-generator` skill.
