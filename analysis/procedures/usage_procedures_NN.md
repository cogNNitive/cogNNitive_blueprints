---
level: 3
parent_spec:
  name: "procedures_V_0-14-1"
  url: "https://raw.githubusercontent.com/cogNNitive/cogNNitive-web/main/iNNfo/specs/bluepriNNts/procedures/spec_NN.md"
knowledge_version: "V_0-4-0"
title: "Using the Analysis Blueprint"
slots:
  - name: model
    kind: value
    required: true
    type: string
    label: Analysis model
    description: Path of the kNNowledge document this run builds on the Analysis bluepriNNt, under kNNowledge/.
---

# NN Procedure

## NN Procedure: Using the Analysis Blueprint
slug:: using-the-analysis-blueprint
short_name:: Build an analysis model
summary:: Getting started with the Analysis blueprint: create an Analysis model, declare its assumptions, risks, keys and suggestions, then validate coherence and prioritise the experiments worth running.

Covers one analysis model from an empty blueprint to a ranked experiment backlog. It does not cover running the experiments it prioritises. It starts when the assumptions and risks behind a model need stress-testing.

### NN Step: Create the Analysis
slug:: create-the-analysis
step_type:: task
next:: @declare-assumptions-and-risks
output:: @analysis-model
tool:: @console
executor:: human
Add an `Analysis` element. Populate the `Assumptions`, `Risks`, `Keys` and `Suggestions` elements that the index declares.

### NN Step: Declare Assumptions and Risks
slug:: declare-assumptions-and-risks
step_type:: task
next:: @validate-coherence
input:: @analysis-model
output:: [@analysis-model, @assumptions-risk-map]
tool:: @ai-agent
executor:: agent
Map every assumption to the risks that would break it in the assumptions-risks matrix.

### NN Step: Validate Coherence
slug:: validate-coherence
step_type:: task
next:: @run-the-coherence-audit
input:: @assumptions-risk-map
output:: [@analysis-model, @validated-analysis]
tool:: @ai-agent
executor:: agent
Fill the validation coherence checks so every high-impact risk carries a mitigation or an experiment.

### NN Step: Run the Coherence Audit
slug:: run-the-coherence-audit
step_type:: task
next:: @prioritize-experiments
input:: @validated-analysis
output:: @strategic-coherence-audit
call:: run-coherence-audit
tool:: @ai-agent
executor:: agent
Start the `run-coherence-audit` procedure, which surfaces the orphaned risks and the unverified assumptions.

### NN Step: Prioritize Experiments
slug:: prioritize-experiments
step_type:: task
input:: @strategic-coherence-audit
output:: @prioritized-experiments
call:: prioritize-experiments
tool:: @ai-agent
executor:: agent
Start the `prioritize-experiments` procedure, which ranks the experiments by impact and uncertainty.

# NN Artifact

## NN Artifact: Analysis Model
slug:: analysis-model
kind:: file
at:: {model}
The active level 3 model built on the Analysis blueprint.

## NN Artifact: Assumptions Risk Map
slug:: assumptions-risk-map
kind:: file
at:: runs/{run}/outputs/assumptions-risk-map/assumptions-risk-map.md
Evaluated matrix intersections of risks threatening core assumptions.

## NN Artifact: Validated Analysis
slug:: validated-analysis
kind:: file
at:: runs/{run}/outputs/validated-analysis/validated-analysis.md
Analysis whose high-impact risks each carry a mitigation or experiment.

## NN Artifact: Strategic Coherence Audit
slug:: strategic-coherence-audit
kind:: file
at:: runs/{run}/outputs/strategic-coherence-audit/strategic-coherence-audit.md
Audit report of orphaned risks and unverified assumptions.

## NN Artifact: Prioritized Experiments
slug:: prioritized-experiments
kind:: file
at:: runs/{run}/outputs/prioritized-experiments/prioritized-experiments.md
Experiments ranked by impact and uncertainty.

# NN Tools

## NN Tools: Console
slug:: console
The cogNNitive console used to author and inspect the model.

## NN Tools: AI Agent
slug:: ai-agent
Cognitive agent verifying matrix completeness and drafting the audit.

# NN Roles

## NN Roles: Analysis Author
slug:: analysis-author
Owns the analysis model and signs off on its validation roadmap.
