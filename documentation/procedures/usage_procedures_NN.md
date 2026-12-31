---
level: 3
parent_spec:
  name: "procedures_V_0-14-1"
  url: "https://raw.githubusercontent.com/cogNNitive/cogNNitive-web/main/iNNfo/specs/bluepriNNts/procedures/spec_NN.md"
knowledge_version: "V_0-4-0"
title: "Using the Documentation Blueprint"
slots:
  - name: model
    kind: value
    required: true
    type: string
    label: Documentation model
    description: Path of the kNNowledge document this run builds on the Documentation bluepriNNt, under kNNowledge/.
---

# NN Procedure

## NN Procedure: Using the Documentation Blueprint
slug:: using-the-documentation-blueprint
short_name:: Build a documentation site
summary:: Getting started with the Documentation blueprint: create the DocSite, structure its sections and pages, configure the navbar and assets, then generate the Docsify suite.

Covers one documentation model from an empty blueprint to a generated Docsify suite. It does not cover writing the page content the model points to. It starts when a documentation site has to be published from a model.

### NN Step: Create the DocSite
slug:: create-the-docsite
step_type:: task
next:: @structure-sections-and-pages
output:: @documentation-model
tool:: @console
executor:: human
Add the `DocSite` element that anchors the site.

### NN Step: Structure Sections and Pages
slug:: structure-sections-and-pages
step_type:: task
next:: @configure-navbar-and-assets
input:: @documentation-model
output:: @documentation-model
tool:: @console
executor:: human
Populate the `Section` and `Page` elements in the order they should appear.

### NN Step: Configure Navbar and Assets
slug:: configure-navbar-and-assets
step_type:: task
next:: @generate-the-docsify-suite
input:: @documentation-model
output:: @documentation-model
tool:: @console
executor:: human
Add the `NavbarItem` and `Asset` elements the site needs.

### NN Step: Generate the Docsify Suite
slug:: generate-the-docsify-suite
step_type:: task
input:: @documentation-model
output:: @docsify-suite
call:: generate-complete-docsify-suite
tool:: @ai-agent
executor:: agent
Start the `generate-complete-docsify-suite` procedure, which emits the publishable site.

# NN Artifact

## NN Artifact: Documentation Model
slug:: documentation-model
kind:: file
at:: {model}
The active level 3 model built on the Documentation blueprint.

## NN Artifact: Docsify Suite
slug:: docsify-suite
kind:: file
verify:: human
Publishable documentation site (HTML, config, assets).

# NN Tools

## NN Tools: Console
slug:: console
The cogNNitive console used to author and inspect the model.

## NN Tools: AI Agent
slug:: ai-agent
Cognitive agent rendering the Docsify suite from the model.

# NN Roles

## NN Roles: Documentation Author
slug:: documentation-author
Owns the documentation model and its published output.
