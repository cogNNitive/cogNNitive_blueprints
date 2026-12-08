---
level: 3
parent_spec:
  name: "procedures_V_0-9-0"
  url: "https://raw.githubusercontent.com/cogNNitive/cogNNitive-web/main/iNNfo/specs/bluepriNNts/procedures/spec_NN.md"
knowledge_version: "V_0-1-0"
title: "Innovation Procedure Catalog"
---

# NN Procedure

## NN Procedure: Innovation Procedure Catalog
slug:: innovation-procedure-catalog
short_name:: Route an innovation procedure
summary:: The index of the two innovation procedures: what each consumes and produces, how they connect, and which artifacts end the walk.
inputs_required:: @innovation-portfolio
outputs_expected:: @innovation-procedure-index
Covers the routing between the two procedures of the innovation bluepriNNt. It does not cover
running them. It is the table a caller reads before starting one, so a person never starts the
scoring procedure on a model that holds no Program and no Initiative.

| id | short name | path | consumes | produces | level |
|----|-----------|------|----------|----------|-------|
| `usage` | Build an innovation portfolio | `usage_procedures_NN.md` | `innovation-portfolio` | `innovation-portfolio`, `active-innovation-model`, `scored-pipeline` | domaiNN |
| `score-innovation-pipeline` | Score innovation pipeline | `score_innovation_pipeline_procedures_NN.md` | `active-innovation-model` | `prioritized-opportunities`, `initiative-health-scores`, `innovation-portfolio-scoring-report` | domaiNN |

### NN Work: Build the portfolio, then score it
slug:: build-the-portfolio-then-score-it
step_type:: task
condition:: No innovation model exists yet
input:: @innovation-portfolio
output:: @innovation-procedure-index
tool:: @ai-agent
executor:: agent
scope:: internal
Read the table above before starting anything. Run `usage` first: it builds the model and starts
the scoring run. `score-innovation-pipeline` is never the first thing a person runs, because it
reads a model that already holds a Program and at least one Initiative.

## One document, two names

`innovation-portfolio` and `active-innovation-model` are the same Level 3 document at two points
of the walk. The first names what the walk builds; the second names the same document once it is
ready to be scored. Keeping both names is deliberate: the walk owns authoring, the scoring
procedure owns reading, and neither writes the other's stage.

`scored-pipeline` and `innovation-portfolio-scoring-report` are likewise one report seen from two
sides. `usage` names the outcome of the whole walk; the scoring procedure names the file it
writes. A caller should never expect two files.

## Terminal artifacts

`scored-pipeline`, `innovation-portfolio-scoring-report`, `innovation-procedure-index`

All three end the walk on purpose: nothing downstream consumes the final report, because it is
the final report, and nothing consumes this index, because it is the index. Naming them here
keeps a review from reading a real leaf as a dangling stage. The two reports are declared once,
in the procedure that produces each, never in this index.

# NN Artifact

## NN Artifact: Innovation Portfolio
slug:: innovation-portfolio
kind:: element
at:: kNNowledge/<model>_innovation_NN.md
verify:: element:Program
The active level 3 model built on the Innovation blueprint: the `Program` element that anchors the
portfolio, and the `Person`, `Opportunity` and `Initiative` elements it carries.

## NN Artifact: Innovation Procedure Index
slug:: innovation-procedure-index
kind:: element
at:: this catalog document, its routing table
verify:: human
The routing table above: the two ids, what each consumes and produces, and the order that keeps
the scoring run behind the portfolio the walk builds.

# NN Tools

## NN Tools: AI Agent
slug:: ai-agent
type:: automated
description:: The agent that reads this index and starts the procedure the table names.

