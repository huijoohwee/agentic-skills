import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, test } from 'node:test';
import { CatalogValidationError, validateCatalog } from '../src/catalog.mjs';

const temporaryRoots = [];
const defaultDescription = 'Review a bounded change. Use when the user asks for code review.';
const body = `---\nname: "demo"\ndescription: ${JSON.stringify(defaultDescription)}\n---\n\n# Demo\n`;
const digest = text => createHash('sha256').update(text).digest('hex');

function fixture({ manifestPath = 'skills/demo/SKILL.md', skill = body, extra = null,
  description = defaultDescription } = {}) {
  const root = mkdtempSync(join(tmpdir(), 'agentic-skills-'));
  temporaryRoots.push(root);
  mkdirSync(join(root, 'catalog'), { recursive: true });
  mkdirSync(join(root, 'skills', 'demo'), { recursive: true });
  writeFileSync(join(root, 'skills', 'demo', 'SKILL.md'), skill);
  if (extra) writeFileSync(join(root, 'skills', 'demo', extra[0]), extra[1]);
  writeCatalog(root, {
    schema: 'agentic-skills/catalog/v1',
    version: '0.1.0',
    skills: [{ id: 'demo', description,
      path: manifestPath, sizeBytes: Buffer.byteLength(skill), sha256: digest(skill), ...(extra ? { references: [extra[0]] } : {}) }]
  });
  return root;
}

function writeCatalog(root, catalog) {
  writeFileSync(join(root, 'catalog', 'skills.json'), `${JSON.stringify(catalog, null, 2)}\n`);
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
  writeFileSync(join(root, 'catalog', 'skills.json'), `${JSON.stringify({
    schema: 'agentic-skills/catalog/v1', version: '0.1.0', skills: { id: 'demo' }
  }, null, 2)}\n`);
  assert.throws(() => validateCatalog(root), error =>
    error instanceof CatalogValidationError && error.issues.some(issue => issue.includes('skills')));
});

test('rejects duplicate catalog keys before trusting their collapsed value', () => {
  const root = fixture();
  const path = join(root, 'catalog', 'skills.json');
  const catalog = readFileSync(path, 'utf8').replace(
    '"path": "skills/demo/SKILL.md",',
    '"path": "skills/other/SKILL.md",\n      "path": "skills/demo/SKILL.md",'
  );
  writeFileSync(path, catalog);
  assert.throws(() => validateCatalog(root), error =>
    error instanceof CatalogValidationError && error.issues.some(issue => issue.includes('without duplicate object keys')));
});

test('rejects duplicate front matter identity fields', () => {
  for (const field of ['name', 'description']) {
    const line = body.split('\n').find(value => value.startsWith(`${field}: `));
    const root = fixture({ skill: body.replace(line, `${line}\n${field}: ${JSON.stringify('conflicting value')}`) });
    assert.throws(() => validateCatalog(root), error =>
      error instanceof CatalogValidationError && error.issues.some(issue => issue.includes(`exactly one ${field} field`)));
  }
});

test('requires JSON-quoted front matter strings across YAML parser versions', () => {
  for (const [field, value] of [['description', 'safe # tail'], ['name', 'on']]) {
    const line = body.split('\n').find(item => item.startsWith(`${field}: `));
    const root = fixture({ skill: body.replace(line, `${field}: ${value}`),
      ...(field === 'description' ? { description: value } : {}) });
    assert.throws(() => validateCatalog(root), error =>
      error instanceof CatalogValidationError && error.issues.some(issue => issue.includes('JSON-quoted')));
  }
});

test('rejects unknown top-level and skill-entry catalog fields', () => {
  const topLevelRoot = fixture();
  const topLevelPath = join(topLevelRoot, 'catalog', 'skills.json');
  const topLevelCatalog = JSON.parse(readFileSync(topLevelPath, 'utf8'));
  topLevelCatalog.permissions = ['deploy'];
  writeCatalog(topLevelRoot, topLevelCatalog);
  assert.throws(() => validateCatalog(topLevelRoot), error =>
    error instanceof CatalogValidationError && error.issues.some(issue => issue.includes('unsupported field permissions')));

  const entryRoot = fixture();
  const entryPath = join(entryRoot, 'catalog', 'skills.json');
  const entryCatalog = JSON.parse(readFileSync(entryPath, 'utf8'));
  entryCatalog.skills[0].permissions = ['deploy'];
  writeCatalog(entryRoot, entryCatalog);
  assert.throws(() => validateCatalog(entryRoot), error =>
    error instanceof CatalogValidationError && error.issues.some(issue => issue.includes('unsupported field permissions')));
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
