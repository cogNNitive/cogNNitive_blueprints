---
level: 3
parent_spec:
  name: "procedures_V_0-14-1"
  url: "https://raw.githubusercontent.com/cogNNitive/cogNNitive-web/main/iNNfo/specs/bluepriNNts/procedures/spec_NN.md"
knowledge_version: "V_0-5-0"
title: "Modeling a Business"
slots:
  - name: model
    kind: value
    required: true
    type: string
    label: Business model
    description: Path of the kNNowledge document this run builds on the Business bluepriNNt, under kNNowledge/.
---

# NN Procedure

## NN Procedure: Modeling a Business
slug:: modeling-a-business
short_name:: Model a business
summary:: Walk the business from its segments to its numbers, gating each step on the previous one.

Covers one business from its customer segments to its quantified goals, in the order that turns five apps into one model. It does not cover the guidance the apps it composes already give. It starts when a business has to be described end to end.

### NN Step: Name the Segments and the Value Proposition
slug:: name-the-segments-and-the-value-proposition
step_type:: task
next:: @close-the-exchange
output:: [@customer-segments, @balanced-exchange]
tool:: @console
executor:: human
Declare the Customer segments, the Value propositions and the Problems they address. For each segment, declare the Contributions it makes and the Compensations it receives. Keep Analysis closed until a segment exists to serve: a suggestion with no segment is noise.

### NN Step: Close the Exchange
slug:: close-the-exchange
step_type:: decision
next:: [closed → @describe-the-capabilities, open → @close-the-open-segments]
input:: @balanced-exchange
tool:: @console
executor:: human
decision:: Is the exchange closed: does every Customer segment have at least one Contribution and one Compensation?
Contributions and Compensations are the two halves of one exchange (business-model guidance); a contribution with no compensation is an unpriced dependency. Record `closed` when every Customer segment has at least one Contribution and one Compensation. Record `open` when a segment lacks either half. An open segment goes back to its Contributions and Compensations, never forward.

### NN Step: Close the Open Segments
slug:: close-the-open-segments
step_type:: task
next:: @close-the-exchange
input:: @balanced-exchange
output:: @balanced-exchange
tool:: @console
executor:: human
Add the missing Contribution or Compensation to every segment the gate found open. Take the exchange back to the gate once each segment has both halves.

### NN Step: Describe the Capabilities
slug:: describe-the-capabilities
step_type:: task
next:: @test-the-analysis
input:: @balanced-exchange
output:: @keys-and-resources
tool:: @console
executor:: human
Declare the Keys, Resources and Activities that deliver the value proposition. Declare the Key partners that supply what the venture does not own.

### NN Step: Test the Analysis
slug:: test-the-analysis
step_type:: decision
next:: [evidenced → @staff-the-model, unevidenced → @record-the-missing-validations]
input:: @keys-and-resources
tool:: @console
executor:: human
decision:: Does every Key and Suggestion have a Validation entry, or is it marked a hypothesis?
Analysis guidance requires evidence behind each claim, so a Key with no validation entry is a hypothesis the model must label as one. The validation procedure supplies that evidence. Record `evidenced` when every Key and Suggestion has a validation entry or is marked a hypothesis. Record `unevidenced` when any of them lacks both. An unevidenced analysis goes back to its validations.

### NN Step: Record the Missing Validations
slug:: record-the-missing-validations
step_type:: task
next:: @test-the-analysis
input:: @keys-and-resources
output:: @keys-and-resources
tool:: @console
executor:: human
Give a Validation entry to each Key and Suggestion the gate flagged. Mark as a hypothesis any that has no evidence to cite. Take the analysis back to the gate afterwards.

### NN Step: Staff the Model
slug:: staff-the-model
step_type:: task
next:: @quantify-the-model
input:: @keys-and-resources
output:: @organization-chart
tool:: @console
executor:: human
Assign the roles that own each capability. Name the decision a role owns, never the activities it performs (organization app, Project roles guidance).

### NN Step: Quantify the Model
slug:: quantify-the-model
step_type:: task
next:: @plan-the-delivery
input:: @organization-chart
output:: @measured-business
tool:: @console
executor:: human
Populate the metrics app with the variables and the revenue model. A metric that no Key or Contribution justifies is a number looking for a reason.

### NN Step: Plan the Delivery
slug:: plan-the-delivery
step_type:: task
next:: @review-the-model
input:: @measured-business
output:: @project-plan
tool:: @console
executor:: human
Create the project and its milestones with the projects app. Order the Phases with the `order` field. Each milestone names the artifact that proves it.

### NN Step: Review the Model
slug:: review-the-model
step_type:: decision
next:: [valid → @confirm-the-validated-model, invalid → @fix-the-reported-diagnostics]
input:: @project-plan
tool:: @console
executor:: human
decision:: Does validation over the whole domain report no PARENT_CONCEPT_GUIDANCE_INCOMPLETE and no dangling reference?
Validation over the whole domain reports no PARENT_CONCEPT_GUIDANCE_INCOMPLETE and no dangling reference. A reported diagnostic is fixed at the source blueprint or in the model, never by silencing the check. Record `valid` when that check reports neither finding. Only a valid model is recorded as the validated deliverable. Record `invalid` when it reports either one.

### NN Step: Fix the Reported Diagnostics
slug:: fix-the-reported-diagnostics
step_type:: task
next:: @review-the-model
input:: @project-plan
output:: @project-plan
tool:: @console
executor:: human
Fix each reported diagnostic at the source blueprint or in the model. Then run the review again.

### NN Step: Confirm the Validated Model
slug:: confirm-the-validated-model
step_type:: task
input:: @project-plan
output:: @validated-business-model
tool:: @console
executor:: human
Record the whole domain, validated with no incomplete guidance and no dangling reference, as the deliverable.

# NN Tools

## NN Tools: Console
slug:: console
The domaiNN console, where a person fills the model step by step.

# NN Artifact

## NN Artifact: Customer segments
slug:: customer-segments
kind:: element
verify:: human
The Customer segments, Value propositions and Problems they address.

## NN Artifact: Balanced exchange
slug:: balanced-exchange
kind:: element
verify:: human
Every Customer segment closed with at least one Contribution and one Compensation.

## NN Artifact: Keys and Resources
slug:: keys-and-resources
kind:: element
verify:: human
The Keys, Resources, Activities and Key partners that deliver the value proposition.

## NN Artifact: Organization chart
slug:: organization-chart
kind:: element
verify:: human
The roles that own each capability.

## NN Artifact: Measured business
slug:: measured-business
kind:: element
verify:: human
The metrics app variables and the revenue model.

## NN Artifact: Project plan
slug:: project-plan
kind:: element
verify:: human
The project, its milestones and its ordered Phases.

## NN Artifact: Validated Business Model
slug:: validated-business-model
kind:: element
verify:: human
The whole domain, validated with no incomplete guidance and no dangling reference.
