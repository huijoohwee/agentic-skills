---
title: "Protected ADLC closeout and shared skill refresh"
doc_type: "PRD-TAD-ADR-MVP-GTM"
version: "0.1.0"
date: "2026-12-16"
lang: "en"
continuity_id: "AGENTIC-SKILLS-ADLC-CLOSEOUT-001"
owner: "agentic-skills"
upstream: "agentic-os/guides/prd-tad-adr-mvp-gtm-coordinated-repo-closeout.md"
load_policy: "on-demand"
---

# Protected ADLC closeout and shared skill refresh

## PRD

**Pain:** Source closeout can omit the current planning record or leave reusable skill changes
untracked. A Skills source merge may also be treated as complete before Gateway's automatic refresh
has run for that protected revision.

**Outcome:** Every GitHub END leaves an exact PRD and shared-skill disposition, and waits for the
automatic Gateway refresh job to pass against the current protected Skills revision.

Shared-skill disposition: updated — agentic-skills/skills/adlc-closeout/SKILL.md

**Users:** Repository owners and agents preparing source changes across Agentic OS and its related
repositories. Their existing repository workflows and protected checks remain authoritative.

### Acceptance

- AC01: An END-capable source lane binds an applicable PRD-TAD-ADR-MVP-GTM during START. The exact
  candidate changes an applicable PRD before merge.
- AC02: That PRD records exactly one Shared-skill disposition. Use updated and name the portable
  Skills path when a reusable skill changes; otherwise use no-change and state why.
- AC03: An updated disposition identifies a skill present at protected agentic-skills/main. No-change
  does not create a placeholder skill or claim an update.
- AC04: Before cleanup, END verifies the protected Skills push run for its exact current main SHA.
  Jobs check, test, and gateway-refresh must all succeed on that same run and revision.
- AC05: A pending refresh keeps END open for bounded recheck. A failed, stale, or unbound result
  blocks closeout. A successful no-op refresh is valid when Gateway already represents the source.
- AC06: A stale Gateway projection produces a reviewable Gateway PR through the existing workflow.
  That PR requires its own exact-head review and merge; refresh proof does not authorize either effect.
- AC07: No refresh step merges or deploys. No credentials, paid services, or runtime dependencies
  enter portable skill instructions.

## TAD

Agentic OS owns START, END, lane-bound PRD validation, exact protected-source evidence, and cleanup.
Agentic Skills owns portable instruction text, its catalog, validation workflow, and automatic refresh
trigger. Agentic Gateway owns generated references and the refresh PR's protected integration.
The Skills workflow runs after check and test on protected main, then compares its source with Gateway.
Consumers do not copy policy or advance pins from a branch.

### ADR

Choose an explicit PRD disposition plus exact protected Skills workflow proof. This reuses the current
GitHub workflows and release commands. Documentation-only advice cannot make END fail closed; a
separate observer or source repository transaction adds cost without making the independent merges
atomic. Authority, sync, cleanup, Gateway PR merge, and deployment remain distinct effects.

## MVP and limits

One portable skill and the existing catalog gain the operator procedure. Keep each skill below 600
lines and 8,191 bytes. Add no runtime module, service, token scope, paid capacity, or background job.
Use repository-owned check and test once on the final candidate. Current protected push CI proves the
automatic refresh job; it does not prove Gateway PR merge or deployment.

## GTM and rollback

This is an internal workflow improvement. Reduced waits and missed refreshes are hypotheses; time,
token, cash, user demand, and revenue effects are unmeasured. Free/FOSS use only. Roll back with a
reviewed source revert while retaining prior pins, PRs, and receipts.
