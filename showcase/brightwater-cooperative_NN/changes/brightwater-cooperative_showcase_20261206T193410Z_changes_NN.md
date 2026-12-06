---
spec_version: V_0-4-0
level: 3
parent_spec:
  name: changes
  url: https://raw.githubusercontent.com/cogNNitive/cogNNitive-web/main/iNNfo/specs/bluepriNNts/changes/spec_NN.md
blueprint_version: V_0-17-0
status: applied
proposal_sha: e3e220b90a9b8b3108bf987c4abdf1c31455504ca0bc9cdb2277a2703f60f881
title: Add the metrics model
author: showcase
atomic: true
workspace_id: brightwater-cooperative
applied_at: 2026-12-06T19:34:11.770Z
batch: brightwater-cooperative_showcase_20261206T193410Z_changes
models:
  Brightwater_metrics:
    result_version: V_0-5-3
---

# NN index

* [[Change]]

# NN Change

## NN Change: c-01
op:: add_model
target:: Brightwater_metrics
name:: Brightwater Cooperative Box Economics
blueprint_name:: metrics
blueprint_url:: specs/bluepriNNts/metrics/spec_NN.md
author:: showcase
evidence:: decision

## NN Change: c-02
op:: add_element
target:: Brightwater_metrics@Evolution
to:: {"evolutionType":"fixed","evolutionFactor":"0"}
concept:: Evolution
name:: Fixed Evolution
slug:: fixed-evolution
author:: showcase
evidence:: decision
resolved_slug:: fixed-evolution
resolved_target:: Brightwater_metrics@fixed-evolution

## NN Change: c-03
op:: add_element
target:: Brightwater_metrics@Evolution
to:: {"evolutionType":"compound","evolutionFactor":"2"}
concept:: Evolution
name:: Compound 2 Evolution
slug:: compound-2-evolution
author:: showcase
evidence:: decision
resolved_slug:: compound-2-evolution
resolved_target:: Brightwater_metrics@compound-2-evolution

## NN Change: c-04
op:: add_element
target:: Brightwater_metrics@Evolution
to:: {"evolutionType":"additive","evolutionFactor":"3"}
concept:: Evolution
name:: Additive 3 Evolution
slug:: additive-3-evolution
author:: showcase
evidence:: decision
resolved_slug:: additive-3-evolution
resolved_target:: Brightwater_metrics@additive-3-evolution

## NN Change: c-05
op:: add_element
target:: Brightwater_metrics@Variables
to:: {"variableValue":"3600","variableType":"count","variableUnit":"boxes"}
concept:: Variables
name:: Boxes Per Month
slug:: boxes-per-month
author:: showcase
evidence:: decision
resolved_slug:: boxes-per-month
resolved_target:: Brightwater_metrics@boxes-per-month

## NN Change: c-06
op:: update_element_text
target:: Brightwater_metrics@boxes-per-month
to:: About 900 households, one box a week.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_metrics@boxes-per-month&#body

## NN Change: c-07
op:: add_element
target:: Brightwater_metrics@Variables
to:: {"variableValue":"28","variableType":"fee","variableUnit":"EUR/box"}
concept:: Variables
name:: Average Box Price
slug:: average-box-price
author:: showcase
evidence:: decision
resolved_slug:: average-box-price
resolved_target:: Brightwater_metrics@average-box-price

## NN Change: c-08
op:: update_element_text
target:: Brightwater_metrics@average-box-price
to:: Blended price of the small, regular and family boxes.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_metrics@average-box-price&#body

## NN Change: c-09
op:: add_element
target:: Brightwater_metrics@Variables
to:: {"variableValue":"15","variableType":"cost","variableUnit":"EUR/box"}
concept:: Variables
name:: Produce Cost Per Box
slug:: produce-cost-per-box
author:: showcase
evidence:: decision
resolved_slug:: produce-cost-per-box
resolved_target:: Brightwater_metrics@produce-cost-per-box

## NN Change: c-10
op:: update_element_text
target:: Brightwater_metrics@produce-cost-per-box
to:: What the cooperative pays its member farms for the produce in one box.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_metrics@produce-cost-per-box&#body

## NN Change: c-11
op:: add_element
target:: Brightwater_metrics@Variables
to:: {"variableValue":"2","variableType":"growth","variableUnit":"%"}
concept:: Variables
name:: Monthly Subscriber Growth Pct
slug:: monthly-subscriber-growth-pct
author:: showcase
evidence:: decision
resolved_slug:: monthly-subscriber-growth-pct
resolved_target:: Brightwater_metrics@monthly-subscriber-growth-pct

