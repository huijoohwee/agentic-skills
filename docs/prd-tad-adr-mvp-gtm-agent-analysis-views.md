---
doc_type: "PRD-TAD-ADR-MVP-GTM"
title: "Plan saved analysis views from agents"
continuity_id: "PORTABLE-AGENT-ANALYSIS-VIEWS-001"
version: "0.1.0"
owner: "agentic-skills"
load_policy: "on-demand"
---

# Plan saved analysis views from agents

## PRD

An agent that saves dashboards or reports can leave people with views that have no units, no source
or empty sections. A plan for such an agent should set those requirements before it is built.

## TAD

The existing `build-prd-agentic` profile gains one section of planning criteria. The catalog records
its new size and digest. A manual case in `evals/build-prd-cases.md` exercises the section.

## ADR

Keep this as planning guidance. Authoring a view stays with the canvas skill owned by `agentic-os`,
so this repository adds no second canvas skill. The criteria name no host, format or renderer.

## MVP

Run `npm run check` and `npm test`. Review case 5 manually. The change is one skill, under 4 KiB,
with no runtime module and USD 0 spend.

## GTM

Publish through the existing protected source refresh. Adoption is unmeasured.

Shared-skill disposition: updated — skills/build-prd-agentic/SKILL.md
