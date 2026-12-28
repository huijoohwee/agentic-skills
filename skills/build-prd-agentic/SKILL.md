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
