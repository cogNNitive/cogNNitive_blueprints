---
spec_version: "V_0-7-0"
spec_url: "https://raw.githubusercontent.com/cogNNitive/cogNNitive-web/main/iNNfo/specs/iNNfo_V_0-7-0_NN.md"
knowledge_slug: "sample-providers"
level: 3
parent_spec:
  name: "coNNtent"
  url: "https://raw.githubusercontent.com/cogNNitive/cogNNitive_blueprints/main/coNNtent/spec_NN.md"
knowledge_version: "V_0-37-0"
blueprint_version: "V_0-37-0"
title: "Sample Providers"
---

# NN Provider
## NN Provider: Sample Star Provider
slug:: sample-star-provider
name:: Sample Star Provider
api_base:: https://api.example.com/v1
env_key:: SAMPLE_STAR_API_KEY
auth_scheme:: Bearer
submit_path:: /run
poll_path:: /result/{id}
envelope:: [model=model, input=input]
size_format:: star

## NN Provider: Sample Ratio Provider
slug:: sample-ratio-provider
name:: Sample Ratio Provider
api_base:: https://media.example.com/api
env_key:: SAMPLE_RATIO_API_KEY
auth_scheme:: Bearer
submit_path:: /generate
poll_path:: /status/{id}
size_format:: aspect_ratio