## NN Change: c-12
op:: update_element_text
target:: Brightwater_metrics@monthly-subscriber-growth-pct
to:: New households joining each month, net of cancellations.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_metrics@monthly-subscriber-growth-pct&#body

## NN Change: c-13
op:: add_element
target:: Brightwater_metrics@Metrics
to:: {"metricValue":"14500","metricFormula":"<fixed monthly slice of 174,000 EUR/year>","metricType":"expense","metricUnit":"EUR/month","evolution":"@fixed-evolution"}
concept:: Metrics
name:: Monthly Staff Payroll
slug:: monthly-staff-payroll
author:: showcase
evidence:: decision
resolved_slug:: monthly-staff-payroll
resolved_target:: Brightwater_metrics@monthly-staff-payroll

## NN Change: c-14
op:: update_element_text
target:: Brightwater_metrics@monthly-staff-payroll
to:: Two staff leads, four packhouse crew and three drivers.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_metrics@monthly-staff-payroll&#body

## NN Change: c-15
op:: add_element
target:: Brightwater_metrics@Metrics
to:: {"metricValue":"2300","metricFormula":"<fixed monthly slice of 27,600 EUR/year>","metricType":"expense","metricUnit":"EUR/month","evolution":"@additive-3-evolution"}
concept:: Metrics
name:: Packhouse Energy
slug:: packhouse-energy
author:: showcase
evidence:: decision
resolved_slug:: packhouse-energy
resolved_target:: Brightwater_metrics@packhouse-energy

## NN Change: c-16
op:: update_element_text
target:: Brightwater_metrics@packhouse-energy
to:: Cold rooms and the precooling trailer; grows with the trailer rotation.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_metrics@packhouse-energy&#body

## NN Change: c-17
op:: add_element
target:: Brightwater_metrics@Metrics
to:: {"metricValue":"3100","metricFormula":"<fixed monthly slice of 37,200 EUR/year>","metricType":"expense","metricUnit":"EUR/month","evolution":"@fixed-evolution"}
concept:: Metrics
name:: Fleet Operations
slug:: fleet-operations
author:: showcase
evidence:: decision
resolved_slug:: fleet-operations
resolved_target:: Brightwater_metrics@fleet-operations

## NN Change: c-18
op:: update_element_text
target:: Brightwater_metrics@fleet-operations
to:: Fuel, maintenance and insurance of the three refrigerated vans.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_metrics@fleet-operations&#body

## NN Change: c-19
op:: add_element
target:: Brightwater_metrics@Metrics
to:: {"metricValue":"<calculated>","metricFormula":"monthly staff payroll + packhouse energy + fleet operations","dependsOn":"@monthly-staff-payroll","metricType":"expense","metricUnit":"EUR/month","evolution":"@fixed-evolution"}
concept:: Metrics
name:: Monthly Operating Subtotal
slug:: monthly-operating-subtotal
author:: showcase
evidence:: decision
resolved_slug:: monthly-operating-subtotal
resolved_target:: Brightwater_metrics@monthly-operating-subtotal

## NN Change: c-20
op:: add_element
target:: Brightwater_metrics@Metrics
to:: {"metricValue":"<calculated>","metricFormula":"boxes per month x average box price","metricType":"revenue","metricUnit":"EUR/month","evolution":"@compound-2-evolution"}
concept:: Metrics
name:: Monthly Box Revenue
slug:: monthly-box-revenue
author:: showcase
evidence:: decision
resolved_slug:: monthly-box-revenue
resolved_target:: Brightwater_metrics@monthly-box-revenue

## NN Change: c-21
op:: update_element_text
target:: Brightwater_metrics@monthly-box-revenue
to:: About 100,800 EUR a month at today's subscriber count.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_metrics@monthly-box-revenue&#body

## NN Change: c-22
op:: add_element
target:: Brightwater_metrics@Metrics
to:: {"metricValue":"<calculated>","metricFormula":"boxes per month x produce cost per box","dependsOn":"@monthly-box-revenue","metricType":"expense","metricUnit":"EUR/month","evolution":"@compound-2-evolution"}
concept:: Metrics
name:: Monthly Produce Cost
slug:: monthly-produce-cost
author:: showcase
evidence:: decision
resolved_slug:: monthly-produce-cost
resolved_target:: Brightwater_metrics@monthly-produce-cost

## NN Change: c-23
op:: update_element_text
target:: Brightwater_metrics@monthly-produce-cost
to:: The members' share: more than half of every box goes back to the farms.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_metrics@monthly-produce-cost&#body

