import { createHash } from 'node:crypto';
import { constants as FS, closeSync, fstatSync, lstatSync, openSync, readSync, readdirSync } from 'node:fs';
import { dirname, isAbsolute, relative, resolve, sep } from 'node:path';

export class CatalogValidationError extends Error {
  constructor(issues) {
    super(issues.join('\n'));
    this.name = 'CatalogValidationError';
    this.issues = issues;
  }
}

const ID = /^[a-z][a-z0-9-]{0,62}$/u;
const SHA256 = /^[a-f0-9]{64}$/u;
const SCHEMA = 'agentic-skills/catalog/v1';
const SKILL_BYTE_LIMIT = 8191;
const CATALOG_BYTE_LIMIT = 256 * 1024;
const LINE_LIMIT = 600;
const CATALOG_FIELDS = new Set(['schema', 'version', 'skills']);
const SKILL_FIELDS = new Set(['id', 'description', 'path', 'sizeBytes', 'sha256', 'references']);

function digest(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}

function rejectUnknownFields(value, allowed, label, issues) {
  for (const field of Object.keys(value)) {
    if (!allowed.has(field)) issues.push(`${label}: unsupported field ${field}`);
  }
}

function safeRelativePath(root, path, issues, label) {
  if (typeof path !== 'string' || !path || path.includes('\\') || isAbsolute(path)
      || path.split('/').some(part => !part || part === '.' || part === '..')) {
    issues.push(`${label}: unsafe relative path`);
    return null;
  }
  const absolute = resolve(root, path);
  const rel = relative(root, absolute);
  if (rel === '..' || rel.startsWith(`..${sep}`) || isAbsolute(rel)) {
    issues.push(`${label}: path escapes repository`);
    return null;
  }
  return absolute;
}

function regularFile(path, issues, label) {
  try {
    const stat = lstatSync(path);
    if (!stat.isFile() || stat.isSymbolicLink()) {
      issues.push(`${label}: expected a regular file`);
      return false;
    }
    return true;
  } catch {
    issues.push(`${label}: file is missing`);
    return false;
  }
}

function sameFile(left, right) {
  return left.dev === right.dev && left.ino === right.ino;
}

function sameSnapshot(left, right) {
  return sameFile(left, right) && left.size === right.size
    && left.mtimeNs === right.mtimeNs && left.ctimeNs === right.ctimeNs;
}

function readBoundedFile(path, limit, issues, label) {
  let descriptor = null;
  try {
    const before = lstatSync(path, { bigint: true });
    if (!before.isFile() || before.isSymbolicLink()) {
      issues.push(`${label}: expected a regular file`);
      return null;
    }
    if (before.size > BigInt(limit)) {
      issues.push(`${label}: exceeds the ${limit}-byte limit`);
      return null;
    }
    descriptor = openSync(path, FS.O_RDONLY | (FS.O_NOFOLLOW ?? 0));
    const opened = fstatSync(descriptor, { bigint: true });
    if (!opened.isFile() || !sameSnapshot(before, opened)) {
      issues.push(`${label}: changed before reading`);
      return null;
    }
    const buffer = Buffer.allocUnsafe(limit + 1);
    let offset = 0;
    while (offset < buffer.length) {
      const count = readSync(descriptor, buffer, offset, buffer.length - offset, null);
      if (count === 0) break;
      offset += count;
    }
    const after = fstatSync(descriptor, { bigint: true });
    const current = lstatSync(path, { bigint: true });
    if (offset > limit || after.size > BigInt(limit)) {
      issues.push(`${label}: exceeds the ${limit}-byte limit`);
      return null;
    }
    if (!sameSnapshot(opened, after) || !sameSnapshot(after, current)
        || BigInt(offset) !== after.size) {
      issues.push(`${label}: changed while reading`);
      return null;
    }
    return buffer.subarray(0, offset);
  } catch (error) {
    issues.push(`${label}: cannot read bounded file (${error.code ?? 'error'})`);
    return null;
  } finally {
    if (descriptor !== null) closeSync(descriptor);
  }
}

