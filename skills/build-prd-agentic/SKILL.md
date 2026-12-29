---
name: "build-prd-agentic"
description: "Add model, tool, evaluation, privacy, and red-team criteria to an agent or LLM application PRD. Use with build-prd-core."
---

# Agent and LLM Profile

Use with `build-prd-core` when a product depends on model output, tool use, retrieval, or autonomous steps. State which behavior is deterministic and which depends on a model or external service.

Cover only applicable risks and evidence:

- user goal, model/provider boundary, local/offline needs, data sent, retention, and deletion;
- tool inventory, least privilege, untrusted inputs, prompt-injection exposure, and human confirmation for consequential actions;
- capability discovery by task, reuse of available tools, and visible dependencies before selection;
- acceptance cases for absent access, revoked consent, missing dependencies and a declined suggestion;
- bounded context, latency, retries, token/cash budgets, cancellation, and fallback behavior;
- evaluation dataset provenance, task metrics, deterministic contract tests, and a separately reported semantic-quality method;
- red-team scenarios tied to threat models, severity, reproducibility, mitigations, and residual risk;
- auditability, trace privacy, user-visible uncertainty, and escalation paths.

Fixture-only or mocked runs can verify plumbing, refusal paths, and deterministic behavior; they do not establish real-model quality or safety. Report model quality only with the model/version, dataset, method, sample limits, and result. A plan or evaluation design does not authorize live model calls, external probing, or production tool execution.

## Saved analysis views

When the agent saves an analysis as a dashboard or report that people reopen later, plan these requirements:

- when a saved view is warranted and when a short inline answer is enough;
- one host-owned document format, its size limits, and where saved views are stored;
- data embedded in the view, with its source, observation time and coverage, and no hidden network calls when it reopens;
- a title for each metric, chart and table, units on axes and columns, and missing values shown as unknown;
- a check the agent can run before handing the view over, reporting untitled, empty or unlabeled parts;
- reuse of the host's existing components and theme, with no executable content taken from the data;
- how a person opens, revises and removes a saved view, and which edits survive regeneration.
