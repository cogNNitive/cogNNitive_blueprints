---
level: 3
parent_spec:
  name: "procedures_V_0-14-1"
  url: "https://raw.githubusercontent.com/cogNNitive/cogNNitive-web/main/iNNfo/specs/bluepriNNts/procedures/spec_NN.md"
knowledge_version: "V_0-4-0"
title: "Calculate Critical Path Procedure"
slots:
  - name: model
    kind: value
    required: true
    type: string
    label: Projects model
    description: Path of the kNNowledge document built on the Projects bluepriNNt that this run reads.
---

# NN Procedure

## NN Procedure: Calculate Critical Path
slug:: calculate-critical-path
short_name:: Calculate the critical path
summary:: Traverse task dependency chains, deliverable milestones, and risk impacts to compute the critical path sequence and bottleneck points.

Covers one projects model from its task dependencies to a critical path analysis of the schedule. It does not cover planning the tasks it reads, and it does not cover mitigating the risks it highlights. It starts when a projects model with task dependencies is loaded.

### NN Step: Build Dependency Graph
slug:: build-dependency-graph
step_type:: task
next:: @compute-path-durations
input:: {model}
output:: @project-dependency-graph
output_status:: verified
tool:: @ai-agent
executor:: agent
Read every `depends_on` and `milestone_ref` reference across the Task and Deliverable elements. Build a directed graph from them that holds no cycle.

### NN Step: Compute Path Durations
slug:: compute-path-durations
step_type:: task
next:: @highlight-critical-risks
input:: @project-dependency-graph
output:: @schedule-sequences
output_status:: verified
tool:: @ai-agent
executor:: agent
Calculate the longest path across each project phase. Identify the zero-slack activities that set the final delivery date.

### NN Step: Highlight Critical Risks
slug:: highlight-critical-risks
step_type:: task
input:: @schedule-sequences
output:: @critical-path-analysis
output_status:: verified
tool:: @ai-agent
executor:: agent
Cross-reference the critical path tasks with the risks-milestones matrix. Write an executive schedule risk summary that carries a mitigation step for each risk.

# NN Artifact

## NN Artifact: Project Dependency Graph
slug:: project-dependency-graph
kind:: file
at:: runs/{run}/outputs/project-dependency-graph/project-dependency-graph.md
Resolved topological sequence of project activities.

## NN Artifact: Schedule Sequences
slug:: schedule-sequences
kind:: file
at:: runs/{run}/outputs/schedule-sequences/schedule-sequences.md
Calculated phase durations and slack times.

## NN Artifact: Critical Path Analysis
slug:: critical-path-analysis
kind:: file
at:: runs/{run}/outputs/critical-path-analysis/critical-path-analysis.md
Final critical path schedule report in Markdown format.

# NN Tools

## NN Tools: AI Agent
slug:: ai-agent
Cognitive agent computing graph topological sorts and schedule slack.

# NN Roles

## NN Roles: Technical Project Lead
slug:: technical-project-lead
Oversees project execution and enforces critical path schedule constraints.
