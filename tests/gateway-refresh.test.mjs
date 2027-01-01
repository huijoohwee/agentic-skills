import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { devNull, tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';

const BRANCH = 'automation/agentic-skills-aaaaaaaaaaaa';
const REVISION = 'a'.repeat(40);
const OWNED = ['owners.json', 'index.json', 'pin.json', 'browse.json', 'README.md'].map(name => `references/${name}`);
const env = { PATH: process.env.PATH, HOME: tmpdir(), GIT_CONFIG_GLOBAL: devNull, GIT_CONFIG_NOSYSTEM: '1',
  GIT_AUTHOR_NAME: 'test', GIT_AUTHOR_EMAIL: 'test@example.com',
  GIT_COMMITTER_NAME: 'test', GIT_COMMITTER_EMAIL: 'test@example.com' };

/** Return the exact shell body that CI runs for one named workflow step. */
function stepScript(name) {
  const lines = readFileSync(new URL('../.github/workflows/validate.yml', import.meta.url), 'utf8').split('\n');
  const named = lines.findIndex(line => line.replace(/^ {6}(?:- | {2})/u, '') === `name: ${name}`);
  assert.ok(named > 0, `workflow step not found: ${name}`);
  const start = lines.indexOf('        run: |', named);
  const end = lines.findIndex((line, index) => index > start && line && !line.startsWith(' '.repeat(10)));
  return lines.slice(start + 1, end < 0 ? undefined : end).map(line => line.slice(10)).join('\n');
}

const runStep = (name, workspace, extra) => spawnSync('bash',
  ['--noprofile', '--norc', '-e', '-o', 'pipefail', '-c', stepScript(name)], { cwd: workspace, encoding: 'utf8',
    env: { ...env, GITHUB_WORKSPACE: workspace, EXPECTED_BRANCH: BRANCH, SKILL_SOURCE_REVISION: REVISION, ...extra } });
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

  const result = runStep('Stage verified projections in an isolated checkout', workspace, {
    GITHUB_OUTPUT: output, GATEWAY_MAIN_SHA: mainHead, EXPECTED_BRANCH_HEAD: branchHead });
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);

  const head = git(publish, 'rev-parse', 'HEAD');
  assert.equal(readFileSync(output, 'utf8'), `publish=true\ntarget_head=${head}\n`);
  for (const ancestor of [mainHead, branchHead]) git(publish, 'merge-base', '--is-ancestor', ancestor, head);
  assert.deepEqual(git(publish, 'diff', '--name-only', mainHead, head).split('\n').sort(), [...OWNED].sort());
  for (const path of OWNED) assert.equal(git(publish, 'show', `${head}:${path}`), 'regenerated');
});

/** Run the publish step with a local Gateway remote and a scripted `gh`; the last reply repeats. */
function publish(t, { open, replies }) {
  const workspace = mkdtempSync(join(tmpdir(), 'gateway-publish-'));
  t.after(() => rmSync(workspace, { recursive: true, force: true }));
  const origin = join(workspace, 'origin.git'), checkout = join(workspace, 'gateway-publish');
  const bin = join(workspace, 'bin'), calls = join(workspace, 'calls.txt');
  mkdirSync(checkout);
  git(workspace, 'init', '--quiet', '--bare', origin);
  git(checkout, 'init', '--quiet', '--initial-branch=main');
  const before = commit(checkout, 'earlier refresh', owned('earlier refresh'));
  if (open) git(checkout, 'push', '--quiet', origin, `HEAD:refs/heads/${BRANCH}`);
  const head = commit(checkout, 'refresh', owned('regenerated'));
  replies({ before, head }).forEach((change, index) => write(workspace, { [`replies/${index + 1}.json`]: JSON.stringify({
    state: 'OPEN', url: 'https://github.com/huijoohwee/agentic-gateway/pull/148', headRefOid: head, headRefName: BRANCH,
    headRepositoryOwner: { login: 'huijoohwee' }, baseRefName: 'main', body: `Text\n\nSource-Revision: ${REVISION}\n`, ...change }) }));
  write(bin, { gh: `#!/usr/bin/env bash
echo "gh $1 $2" >> "${calls}"
[[ "$2" == create ]] && { echo https://github.com/huijoohwee/agentic-gateway/pull/148; exit 0; }
n="$(grep -c 'gh pr view' "${calls}")"
while [[ ! -f "${workspace}/replies/$n.json" ]]; do n=$((n - 1)); done
cat "${workspace}/replies/$n.json"
`, sleep: `#!/usr/bin/env bash\necho "sleep $1" >> "${calls}"\n` });
  execFileSync('chmod', ['+x', join(bin, 'gh'), join(bin, 'sleep')]);
  const result = runStep('Publish a Gateway refresh pull request', workspace, {
    PATH: `${bin}:${env.PATH}`, RUNNER_TEMP: workspace, AGENTIC_GATEWAY_REFRESH_TOKEN: 'test', GH_TOKEN: 'test',
    EXPECTED_BRANCH_HEAD: open ? before : '', EXPECTED_PR_NUMBER: open ? '148' : '', EXPECTED_TARGET_HEAD: head,
    GIT_CONFIG_COUNT: '1', GIT_CONFIG_KEY_0: `url.${origin}.insteadOf`,
    GIT_CONFIG_VALUE_0: 'https://github.com/huijoohwee/agentic-gateway.git' });
  const log = existsSync(calls) ? readFileSync(calls, 'utf8').trim().split('\n') : [];
  return { result, head, before, pushed: git(origin, 'rev-parse', BRANCH), log };
}

