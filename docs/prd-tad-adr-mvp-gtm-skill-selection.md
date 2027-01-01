---
doc_type: "PRD-TAD-ADR-MVP-GTM"
title: "Choose portable guidance by task"
continuity_id: "PORTABLE-SKILL-SELECTION-001"
version: "0.4.0"
owner: "agentic-skills"
load_policy: "on-demand"
---

# Choose portable guidance by task

## PRD

A person selecting a procedure needs to know why it fits, whether the local copy is
available and what access would still be needed. A role can depend on several procedures.
The user must be able to decline a suggestion and continue with available resources.
Report listing, local verification, host enablement and authorization separately.
A missing prerequisite should leave a useful offline option.

A person who finds this repository also expects to add it to Claude as a plugin marketplace.
Claude refused it because `.claude-plugin/marketplace.json` was missing. Uploading the repository
as a ZIP also failed, because that path needs `.claude-plugin/plugin.json`.

## TAD

The skill catalog supplies exact identity and bytes. The role catalog supplies directed
links to skills. Validate 1 to 32 distinct known skills per role to match the portable host.
Consumers own search, presentation, verified loading and access checks.
One marketplace manifest exposes `skills/` as a single plugin. A test keeps it equal to the catalog.
A root plugin manifest describes the same plugin for uploads. A test keeps the two descriptions equal.

## ADR

Keep selection guidance in a portable procedure. The agentic planning profile requests
evidence for missing access and dependencies. Catalog entries confer no authority.
Reuse the existing catalogs and introduce no runtime package, service or permission store.

Root the plugin at `skills/` instead of the repository. A repository root would also load
`agents/code-reviewer/AGENT.md` as an agent that inherits every tool, which this source must not grant.
Leave the version unset so an install follows each protected commit without a second version to bump.
An uploaded ZIP always has the repository as its root, so its manifest sets `"agents": []` to keep
that agent out.

## MVP

Run source validation and the catalog tests. Reject missing, duplicate, empty and excessive
role links. Check the case where a review role names a known skill but the host lacks a
verified copy. The result should explain the gap and leave other instructions unloaded.
Exercise a listed skill with a stale digest, a verified skill with no host binding and an
enabled skill without authorization. Under a zero-cost policy, test unknown capacity,
missing provider denial at quota and an absent hard cap. Each case must identify the
missing evidence and preserve an offline alternative without dispatch.
Add the marketplace to Claude, install the plugin and confirm that it lists only the catalog skills.

## GTM

Publish through the existing protected source refresh. Verify downstream pins separately.
Measure successful selections and unresolved prerequisites before claiming adoption.

Shared-skill disposition: enhance `skill-selection` through its existing source and digest.
