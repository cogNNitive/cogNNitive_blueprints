---
level: 3
parent_spec:
  name: "procedures_V_0-14-1"
  url: "https://raw.githubusercontent.com/cogNNitive/cogNNitive-web/main/iNNfo/specs/bluepriNNts/procedures/spec_NN.md"
knowledge_version: "V_0-4-0"
title: "Using the Visual Catalog Blueprint"
slots:
  - name: model
    kind: value
    required: true
    type: string
    label: Visual catalog
    description: Path of the kNNowledge document this run builds on the visual-catalog bluepriNNt, under kNNowledge/.
---

# NN Procedure

## NN Procedure: Using the Visual Catalog Blueprint
slug:: using-the-visual-catalog-blueprint
short_name:: Curate a visual catalog
summary:: Getting started with the Visual Catalog blueprint: create catalog entries, define their categories, attach evidence, then ingest the catalog.

Covers one visual catalog model from its first `Entry` to a normalized catalog with its provenance recorded. It does not cover the vision extraction and dedupe the ingestion procedure owns, and it does not cover a taxonomy shared with another catalog. It starts when a visual asset catalog has to be curated.

### NN Step: Create Catalog Entries
slug:: create-catalog-entries
step_type:: task
next:: @define-categories
output:: @visual-catalog-model
tool:: @console
executor:: human
Add an `Entry` element for each asset the catalog must carry.

### NN Step: Define Categories
slug:: define-categories
step_type:: task
next:: @attach-evidence
input:: @visual-catalog-model
output:: @visual-catalog-model
tool:: @console
executor:: human
Add the `Category` elements. Assign each entry to a category.

### NN Step: Attach Evidence
slug:: attach-evidence
step_type:: task
next:: @ingest-the-visual-catalog
input:: @visual-catalog-model
output:: @visual-catalog-model
tool:: @console
executor:: human
Attach the `Evidence` elements, with the source path and hashes, that back each entry.

### NN Step: Ingest the Visual Catalog
slug:: ingest-the-visual-catalog
step_type:: task
input:: @visual-catalog-model
output:: @ingested-catalog
call:: ingest-visual-catalog
tool:: @ai-agent
executor:: agent
Start a run of the `ingest-visual-catalog` procedure. That run normalizes the assets and records their provenance.

# NN Artifact

## NN Artifact: Visual Catalog Model
slug:: visual-catalog-model
kind:: file
at:: {model}
The active level 3 model built on the Visual Catalog blueprint.

## NN Artifact: Ingested Catalog
slug:: ingested-catalog
kind:: file
at:: {model}
Normalized catalog with entries, categories and evidence.

# NN Tools

## NN Tools: Console
slug:: console
The cogNNitive console used to author and inspect the model.

## NN Tools: AI Agent
slug:: ai-agent
Cognitive agent normalizing assets and recording provenance.

# NN Roles

## NN Roles: Catalog Curator
slug:: catalog-curator
Owns the catalog taxonomy and evidence quality.
