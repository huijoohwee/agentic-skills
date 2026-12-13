import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, test } from 'node:test';
import { CatalogValidationError, validateCatalog } from '../src/catalog.mjs';

const temporaryRoots = [];
const body = '---\nname: demo\ndescription: Review a bounded change. Use when the user asks for code review.\n---\n\n# Demo\n';
const digest = text => createHash('sha256').update(text).digest('hex');

function fixture({ manifestPath = 'skills/demo/SKILL.md', skill = body, extra = null } = {}) {
  const root = mkdtempSync(join(tmpdir(), 'agentic-skills-'));
  temporaryRoots.push(root);
  mkdirSync(join(root, 'catalog'), { recursive: true });
  mkdirSync(join(root, 'skills', 'demo'), { recursive: true });
  writeFileSync(join(root, 'skills', 'demo', 'SKILL.md'), skill);
  if (extra) writeFileSync(join(root, 'skills', 'demo', extra[0]), extra[1]);
  writeFileSync(join(root, 'catalog', 'skills.json'), JSON.stringify({
    schema: 'agentic-skills/catalog/v1',
    version: '0.1.0',
    skills: [{ id: 'demo', description: 'Review a bounded change. Use when the user asks for code review.',
      path: manifestPath, sizeBytes: Buffer.byteLength(skill), sha256: digest(skill), ...(extra ? { references: [extra[0]] } : {}) }]
  }));
  return root;
}

afterEach(() => {
  for (const root of temporaryRoots.splice(0)) rmSync(root, { recursive: true, force: true });
});

test('accepts a catalog whose metadata binds the exact local skill bytes', () => {
  const result = validateCatalog(fixture());
  assert.equal(result.skillCount, 1);
  assert.equal(result.skills[0].id, 'demo');
});

test('rejects a skill changed after its digest was recorded', () => {
  const root = fixture();
  writeFileSync(join(root, 'skills', 'demo', 'SKILL.md'), `${body}\nchanged`);
  assert.throws(() => validateCatalog(root), error =>
    error instanceof CatalogValidationError && error.issues.some(issue => issue.includes('SHA-256')));
});

test('rejects a path that escapes the source repository', () => {
  const root = fixture({ manifestPath: '../../outside/SKILL.md' });
  assert.throws(() => validateCatalog(root), CatalogValidationError);
});

test('rejects a catalog whose skills field has the wrong shape', () => {
  const root = fixture();
  writeFileSync(join(root, 'catalog', 'skills.json'), JSON.stringify({
    schema: 'agentic-skills/catalog/v1', version: '0.1.0', skills: { id: 'demo' }
  }));
  assert.throws(() => validateCatalog(root), error =>
    error instanceof CatalogValidationError && error.issues.some(issue => issue.includes('skills')));
});

test('rejects skill files over the byte limit before loading their contents', () => {
  const root = fixture();
  writeFileSync(join(root, 'skills', 'demo', 'SKILL.md'), Buffer.alloc(8191, 0x61));
  assert.throws(() => validateCatalog(root), error =>
    error instanceof CatalogValidationError && error.issues.some(issue => issue.includes('8190-byte limit')));
});

test('rejects oversized catalogs before parsing their contents', () => {
  const root = fixture();
  writeFileSync(join(root, 'catalog', 'skills.json'), Buffer.alloc(256 * 1024 + 1, 0x20));
  assert.throws(() => validateCatalog(root), error =>
    error instanceof CatalogValidationError && error.issues.some(issue => issue.includes('262144-byte limit')));
});

test('requires every local reference to exist and rejects undeclared skill files', () => {
  const root = fixture({ extra: ['notes.md', 'local note\n'] });
  assert.equal(validateCatalog(root).skillCount, 1);
  writeFileSync(join(root, 'skills', 'demo', 'unexpected.md'), 'extra\n');
  assert.throws(() => validateCatalog(root), error =>
    error instanceof CatalogValidationError && error.issues.some(issue => issue.includes('undeclared file')));
});
