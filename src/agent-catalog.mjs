import { createHash } from 'node:crypto';
import { constants as FS, closeSync, fstatSync, lstatSync, openSync, readSync, readdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { validateCatalog } from './catalog.mjs';

export class AgentCatalogValidationError extends Error {
  constructor(issues) {
    super(issues.join('\n'));
    this.name = 'AgentCatalogValidationError';
    this.issues = issues;
  }
}

const ID = /^[a-z][a-z0-9-]{0,62}$/u;
const SHA256 = /^[a-f0-9]{64}$/u;
const SCHEMA = 'agentic-skills/agents/v1';
const CATALOG_LIMIT = 256 * 1024;
const DEFINITION_LIMIT = 8_190;
const LINE_LIMIT = 600;
const TOP_FIELDS = new Set(['schema', 'version', 'agents']);
const ENTRY_FIELDS = new Set(['id', 'description', 'path', 'sizeBytes', 'sha256', 'skills']);

const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const fail = issues => { throw new AgentCatalogValidationError(issues); };

function boundedRead(path, limit, issues, label) {
  let fd = null;
  try {
    const before = lstatSync(path, { bigint: true });
    if (!before.isFile() || before.isSymbolicLink() || before.nlink !== 1n) {
      issues.push(`${label}: expected a single-link regular file`);
      return null;
    }
    if (before.size > BigInt(limit)) {
      issues.push(`${label}: exceeds the ${limit}-byte limit`);
      return null;
    }
    fd = openSync(path, FS.O_RDONLY | (FS.O_NOFOLLOW ?? 0));
    const opened = fstatSync(fd, { bigint: true });
    if (!opened.isFile() || opened.dev !== before.dev || opened.ino !== before.ino
        || opened.size !== before.size || opened.mtimeNs !== before.mtimeNs || opened.ctimeNs !== before.ctimeNs) {
      issues.push(`${label}: changed before reading`);
      return null;
    }
    const buffer = Buffer.allocUnsafe(limit + 1);
    let offset = 0;
    while (offset < buffer.length) {
      const count = readSync(fd, buffer, offset, buffer.length - offset, null);
      if (!count) break;
      offset += count;
    }
    const after = fstatSync(fd, { bigint: true });
    const current = lstatSync(path, { bigint: true });
    if (offset > limit || after.size > BigInt(limit)) {
      issues.push(`${label}: exceeds the ${limit}-byte limit`);
      return null;
    }
    if (after.dev !== opened.dev || after.ino !== opened.ino || after.size !== opened.size
        || after.mtimeNs !== opened.mtimeNs || after.ctimeNs !== opened.ctimeNs
        || current.dev !== after.dev || current.ino !== after.ino || current.size !== after.size
        || current.mtimeNs !== after.mtimeNs || current.ctimeNs !== after.ctimeNs
        || BigInt(offset) !== after.size) {
      issues.push(`${label}: changed while reading`);
      return null;
    }
    return buffer.subarray(0, offset);
  } catch (error) {
    issues.push(`${label}: cannot read bounded file (${error.code ?? 'error'})`);
    return null;
  } finally {
    if (fd !== null) closeSync(fd);
  }
}

function directory(path, issues, label) {
  try {
    const stat = lstatSync(path);
    if (!stat.isDirectory() || stat.isSymbolicLink()) {
      issues.push(`${label}: expected a regular directory`);
      return false;
    }
    return true;
  } catch {
    issues.push(`${label}: directory is missing`);
    return false;
  }
}

function rejectUnknown(value, fields, label, issues) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return;
  for (const field of Object.keys(value)) {
    if (!fields.has(field)) issues.push(`${label}: unsupported field ${field}`);
  }
}

function frontmatter(text, entry, issues) {
  const match = /^---\n([\s\S]*?)\n---\n/u.exec(text);
  const lines = match?.[1].split('\n') ?? [];
  const parse = (field, line) => {
    const prefix = `${field}: `;
    if (!line?.startsWith(prefix)) return null;
    const source = line.slice(prefix.length);
    try {
      const value = JSON.parse(source);
      return typeof value === 'string' && JSON.stringify(value) === source ? value : null;
    } catch { return null; }
  };
  const names = lines.filter(line => line.startsWith('name:'));
  const descriptions = lines.filter(line => line.startsWith('description:'));
  if (!match || lines.length !== 2 || names.length !== 1 || descriptions.length !== 1) {
    issues.push(`${entry.id}: AGENT.md needs exactly JSON-quoted name and description front matter`);
    return;
  }
  if (parse('name', names[0]) !== entry.id) issues.push(`${entry.id}: front matter name differs from the catalog`);
  if (parse('description', descriptions[0]) !== entry.description)
    issues.push(`${entry.id}: front matter description differs from the catalog`);
}

