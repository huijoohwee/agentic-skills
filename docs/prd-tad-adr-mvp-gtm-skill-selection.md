---
doc_type: "PRD-TAD-ADR-MVP-GTM"
title: "Choose portable guidance by task"
continuity_id: "PORTABLE-SKILL-SELECTION-001"
version: "0.1.0"
owner: "agentic-skills"
load_policy: "on-demand"
---

# Choose portable guidance by task

## PRD

A person selecting a procedure needs to know why it fits, whether the local copy is
available and what access would still be needed. A role can depend on several procedures.
The user must be able to decline a suggestion and continue with available resources.

## TAD

The skill catalog supplies exact identity and bytes. The role catalog supplies directed
links to skills. Validate 1 to 32 distinct known skills per role to match the portable host.
Consumers own search, presentation, verified loading and access checks.

## ADR

Keep selection guidance in a portable procedure. The agentic planning profile requests
evidence for missing access and dependencies. Catalog entries confer no authority.
Reuse the existing catalogs and introduce no runtime package, service or permission store.

## MVP

Run source validation and the catalog tests. Reject missing, duplicate, empty and excessive
role links. Check the case where a review role names a known skill but the host lacks a
verified copy. The result should explain the gap and leave other instructions unloaded.

## GTM

Publish through the existing protected source refresh. Verify downstream pins separately.
Measure successful selections and unresolved prerequisites before claiming adoption.

Shared-skill disposition: updated — skills/skill-selection/SKILL.md guides selection and
skills/build-prd-agentic/SKILL.md covers consent and missing dependencies in planning.
