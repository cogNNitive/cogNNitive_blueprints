---
level: 3
parent_spec:
  name: "procedures_V_0-14-1"
  url: "https://raw.githubusercontent.com/cogNNitive/cogNNitive-web/main/iNNfo/specs/bluepriNNts/procedures/spec_NN.md"
knowledge_version: "V_0-4-0"
title: "Using the Organization Blueprint"
slots:
  - name: model
    kind: value
    required: true
    type: string
    label: Organization model
    description: Path of the kNNowledge document this run builds on the Organization bluepriNNt, under kNNowledge/.
---

# NN Procedure

## NN Procedure: Using the Organization Blueprint
slug:: using-the-organization-blueprint
short_name:: Build an organization model
summary:: Getting started with the Organization blueprint: create the Organization, add its roles, functions, positions, people and skills, then audit skill gaps and export the team directory.

Covers one organization model from an empty blueprint to a reviewed team directory. It does not cover the workforce decisions its gap report informs. It starts when a team or company structure has to be described.

### NN Step: Define the Organization
slug:: define-the-organization
step_type:: task
next:: @add-roles-functions-and-positions
output:: @organization-model
tool:: @console
executor:: human
Add the `Organization` element that anchors the model.

### NN Step: Add Roles, Functions and Positions
slug:: add-roles-functions-and-positions
step_type:: task
next:: @add-people-and-skills
input:: @organization-model
output:: @organization-model
tool:: @console
executor:: human
Populate the `Roles`, `Functions` and `Position` elements that describe the structure.

### NN Step: Add People and Skills
slug:: add-people-and-skills
step_type:: task
next:: @audit-skill-gaps
input:: @organization-model
output:: @organization-model
tool:: @console
executor:: human
Assign `Person` elements to positions. Capture the `Skills` those positions require.

### NN Step: Audit Skill Gaps
slug:: audit-skill-gaps
step_type:: task
next:: @export-the-team-directory
input:: @organization-model
output:: @skill-gap-report
call:: audit-skill-gaps
tool:: @ai-agent
executor:: agent
Start the `audit-skill-gaps` procedure, which flags missing or thin coverage per function.

### NN Step: Export the Team Directory
slug:: export-the-team-directory
step_type:: task
input:: @skill-gap-report
output:: @team-directory
call:: export-team-directory
tool:: @ai-agent
executor:: agent
Start the `export-team-directory` procedure, which produces the shareable directory.

# NN Artifact

## NN Artifact: Organization Model
slug:: organization-model
kind:: file
at:: {model}
The active level 3 model built on the Organization blueprint.

## NN Artifact: Skill Gap Report
slug:: skill-gap-report
kind:: file
at:: runs/{run}/outputs/skill-gap-report/skill-gap-report.md
Coverage analysis of required skills against assigned people.

## NN Artifact: Team Directory
slug:: team-directory
kind:: file
at:: runs/{run}/outputs/team-directory/team-directory.md
Shareable directory of people, positions and functions.

# NN Tools

## NN Tools: Console
slug:: console
The cogNNitive console used to author and inspect the model.

## NN Tools: AI Agent
slug:: ai-agent
Cognitive agent computing skill coverage and assembling the directory.

# NN Roles

## NN Roles: Organization Author
slug:: organization-author
Owns the organization model and its skill coverage decisions.
