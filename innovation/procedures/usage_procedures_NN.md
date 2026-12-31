---
level: 3
parent_spec:
  name: "procedures_V_0-14-1"
  url: "https://raw.githubusercontent.com/cogNNitive/cogNNitive-web/main/iNNfo/specs/bluepriNNts/procedures/spec_NN.md"
knowledge_version: "V_0-4-0"
title: "Using the Innovation Blueprint"
slots:
  - name: model
    kind: value
    required: true
    type: string
    label: Innovation model
    description: Path of the kNNowledge document this run builds on the Innovation bluepriNNt, under kNNowledge/.
---

# NN Procedure

## NN Procedure: Using the Innovation Blueprint
slug:: using-the-innovation-blueprint
short_name:: Build an innovation portfolio
summary:: Getting started with the Innovation blueprint: create a Program, capture Opportunities, shape Initiatives, then score the pipeline.

Covers one innovation model from an empty blueprint to a ranked set of initiatives. It does not
cover executing the initiatives it ranks. It starts when an innovation portfolio has to be run
and ranked and no innovation model exists yet.

`innovation-portfolio` is the Level 3 document `{model}`: the walk builds it, and once it holds a
Program, its opportunities and its initiatives, `score-innovation-pipeline` reads it.
`scored-pipeline` is the report that procedure writes, `reports/<program>_portfolio_scoring.md`, so
this guide owns no scoring of its own: its last step starts that run.

### NN Step: Create a Program
slug:: create-a-program
step_type:: task
next:: @capture-opportunities
output:: @innovation-portfolio
tool:: @console
executor:: human
Add the `Program` element that anchors the portfolio.

### NN Step: Capture Opportunities
slug:: capture-opportunities
step_type:: task
next:: @shape-initiatives
input:: @innovation-portfolio
output:: @innovation-portfolio
tool:: @console
executor:: human
Add `Opportunity` elements. Add the `Person` elements who surface or sponsor them.

### NN Step: Shape Initiatives
slug:: shape-initiatives
step_type:: task
next:: @score-the-innovation-pipeline
input:: @innovation-portfolio
output:: @innovation-portfolio
tool:: @console
executor:: human
Promote the strongest opportunities into `Initiative` elements with owners.

### NN Step: Score the Innovation Pipeline
slug:: score-the-innovation-pipeline
step_type:: task
input:: @innovation-portfolio
output:: @scored-pipeline
call:: score-innovation-pipeline
tool:: @ai-agent
executor:: agent
Start the `score-innovation-pipeline` procedure, which ranks the initiatives for investment, and
let it own the scoring. It reads the same `{model}`, once it holds a Program and at
least one Initiative; its output is
`innovation-portfolio-scoring-report`, which this walk names `scored-pipeline`. This step starts
that run and never scores on its own.

# NN Artifact

## NN Artifact: Innovation Portfolio
slug:: innovation-portfolio
kind:: file
at:: {model}
The active level 3 model built on the Innovation blueprint: the `Program` element that anchors
the portfolio, the `Person`, `Opportunity` and `Initiative` elements it carries. This walk builds
it, and `score-innovation-pipeline` reads it once it is ready to be scored.

## NN Artifact: Scored Pipeline
slug:: scored-pipeline
kind:: file
verify:: file:reports/*_portfolio_scoring.md
Ranked set of initiatives with investment recommendations. It is the
`innovation-portfolio-scoring-report` the `score-innovation-pipeline` procedure writes, named here
as the outcome of the whole walk.

# NN Tools

## NN Tools: Console
slug:: console
The cogNNitive console used to author and inspect the model.

## NN Tools: AI Agent
slug:: ai-agent
Cognitive agent scoring the pipeline against program goals.

# NN Roles

## NN Roles: Innovation Lead
slug:: innovation-lead
Owns the innovation program and its investment calls.
