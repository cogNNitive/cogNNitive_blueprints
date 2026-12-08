---
level: 3
parent_spec:
  name: "procedures_V_0-9-0"
  url: "https://raw.githubusercontent.com/cogNNitive/cogNNitive-web/main/iNNfo/specs/bluepriNNts/procedures/spec_NN.md"
knowledge_version: "V_0-3-0"
title: "Score Innovation Pipeline Procedure"
---

# NN Procedure

## NN Procedure: Score Innovation Pipeline
slug:: score-innovation-pipeline
short_name:: Score innovation pipeline
summary:: Evaluate all declared Opportunities and Initiatives across the innovation program to score feasibility, strategic impact, and lifecycle gate readiness.
inputs_required:: @active-innovation-model
outputs_expected:: @innovation-portfolio-scoring-report

Covers every declared Opportunity and Initiative of an innovation program, up to the portfolio
scoring report. It does not cover funding the initiatives it ranks. It starts when an innovation
model exists in the domaiNN with a `Program` element and at least one `Initiative` element.

`active-innovation-model` is that model, read and never written here: a run only reads it. The
three steps produce a ranking, a score set and a report, and the report is the only one a person
keeps.

### NN Work: Triage Opportunity Pipeline
slug:: triage-opportunity-pipeline
step_type:: task
next:: @score-active-initiatives
condition:: Procedure starts
input:: @active-innovation-model
output:: @prioritized-opportunities
output_status:: verified
tool:: @ai-agent
executor:: agent
scope:: internal
Read each opportunity's status, its proposer link and its target market. Rank the incoming ideas by strategic alignment and urgency.

### NN Work: Score Active Initiatives
slug:: score-active-initiatives
step_type:: task
next:: @generate-portfolio-report
condition:: Opportunities triaged
input:: @prioritized-opportunities
output:: @initiative-health-scores
output_status:: verified
tool:: @ai-agent
executor:: agent
scope:: internal
Assess the budget, the milestones, the learnings and the Persevere, Pivot or Stop decision of every active initiative.

### NN Work: Generate Portfolio Report
slug:: generate-portfolio-report
step_type:: task
condition:: Initiatives scored
input:: @initiative-health-scores
output:: @innovation-portfolio-scoring-report
output_status:: verified
tool:: @ai-agent
executor:: agent
scope:: internal
Format the innovation pipeline funnel, the stage-gate progression and the resource allocation recommendations into an executive briefing.

# NN Artifact

## NN Artifact: Active Innovation Model
slug:: active-innovation-model
kind:: element
at:: kNNowledge/<model>_innovation_NN.md
verify:: element:Program
The active level 3 innovation model of the domaiNN: its `Program` element, the `Person`
elements who surface or sponsor opportunities, the `Opportunity` elements and the `Initiative`
elements. This procedure reads it and never writes it.

## NN Artifact: Prioritized Opportunities
slug:: prioritized-opportunities
kind:: element
at:: the section of the portfolio scoring report that ranks the opportunities
verify:: human
Evaluated funnel ranking of innovation opportunities, each with its strategic alignment and
urgency, in the order the pipeline triage produced.

## NN Artifact: Initiative Health Scores
slug:: initiative-health-scores
kind:: element
at:: the initiative section of the portfolio scoring report
verify:: human
Scoring of initiative progress and strategic milestones: budget, milestones, learnings and the
Persevere, Pivot or Stop decision of every active initiative.

## NN Artifact: Innovation Portfolio Scoring Report
slug:: innovation-portfolio-scoring-report
kind:: file
at:: reports/<program>_portfolio_scoring.md
verify:: file:reports/*_portfolio_scoring.md
Final portfolio evaluation report in GitHub Flavored Markdown: the innovation pipeline funnel,
the stage-gate progression and the resource allocation recommendations, as an executive
briefing.


# NN Tools

## NN Tools: AI Agent
slug:: ai-agent
type:: automated
description:: Cognitive agent computing stage-gate portfolio scores.

# NN Roles

## NN Roles: Innovation Program Director
slug:: innovation-program-directortype:: maintainer
description:: Directs the innovation strategy and allocates portfolio funding.
