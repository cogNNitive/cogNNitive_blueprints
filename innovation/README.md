# innovation V_0-4-4

Run a corporate innovation portfolio as kNNowledge with a step-by-step methodology: programs, people, opportunities and initiatives, scored end to end.

## What it solves

Innovation portfolios live in spreadsheets and slide decks: ideas, sponsors and budgets scatter across tools, opportunities are never ranked against the program objectives, and nobody can tell which initiative to persevere with, pivot or stop.

## What it adds

innovation models a portfolio as kNNowledge with four concepts (Program, Person, Opportunity, Initiative) linked by governance matrices (who sponsors, manages or proposes what). A worked procedure walks from an empty model to a Program, its opportunities and initiatives, then the score-innovation-pipeline procedure ranks the pipeline and writes a portfolio scoring report with investment recommendations. The console adds portfolio views (charts, kanban and timeline) to follow the pipeline.

## Install

Install the archive into a domaiNN with the cogNNitive skills manager:
```
node ~/.agents/skills/nn-skills-lifecycle/scripts/skills-manager.js install --blueprint-file innovation_V_0-4-4.zip
```

## Usage

Start with the usage procedure (Build an innovation portfolio): create the Program that anchors the portfolio, capture Opportunities and the People who surface or sponsor them, then promote the strongest ones into Initiatives with owners. Once the model holds a Program and at least one Initiative, run score-innovation-pipeline to triage the opportunity pipeline, score active initiatives and generate the portfolio scoring report.

## Contents

- `README.md`
- `assets/console-view-portfolio-charts.js`
- `assets/console-view-portfolio-kanban.js`
- `assets/console-view-portfolio-timeline.js`
- `procedures/procedures_catalog_NN.md`
- `procedures/score_innovation_pipeline_procedures_NN.md`
- `procedures/usage_procedures_NN.md`
- `spec_NN.md`

## License

MIT
