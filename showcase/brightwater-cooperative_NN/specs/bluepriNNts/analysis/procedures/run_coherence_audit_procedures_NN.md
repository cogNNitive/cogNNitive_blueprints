---
level: 3
parent_spec:
  name: "procedures_V_0-14-1"
  url: "https://raw.githubusercontent.com/cogNNitive/cogNNitive-web/main/iNNfo/specs/bluepriNNts/procedures/spec_NN.md"
knowledge_version: "V_0-4-0"
title: "Run Coherence Audit Procedure"
slots:
  - name: model
    kind: value
    required: true
    type: string
    label: Analysis model
    description: Path of the kNNowledge document built on the Analysis bluepriNNt that this run reads.
---

# NN Procedure

## NN Procedure: Run Coherence Audit
slug:: run-coherence-audit
short_name:: Run coherence audit
summary:: Examine all declared assumptions, risks, keys, and coherence checks to ensure every critical vulnerability has an assigned mitigation or validation experiment.

Covers the whole analysis model, from its declared assumptions, risks and keys to the report that lists the unmitigated ones. It does not cover applying the remediation it recommends. It starts when an analysis model is loaded.

### NN Step: Map Assumptions to Risks
slug:: map-assumptions-to-risks
step_type:: task
next:: @verify-experiment-coverage
input:: {model}
output:: @assumptions-risk-map
output_status:: verified
tool:: @ai-agent
executor:: agent
Read the assumptions-risks matrix. Isolate each unmitigated high-impact risk that threatens a core hypothesis of the business model.

### NN Step: Verify Experiment Coverage
slug:: verify-experiment-coverage
step_type:: task
next:: @compile-audit-findings
input:: @assumptions-risk-map
output:: @experiment-validation-coverage
output_status:: verified
tool:: @ai-agent
executor:: agent
Check the experiments-assumptions matrix. Note each high-uncertainty assumption that has no scheduled experiment behind it.

### NN Step: Compile Audit Findings
slug:: compile-audit-findings
step_type:: task
input:: @experiment-validation-coverage
output:: @strategic-coherence-audit
output_status:: verified
tool:: @ai-agent
executor:: agent
Format the coherence findings, the orphaned risks, the unverified assumptions and the suggested remediation steps into one audit report.

# NN Artifact

## NN Artifact: Assumptions Risk Map
slug:: assumptions-risk-map
kind:: file
at:: runs/{run}/outputs/assumptions-risk-map/assumptions-risk-map.md
Evaluated matrix intersections of risks threatening core assumptions.

## NN Artifact: Experiment Validation Coverage
slug:: experiment-validation-coverage
kind:: file
at:: runs/{run}/outputs/experiment-validation-coverage/experiment-validation-coverage.md
Verification of experimental evidence supporting model hypotheses.

## NN Artifact: Strategic Coherence Audit
slug:: strategic-coherence-audit
kind:: file
at:: runs/{run}/outputs/strategic-coherence-audit/strategic-coherence-audit.md
Final strategic review document in GitHub Flavored Markdown.

# NN Tools

## NN Tools: AI Agent
slug:: ai-agent
Cognitive agent verifying multi-dimensional matrix completeness.

# NN Roles

## NN Roles: Strategic Auditor
slug:: strategic-auditor
Signs off on strategic model soundness and validation roadmaps.