test('waits for an open Gateway pull request to show the pushed commit', t => {
  const { result, head, pushed, log } = publish(t, { open: true,
    replies: ({ before }) => [{ headRefOid: before }, { headRefOid: before }, {}] });
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
  assert.equal(pushed, head);
  assert.match(result.stdout, /^Updated Gateway refresh PR: https:\/\/github\.com\/huijoohwee\/agentic-gateway\/pull\/148$/mu);
  assert.deepEqual(log, ['gh pr view', 'sleep 2', 'gh pr view', 'sleep 2', 'gh pr view']);
});

test('stops after a bounded wait and names every check that failed', t => {
  const { result, head, before, log } = publish(t, { open: true,
    replies: ({ before }) => [{ headRefOid: before, state: 'CLOSED', body: 'No marker' }] });
  assert.equal(result.status, 1, `${result.stdout}\n${result.stderr}`);
  assert.match(result.stdout, new RegExp(`^::error::.*state is CLOSED, expected OPEN; head is ${before}, expected ${head}; `
    + 'source revision lines is 0, expected 1$', 'mu'));
  assert.equal(log.filter(call => call === 'gh pr view').length, 6);
  assert.equal(log.filter(call => call === 'sleep 2').length, 5);
});

test('creates a Gateway pull request when none is open', t => {
  const { result, head, pushed, log } = publish(t, { open: false, replies: () => [{}] });
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
  assert.equal(pushed, head);
  assert.match(result.stdout, /^Created Gateway refresh PR: /mu);
  assert.deepEqual(log, ['gh pr create', 'gh pr view']);
});

test('checks out the portable catalogs that Gateway verifies beside the listed entries', t => {
  const workspace = mkdtempSync(join(tmpdir(), 'gateway-catalogs-'));
  t.after(() => rmSync(workspace, { recursive: true, force: true }));
  const script = stepScript('Refresh and validate Gateway reference projections');
  const checkout = /^ *\{\n[\s\S]*?sparse-checkout set --no-cone --stdin$/mu.exec(script)?.[0];
  assert.ok(checkout, 'sparse checkout not found');
  write(workspace, { 'references/owners.json': JSON.stringify({
    'agentic-skills': { entries: [{ path: 'skills/one/SKILL.md' }] }, other: { entries: [{ path: 'doc.md' }] } }) });
  const files = { 'catalog/skills.json': '{}', 'catalog/agents.json': '{}', 'skills/one/SKILL.md': 'one', 'doc.md': 'doc', 'unlisted.md': 'x' };
  const listed = owner => {
    const repo = join(workspace, owner);
    mkdirSync(repo);
    git(repo, 'init', '--quiet', '--initial-branch=main');
    const head = commit(repo, 'owner', files);
    git(repo, 'checkout', '--quiet', '--orphan', 'empty');
    git(repo, 'rm', '-r', '--quiet', '--cached', '.');
    for (const path of Object.keys(files)) rmSync(join(repo, path));
    execFileSync('bash', ['-e', '-o', 'pipefail', '-c', checkout], { cwd: workspace, env: { ...env, owner, repo }, stdio: 'pipe' });
    git(repo, 'checkout', '--quiet', '--detach', head);
    return Object.keys(files).filter(path => existsSync(join(repo, path)));
  };
  assert.deepEqual(listed('agentic-skills'), ['catalog/skills.json', 'catalog/agents.json', 'skills/one/SKILL.md']);
  assert.deepEqual(listed('other'), ['doc.md']);
});

test('closes only open refresh pull requests for older Skills revisions', t => {
  const workspace = mkdtempSync(join(tmpdir(), 'gateway-superseded-'));
  t.after(() => rmSync(workspace, { recursive: true, force: true }));
  git(workspace, 'init', '--quiet', '--initial-branch=main');
  const older = commit(workspace, 'older', { 'catalog/skills.json': '1' });
  const current = commit(workspace, 'current', { 'catalog/skills.json': '2' });
  const newer = commit(workspace, 'newer', { 'catalog/skills.json': '3' });
  const temp = join(workspace, 'temp'), bin = join(workspace, 'bin'), calls = join(workspace, 'calls.txt');
  const open = (number, headRefName, login = 'huijoohwee') => ({ number, headRefName, headRepositoryOwner: { login } });
  const refresh = revision => `automation/agentic-skills-${revision.slice(0, 12)}`;
  write(workspace, { 'temp/keep': '', 'open.json': JSON.stringify([open(1, refresh(older)), open(2, refresh(current)),
    open(3, refresh(newer)), open(4, refresh('f'.repeat(40))), open(5, 'agent/device/feature'), open(6, refresh(older), 'someone')]) });
  write(bin, { gh: `#!/usr/bin/env bash
[[ "$2" == list ]] && { cat "${workspace}/open.json"; exit 0; }
echo "$2 $3" >> "${calls}"
exit 1
` });
  execFileSync('chmod', ['+x', join(bin, 'gh')]);
  const run = GH_TOKEN => runStep('Close superseded Gateway refresh pull requests', workspace, {
    PATH: `${bin}:${env.PATH}`, RUNNER_TEMP: temp, GH_TOKEN, SKILL_SOURCE_REVISION: current });

  assert.match(run('').stdout, /^::notice::No refresh credential/mu);
  assert.equal(existsSync(calls), false);
  const result = run('test');
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
  assert.equal(readFileSync(calls, 'utf8'), 'close 1\n');
  assert.match(result.stdout, /^::warning::Could not close superseded Gateway PR 1$/mu);
});
