import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, resolve } from 'node:path';
import { test } from 'node:test';

const root = fileURLToPath(new URL('..', import.meta.url));
const source = readFileSync(join(root, '.claude-plugin/marketplace.json'), 'utf8');
const marketplace = JSON.parse(source);
const catalog = JSON.parse(readFileSync(join(root, 'catalog/skills.json'), 'utf8'));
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
