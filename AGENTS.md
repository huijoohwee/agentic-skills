# agentic-skills

This repository owns portable skill instructions and their source catalog. Keep host syntax,
commands, loaders, tool permissions, credentials, product policy, and product data in the owning
runtime or product repository.

- Keep skill files below 600 lines and each `SKILL.md` below 8,191 bytes.
- Skills are advisory instruction data. They grant no tools, credentials, network access, writes,
  approvals, merge rights, or deployment authority.
- Consumers pin exact source revisions and verify catalog SHA-256 digests before loading offline.
- Keep this repository free of runtime dependencies. Development-only tooling stays under
  `devDependencies` and must not be included in skill projections.
- Run `npm run check` and `npm test` for source changes.
