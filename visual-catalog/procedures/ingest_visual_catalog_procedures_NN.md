---
level: 3
parent_spec:
  name: "procedures_V_0-14-1"
  url: "https://raw.githubusercontent.com/cogNNitive/cogNNitive-web/main/iNNfo/specs/bluepriNNts/procedures/spec_NN.md"
knowledge_version: "V_0-6-0"
title: "Ingest Visual Catalog Procedure"
slots:
  - name: model
    kind: value
    required: true
    type: string
    label: Visual catalog
    description: Path of the kNNowledge document on the visual-catalog bluepriNNt that receives the entries.
  - name: import_dir
    kind: value
    required: false
    default: "sources/import"
    type: string
    label: Image folder
    description: Folder that holds the raw images to ingest.
---

# NN Procedure

## NN Procedure: Ingest Visual Catalog
slug:: ingest-visual-catalog
short_name:: Ingest a visual catalog
category:: ingestion
summary:: Turn raw visual sources into a validated `visual-catalog` catalogue: stage raw images in sources/import/, establish provenance via co-located sidecars and original_ref, extract Entries/Categories/Evidence, deduplicate by stable keys, upsert idempotently, wire the Entry x Evidence cells and markers, then validate and report.
Covers one catalog ingestion from raw images staged in `sources/import/` to a validated `visual-catalog` document and its ingestion report. It does not cover the generic image staging, sidecar provenance and vision extraction that the `import_and_analyze_visual_source` procedure of the `sources` bluepriNNt owns; this procedure references that one and never duplicates it. It starts when visual files sit in `sources/import/` and a target catalogue document exists.

### NN Step: Normalize Source
slug:: normalize-source
step_type:: task
next:: @derive-and-optimize-derivative
input:: {import_dir}
output:: @normalized-source
output_status:: verified
tool:: @nn-sources-ingestion-engine
executor:: agent
Cognitivize each staged image in place through `process-images` or `nn-sources`. Every co-located sidecar records the original `sha256`, the dimensions and the origin metadata. An image stays a raw asset, with no text conversion.

### NN Step: Derive and Optimize Derivative
slug:: derive-and-optimize-derivative
step_type:: task
next:: @extract-entities
input:: @normalized-source
output:: @normalized-source
output_status:: verified
tool:: @file-editor
executor:: agent
Create the optimized images under `artifacts/photos/` or the owning model's `assets/` folder. Each derivative keeps a trace back to `original_ref` and its co-located sidecar.

### NN Step: Extract Entities
slug:: extract-entities
step_type:: task
next:: @resolve-and-deduplicate
input:: @normalized-source
output:: @candidate-entities
output_status:: verified
tool:: @vision-analysis-engine
executor:: agent
Extract candidate Entries, the Categories that classify them, and the Evidence images that witness them, through the external vision engine. Propose every `Entry.name` from the image content as a domain identity. Never derive a name from the image filename or its path.

### NN Step: Resolve and Deduplicate
slug:: resolve-and-deduplicate
step_type:: decision
next:: @upsert-idempotently
decision:: which Entry each candidate resolves to once names are canonicalized, and which duplicates collapse by image path or normalized-source sha256
input:: @candidate-entities
output:: @resolved-entities
output_status:: verified
tool:: @ai-agent
executor:: agent
Canonicalize `Entry.name` by normalizing its case and whitespace. Merge every synonym into that one Entry. Collapse duplicate Evidence by image path first, by normalized-source `sha256` second. Resolve each `Category` parent against the existing taxonomy. Report an unresolvable or conflicting candidate instead of dropping it.

### NN Step: Upsert Idempotently
slug:: upsert-idempotently
step_type:: task
next:: @wire-matrix-cells
input:: @resolved-entities
output:: @updated-visual-catalog
output_status:: verified
tool:: @file-editor
executor:: agent
Find or create every record by its deterministic key. Update an existing element in place, never beside it. Re-ingesting the same source must leave the element count unchanged.

### NN Step: Wire Matrix Cells
slug:: wire-matrix-cells
step_type:: task
next:: @record-confidence-and-review
input:: @updated-visual-catalog
output:: @updated-visual-catalog
output_status:: verified
tool:: @file-editor
executor:: agent
Upsert each `Entry x Evidence matrix` cell keyed by the `(entry, evidence)` tuple. Give the cell one of `primary`, `visible` or `partial`. Many Entries may share one Evidence, and each cell stays independent.

### NN Step: Record Confidence and Review
slug:: record-confidence-and-review
step_type:: task
next:: @validate-catalog
input:: @updated-visual-catalog
output:: @updated-visual-catalog
output_status:: verified
tool:: @file-editor
executor:: agent
Record `confidence` as an Entry field value on a 0 to 10 extraction-certainty scale. Add `tags:: [reviewed]` to every verified Entry.

### NN Step: Validate Catalog
slug:: validate-catalog
step_type:: task
next:: @report-ingestion
input:: @updated-visual-catalog
output:: @validated-visual-catalog
output_status:: verified
tool:: @nn-mcp
executor:: agent
Run `validate_knowledge` on the catalogue and read zero schema or reference errors. Run `resolve_sources` on every Evidence `source` so that each citation resolves. Read back the `sha256` and `media_sha256` provenance from that run. When both hashes sit on the cited normalized source, the on-disk original must match `sha256`. Stop the procedure at the first failure, before the report.

