---
level: 3
parent_spec:
  name: "procedures_V_0-14-1"
  url: "https://raw.githubusercontent.com/cogNNitive/cogNNitive-web/main/iNNfo/specs/bluepriNNts/procedures/spec_NN.md"
knowledge_version: "V_0-4-0"
title: "Audit Skill Gaps Procedure"
slots:
  - name: model
    kind: value
    required: true
    type: string
    label: Organization model
    description: Path of the kNNowledge document built on the Organization bluepriNNt that this run reads.
---

# NN Procedure

## NN Procedure: Audit Skill Gaps
slug:: audit-skill-gaps
short_name:: Audit skill gaps
summary:: Analyze required organizational functions, active positions, and assigned persons against their declared skills to identify competency shortages and hiring/training needs.

Covers the declared functions, positions, people and skills of an organization model, up to the gap report. It does not cover the hiring or training that report recommends. It starts when an organization model is loaded.

### NN Step: Map Functions to Positions
slug:: map-functions-to-positions
step_type:: task
next:: @evaluate-person-skills
input:: {model}
output:: @position-function-mapping
output_status:: verified
tool:: @ai-agent
executor:: agent
Read the functions-positions matrix and the positions-roles matrix. Establish the functional coverage and the accountability each seat requires.

### NN Step: Evaluate Person Skills
slug:: evaluate-person-skills
step_type:: task
next:: @generate-gap-report
input:: @position-function-mapping
output:: @evaluated-competencies
output_status:: verified
tool:: @ai-agent
executor:: agent
Compare the declared skills of the person in each position with the competencies its functions require.

### NN Step: Generate Gap Report
slug:: generate-gap-report
step_type:: task
input:: @evaluated-competencies
output:: @skill-gap-analysis-report
output_status:: verified
tool:: @ai-agent
executor:: agent
Format the skill deficiencies, the redundant coverage and the recruitment or training recommendations into a structured Markdown report.

# NN Artifact

## NN Artifact: Position Function Mapping
slug:: position-function-mapping
kind:: file
at:: runs/{run}/outputs/position-function-mapping/position-function-mapping.md
Intermediate matrix resolving responsibilities across seats.

## NN Artifact: Evaluated Competencies
slug:: evaluated-competencies
kind:: file
at:: runs/{run}/outputs/evaluated-competencies/evaluated-competencies.md
Scoring of individual skillsets against position requirements.

## NN Artifact: Skill Gap Analysis Report
slug:: skill-gap-analysis-report
kind:: file
at:: runs/{run}/outputs/skill-gap-analysis-report/skill-gap-analysis-report.md
Final comprehensive report listing missing competencies and hiring recommendations.

# NN Tools

## NN Tools: AI Agent
slug:: ai-agent
Cognitive agent capable of inspecting relational graphs and matrix intersections.

# NN Roles

## NN Roles: People Operations Lead
slug:: people-operations-lead
Evaluates and confirms the resulting skill gap findings and approves workforce adjustments.