function regularDirectory(root, path, issues, label) {
  const rel = relative(root, path);
  if (rel === '..' || rel.startsWith(`..${sep}`) || isAbsolute(rel)) {
    issues.push(`${label}: directory escapes repository`);
    return false;
  }
  let current = root;
  for (const part of rel ? rel.split(sep) : []) {
    current = resolve(current, part);
    try {
      const stat = lstatSync(current);
      if (!stat.isDirectory() || stat.isSymbolicLink()) {
        issues.push(`${label}: expected a regular directory`);
        return false;
      }
    } catch {
      issues.push(`${label}: directory is missing`);
      return false;
    }
  }
  return true;
}

function directoryEntries(path, issues, label) {
  try {
    const stat = lstatSync(path);
    if (!stat.isDirectory() || stat.isSymbolicLink()) {
      issues.push(`${label}: expected a regular directory`);
      return [];
    }
    return readdirSync(path, { withFileTypes: true });
  } catch {
    issues.push(`${label}: directory is missing`);
    return [];
  }
}

function frontmatter(text, entry, issues) {
  const match = /^---\n([\s\S]*?)\n---\n/u.exec(text);
  if (!match) {
    issues.push(`${entry.id}: SKILL.md must start with closed YAML front matter`);
    return;
  }
  const lines = match[1].split('\n');
  const nameLines = lines.filter(line => /^name\s*:/u.test(line));
  const descriptionLines = lines.filter(line => /^description\s*:/u.test(line));
  const quotedString = (line, key) => {
    const prefix = `${key}: `;
    if (!line.startsWith(prefix)) return null;
    const source = line.slice(prefix.length);
    try {
      const value = JSON.parse(source);
      return typeof value === 'string' && JSON.stringify(value) === source ? value : null;
    } catch {
      return null;
    }
  };
  if (nameLines.length !== 1) issues.push(`${entry.id}: front matter must contain exactly one name field`);
  if (descriptionLines.length !== 1)
    issues.push(`${entry.id}: front matter must contain exactly one description field`);
  if (lines.length !== 2 || nameLines.length !== 1 || descriptionLines.length !== 1
      || !quotedString(nameLines[0] ?? '', 'name') || !quotedString(descriptionLines[0] ?? '', 'description'))
    issues.push(`${entry.id}: front matter must contain only canonical JSON-quoted name and description fields`);
  const name = nameLines.length === 1 ? quotedString(nameLines[0], 'name') : null;
  const description = descriptionLines.length === 1 ? quotedString(descriptionLines[0], 'description') : null;
  if (name !== entry.id) issues.push(`${entry.id}: front matter name must match the catalog ID`);
  if (!description || description !== entry.description)
    issues.push(`${entry.id}: front matter description must match the catalog`);
}

