import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, resolve } from 'node:path';
import { test } from 'node:test';

const root = fileURLToPath(new URL('..', import.meta.url));
const source = readFileSync(join(root, '.claude-plugin/marketplace.json'), 'utf8');
const marketplace = JSON.parse(source);
const catalog = JSON.parse(readFileSync(join(root, 'catalog/skills.json'), 'utf8'));
const manifestSource = readFileSync(join(root, '.claude-plugin/plugin.json'), 'utf8');
const manifest = JSON.parse(manifestSource);
const COMPONENTS = ['agents', 'commands', 'hooks', 'mcpServers', 'lspServers'];
const COMPONENT_PATHS = ['agents', 'commands', 'hooks', 'bin', '.mcp.json', '.lsp.json', '.claude-plugin'];

test('the marketplace manifest is canonical JSON that names one installable plugin', () => {
  assert.equal(source, `${JSON.stringify(marketplace, null, 2)}\n`);
  assert.equal(marketplace.name, 'agentic-skills');
  assert.equal(marketplace.owner.name, 'huijoohwee');
  assert.deepEqual(marketplace.plugins.map(plugin => plugin.name), ['agentic-skills']);
});

test('the plugin exposes exactly the catalog skills', () => {
  const [plugin] = marketplace.plugins;
  const scanned = resolve(root, plugin.source, plugin.skills);
  const exposed = readdirSync(scanned, { withFileTypes: true })
    .filter(item => item.isDirectory() && existsSync(join(scanned, item.name, 'SKILL.md')))
    .map(item => item.name).sort();
  assert.deepEqual(exposed, catalog.skills.map(skill => skill.id).sort());
});

test('the plugin ships skills only, so hosts keep agent tools and execution', () => {
  const [plugin] = marketplace.plugins;
  const pluginRoot = resolve(root, plugin.source);
  for (const field of COMPONENTS) assert.equal(plugin[field], undefined, `${field} must stay with the host`);
  for (const path of COMPONENT_PATHS) assert.equal(existsSync(join(pluginRoot, path)), false, `unexpected ${path}`);
});

test('the upload manifest describes the same plugin as the marketplace entry', () => {
  const [plugin] = marketplace.plugins;
  assert.equal(manifestSource, `${JSON.stringify(manifest, null, 2)}\n`);
  for (const field of ['name', 'displayName', 'description', 'homepage', 'repository', 'license'])
    assert.equal(manifest[field], plugin[field], `${field} must match the marketplace entry`);
});

test('an uploaded repository archive loads skills only', () => {
  assert.deepEqual(manifest.agents, [], 'an empty list stops the default agents/ scan');
  for (const field of COMPONENTS.filter(field => field !== 'agents'))
    assert.equal(manifest[field], undefined, `${field} must stay with the host`);
  for (const path of COMPONENT_PATHS.filter(path => !['agents', '.claude-plugin'].includes(path)))
    assert.equal(existsSync(join(root, path)), false, `unexpected ${path}`);
});
