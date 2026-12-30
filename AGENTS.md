# agentic-skills

This repository owns portable skill instructions, provider-neutral agent role definitions, and
their exact-byte source catalogs. Keep host syntax, commands, loaders, tool permissions, credentials,
product policy, and product data in the owning runtime or product repository.

- Keep skill files below 600 lines and each `SKILL.md` below 8,191 bytes.
- Skills are advisory instruction data. They grant no tools, credentials, network access, writes,
  approvals, merge rights, or deployment authority.
- Agent definitions are advisory role text. They contain no model/provider selection, tools,
  credentials, dispatch implementation, permissions, approval, merge, or deployment authority.
- Keep each `AGENT.md` below 8,191 bytes and 600 lines; validate exact paths, metadata, and
  SHA-256 digests with `npm run check`.
- `.claude-plugin/marketplace.json` lists the `skills/` directory as one skills-only plugin, and
  `.claude-plugin/plugin.json` describes the same plugin for ZIP uploads. Keep agents, commands,
  hooks, and servers out of both. `"agents": []` stops Claude from loading `agents/`; do not remove it.
- Consumers pin exact source revisions and verify catalog SHA-256 digests before loading offline.
- Keep this repository free of runtime dependencies. Development-only tooling stays under
  `devDependencies` and must not be included in skill projections.
- Run `npm run check` and `npm test` for source changes.
