---
title: "Protected source closeout and shared skill refresh"
doc_type: "PRD-TAD-ADR-MVP-GTM"
version: "0.3.7"
revision: "0.3.7"
date: "2027-01-01"
lang: "en"
frontmatter_contract: "required"
continuity_id: "AGENTIC-SKILLS-ADLC-CLOSEOUT-001"
owner: "Portable skill curation"
lane: "authoring"
universal_scope: false
local_rung: "spec-complete"
delivered_rung: "undocumented"
load_policy: "on-demand"
assumption_ids: ["A01", "A02", "A03"]
prd_revision: "0.3.7"
tad_revision: "0.3.7"
adr_revision: "0.3.7"
mvp_revision: "0.3.7"
gtm_revision: "0.3.7"
---

# Protected source closeout and shared skill refresh

## PRD

**Pain.** A source closeout can omit its current plan or leave a reusable skill change untracked.
Waiting for a generated projection on tasks with no reusable skill change adds an unnecessary
provider dependency. A real skill update still needs exact protected-source and refresh evidence.

**Outcome.** Every hosted END changes an applicable planning record and records exactly one shared
skill disposition. `no-change` gives a reason and needs no source push or projection refresh. `updated`
names a portable skill and waits for its automatic refresh on the exact protected source revision.

**Users.** Maintainers and agents contributing reusable portable instructions through their own
repository lifecycle. Benefits, adoption, and time saved are hypotheses pending measured use.
TTV target: ≤1 minute to record and validate `no-change` locally; an updated source may wait on its
protected workflow. Measure both from END invocation.

### Current candidate scope

This increment merges five PRD skills into one, [build-prd](../skills/build-prd/SKILL.md), and makes the refresh
job close the Gateway pull requests it replaces.

- **Pain.** The `build-prd-core` skill could not be used well alone and four profiles could not be used without it, so
  every PRD needed two loads and a host had to choose between five entries. Each Skills change also opened a new
  Gateway pull request and left the earlier ones open; four were waiting on 2027-01-01 with nothing left to merge.
- **Change.** One 7.6 KB skill holds the shared method and a section for each kind of project, and keeps every
  criterion. The catalog goes from 12 skills to 10, and to 8 once the two files `agentic-os` still requires are removed. The refresh job closes open refresh pull requests whose Skills
  revision is an ancestor of the current one, and keeps their branches.
- **Owner split.** This repository owns the skill and the refresh job. `agentic-os` requires `build-prd-core` and
  `build-prd-product` and may only copy a skill that is on this repository's protected `main`.
- **Order.** This change adds `build-prd` and keeps those two files. `agentic-os` then pins `build-prd`. A last change
  here removes the two files and moves the owner check to that `agentic-os` revision.
- **Acceptance.** The catalog and marketplace checks pass, each case in
  [Build PRD cases](../evals/build-prd-cases.md) names one skill and section, and a test shows that only older refresh
  pull requests from this repository's owner are closed.
- **Rollback.** Revert the source change; the next refresh restores the earlier entries.

Shared-skill disposition: updated — agentic-skills/skills/build-prd/SKILL.md

| Pain-point field | Record |
|---|---|
| Pain point / hook | Closeout can omit a skill decision or wait without a skill change; an END request starts the flow. |
| Break / fix / close | Missing disposition blocks; record `no-change` or the updated path and exact proof; close after the conditional gate. |
| Min-time-resource-max-value | Reuse current catalog, checks, and lifecycle; edit one skill only; measure value after use. |

### Acceptance criteria and VCCs

| ID | Priority | Acceptance criterion | VCC | Evidence reference |
|---|---|---|---|
| AC01 | Must | The exact source candidate changes an applicable PRD-TAD-ADR-MVP-GTM. | The plan is present in the candidate diff and contains exactly one disposition. | `npm run check`; `npm test` |
| AC02 | Must | A reusable instruction change records `updated` with its portable path; otherwise record `no-change` and a reason. | The documented examples parse as one valid branch and do not require a placeholder skill. | `npm run check`; portable skill review |
| AC03 | Must | `updated` is used only for reusable guidance and requires the named file at protected `main`. | Protected source read returns the exact path and blob at the same SHA as the completed push run. | Lifecycle protected-source proof; candidate CI |
| AC04 | Must | Only `updated` requires automatic refresh evidence. | The exact protected push run succeeds at all required source checks and refresh; a no-change closeout records no refresh wait. | Protected push workflow; lifecycle contract check |
| AC05 | Must | Failed, pending, stale, or unbound refresh holds END before cleanup. | The waiter stays bound to one run/attempt/SHA and resumes only when its outcome changes. | Lifecycle closeout tests; exact protected CI |
| AC06 | Must | Refresh proof does not authorize a generated-source merge or deployment. | Any generated projection follows its own review, release, and delivery workflow. | Owner workflow and separate integration receipt |
| AC07 | Should | The procedure is portable, headless, free/FOSS, and adds no runtime service or credentials. | Plain text works in local/offline preparation; no payment or secret value is embedded. | `npm run check`; `npm test`; source review |

