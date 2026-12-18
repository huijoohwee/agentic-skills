import assert from 'node:assert/strict';
import { readFileSync, realpathSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const skillDirectory = fileURLToPath(new URL('../skills/web-app/', import.meta.url));
const skillFile = resolve(skillDirectory, 'SKILL.md');

// Ported from agentic-os src/readiness-proof.mjs. Stricter: agentic-os also exempts exact invocation
// tokens (parseInvocationToken), which this repository cannot import without a runtime dependency.
const CLAIM_RULES = [
  /\b(?:runtime|production|deployment)[ -]ready\b/i,
  /\bready for (?:runtime|production|deployment)\b/i,
  /^\s*status:\s*(?:runtime-ready|production-ready|deployed)\s*$/i,
  /\bcontract[ -]ready\b/i,
  /\bdoc[ -]parse[ -]ready\b/i,
];

function unfencedLines(text) {
  const lines = [];
  let fence = null;
  text.split('\n').forEach((line, index) => {
    const marker = line.match(/^ {0,3}(`{3,}|~{3,})(.*)$/);
    const validOpening = marker && !(marker[1][0] === '`' && marker[2].includes('`'));
    if (!fence && validOpening) {
      fence = { character: marker[1][0], length: marker[1].length };
      return;
    }
    if (fence) {
      const closing = line.match(/^ {0,3}(`+|~+)\s*$/);
      if (closing && closing[1][0] === fence.character && closing[1].length >= fence.length) fence = null;
      return;
    }
    lines.push({ line, number: index + 1 });
  });
  return lines;
}

function negated(line, claimIndex) {
  const clause = line.slice(0, claimIndex)
    .split(/[,!?;:]|\b(?:although|but|however|nevertheless|though|yet)\b/i).at(-1);
  if (/\bnot\s+(?:just|merely|only)\s*$/i.test(clause)) return false;
  return /\b(?:not|never|no longer|cannot|can't|isn't|aren't|wasn't|weren't|must not|should not|do not|don't)\b(?:\s+[\w'-]+){0,4}\s*$/i
    .test(clause);
}

function readinessClaims(text) {
  const claims = [];
  for (const { line, number } of unfencedLines(text)) {
    for (const rule of CLAIM_RULES) {
      for (const match of line.matchAll(new RegExp(rule.source, `${rule.flags}g`))) {
        if (!negated(line, match.index)) claims.push({ line: number });
      }
    }
  }
  return claims;
}

test('web-app skill satisfies strict byte, line, front matter, neutrality and readiness budgets', () => {
  const bytes = readFileSync(skillFile);
  assert.ok(bytes.byteLength > 0 && bytes.byteLength < 6_000, `unexpected byte size: ${bytes.byteLength}`);
  const text = bytes.toString('utf8');
  assert.equal(text.includes('\r'), false, 'CR line endings are forbidden');
  assert.equal(text.endsWith('\n'), true, 'trailing LF is required');

  const lines = text.split('\n');
  assert.ok(lines.length <= 100, `skill exceeds 100 lines: ${lines.length}`);
  for (const [index, line] of lines.entries()) {
    assert.ok([...line].length <= 120, `line ${index + 1} exceeds 120 chars (${[...line].length})`);
  }

  assert.equal(lines[0], '---');
  assert.equal(lines[1], 'name: "web-app"');
  assert.match(lines[2], /^description: "\S.+"$/u);
  assert.ok(JSON.parse(lines[2].slice('description: '.length)).length <= 1024);
  assert.equal(lines[3], '---');

  assert.doesNotMatch(text, /https?:\/\/|\/Users\/|\bTODO\b|\bnpx\b/iu);
  assert.deepEqual(readinessClaims(text), []);

  for (const requiredTerm of [
    'dependencies: {}',
    'agentic-design-system',
    'assertAnnotationTargets(document)',
    'agentic-os/content-security-policy',
    'agentic-gateway',
    'transfer/browser-files',
    'transfer/copied-page',
    'transfer/record-export',
    'display_override',
    'window-controls-overlay',
    'maskable',
    'Service Worker',
    'Range',
    'reserve(effect)',
    'launchQueue',
    'file_handlers',
    'share_target',
    'protocol_handlers',
    'getManagedConfiguration',
    'desynchronized: true',
    '44px',
    'Escape',
    'X-Agentic-Dev-Revision',
  ]) {
    assert.ok(text.includes(requiredTerm), `missing required contract term: ${requiredTerm}`);
  }
});

test('the readiness scanner flags positive claims and ignores negated or fenced ones', () => {
  assert.equal(readinessClaims('This is production ready.').length, 1);
  assert.equal(readinessClaims('This is not production ready.').length, 0);
  assert.equal(readinessClaims('```\nproduction ready\n```\n').length, 0);
});

test('web-app skill links stay inside its own directory', () => {
  const text = readFileSync(skillFile, 'utf8');
  const root = realpathSync(skillDirectory);
  for (const [, href] of text.matchAll(/\[[^\]]+\]\(([^)]+)\)/gu)) {
    const target = realpathSync(resolve(dirname(skillFile), href.split('#')[0]));
    assert.ok(!relative(root, target).startsWith('..'), `external resource: ${href}`);
  }
});
