#!/usr/bin/env node
import { resolve } from 'node:path';
import { CatalogValidationError, validateCatalog } from '../src/catalog.mjs';

try {
  process.stdout.write(`${JSON.stringify(validateCatalog(resolve('.')), null, 2)}\n`);
} catch (error) {
  if (error instanceof CatalogValidationError) {
    process.stderr.write(`skill catalog invalid:\n- ${error.issues.join('\n- ')}\n`);
    process.exitCode = 1;
  } else {
    process.stderr.write(`${error.stack ?? error.message}\n`);
    process.exitCode = 1;
  }
}
