---
level: 3
parent_spec:
  name: "procedures_V_0-14-1"
  url: "https://raw.githubusercontent.com/cogNNitive/cogNNitive-web/main/iNNfo/specs/bluepriNNts/procedures/spec_NN.md"
knowledge_version: "V_0-4-0"
title: "Generate Project Status Report Procedure"
slots:
  - name: model
    kind: value
    required: true
    type: string
    label: Projects model
    description: Path of the kNNowledge document built on the Projects bluepriNNt that this run reads.
---

# NN Procedure

## NN Procedure: Generate Project Status Report
slug:: generate-project-status-report
short_name:: Generate a status report
summary:: Synthesize milestone completion, active deliverable progress, open risks, and task assignments into an executive project health report.

Covers one projects model from its milestone markers to an executive health briefing. It does not cover collecting the milestones it reads, and it does not cover acting on the risks the report names. It starts when a projects model with milestone and deliverable elements is loaded.

### NN Step: Aggregate Milestone Progress
slug:: aggregate-milestone-progress
step_type:: task
next:: @compile-health-dashboard
input:: {model}
output:: @milestone-status-metrics
output_status:: verified
tool:: @ai-agent
executor:: agent
Evaluate the milestone `completion` and `health` markers. Measure each deliverable against its target schedule date.

### NN Step: Compile Health Dashboard
slug:: compile-health-dashboard
step_type:: task
input:: @milestone-status-metrics
output:: @project-status-report
output_status:: verified
tool:: @ai-agent
executor:: agent
Format milestone progress, open blockers, upcoming deadlines and risk mitigation status into one executive briefing.

# NN Artifact

## NN Artifact: Milestone Status Metrics
slug:: milestone-status-metrics
kind:: file
at:: runs/{run}/outputs/milestone-status-metrics/milestone-status-metrics.md
Quantitative summary of completed vs pending milestones.

## NN Artifact: Project Status Report
slug:: project-status-report
kind:: file
at:: runs/{run}/outputs/project-status-report/project-status-report.md
Final status briefing document in GitHub Flavored Markdown.

# NN Tools

## NN Tools: AI Agent
slug:: ai-agent
Cognitive agent generating structured project analytics.

# NN Roles

## NN Roles: Delivery Lead
slug:: delivery-lead
Signs off on project status briefings and communicates milestone progress.
