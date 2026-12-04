// scripts/pr-summary.mjs: the comment counts tags by Level, flags unread and L3, and never fails.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { MARKER, summarize } from '../scripts/pr-summary.mjs';
import { readJson, readText, root } from './lib/spec.mjs';

const spec = readJson('spec.json');
const script = path.join(root, 'scripts', 'pr-summary.mjs');

// A temp repository with a base commit and one commit per message. Returns the range.
function repoWith(messages) {
  const dir = mkdtempSync(path.join(tmpdir(), 'pr-summary-'));
  const git = (...args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8', env: { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null' } }).trim();
  git('init', '-q', '-b', 'main');
  git('config', 'user.email', 't@example.com');
  git('config', 'user.name', 'T');
  git('commit', '-q', '--allow-empty', '-m', 'base');
  const base = git('rev-parse', 'HEAD');
  for (const message of messages) git('commit', '-q', '--allow-empty', '-m', message);
  return { dir, range: `${base}..HEAD`, done: () => rmSync(dir, { recursive: true, force: true }) };
}

function print(range, cwd) {
  const result = spawnSync(process.execPath, [script, '--range', range], { cwd, encoding: 'utf8' });
  return result;
}

test('counts commits by Level and flags unread and L3', () => {
  const r = repoWith([
    'one\n\nAI-Use: L1 (ChatGPT)',
    'two\n\nAI-Use: L2 made undo (Claude Code)',
    'three\n\nAI-Use: L2 made undo unread (Claude Code)',
    'four\n\nAI-Use: L3 made undo (Claude Code)',
    'five without a tag',
  ]);
  try {
    const { status, stdout } = print(r.range, r.dir);
    assert.equal(status, 0);
    assert.ok(stdout.startsWith(MARKER), 'starts with the marker');
    assert.match(stdout, /5 commits: 4 tagged, 1 with no tag\./);
    assert.match(stdout, /\| L1 Suggested \| 1 \|/);
    assert.match(stdout, /\| L2 Supervised \| 2 \|/);
    assert.match(stdout, /\| L3 Unattended \| 1 \|/);
    assert.doesNotMatch(stdout, /\| L0 /, 'a Level with no commits has no row');
    const flagged = stdout.split('\n').filter((l) => l.startsWith('- '));
    assert.equal(flagged.length, 2, 'the unread commit and the L3 commit');
    assert.ok(flagged.some((l) => l.includes('three')) && flagged.some((l) => l.includes('four')));
    assert.ok(!flagged.some((l) => l.includes('two') || l.includes('one')), 'a read L1 and L2 are not flagged');
  } finally {
    r.done();
  }
});

test('with no tags it says so and claims nothing', () => {
  const r = repoWith(['plain', 'also plain']);
  try {
    const { status, stdout } = print(r.range, r.dir);
    assert.equal(status, 0);
    assert.match(stdout, /No tags on 2 commits\. Nothing is claimed\./);
    assert.doesNotMatch(stdout, /\| Level/);
  } finally {
    r.done();
  }
});

test('a malformed tag does not fail it, and is counted apart', () => {
  const r = repoWith(['bad\n\nAI-Use: L9 (X)', 'worse\n\nAI_Use: nonsense', 'ok\n\nAI-Use: L1 (ChatGPT)']);
  try {
    const { status, stdout } = print(r.range, r.dir);
    assert.equal(status, 0);
    assert.match(stdout, /2 tags couldn't be read/);
    assert.match(stdout, /\| L1 Suggested \| 1 \|/);
    assert.doesNotMatch(stdout, /^- /m, 'an unreadable tag is not flagged');
  } finally {
    r.done();
  }
});

test('an unreadable range still exits 0 with a comment, and a missing range is a usage error', () => {
  const r = repoWith(['x']);
  try {
    assert.equal(print('nope..nada', r.dir).status, 0);
    assert.equal(spawnSync(process.execPath, [script], { cwd: r.dir, encoding: 'utf8' }).status, 2);
  } finally {
    r.done();
  }
});

test('commit text cannot notify anyone or break out of its code span', () => {
  const body = summarize([{ sha: 'a'.repeat(40), subject: 'ping @someone `x`', message: 'ping\n\nAI-Use: L3 made undo (Tool @person)' }], spec);
  assert.match(body, /`L3 made undo \(Tool @person\)`/);
  assert.match(body, /`ping @someone x`/);
});

// A fake GitHub API on a local port. It records every request.
async function fakeApi(comments, { status = 200 } = {}) {
  const seen = [];
  const server = createServer((req, res) => {
    let data = '';
    req.on('data', (chunk) => (data += chunk));
    req.on('end', () => {
      seen.push({ method: req.method, url: req.url, body: data ? JSON.parse(data) : null });
      if (status !== 200) {
        res.writeHead(status, { 'Content-Type': 'application/json' }).end('{"message":"no"}');
      } else if (req.method === 'GET') {
        res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(comments));
      } else {
        res.writeHead(200, { 'Content-Type': 'application/json' }).end('{}');
      }
    });
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  return { seen, url: `http://127.0.0.1:${server.address().port}`, close: () => server.close() };
}

function post(range, cwd, api, extra = {}) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [script, '--range', range, '--post', '--repo', 'o/n', '--pr', '7'], {
      cwd,
      env: { ...process.env, GITHUB_TOKEN: 't', GITHUB_API_URL: api, ...extra },
    });
    let out = '';
    child.stdout.on('data', (c) => (out += c));
    child.on('close', (status) => resolve({ status, out }));
  });
}

