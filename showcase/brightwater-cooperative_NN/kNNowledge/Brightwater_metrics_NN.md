---
spec_version: "V_0-6-0"
spec_url: "https://raw.githubusercontent.com/cogNNitive/cogNNitive-web/main/iNNfo/specs/iNNfo_V_0-6-0_NN.md"
knowledge_slug: "brightwater-metrics"
level: 3
parent_spec:
  name: "metrics"
  url: "specs/bluepriNNts/metrics/spec_NN.md"
knowledge_version: "V_0-5-4"
blueprint_version: "V_0-5-3"
title: "Brightwater Cooperative Box Economics"
---

# NN Metrics
## NN Metrics: Monthly Staff Payroll
slug:: monthly-staff-payroll
metricValue:: "14500"
metricFormula:: <fixed monthly slice of 174,000 EUR/year>
metricType:: expense
metricUnit:: EUR/month
evolution:: @fixed-evolution
Two staff leads, four packhouse crew and three drivers.

## NN Metrics: Packhouse Energy
slug:: packhouse-energy
metricValue:: "2300"
metricFormula:: <fixed monthly slice of 27,600 EUR/year>
metricType:: expense
metricUnit:: EUR/month
evolution:: @additive-3-evolution
Cold rooms and the precooling trailer; grows with the trailer rotation.

## NN Metrics: Fleet Operations
slug:: fleet-operations
metricValue:: "3100"
metricFormula:: <fixed monthly slice of 37,200 EUR/year>
metricType:: expense
metricUnit:: EUR/month
evolution:: @fixed-evolution
Fuel, maintenance and insurance of the three refrigerated vans.

## NN Metrics: Monthly Operating Subtotal
slug:: monthly-operating-subtotal
metricValue:: <calculated>
metricFormula:: monthly staff payroll + packhouse energy + fleet operations
dependsOn:: @monthly-staff-payroll
metricType:: expense
metricUnit:: EUR/month
evolution:: @fixed-evolution

## NN Metrics: Monthly Box Revenue
slug:: monthly-box-revenue
metricValue:: <calculated>
metricFormula:: boxes per month x average box price
metricType:: revenue
metricUnit:: EUR/month
evolution:: @compound-2-evolution
About 100,800 EUR a month at today's subscriber count.

## NN Metrics: Monthly Produce Cost
slug:: monthly-produce-cost
metricValue:: <calculated>
metricFormula:: boxes per month x produce cost per box
dependsOn:: @monthly-box-revenue
metricType:: expense
metricUnit:: EUR/month
evolution:: @compound-2-evolution
The members' share: more than half of every box goes back to the farms.

## NN Metrics: Improvement Fund Contribution
slug:: improvement-fund-contribution
metricValue:: <calculated>
metricFormula:: monthly box revenue x 0.02
dependsOn:: @monthly-box-revenue
metricType:: investment
metricUnit:: EUR/month
evolution:: @compound-2-evolution
The 2% of box revenue that funds the innovation program.

## NN Metrics: Monthly Net Result
slug:: monthly-net-result
metricValue:: <calculated>
metricFormula:: monthly box revenue - monthly produce cost - monthly operating subtotal - improvement fund contribution
dependsOn:: @monthly-box-revenue
metricType:: result
metricUnit:: EUR/month
evolution:: @fixed-evolution
What is left for the yearly member dividend and the reserve.

## NN Metrics: Second Precooling Trailer
slug:: second-precooling-trailer
metricValue:: "18000"
metricFormula:: <one-off purchase, half covered by the rural-development grant>
metricType:: investment
metricUnit:: EUR
evolution:: @fixed-evolution

# NN Variables
## NN Variables: Boxes Per Month
slug:: boxes-per-month
variableValue:: "3600"
variableType:: count
variableUnit:: boxes
About 900 households, one box a week.

## NN Variables: Average Box Price
slug:: average-box-price
variableValue:: "28"
variableType:: fee
variableUnit:: EUR/box
Blended price of the small, regular and family boxes.

## NN Variables: Produce Cost Per Box
slug:: produce-cost-per-box
variableValue:: "15"
variableType:: cost
variableUnit:: EUR/box
What the cooperative pays its member farms for the produce in one box.

## NN Variables: Monthly Subscriber Growth Pct
slug:: monthly-subscriber-growth-pct
variableValue:: "2"
variableType:: growth
variableUnit:: %
New households joining each month, net of cancellations.

# NN Evolution
## NN Evolution: Fixed Evolution
slug:: fixed-evolution
evolutionType:: fixed
evolutionFactor:: "0"

## NN Evolution: Compound 2 Evolution
slug:: compound-2-evolution
evolutionType:: compound
evolutionFactor:: "2"

## NN Evolution: Additive 3 Evolution
slug:: additive-3-evolution
evolutionType:: additive
evolutionFactor:: "3"

# NN Scenario
## NN Scenario: Current Season
slug:: current-season
scenarioMonths:: "12"
scenarioNotes:: 900 households, one trailer, the current routes.

## NN Scenario: Berry Growers Join the Rotation
slug:: berry-growers-join-the-rotation
scenarioMonths:: "24"
scenarioNotes:: A second trailer serves the berry growers and lower losses let the cooperative take 150 more households.

# NN matrices: metrics-dependencies matrix
| Metrics \ Metrics | monthly-net-result | monthly-produce-cost | improvement-fund-contribution | monthly-operating-subtotal |
| :--- | :---: | :---: | :---: | :---: |
| monthly-box-revenue | DependsOn | DependsOn | DependsOn | - |
| monthly-produce-cost | DependsOn | - | - | - |
| monthly-operating-subtotal | DependsOn | - | - | - |
| improvement-fund-contribution | DependsOn | - | - | - |
| monthly-staff-payroll | - | - | - | DependsOn |
| packhouse-energy | - | - | - | DependsOn |
| fleet-operations | - | - | - | DependsOn |

# NN matrices: metric-variables matrix
| Metrics \ Variables | boxes-per-month | average-box-price | monthly-subscriber-growth-pct | produce-cost-per-box |
| :--- | :---: | :---: | :---: | :---: |
| monthly-box-revenue | Uses | Uses | Uses | - |
| monthly-produce-cost | Uses | - | - | Uses |

# NN matrices: scenario-metrics matrix
| Scenario \ Metrics | monthly-net-result | monthly-box-revenue | second-precooling-trailer |
| :--- | :---: | :---: | :---: |
| current-season | Includes | Includes | - |
| berry-growers-join-the-rotation | Includes | Includes | Includes |
