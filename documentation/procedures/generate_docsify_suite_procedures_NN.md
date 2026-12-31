---
level: 3
parent_spec:
  name: "procedures_V_0-14-1"
  url: "https://raw.githubusercontent.com/cogNNitive/cogNNitive-web/main/iNNfo/specs/bluepriNNts/procedures/spec_NN.md"
knowledge_version: "V_0-4-0"
title: "Generate Docsify Suite Procedure"
slots:
  - name: model
    kind: value
    required: true
    type: string
    label: Documentation model
    description: Path of the kNNowledge document built on the Documentation bluepriNNt that this run reads.
---

# NN Procedure

## NN Procedure: Generate Complete Docsify Suite
slug:: generate-complete-docsify-suite
short_name:: Generate Docsify suite
summary:: Standard procedure to parse a documentation model, validate source markdown paths, and compile Docsify navigation (_sidebar.md, _navbar.md) and AI indexes (llms.txt, ai-index.yaml).

Compiles one documentation model into the Docsify navigation files and the AI indexes. It does not cover writing the pages the model points to. It starts when the documentation model changes or a site build is triggered.

### NN Step: Verify Documentation Model
slug:: verify-documentation-model
step_type:: task
next:: @audit-source-markdown-files
input:: {model}
output:: @validated-model-ast
output_status:: verified
tool:: @innfo-core-validator
executor:: agent
Verify that documentation_NN.md conforms to the documentation bluepriNNt and declares valid DocSite, Section, Page, NavbarItem and Asset concepts.

### NN Step: Audit Source Markdown Files
slug:: audit-source-markdown-files
step_type:: task
next:: @compile-sidebar-markdown
input:: @validated-model-ast
output:: @file-audit-report
output_status:: verified
tool:: @docsify-suite-generator-script
executor:: agent
Inspect every Page element in the model. Verify that the file its source_file field names exists on the local filesystem.

### NN Step: Compile Sidebar Markdown
slug:: compile-sidebar-markdown
step_type:: task
next:: @compile-navbar-markdown
input:: @file-audit-report
output:: @docsify-sidebar
output_status:: verified
tool:: @docsify-suite-generator-script
executor:: agent
Walk the Sections and Pages in their order. Write one Markdown list item per page into _sidebar.md, with its label and its route.

### NN Step: Compile Navbar Markdown
slug:: compile-navbar-markdown
step_type:: task
next:: @compile-ai-summary-and-index
input:: @validated-model-ast
output:: @docsify-navbar
output_status:: verified
tool:: @docsify-suite-generator-script
executor:: agent
Walk the NavbarItem entities in their order. Format each as a top-level navigation link or a dropdown menu in _navbar.md.

### NN Step: Compile AI Summary and Index
slug:: compile-ai-summary-and-index
step_type:: task
next:: @verify-output-suite
input:: @validated-model-ast
output:: @ai-index-and-llm-summary
output_status:: verified
tool:: @docsify-suite-generator-script
executor:: agent
Compile the DocSite descriptions, the Sections and the Page summaries into llms.txt and ai-index.yaml.

### NN Step: Verify Output Suite
slug:: verify-output-suite
step_type:: task
input:: @docsify-sidebar
output:: @verified-documentation-suite
output_status:: verified
tool:: @docsify-runtime-checker
executor:: agent
Check that the generated _sidebar.md and _navbar.md are non-empty and well formed. Confirm that every route matches the site and that no link is dead.

# NN Artifact

## NN Artifact: Validated Model AST
slug:: validated-model-ast
kind:: file
at:: runs/{run}/outputs/validated-model-ast/validated-model-ast.md
Parsed in-memory AST representing the documentation entities and field relationships.

## NN Artifact: File Audit Report
slug:: file-audit-report
kind:: file
at:: runs/{run}/outputs/file-audit-report/file-audit-report.md
Filesystem resolution status confirming every source markdown file is present.

## NN Artifact: Docsify Sidebar
slug:: docsify-sidebar
kind:: file
verify:: human
The generated _sidebar.md file consumed by Docsify to render the navigation menu.

## NN Artifact: Docsify Navbar
slug:: docsify-navbar
kind:: file
verify:: human
The generated _navbar.md file consumed by Docsify to render the top header navigation bar.

## NN Artifact: AI Index and LLM Summary
slug:: ai-index-and-llm-summary
kind:: file
verify:: human
The generated llms.txt and ai-index.yaml files consumed by AI agents and LLMs.

## NN Artifact: Verified Documentation Suite
slug:: verified-documentation-suite
kind:: file
at:: runs/{run}/outputs/verified-documentation-suite/verified-documentation-suite.md
Confirmation of clean navigation tree without dead links or missing routes.

# NN Tools

## NN Tools: iNNfo Core Validator
slug:: innfo-core-validator
The iNNfo validator (nn-core, behind the MCP validate tools) that checks the documentation model against its bluepriNNt.

## NN Tools: Docsify Suite Generator Script
slug:: docsify-suite-generator-script
The generator that reads a documentation model and writes _sidebar.md, _navbar.md, llms.txt and ai-index.yaml.

## NN Tools: Docsify Runtime Checker
slug:: docsify-runtime-checker
The check that the generated navigation files are non-empty, well formed and free of dead links.
