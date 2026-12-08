---
level: 3
parent_spec:
  name: "procedures_V_0-9-0"
  url: "https://raw.githubusercontent.com/cogNNitive/cogNNitive-web/main/iNNfo/specs/bluepriNNts/procedures/spec_NN.md"
knowledge_version: "V_0-3-0"
title: "Using the Innovation Blueprint"
---

# NN Procedure

## NN Procedure: Using the Innovation Blueprint
slug:: using-the-innovation-blueprint
short_name:: Build an innovation portfolio
summary:: Getting started with the Innovation blueprint: create a Program, capture Opportunities, shape Initiatives, then score the pipeline.
inputs_required:: @innovation-portfolio
outputs_expected:: [@innovation-portfolio, @active-innovation-model, @scored-pipeline]

Covers one innovation model from an empty blueprint to a ranked set of initiatives. It does not
cover executing the initiatives it ranks. It starts when an innovation portfolio has to be run
and ranked and no innovation model exists yet.

`innovation-portfolio` and `active-innovation-model` are the same Level 3 document at two points
of the walk: the walk builds it, and once it holds a Program, its opportunities and its
initiatives, `score-innovation-pipeline` reads it. `scored-pipeline` is the report that procedure
writes, so this guide owns no scoring of its own: its last step starts that run.

### NN Work: Create a Program
slug:: create-a-program
step_type:: task
next:: @capture-opportunities
condition:: No innovation model exists yet
input:: @innovation-portfolio
output:: @innovation-portfolio
tool:: @console
executor:: human
scope:: internal
Add the `Program` element that anchors the portfolio.

### NN Work: Capture Opportunities
slug:: capture-opportunities
step_type:: task
next:: @shape-initiatives
condition:: Program created
input:: @innovation-portfolio
output:: @innovation-portfolio
tool:: @console
executor:: human
scope:: internal
Add `Opportunity` elements. Add the `Person` elements who surface or sponsor them.

### NN Work: Shape Initiatives
slug:: shape-initiatives
step_type:: task
next:: @score-the-innovation-pipeline
condition:: Opportunities captured
input:: @innovation-portfolio
output:: @innovation-portfolio
tool:: @console
executor:: human
scope:: internal
Promote the strongest opportunities into `Initiative` elements with owners.

### NN Work: Score the Innovation Pipeline
slug:: score-the-innovation-pipeline
step_type:: task
condition:: Initiatives shaped
input:: @innovation-portfolio
output:: @scored-pipeline
tool:: @ai-agent
executor:: agent
scope:: internal
Start the `score-innovation-pipeline` procedure, which ranks the initiatives for investment, and
let it own the scoring. Its input is `active-innovation-model`, which is this walk's
`innovation-portfolio` once it holds a Program and at least one Initiative; its output is
`innovation-portfolio-scoring-report`, which this walk names `scored-pipeline`. This step starts
that run and never scores on its own.

# NN Artifact

## NN Artifact: Innovation Portfolio
slug:: innovation-portfolio
kind:: element
at:: kNNowledge/<model>_innovation_NN.md
verify:: element:Program
The active level 3 model built on the Innovation blueprint: the `Program` element that anchors
the portfolio, the `Person`, `Opportunity` and `Initiative` elements it carries. This walk builds
it, and `active-innovation-model` is the same document once it is ready to be scored.

## NN Artifact: Scored Pipeline
slug:: scored-pipeline
kind:: file
at:: reports/<program>_portfolio_scoring.md
verify:: file:reports/*_portfolio_scoring.md
Ranked set of initiatives with investment recommendations. It is the
`innovation-portfolio-scoring-report` the `score-innovation-pipeline` procedure writes, named here
as the outcome of the whole walk.

# NN Tools

## NN Tools: Console
slug:: console
type:: manual
description:: The cogNNitive console used to author and inspect the model.

## NN Tools: AI Agent
slug:: ai-agent
type:: automated
description:: Cognitive agent scoring the pipeline against program goals.

# NN Roles

## NN Roles: Innovation Lead
slug:: innovation-lead
type:: author
description:: Owns the innovation program and its investment calls.
