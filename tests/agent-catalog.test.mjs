import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, test } from 'node:test';
import { AgentCatalogValidationError, validateAgentCatalog } from '../src/agent-catalog.mjs';

const roots = [];
const agentDescription = 'Review a bounded change against an accepted plan.';
const agentText = `---\nname: "demo-agent"\ndescription: ${JSON.stringify(agentDescription)}\n---\n\n# Demo agent\n`;
const skillText = '---\nname: "demo-skill"\ndescription: "A reusable procedure."\n---\n\n# Demo skill\n';
const sha = value => createHash('sha256').update(value).digest('hex');

function fixture({ agent = agentText, entry = {}, skills = ['demo-skill'] } = {}) {
  const root = mkdtempSync(join(tmpdir(), 'portable-agent-catalog-'));
  roots.push(root);
  mkdirSync(join(root, 'catalog'), { recursive: true });
  mkdirSync(join(root, 'skills', 'demo-skill'), { recursive: true });
  mkdirSync(join(root, 'agents', 'demo-agent'), { recursive: true });
  writeFileSync(join(root, 'skills/demo-skill/SKILL.md'), skillText);
  writeFileSync(join(root, 'catalog/skills.json'), `${JSON.stringify({
    schema: 'agentic-skills/catalog/v1', version: '0.1.0', skills: [{
      id: 'demo-skill', description: 'A reusable procedure.', path: 'skills/demo-skill/SKILL.md',
      sizeBytes: Buffer.byteLength(skillText), sha256: sha(skillText),
    }],
  }, null, 2)}\n`);
  writeFileSync(join(root, 'agents/demo-agent/AGENT.md'), agent);
  const value = {
    id: 'demo-agent', description: agentDescription, path: 'agents/demo-agent/AGENT.md',
    sizeBytes: Buffer.byteLength(agent), sha256: sha(agent), skills, ...entry,
  };
  writeAgentCatalog(root, { schema: 'agentic-skills/agents/v1', version: '0.1.0', agents: [value] });
  return root;
}

function writeAgentCatalog(root, value) {
  writeFileSync(join(root, 'catalog/agents.json'), `${JSON.stringify(value, null, 2)}\n`);
}

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

test('accepts exact agent bytes and validates referenced skills', () => {
  const result = validateAgentCatalog(fixture());
  assert.equal(result.agentCount, 1);
  assert.equal(result.agents[0].id, 'demo-agent');
  assert.deepEqual(result.agents[0].skills, ['demo-skill']);
});

test('rejects content drift, unsupported execution fields, and unknown skills', () => {
  const drift = fixture();
  writeFileSync(join(drift, 'agents/demo-agent/AGENT.md'), `${agentText}changed\n`);
  assert.throws(() => validateAgentCatalog(drift), error =>
    error instanceof AgentCatalogValidationError && error.issues.some(issue => issue.includes('SHA-256')));

  const capability = fixture({ entry: { tools: ['shell'] } });
  assert.throws(() => validateAgentCatalog(capability), error =>
    error instanceof AgentCatalogValidationError && error.issues.some(issue => issue.includes('unsupported field tools')));

  const missingSkill = fixture({ skills: ['not-present'] });
  assert.throws(() => validateAgentCatalog(missingSkill), error =>
    error instanceof AgentCatalogValidationError && error.issues.some(issue => issue.includes('unknown skill')));
});

test('rejects duplicate object keys and duplicate agent IDs', () => {
  const duplicateKey = fixture();
  const path = join(duplicateKey, 'catalog/agents.json');
  writeFileSync(path, readFileSync(path, 'utf8').replace(
    '"path": "agents/demo-agent/AGENT.md",',
    '"path": "agents/other/AGENT.md",\n      "path": "agents/demo-agent/AGENT.md",',
  ));
  assert.throws(() => validateAgentCatalog(duplicateKey), error =>
    error instanceof AgentCatalogValidationError && error.issues.some(issue => issue.includes('duplicate object keys')));

  const duplicateId = fixture();
  const catalog = JSON.parse(readFileSync(join(duplicateId, 'catalog/agents.json'), 'utf8'));
  catalog.agents.push({ ...catalog.agents[0] });
  writeAgentCatalog(duplicateId, catalog);
  assert.throws(() => validateAgentCatalog(duplicateId), error =>
    error instanceof AgentCatalogValidationError && error.issues.some(issue => issue.includes('duplicate agent ID')));
});

test('rejects unsafe catalog paths, symlinked definitions, and unlisted files', () => {
  const pathEscape = fixture({ entry: { path: '../outside/AGENT.md' } });
  assert.throws(() => validateAgentCatalog(pathEscape), AgentCatalogValidationError);

  const symlinked = fixture();
  rmSync(join(symlinked, 'agents/demo-agent/AGENT.md'));
  symlinkSync(join(symlinked, 'skills/demo-skill/SKILL.md'), join(symlinked, 'agents/demo-agent/AGENT.md'));
  assert.throws(() => validateAgentCatalog(symlinked), AgentCatalogValidationError);

  const extra = fixture();
  writeFileSync(join(extra, 'agents/demo-agent/extra.md'), 'unlisted\n');
  assert.throws(() => validateAgentCatalog(extra), error =>
    error instanceof AgentCatalogValidationError && error.issues.some(issue => issue.includes('only a regular AGENT.md')));
});

test('role dependencies fit the portable host budget and cannot repeat', () => {
  for (const skills of [[], ['demo-skill', 'demo-skill'], Array.from({ length: 33 }, (_, i) => 'skill-' + i)]) {
    const root = fixture({ skills });
    assert.throws(() => validateAgentCatalog(root), /1 to 32 unique catalog IDs/u);
  }
});