### NN Step: Report Ingestion
slug:: report-ingestion
step_type:: task
input:: @validated-visual-catalog
output:: @ingestion-report
output_status:: verified
tool:: @ai-agent
executor:: agent
Report the sources processed, with the Entries, Categories and Evidence created versus updated. Report the cells wired, the markers recorded, and every dedupe or hash warning the run raised.

# NN Tools

## NN Tools: AI Agent
slug:: ai-agent
Coordinates catalog-specific extraction, resolution, upsert, and reporting.

## NN Tools: nn-sources Ingestion Engine
slug:: nn-sources-ingestion-engine
Ingestion engine providing in-place cognitivize and process-images for raw media sidecar provenance.

## NN Tools: Vision Analysis Engine
slug:: vision-analysis-engine
External multimodal Vision LLM / OCR engine extracting candidate Entries, Categories, and Evidence from images.

## NN Tools: File Editor
slug:: file-editor
Writes derived media, catalogue elements, matrix cells, and markers, and updates the catalogue document (nn-mcp).

## NN Tools: nn-mcp
slug:: nn-mcp
Deterministic validation of the catalogue (`validate_knowledge`) and citation/hash resolution (`resolve_sources`).

# NN Artifact

## NN Artifact: Normalized Source
slug:: normalized-source
kind:: file
verify:: human
The raw image in sources/import/ alongside its co-located sidecar recording sha256, size_bytes, and metadata.

## NN Artifact: Candidate Entities
slug:: candidate-entities
kind:: file
at:: runs/{run}/outputs/candidate-entities/candidate-entities.md
Candidate Entries, Categories, and Evidence extracted by the Vision engine before dedupe.

## NN Artifact: Resolved Entities
slug:: resolved-entities
kind:: file
at:: runs/{run}/outputs/resolved-entities/resolved-entities.md
Deduplicated, canonicalized Entries/Categories/Evidence keyed for upsert.

## NN Artifact: Updated Visual Catalog
slug:: updated-visual-catalog
kind:: file
at:: {model}
The Level-3 `visual-catalog` document with upserted elements, matrix cells, and markers.

## NN Artifact: Validated Visual Catalog
slug:: validated-visual-catalog
kind:: file
at:: {model}
The catalogue after `validate_knowledge` and `resolve_sources` passed, including hash-pair verification.

## NN Artifact: Ingestion Report
slug:: ingestion-report
kind:: file
at:: runs/{run}/outputs/ingestion-report/ingestion-report.md
A summary of the run: created vs updated counts, cells wired, markers recorded, and warnings.

# NN Roles

## NN Roles: Catalog Maintainer
slug:: catalog-maintainer
Owns the target catalogue scope, approves extracted entities and hash verification.

## NN Roles: iNNfo Agent
slug:: innfo-agent
Executes the procedure steps and updates the catalogue.

# NN matrices: step-roles matrix

| Step \ Roles | Catalog Maintainer | iNNfo Agent |
| :--- | :---: | :---: |
| Normalize Source | Informed | Responsible |
| Derive and Optimize Derivative | Informed | Responsible |
| Extract Entities | Informed | Responsible |
| Resolve and Deduplicate | Accountable | Responsible |
| Upsert Idempotently | Informed | Responsible |
| Wire Matrix Cells | Informed | Responsible |
| Record Confidence and Review | Informed | Responsible |
| Validate Catalog | Accountable | Responsible |
| Report Ingestion | Informed | Responsible |

# NN matrices: step-tools matrix

| Step \ Tools | AI Agent | nn-sources Ingestion Engine | Vision Analysis Engine | File Editor | nn-mcp |
| :--- | :---: | :---: | :---: | :---: | :---: |
| Normalize Source | - | Uses | - | - | - |
| Derive and Optimize Derivative | - | - | - | Uses | - |
| Extract Entities | - | - | Uses | - | - |
| Resolve and Deduplicate | Uses | - | - | - | - |
| Upsert Idempotently | - | - | - | Uses | - |
| Wire Matrix Cells | - | - | - | Uses | - |
| Record Confidence and Review | - | - | - | Uses | - |
| Validate Catalog | - | - | - | - | Uses |
| Report Ingestion | Uses | - | - | - | - |

# NN matrices: step-artifacts matrix

| Step \ Artifact | Normalized Source | Candidate Entities | Resolved Entities | Updated Visual Catalog | Validated Visual Catalog | Ingestion Report |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| Normalize Source | Creates | - | - | - | - | - |
| Derive and Optimize Derivative | Modifies | - | - | - | - | - |
| Extract Entities | Reviews | Creates | - | - | - | - |
| Resolve and Deduplicate | - | Reviews | Creates | - | - | - |
| Upsert Idempotently | - | - | Reviews | Modifies | - | - |
| Wire Matrix Cells | - | - | - | Modifies | - | - |
| Record Confidence and Review | - | - | - | Modifies | - | - |
| Validate Catalog | - | - | - | Reviews | Creates | - |
| Report Ingestion | - | - | - | - | Reviews | Creates |