export function validateAgentCatalog(root) {
  const repository = resolve(root);
  const issues = [];
  const catalogPath = resolve(repository, 'catalog/agents.json');
  if (!directory(resolve(repository, 'catalog'), issues, 'agent catalog directory')) fail(issues);
  const catalogBytes = boundedRead(catalogPath, CATALOG_LIMIT, issues, 'agent catalog');
  if (!catalogBytes) fail(issues);
  let catalog;
  try { catalog = JSON.parse(catalogBytes.toString('utf8')); }
  catch (error) { fail([`agent catalog: invalid JSON (${error.message})`]); }
  if (!Buffer.from(`${JSON.stringify(catalog, null, 2)}\n`, 'utf8').equals(catalogBytes))
    issues.push('agent catalog: use canonical JSON without duplicate object keys');
  rejectUnknown(catalog, TOP_FIELDS, 'agent catalog', issues);
  if (catalog?.schema !== SCHEMA) issues.push(`agent catalog: schema must be ${SCHEMA}`);
  if (!/^\d+\.\d+\.\d+$/u.test(catalog?.version ?? '')) issues.push('agent catalog: version must be semantic version text');
  if (!Array.isArray(catalog?.agents) || !catalog.agents.length) issues.push('agent catalog: agents must contain entries');
  if (issues.length) fail(issues);

  const skills = new Set(validateCatalog(repository).skills.map(entry => entry.id));
  const seen = new Set();
  const expectedDirectories = new Set();
  for (const entry of catalog.agents) {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
      issues.push('agent catalog: entry must be an object');
      continue;
    }
    rejectUnknown(entry, ENTRY_FIELDS, 'agent entry', issues);
    const { id, description, path, sizeBytes, sha256, skills: skillIds } = entry;
    if (typeof id !== 'string' || !ID.test(id)) {
      issues.push('agent catalog: ID must use lowercase letters, digits, and hyphens');
      continue;
    }
    if (seen.has(id)) issues.push(`${id}: duplicate agent ID`);
    seen.add(id);
    expectedDirectories.add(id);
    if (typeof description !== 'string' || !description.trim()) issues.push(`${id}: description is required`);
    if (path !== `agents/${id}/AGENT.md`) issues.push(`${id}: path must be agents/${id}/AGENT.md`);
    if (!Number.isSafeInteger(sizeBytes) || sizeBytes < 1) issues.push(`${id}: sizeBytes must be positive`);
    if (typeof sha256 !== 'string' || !SHA256.test(sha256)) issues.push(`${id}: sha256 must be lowercase SHA-256`);
    if (!Array.isArray(skillIds) || skillIds.length < 1 || skillIds.length > 32
        || skillIds.some(value => typeof value !== 'string')
        || new Set(skillIds).size !== skillIds.length) issues.push(`${id}: skills must contain 1 to 32 unique catalog IDs`);
    else for (const skillId of skillIds) if (!skills.has(skillId)) issues.push(`${id}: unknown skill ${skillId}`);
    if (path !== `agents/${id}/AGENT.md`) continue;
    const agentDirectory = resolve(repository, dirname(path));
    const definitionPath = resolve(repository, path);
    if (!directory(resolve(repository, 'agents'), issues, 'agents root')
        || !directory(agentDirectory, issues, `${id} directory`)) continue;
    const bytes = boundedRead(definitionPath, DEFINITION_LIMIT, issues, `${id} AGENT.md`);
    if (!bytes) continue;
    const text = bytes.toString('utf8');
    if (bytes.length !== sizeBytes) issues.push(`${id}: catalog byte count does not match`);
    if (digest(bytes) !== sha256) issues.push(`${id}: catalog SHA-256 does not match`);
    const lineCount = text.endsWith('\n') ? text.slice(0, -1).split('\n').length : text.split('\n').length;
    if (lineCount >= LINE_LIMIT) issues.push(`${id}: AGENT.md must stay below ${LINE_LIMIT} lines`);
    frontmatter(text, entry, issues);
    const files = readdirSync(agentDirectory, { withFileTypes: true });
    if (files.length !== 1 || files[0]?.name !== 'AGENT.md' || !files[0].isFile() || files[0].isSymbolicLink())
      issues.push(`${id}: directory may contain only a regular AGENT.md`);
  }
  if (!directory(resolve(repository, 'agents'), issues, 'agents root')) fail(issues);
  const actualDirectories = readdirSync(resolve(repository, 'agents'), { withFileTypes: true });
  for (const item of actualDirectories) {
    if (item.isSymbolicLink() || !item.isDirectory() || !expectedDirectories.has(item.name))
      issues.push(`agents root: unexpected entry ${item.name}`);
  }
  if (issues.length) fail(issues);
  return { schema: SCHEMA, version: catalog.version, agentCount: catalog.agents.length,
    agents: catalog.agents.map(({ id, sizeBytes, sha256, skills: skillIds }) => ({ id, sizeBytes, sha256, skills: skillIds })) };
}
