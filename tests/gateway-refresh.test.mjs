import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { devNull, tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';

const STEP = 'Stage verified projections in an isolated checkout';
const BRANCH = 'automation/agentic-skills-aaaaaaaaaaaa';
const OWNED = ['owners.json', 'index.json', 'pin.json', 'browse.json', 'README.md'].map(name => `references/${name}`);
const env = { PATH: process.env.PATH, HOME: tmpdir(), GIT_CONFIG_GLOBAL: devNull, GIT_CONFIG_NOSYSTEM: '1',
  GIT_AUTHOR_NAME: 'test', GIT_AUTHOR_EMAIL: 'test@example.com',
  GIT_COMMITTER_NAME: 'test', GIT_COMMITTER_EMAIL: 'test@example.com' };

/** Return the exact shell body that CI runs for one named workflow step. */
function stepScript(name) {
  const lines = readFileSync(new URL('../.github/workflows/validate.yml', import.meta.url), 'utf8').split('\n');
  const start = lines.indexOf('        run: |', lines.indexOf(`        name: ${name}`));
  assert.ok(start > 0, `workflow step not found: ${name}`);
  const end = lines.findIndex((line, index) => index > start && line && !line.startsWith(' '.repeat(10)));
  return lines.slice(start + 1, end < 0 ? undefined : end).map(line => line.slice(10)).join('\n');
}

const git = (cwd, ...args) => execFileSync('git', args, { cwd, env, encoding: 'utf8', stdio: 'pipe' }).trim();
function write(root, files) {
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  }
}
const owned = text => Object.fromEntries(OWNED.map(path => [path, `${text}\n`]));
function commit(root, message, files) {
  write(root, files);
  git(root, 'add', '--all');
  git(root, 'commit', '--quiet', '-m', message);
  return git(root, 'rev-parse', 'HEAD');
}

test('refreshes an open Gateway branch after main regenerated the same reference files', t => {
  const workspace = mkdtempSync(join(tmpdir(), 'gateway-refresh-'));
  t.after(() => rmSync(workspace, { recursive: true, force: true }));
  const publish = join(workspace, 'gateway-publish'), origin = join(workspace, 'origin.git');
  mkdirSync(publish);
  git(workspace, 'init', '--quiet', '--bare', origin);
  git(publish, 'init', '--quiet', '--initial-branch=main');
  git(publish, 'remote', 'add', 'origin', origin);
  commit(publish, 'base', { ...owned('base'), 'server.mjs': 'base\n' });
  git(publish, 'switch', '--quiet', '-c', BRANCH);
  const branchHead = commit(publish, 'earlier refresh', owned('earlier refresh'));
  git(publish, 'switch', '--quiet', 'main');
  const mainHead = commit(publish, 'main moved', { ...owned('main moved'), 'server.mjs': 'main moved\n' });
  git(publish, 'push', '--quiet', 'origin', 'main', BRANCH);
  write(join(workspace, 'gateway-build'), owned('regenerated'));
  const output = join(workspace, 'output.txt');
  writeFileSync(output, '');

  const result = spawnSync('bash', ['--noprofile', '--norc', '-e', '-o', 'pipefail', '-c', stepScript(STEP)], {
    cwd: workspace, encoding: 'utf8',
    env: { ...env, GITHUB_WORKSPACE: workspace, GITHUB_OUTPUT: output, GATEWAY_MAIN_SHA: mainHead,
      EXPECTED_BRANCH: BRANCH, EXPECTED_BRANCH_HEAD: branchHead, SKILL_SOURCE_REVISION: 'a'.repeat(40) },
  });
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);

  const head = git(publish, 'rev-parse', 'HEAD');
  assert.equal(readFileSync(output, 'utf8'), `publish=true\ntarget_head=${head}\n`);
  for (const ancestor of [mainHead, branchHead]) git(publish, 'merge-base', '--is-ancestor', ancestor, head);
  assert.deepEqual(git(publish, 'diff', '--name-only', mainHead, head).split('\n').sort(), [...OWNED].sort());
  for (const path of OWNED) assert.equal(git(publish, 'show', `${head}:${path}`), 'regenerated');
});