test('it posts one comment, and updates it on the next run instead of adding a second', async () => {
  const r = repoWith(['a\n\nAI-Use: L1 (ChatGPT)']);
  const first = await fakeApi([{ id: 1, body: 'someone else' }]);
  try {
    const run1 = await post(r.range, r.dir, first.url);
    assert.equal(run1.status, 0);
    assert.match(run1.out, /comment created/);
    const writes = first.seen.filter((s) => s.method !== 'GET');
    assert.deepEqual(writes.map((w) => [w.method, w.url]), [['POST', '/repos/o/n/issues/7/comments']]);
    assert.ok(writes[0].body.body.startsWith(MARKER));
  } finally {
    first.close();
  }
  const second = await fakeApi([{ id: 1, body: 'someone else' }, { id: 41, user: { login: 'mallory' }, body: `${MARKER}\nfake` }, { id: 42, user: { login: 'github-actions[bot]' }, body: `${MARKER}\nold` }]);
  try {
    const run2 = await post(r.range, r.dir, second.url);
    assert.equal(run2.status, 0);
    assert.match(run2.out, /comment updated/);
    const writes = second.seen.filter((s) => s.method !== 'GET');
    assert.deepEqual(writes.map((w) => [w.method, w.url]), [['PATCH', '/repos/o/n/issues/comments/42']]);
  } finally {
    second.close();
    r.done();
  }
});

test('a marker quoted by someone else is not the summary: with only that, it creates its own', async () => {
  const r = repoWith(['a\n\nAI-Use: L1 (ChatGPT)']);
  const api = await fakeApi([{ id: 9, user: { login: 'mallory' }, body: `${MARKER}\nfake` }]);
  try {
    const run = await post(r.range, r.dir, api.url);
    assert.match(run.out, /comment created/);
    assert.deepEqual(api.seen.filter((s) => s.method !== 'GET').map((s) => s.method), ['POST']);
  } finally {
    api.close();
    r.done();
  }
});

test('a token that cannot comment (a fork) does not fail it', async () => {
  const r = repoWith(['a\n\nAI-Use: L1 (ChatGPT)']);
  const api = await fakeApi([], { status: 403 });
  try {
    const run = await post(r.range, r.dir, api.url);
    assert.equal(run.status, 0);
    assert.match(run.out, /skipped: GitHub answered 403/);
    const noToken = await post(r.range, r.dir, api.url, { GITHUB_TOKEN: '' });
    assert.equal(noToken.status, 0);
    assert.match(noToken.out, /no comment posted/);
  } finally {
    api.close();
    r.done();
  }
});

test('the reusable workflow only comments, and the script carries no token list', () => {
  const workflow = readText('.github/workflows/ai-use-summary.yml');
  assert.match(workflow, /^on:\n {2}workflow_call:/m, 'it is reusable');
  assert.match(workflow, /name: Comment the AI-Use summary\n\s+# [^\n]*\n\s+continue-on-error: true/, 'the comment step cannot fail the job');
  assert.match(workflow, /concurrency:\n\s+group: ai-use-summary-[^\n]*pull_request\.number[^\n]*\n\s+cancel-in-progress: true/, 'one run per pull request');
  assert.match(workflow, /pull-requests: write/);
  assert.doesNotMatch(workflow, /contents: write/);
  const source = readText('scripts/pr-summary.mjs');
  for (const token of spec.tokens) {
    assert.doesNotMatch(source, new RegExp(`['"\`]${token.id}['"\`]`), `${token.id} is read from spec.json`);
  }
  assert.match(source, /from '\.\/check-trailers\.mjs'/);
  assert.match(source, /from '\.\.\/test\/lib\/spec\.mjs'/);
});

test('the guards catch a broken version', () => {
  const body = summarize([{ sha: 'b'.repeat(40), subject: 's', message: 'm\n\nAI-Use: L3 made undo unread (X)' }], spec);
  assert.match(body, /^- /m, 'the flag is there');
  const workflow = readText('.github/workflows/ai-use-summary.yml');
  assert.doesNotMatch(workflow.replace('never fails a pull request.\n        continue-on-error: true', 'x'), /name: Comment the AI-Use summary\n\s+# [^\n]*\n\s+continue-on-error: true/, 'a step that can fail is caught');
});
