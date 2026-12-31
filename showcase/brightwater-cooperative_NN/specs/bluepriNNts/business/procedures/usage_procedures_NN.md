---
level: 3
parent_spec:
  name: "procedures_V_0-14-1"
  url: "https://raw.githubusercontent.com/cogNNitive/cogNNitive-web/main/iNNfo/specs/bluepriNNts/procedures/spec_NN.md"
knowledge_version: "V_0-4-0"
title: "Using the Business Blueprint"
slots:
  - name: model
    kind: value
    required: true
    type: string
    label: Business model
    description: Path of the kNNowledge document this run builds on the Business bluepriNNt, under kNNowledge/.
---

# NN Procedure

## NN Procedure: Using the Business Blueprint
slug:: using-the-business-blueprint
short_name:: Build a business model
summary:: Getting started with the Business blueprint: describe the business, then compose its sub-models (Analysis, Organization, Projects, Metrics) and run the procedures those include.

Covers one business model from an empty blueprint to populated sub-models and the inherited procedures that run across them. It does not cover the guidance inside the business-model, analysis, organization, projects and metrics apps. It starts when a business has to be described end to end.

### NN Step: Open the Business Model
slug:: open-the-business-model
step_type:: task
next:: @describe-the-business
output:: @business-model
tool:: @console
executor:: human
Create a model on the Business blueprint. Its index pulls in the business-model, analysis, organization, projects and metrics apps.

### NN Step: Describe the Business
slug:: describe-the-business
step_type:: task
next:: @model-organization-and-people
input:: @business-model
output:: @business-model
tool:: @console
executor:: human
Fill the business-model concepts: summary, market, value propositions, solutions, marketing, team, objectives, operations, finance and legal.

### NN Step: Model Organization and People
slug:: model-organization-and-people
step_type:: task
next:: @plan-projects
input:: @business-model
output:: @business-model
tool:: @console
executor:: human
Populate the Organization concepts inherited from the organization app: roles, functions, positions, people and skills.

### NN Step: Plan Projects
slug:: plan-projects
step_type:: task
next:: @set-metrics-and-goals
input:: @business-model
output:: @business-model
tool:: @console
executor:: human
Populate the Projects concepts inherited from the projects app: phases, milestones, deliverables, tasks and risks.

### NN Step: Set Metrics and Goals
slug:: set-metrics-and-goals
step_type:: task
next:: @run-included-procedures
input:: @business-model
output:: @business-model
tool:: @console
executor:: human
Populate the Metrics concepts (metrics, variables, evolution, scenario) and the goals matrix.

### NN Step: Run Included Procedures
slug:: run-included-procedures
step_type:: task
input:: @business-model
output:: @validated-business-model
tool:: @ai-agent
executor:: agent
Run the inherited procedures as the model matures: `run-coherence-audit`, `prioritize-experiments`, `audit-skill-gaps`, `export-team-directory`, `calculate-critical-path`, `generate-project-status-report`.

# NN Artifact

## NN Artifact: Business Model
slug:: business-model
kind:: file
at:: {model}
The active level 3 model built on the Business blueprint.

## NN Artifact: Validated Business Model
slug:: validated-business-model
kind:: file
at:: runs/{run}/outputs/validated-business-model/validated-business-model.md
Business model whose sub-models are populated and whose procedures have run.

# NN Tools

## NN Tools: Console
slug:: console
The cogNNitive console used to author and inspect the model.

## NN Tools: AI Agent
slug:: ai-agent
Cognitive agent running the inherited procedures across the sub-models.

# NN Roles

## NN Roles: Business Author
slug:: business-author
Owns the business model across all of its sub-models.