### Demo skeleton

| Beat | Target bound | Reveal / VCC |
|---|---:|---|
| Hook | 10 s | Start one exact END candidate. |
| Probe | 20 s | Show changed plan and disposition. |
| Reveal | 20 s | Show no-change or updated path/SHA binding. |
| Domain action | 30 s | Wait for refresh only for an updated reusable skill. |
| Close | 10 s | Show the disposition and separate release boundary. |

### Product, reach, and economics

This increment provides portable text for local, device, and headless use. A user can prepare the
record and work offline; protected source checks and automatic refresh pause until connectivity
returns. It does not claim a mobile interface or edge runtime. Use the smallest reusable instruction
change and existing repository checks. Do not copy source into consumers or add a runtime dependency.

The closest alternative is manually documenting closeout in each repository. This skill teaches the
shared disposition and exact evidence boundary while each owner keeps its own release workflow. Use
free/FOSS capacity only; paid plans, add-ons, and overages are out of scope. Model-token use is zero by
design. Provider capacity, time savings, demand, and cash impact are unmeasured; unknown cost blocks
the protected effect.

## TAD

| Owner | Responsibility | Boundary | VCC / evidence |
|---|---|---|---|
| Portable skill maintainer | Own the reusable procedure and its catalog entry. | Plain-text instruction only; no credentials, scripts, or runtime permission. | AC02, AC07 |
| Source repository maintainer | Bind the changed PRD and exact reviewed candidate. | May merge only under its protected release workflow and exact-head authority. | AC01, AC05 |
| Projection maintainer | Run automatic refresh for a protected source update. | A refresh result is evidence, not merge, deployment, or rollback authority. | AC03–AC06 |

### Flow and lifecycle classification

| Flow | Decision |
|---|---|
| User journey | Maintainer prepares a plan, names one disposition, then reads the exact closeout result. |
| Workflow | Author → check/test → protected merge → conditional push refresh → independent projection review. |
| Data | Carry plan text, source SHA, job names/outcomes, skill blob, and receipts; never put secret values in files. |
| Orchestration / harness | One bounded wait up to 10 minutes for one push run/attempt; no model loop or background job. |
| Topology | Portable text, local checks, and a protected source/projection boundary; no new `/`, `#`, or `@` route. |

Keep one owner per effect. A no-change disposition proves the decision only; an updated disposition
binds the portable path, protected blob, push run, jobs, and current source SHA. Source promotion,
canonical sync, cleanup, generated-source promotion, and deployment keep separate receipts.

### Bounds and deployment models

| Model | Budget / cost | Boundary |
|---|---|---|
| Local authoring | $0 cash; 0 model tokens; task time bounded by the calling lane. | Plan and local checks can proceed offline. |
| Protected validation | Existing free/FOSS capacity only; no paid overage. | Unknown quota or cost holds provider effects. |
| Generated projection or deployment | No automatic merge or deploy authority. | Separate owner workflow and explicit receipt. |

This increment targets completion in 30 active minutes and caps active work at 30 minutes, changed text at 16 KiB, one skill module and no added
runtime module, and model tokens at 8k. Load lifecycle procedures on demand. External waits state a
blocker and recheck event without a completion ETA. These are planning limits, not measured results.

## ADR

Keep release authority and protected job verification in the source lifecycle owner. Keep this skill
portable and declarative. It records the disposition in the changed plan, skips remote refresh proof
when no skill changed, and requires the exact automatic refresh only for an updated reusable skill.
This avoids false skill edits and unnecessary provider waits while retaining a closed gate for real
updates. Recovery preserves the lane and rechecks the same protected run after its state changes.

## MVP

The smallest useful slice is the short procedure, catalog entry, and this joined planning record.
The source repository's `check` and `test` validate its portable surface. The lifecycle retirement is
the first `updated` closeout with a verified protected push and refresh run. Delivered readiness stays
`undocumented`; no projection merge or deployment is claimed.

## GTM

### Roadmap

| Phase / outcome | Pain evidence / rank | Reuse / new delta / owner | Prerequisite / exit VCC | Bounds / wait | Stop, recovery / next check |
|---|---|---|---|---|---|
| Conditional shared-skill closeout | Missing dispositions and needless waits are observed failure modes; frequency unknown. | Reuse current catalog and validation; add one concise skill; skill maintainer. | AC01–AC07; source check/test pass. | 30 active minutes, 16 KiB, no new runtime module; wait on exact push run only for updated. | Stop on stale SHA or failed job; retain branch and retry after state changes. |