## NN Change: c-24
op:: add_element
target:: Brightwater_metrics@Metrics
to:: {"metricValue":"<calculated>","metricFormula":"monthly box revenue x 0.02","dependsOn":"@monthly-box-revenue","metricType":"investment","metricUnit":"EUR/month","evolution":"@compound-2-evolution"}
concept:: Metrics
name:: Improvement Fund Contribution
slug:: improvement-fund-contribution
author:: showcase
evidence:: decision
resolved_slug:: improvement-fund-contribution
resolved_target:: Brightwater_metrics@improvement-fund-contribution

## NN Change: c-25
op:: update_element_text
target:: Brightwater_metrics@improvement-fund-contribution
to:: The 2% of box revenue that funds the innovation program.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_metrics@improvement-fund-contribution&#body

## NN Change: c-26
op:: add_element
target:: Brightwater_metrics@Metrics
to:: {"metricValue":"<calculated>","metricFormula":"monthly box revenue - monthly produce cost - monthly operating subtotal - improvement fund contribution","dependsOn":"@monthly-box-revenue","metricType":"result","metricUnit":"EUR/month","evolution":"@fixed-evolution"}
concept:: Metrics
name:: Monthly Net Result
slug:: monthly-net-result
author:: showcase
evidence:: decision
resolved_slug:: monthly-net-result
resolved_target:: Brightwater_metrics@monthly-net-result

## NN Change: c-27
op:: update_element_text
target:: Brightwater_metrics@monthly-net-result
to:: What is left for the yearly member dividend and the reserve.
author:: showcase
evidence:: decision
resolved_target:: Brightwater_metrics@monthly-net-result&#body

## NN Change: c-28
op:: add_element
target:: Brightwater_metrics@Metrics
to:: {"metricValue":"18000","metricFormula":"<one-off purchase, half covered by the rural-development grant>","metricType":"investment","metricUnit":"EUR","evolution":"@fixed-evolution"}
concept:: Metrics
name:: Second Precooling Trailer
slug:: second-precooling-trailer
author:: showcase
evidence:: decision
resolved_slug:: second-precooling-trailer
resolved_target:: Brightwater_metrics@second-precooling-trailer

## NN Change: c-29
op:: add_element
target:: Brightwater_metrics@Scenario
to:: {"scenarioMonths":"12","scenarioNotes":"900 households, one trailer, the current routes."}
concept:: Scenario
name:: Current Season
slug:: current-season
author:: showcase
evidence:: decision
resolved_slug:: current-season
resolved_target:: Brightwater_metrics@current-season

## NN Change: c-30
op:: add_element
target:: Brightwater_metrics@Scenario
to:: {"scenarioMonths":"24","scenarioNotes":"A second trailer serves the berry growers and lower losses let the cooperative take 150 more households."}
concept:: Scenario
name:: Berry Growers Join the Rotation
slug:: berry-growers-join-the-rotation
author:: showcase
evidence:: decision
resolved_slug:: berry-growers-join-the-rotation
resolved_target:: Brightwater_metrics@berry-growers-join-the-rotation

## NN Change: c-31
op:: update_matrix_cell
target:: Brightwater_metrics@metrics-dependencies matrix&monthly-box-revenue&monthly-net-result
to:: DependsOn
author:: showcase
evidence:: decision
resolved_target:: Brightwater_metrics@metrics-dependencies-matrix&monthly-box-revenue&monthly-net-result

## NN Change: c-32
op:: update_matrix_cell
target:: Brightwater_metrics@metrics-dependencies matrix&monthly-box-revenue&monthly-produce-cost
to:: DependsOn
author:: showcase
evidence:: decision
resolved_target:: Brightwater_metrics@metrics-dependencies-matrix&monthly-box-revenue&monthly-produce-cost

## NN Change: c-33
op:: update_matrix_cell
target:: Brightwater_metrics@metrics-dependencies matrix&monthly-box-revenue&improvement-fund-contribution
to:: DependsOn
author:: showcase
evidence:: decision
resolved_target:: Brightwater_metrics@metrics-dependencies-matrix&monthly-box-revenue&improvement-fund-contribution

## NN Change: c-34
op:: update_matrix_cell
target:: Brightwater_metrics@metrics-dependencies matrix&monthly-produce-cost&monthly-net-result
to:: DependsOn
author:: showcase
evidence:: decision
resolved_target:: Brightwater_metrics@metrics-dependencies-matrix&monthly-produce-cost&monthly-net-result

## NN Change: c-35
op:: update_matrix_cell
target:: Brightwater_metrics@metrics-dependencies matrix&monthly-operating-subtotal&monthly-net-result
to:: DependsOn
author:: showcase
evidence:: decision
resolved_target:: Brightwater_metrics@metrics-dependencies-matrix&monthly-operating-subtotal&monthly-net-result