export function validateCatalog(root, catalogPath = 'catalog/skills.json') {
  const repository = resolve(root);
  const issues = [];
  const catalogFile = safeRelativePath(repository, catalogPath, issues, 'catalog');
  if (!catalogFile || !regularDirectory(repository, dirname(catalogFile), issues, 'catalog directory')
      || !regularFile(catalogFile, issues, 'catalog'))
    throw new CatalogValidationError(issues);

  const catalogBytes = readBoundedFile(catalogFile, CATALOG_BYTE_LIMIT, issues, 'catalog');
  if (!catalogBytes) throw new CatalogValidationError(issues);
  let catalog;
  try {
    catalog = JSON.parse(catalogBytes.toString('utf8'));
  } catch (error) {
    throw new CatalogValidationError([`catalog: invalid JSON (${error.message})`]);
  }
  const canonicalCatalog = Buffer.from(`${JSON.stringify(catalog, null, 2)}\n`, 'utf8');
  if (!canonicalCatalog.equals(catalogBytes))
    throw new CatalogValidationError(['catalog: use canonical JSON without duplicate object keys']);
  if (catalog && typeof catalog === 'object' && !Array.isArray(catalog))
    rejectUnknownFields(catalog, CATALOG_FIELDS, 'catalog', issues);
  if (!catalog || catalog.schema !== SCHEMA) issues.push(`catalog: schema must be ${SCHEMA}`);
  if (!/^\d+\.\d+\.\d+$/u.test(catalog?.version ?? ''))
    issues.push('catalog: version must be semantic version text');
  if (!Array.isArray(catalog?.skills) || catalog.skills.length === 0)
    issues.push('catalog: skills must contain at least one entry');

  const seen = new Set();
  const entries = Array.isArray(catalog?.skills) ? catalog.skills : [];
  for (const entry of entries) {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
      issues.push('catalog: skill entry must be an object');
      continue;
    }
    rejectUnknownFields(entry, SKILL_FIELDS, 'catalog skill entry', issues);
    const { id, description, path, sizeBytes, sha256 } = entry;
    if (typeof id !== 'string' || !ID.test(id)) {
      issues.push('catalog: skill ID must be lowercase letters, digits, and hyphens');
      continue;
    }
    if (seen.has(id)) issues.push(`${id}: duplicate skill ID`);
    seen.add(id);
    if (typeof description !== 'string' || !description.trim())
      issues.push(`${id}: description is required`);
    if (path !== `skills/${id}/SKILL.md`)
      issues.push(`${id}: path must be skills/${id}/SKILL.md`);
    if (!Number.isSafeInteger(sizeBytes) || sizeBytes < 1)
      issues.push(`${id}: sizeBytes must be a positive integer`);
    if (typeof sha256 !== 'string' || !SHA256.test(sha256))
      issues.push(`${id}: sha256 must be a lowercase 64-character digest`);

    const skillFile = safeRelativePath(repository, path, issues, `${id} path`);
    const skillDirectory = skillFile ? resolve(repository, dirname(path)) : null;
    if (!skillFile || !regularDirectory(repository, skillDirectory, issues, `${id} skill directory`)
        || !regularFile(skillFile, issues, `${id} SKILL.md`)) continue;
    const bytes = readBoundedFile(skillFile, SKILL_BYTE_LIMIT - 1, issues, `${id} SKILL.md`);
    if (!bytes) continue;
    const text = bytes.toString('utf8');
    if (bytes.length >= SKILL_BYTE_LIMIT) issues.push(`${id}: SKILL.md must stay below ${SKILL_BYTE_LIMIT} bytes`);
    if (bytes.length !== sizeBytes) issues.push(`${id}: catalog byte count does not match`);
    if (digest(bytes) !== sha256) issues.push(`${id}: catalog SHA-256 does not match`);
    const lines = text.split('\n');
    const lineCount = lines.at(-1) === '' ? lines.length - 1 : lines.length;
    if (lineCount >= LINE_LIMIT) issues.push(`${id}: SKILL.md must stay below ${LINE_LIMIT} lines`);
    frontmatter(text, entry, issues);

    const references = entry.references ?? [];
    if (!Array.isArray(references) || references.some(pathRef => typeof pathRef !== 'string')) {
      issues.push(`${id}: references must be an array of relative paths`);
      continue;
    }
    const declared = new Set(['SKILL.md']);
    for (const reference of references) {
      if (reference.includes('/') || reference.includes('\\') || reference === '.' || reference === '..') {
        issues.push(`${id}: references must be one level below the skill directory`);
        continue;
      }
      declared.add(reference);
      const refPath = safeRelativePath(repository, `${dirname(path)}/${reference}`, issues, `${id} reference`);
      if (refPath) regularFile(refPath, issues, `${id} reference ${reference}`);
    }
    for (const item of directoryEntries(skillDirectory, issues, `${id} skill directory`)) {
      if (item.isSymbolicLink() || !item.isFile()) issues.push(`${id}: unexpected directory or symlink ${item.name}`);
      else if (!declared.has(item.name)) issues.push(`${id}: undeclared file ${item.name}`);
    }
  }

  if (issues.length) throw new CatalogValidationError(issues);
  return {
    schema: SCHEMA,
    version: catalog.version,
    skillCount: catalog.skills.length,
    skills: catalog.skills.map(({ id, sizeBytes, sha256 }) => ({ id, sizeBytes, sha256 }))
  };
}
