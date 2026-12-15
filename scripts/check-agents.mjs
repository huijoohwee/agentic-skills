#!/usr/bin/env node
import { resolve } from 'node:path';
import { AgentCatalogValidationError, validateAgentCatalog } from '../src/agent-catalog.mjs';

try {
  process.stdout.write(`${JSON.stringify(validateAgentCatalog(resolve('.')), null, 2)}\n`);
} catch (error) {
  if (error instanceof AgentCatalogValidationError) {
    process.stderr.write(`agent catalog invalid:\n- ${error.issues.join('\n- ')}\n`);
    process.exitCode = 1;
  } else {
    process.stderr.write(`${error.stack ?? error.message}\n`);
    process.exitCode = 1;
  }
}