## NN Change: c-36
op:: update_matrix_cell
target:: Brightwater_metrics@metrics-dependencies matrix&improvement-fund-contribution&monthly-net-result
to:: DependsOn
author:: showcase
evidence:: decision
resolved_target:: Brightwater_metrics@metrics-dependencies-matrix&improvement-fund-contribution&monthly-net-result

## NN Change: c-37
op:: update_matrix_cell
target:: Brightwater_metrics@metrics-dependencies matrix&monthly-staff-payroll&monthly-operating-subtotal
to:: DependsOn
author:: showcase
evidence:: decision
resolved_target:: Brightwater_metrics@metrics-dependencies-matrix&monthly-staff-payroll&monthly-operating-subtotal

## NN Change: c-38
op:: update_matrix_cell
target:: Brightwater_metrics@metrics-dependencies matrix&packhouse-energy&monthly-operating-subtotal
to:: DependsOn
author:: showcase
evidence:: decision
resolved_target:: Brightwater_metrics@metrics-dependencies-matrix&packhouse-energy&monthly-operating-subtotal

## NN Change: c-39
op:: update_matrix_cell
target:: Brightwater_metrics@metrics-dependencies matrix&fleet-operations&monthly-operating-subtotal
to:: DependsOn
author:: showcase
evidence:: decision
resolved_target:: Brightwater_metrics@metrics-dependencies-matrix&fleet-operations&monthly-operating-subtotal

## NN Change: c-40
op:: update_matrix_cell
target:: Brightwater_metrics@metric-variables matrix&monthly-box-revenue&boxes-per-month
to:: Uses
author:: showcase
evidence:: decision
resolved_target:: Brightwater_metrics@metric-variables-matrix&monthly-box-revenue&boxes-per-month

## NN Change: c-41
op:: update_matrix_cell
target:: Brightwater_metrics@metric-variables matrix&monthly-box-revenue&average-box-price
to:: Uses
author:: showcase
evidence:: decision
resolved_target:: Brightwater_metrics@metric-variables-matrix&monthly-box-revenue&average-box-price

## NN Change: c-42
op:: update_matrix_cell
target:: Brightwater_metrics@metric-variables matrix&monthly-box-revenue&monthly-subscriber-growth-pct
to:: Uses
author:: showcase
evidence:: decision
resolved_target:: Brightwater_metrics@metric-variables-matrix&monthly-box-revenue&monthly-subscriber-growth-pct

## NN Change: c-43
op:: update_matrix_cell
target:: Brightwater_metrics@metric-variables matrix&monthly-produce-cost&boxes-per-month
to:: Uses
author:: showcase
evidence:: decision
resolved_target:: Brightwater_metrics@metric-variables-matrix&monthly-produce-cost&boxes-per-month

## NN Change: c-44
op:: update_matrix_cell
target:: Brightwater_metrics@metric-variables matrix&monthly-produce-cost&produce-cost-per-box
to:: Uses
author:: showcase
evidence:: decision
resolved_target:: Brightwater_metrics@metric-variables-matrix&monthly-produce-cost&produce-cost-per-box

## NN Change: c-45
op:: update_matrix_cell
target:: Brightwater_metrics@scenario-metrics matrix&current-season&monthly-net-result
to:: Includes
author:: showcase
evidence:: decision
resolved_target:: Brightwater_metrics@scenario-metrics-matrix&current-season&monthly-net-result

## NN Change: c-46
op:: update_matrix_cell
target:: Brightwater_metrics@scenario-metrics matrix&current-season&monthly-box-revenue
to:: Includes
author:: showcase
evidence:: decision
resolved_target:: Brightwater_metrics@scenario-metrics-matrix&current-season&monthly-box-revenue

## NN Change: c-47
op:: update_matrix_cell
target:: Brightwater_metrics@scenario-metrics matrix&berry-growers-join-the-rotation&monthly-net-result
to:: Includes
author:: showcase
evidence:: decision
resolved_target:: Brightwater_metrics@scenario-metrics-matrix&berry-growers-join-the-rotation&monthly-net-result

## NN Change: c-48
op:: update_matrix_cell
target:: Brightwater_metrics@scenario-metrics matrix&berry-growers-join-the-rotation&monthly-box-revenue
to:: Includes
author:: showcase
evidence:: decision
resolved_target:: Brightwater_metrics@scenario-metrics-matrix&berry-growers-join-the-rotation&monthly-box-revenue

## NN Change: c-49
op:: update_matrix_cell
target:: Brightwater_metrics@scenario-metrics matrix&berry-growers-join-the-rotation&second-precooling-trailer
to:: Includes
author:: showcase
evidence:: decision
resolved_target:: Brightwater_metrics@scenario-metrics-matrix&berry-growers-join-the-rotation&second-precooling-trailer