### Monetization and rollback

Internal maintainers are the first users; no external offer, price, or monetization is planned. A01:
explicit dispositions reduce omitted skill decisions. A02: conditional refresh evidence avoids waits
when no skill changed. A03: exact revision binding improves reproducibility. These assumptions need
measured use over ten closeouts; until then, adoption, retention, and time saved remain unknown.

Rollback with a reviewed source revert. Keep existing consumer pins and workflow receipts until the
revert is protected and checked. No secret value or new permission is part of this change.

## C01–C16 coverage

Counts: 16/16 dispositioned; 10/12 applicable covered; 2 deferred; 4 not applicable. Source revision
is continuity `AGENTIC-SKILLS-ADLC-CLOSEOUT-001@0.3.4`. The 0.3.3 retirement has protected proof; this
plan-only revision needs no refresh proof.

| ID | Disposition | Source / revision | Owner | Evidence or explicit gap | Next check |
|---|---|---|---|---|---|
| C01 Purpose, user, pain | covered | PRD@0.3.4 | Skill product owner | Missing disposition and excess wait; impact unmeasured. | Measure next 10 closeouts. |
| C02 Market and timing | not-applicable | GTM@0.3.4 | Skill product owner | Internal workflow only; reviewed 2026-12-18. | Revisit for external offer. |
| C03 Offer and alternatives | covered | PRD/GTM@0.3.4 | Skill product owner | Manual instructions are the alternative; no paid offer. | Revisit on buyer evidence. |
| C04 Product and experience | covered | PRD@0.3.4 | Skill maintainer | Portable text; offline prep; no mobile UI claim. | Check host discovery. |
| C05 Architecture and data | covered | TAD@0.3.4 | Skill maintainer | Plain text and catalog; no runtime storage. | Validate source package. |
| C06 Quality, security, and AI | covered | TAD/MVP@0.3.4 | Skill maintainer | No secret, model call, or external dependency. | Run source check and tests. |
| C07 Decisions and tradeoffs | covered | ADR@0.3.4 | Skill maintainer | Conditional refresh chosen; alternatives recorded. | Revisit on workflow change. |
| C08 Smallest validated slice | covered | MVP@0.3.4 | Skill maintainer | Source check/test; run 52168398482 passed with refresh. | Reverify on the next `updated` closeout. |
| C09 Acquisition through retention | deferred | GTM@0.3.4 | Skill product owner | No outside-user or repeat-use evidence. | Revisit after external pilot. |
| C10 Business operations | covered | TAD/GTM@0.3.4 | Skill maintainer | Existing catalog and workflow own operations. | Review first protected use. |
| C11 Organization and obligations | not-applicable | TAD@0.3.4 | Skill owner | No new entity, hiring, or external data; reviewed 2026-12-18. | Revisit before public service. |
| C12 Financial viability | covered | GTM@0.3.4 | Skill product owner | No paid runtime; provider cost remains unknown. | Verify $0 capacity per effect. |
| C13 Capital and milestones | not-applicable | GTM@0.3.4 | Skill owner | No funding ask; reviewed 2026-12-18. | Revisit if monetized. |
| C14 ADLC execution | covered | TAD/MVP@0.3.4 | Skill maintainer | Exact source checks and separate release receipts. | Verify refresh on the next `updated` closeout. |
| C15 Audience projections | not-applicable | GTM@0.3.4 | Skill owner | No external deck, plan, or model; reviewed 2026-12-18. | Revisit before audience handoff. |
| C16 Learning and next increment | deferred | GTM@0.3.4 | Skill product owner | Ten-use learning sample not collected. | Review after 10 closeouts. |

## Reference implementation

These names and paths identify the non-binding current implementation only. The skill repository is
`agentic-skills`, its lifecycle owner is `agentic-os`, and the projection owner is `agentic-gateway`.
The reusable file is `skills/adlc-closeout/SKILL.md`, listed in `catalog/skills.json`. The lifecycle
skill is `agentic-os/skills/lifecycle/SKILL.md`. The
corresponding lifecycle plan is
`agentic-os/guides/prd-tad-adr-mvp-gtm-coordinated-repo-closeout.md`. Repository baselines at START
were `agentic-skills@d63025ea9c734012bc6240fe0c86376f2177edd7` and
`agentic-os@2b2e1a1bb4bca51e0957c13bdc5a1961eedff382`; candidate changes remain subject to exact
protected checks and owner approval. The current protected push workflow uses `gateway-refresh` for
automatic projection evidence. This record follows the task-specified planning guideline at v3.5.5;
its Gateway catalog identity is `guideline/prd-tad-adr-mvp-gtm`.
