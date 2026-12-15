---
name: "build-prd-platform"
description: "Add API, integration, compatibility, and operator requirements to a platform or developer-product PRD. Use with build-prd-core."
---

# Platform Profile

Use with `build-prd-core` for an API, SDK, shared service, or platform capability. Resolve the producer, source owner, consumer types, supported environments, and adoption path before proposing shared behavior.

Specify relevant contracts:

- entry points, request/response or event schemas, errors, idempotency, and versioning;
- authentication, authorization, tenant isolation, data boundaries, and secret handling;
- compatibility, limits, quotas, backpressure, timeouts, retries, and failure behavior;
- observability and support needs; label SLOs, uptime, and capacity claims as targets until measured;
- migration, deprecation, rollback, and consumer opt-in or pin updates.

Prefer backward-compatible, owner-local changes. Make provider-specific behavior an adapter when portability requires it. Do not assume every consumer uses the same host, command syntax, transport, identity, or deployment target.
