---
level: 3
parent_spec:
  name: "procedures_V_0-14-1"
  url: "https://raw.githubusercontent.com/cogNNitive/cogNNitive-web/main/iNNfo/specs/bluepriNNts/procedures/spec_NN.md"
knowledge_version: "V_0-4-0"
title: "Score Innovation Pipeline Procedure"
slots:
  - name: model
    kind: value
    required: true
    type: string
    label: Innovation model
    description: Path of the kNNowledge document built on the Innovation bluepriNNt that this run reads.
---

# NN Procedure

## NN Procedure: Score Innovation Pipeline
slug:: score-innovation-pipeline
short_name:: Score innovation pipeline
summary:: Evaluate all declared Opportunities and Initiatives across the innovation program to score feasibility, strategic impact, and lifecycle gate readiness.

Covers every declared Opportunity and Initiative of an innovation program, up to the portfolio
scoring report. It does not cover funding the initiatives it ranks. It starts when an innovation
model exists in the domaiNN with a `Program` element and at least one `Initiative` element.

`{model}` is that model, read and never written here: a run only reads it. The
three steps produce a ranking, a score set and a report, and the report is the only one a person
keeps.

### NN Step: Triage Opportunity Pipeline
slug:: triage-opportunity-pipeline
step_type:: task
next:: @score-active-initiatives
input:: {model}
output:: @prioritized-opportunities
output_status:: verified
tool:: @ai-agent
executor:: agent
Read each opportunity's status, its proposer link and its target market. Rank the incoming ideas by strategic alignment and urgency.

### NN Step: Score Active Initiatives
slug:: score-active-initiatives
step_type:: task
next:: @generate-portfolio-report
input:: @prioritized-opportunities
output:: @initiative-health-scores
output_status:: verified
tool:: @ai-agent
executor:: agent
Assess the budget, the milestones, the learnings and the Persevere, Pivot or Stop decision of every active initiative.

### NN Step: Generate Portfolio Report
slug:: generate-portfolio-report
step_type:: task
input:: @initiative-health-scores
output:: @innovation-portfolio-scoring-report
output_status:: verified
tool:: @ai-agent
executor:: agent
Format the innovation pipeline funnel, the stage-gate progression and the resource allocation recommendations into an executive briefing.

# NN Artifact

## NN Artifact: Prioritized Opportunities
slug:: prioritized-opportunities
kind:: file
at:: runs/{run}/outputs/prioritized-opportunities/prioritized-opportunities.md
Evaluated funnel ranking of innovation opportunities, each with its strategic alignment and
urgency, in the order the pipeline triage produced.

## NN Artifact: Initiative Health Scores
slug:: initiative-health-scores
kind:: file
at:: runs/{run}/outputs/initiative-health-scores/initiative-health-scores.md
Scoring of initiative progress and strategic milestones: budget, milestones, learnings and the
Persevere, Pivot or Stop decision of every active initiative.

## NN Artifact: Innovation Portfolio Scoring Report
slug:: innovation-portfolio-scoring-report
kind:: file
verify:: file:reports/*_portfolio_scoring.md
Final portfolio evaluation report in GitHub Flavored Markdown, written to
`reports/<program>_portfolio_scoring.md`: the innovation pipeline funnel,
the stage-gate progression and the resource allocation recommendations, as an executive
briefing.

# NN Tools

## NN Tools: AI Agent
slug:: ai-agent
Cognitive agent computing stage-gate portfolio scores.

# NN Roles

## NN Roles: Innovation Program Director
slug:: innovation-program-director
Directs the innovation strategy and allocates portfolio funding.
