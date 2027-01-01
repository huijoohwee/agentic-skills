# agentic-skills

Portable, plain-text skills and provider-neutral agent role definitions with stable identities and
exact content digests. This repository owns shared source text; it does not run agents or provide a
hosted registry.

## Boundaries

- Skills contain reusable procedures and local references only.
- Agent definitions contain reusable role, input, evidence, and output guidance only.
- Host repositories own discovery commands, `/`, `#`, and `@` syntax, loaders, tool permissions,
  credentials, execution policy, and their own plugin manifests. This repository keeps only the
  marketplace manifest that lists its skills.
- Product repositories own domain workflows, data, and product-specific tool bindings.
- Skills and agent definitions are advisory. They cannot grant tools, credentials, writes,
  approvals, merge rights, or deploy authority.

The planned consumer portfolio includes `agentic-os`, `agentic-gateway`, `agentic-base`,
`agentic-sheets`, `agentic-graph`, `agentic-geo`, `agentic-commerce-os`, and
`agentic-trading-platform`. This list records intended reuse only; it is not evidence of consumer
opt-in or integration.

## Install as a Claude plugin

`.claude-plugin/marketplace.json` lets Claude add this repository as a plugin marketplace. In the
Claude app, add the marketplace `huijoohwee/agentic-skills`. In Claude Code, run:

```text
/plugin marketplace add huijoohwee/agentic-skills
/plugin install agentic-skills@agentic-skills
```

To upload the plugin instead, download this repository as a ZIP from GitHub and choose **Upload
plugin** in the Claude app. `.claude-plugin/plugin.json` makes that archive a valid plugin. Use one
method, not both. An uploaded copy does not follow `main`; upload a new ZIP to update it.

The plugin contains every skill under `skills/` and nothing else. It omits the agent definitions,
because a Claude agent without a tool list inherits every tool; a host that loads one sets its tools.
The plugin has no fixed version, so each new commit on `main` counts as an update. A plugin install
follows `main` and does not check digests. Consumers that need exact bytes still pin a revision.

## Source contract

`catalog/skills.json` is the canonical two-space JSON metadata index, capped at 256 KiB. Duplicate
object keys, unknown fields, and noncanonical formatting are rejected. Each entry binds a stable
skill ID to its `SKILL.md`, byte count, and SHA-256 digest. Skill front matter has exactly one
JSON-quoted `name` and `description` field, avoiding YAML scalar inference across hosts. Skills stay
below 8 KiB and 600 lines. `npm run check` verifies paths, size limits, front matter, declared
references, and digests; `npm test` runs catalog conformance cases.

## Choosing guidance

Use [skill-selection](skills/skill-selection/SKILL.md) to compare short task descriptions,
inspect prerequisites and explain access gaps before requesting any host action. Each role
lists 1 to 32 unique skill IDs from this catalog. A consumer can use these links in either
direction without reading the procedures or granting access.

## Portable agent definitions

`agents/<id>/AGENT.md` contains plain Markdown role guidance. `catalog/agents.json` binds each stable
ID, matching description, exact path, byte count, SHA-256 digest, and referenced skill IDs. The
validator rejects duplicate JSON keys and IDs, unknown fields or skills, unsafe paths, symlinks,
unexpected files, and content drift. Definitions stay below 8 KiB and 600 lines; the catalog stays
below 256 KiB. Consumers may project the metadata and files or load them offline on demand.

The initial `code-reviewer` role references the existing `code-review` skill instead of copying its
procedure. It is read-only and does not choose a reviewer backend. A host reports the actual reviewer
identity and whether its own independence policy was met; loading a role or making an in-process pass
does not create independent review.

[`evals/code-review-cases.md`](./evals/code-review-cases.md) gives maintainers manual behavior cases.
They do not measure model performance or establish an independent release review.

Consumers pin an exact Git revision, copy or project only the declared files into local storage,
verify the digest, and load them offline on demand. No network fetch is needed during invocation.
This repository publishes no runtime package, command handler, or service.

## Gateway refresh

After `check` and `test` pass on a push to protected `main`, the refresh job compares the protected
skill and agent catalogs and files with the revision pinned by Gateway. When they differ, it rebuilds
Gateway's reference projections and opens a reviewable Gateway PR containing every catalog skill
and agent definition. It does not merge or deploy. It then closes open refresh PRs for
older Skills revisions, because each refresh contains the whole catalog; their branches remain. The job fails clearly when its credential is missing; add the
`AGENTIC_GATEWAY_REFRESH_TOKEN` repository secret as a fine-grained token scoped only to
`huijoohwee/agentic-gateway` with `Contents: write` and `Pull requests: write` permissions.

## Portable PRD skill

`build-prd` holds one planning method and a short section for products, platforms and APIs, agent or
LLM applications, and hackathon projects. A host loads one file and applies only the sections that
fit. It replaces `build-prd-platform`, `-agentic` and `-hackathon`. `build-prd-core` and `-product` remain
unchanged until `agentic-os` moves its pins to `build-prd`; then they are removed. Use `build-prd` for new work. Host repositories own discovery
and invocation.

[`evals/build-prd-cases.md`](./evals/build-prd-cases.md) provides manual behavior cases. They do not
measure model quality, user demand, or release readiness.

## Initial skill

`code-review` provides a one-pass, read-only review against an accepted plan and a process for
verifying incoming feedback. Host adapters own independent-review dispatch and may use the shared
procedure for a user-authorized local fallback. A local fallback is advisory and cannot satisfy an
independent-review gate. Security-focused adapters can reuse the same input binding, read-only limits,
and evidence rules without adding a runtime dependency.

## License

First-party content is MIT licensed; see [LICENSE](./LICENSE). Verify license compatibility before
including third-party contributions or consuming the source in another repository.
