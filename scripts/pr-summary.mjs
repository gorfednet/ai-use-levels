#!/usr/bin/env node
// Summarises the AI-Use tags on a pull request's commits in one comment: a count by Level, and a flag
// on every commit that is unread or at the highest Level, for a closer look. Comment only. It never
// fails a pull request: no tags, a tag it can't read, a token that can't comment (a fork) and an API
// error all end in exit 0. Only a missing --range is exit 2, and the workflow step ignores that too.
// No dependencies, and no copy of the tokens: every token is read from spec.json.
//
//   node scripts/pr-summary.mjs --range <base>..<head>                           print the comment
//   node scripts/pr-summary.mjs --range <base>..<head> --post --repo o/n --pr 7  post or update it
//
// It updates only a comment written by github-actions[bot] (or --author <login>, for a token of another account).
//
// --post reads GITHUB_TOKEN, and GITHUB_API_URL when set (GitHub Actions sets it).
import { execFileSync } from 'node:child_process';
import { realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { tagLines } from './check-trailers.mjs';
import { readJson, tokenize } from '../test/lib/spec.mjs';

// Marks the one comment this script owns, so a later run updates it.
export const MARKER = '<!-- ai-use-summary -->';

// Every non-merge commit in the range, newest first, with its subject and message.
export function commitsIn(range) {
  const raw = execFileSync('git', ['log', '--no-merges', '--format=%H%x00%s%x00%B%x1e', range], {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
  return raw
    .split('\x1e')
    .map((record) => record.replace(/^\n/, ''))
    .filter((record) => record !== '')
    .map((record) => {
      const [sha, subject, message] = record.split('\0');
      return { sha, subject, message };
    });
}

// What one commit says: no tag, a tag it can't read, or a tag with its Level and flags.
export function readCommit(commit, spec) {
  const [line] = tagLines(commit.message);
  if (line === undefined) return { ...commit, kind: 'none' };
  try {
    const { tokens } = tokenize(line, spec);
    const slotOf = new Map(spec.tokens.map((token) => [token.id, token.slot]));
    const level = tokens.find((id) => slotOf.get(id) === 'level');
    if (level === undefined) return { ...commit, kind: 'unreadable', line };
    const flagged = tokens.some((id) => slotOf.get(id) === 'flag');
    return { ...commit, kind: 'tag', line, level, flagged };
  } catch {
    return { ...commit, kind: 'unreadable', line };
  }
}

// Text from a commit goes in a code span, so a name in it notifies nobody and markup stays inert.
function span(text, max = 90) {
  const clean = String(text).replace(/[`\s]+/g, ' ').trim();
  return `\`${clean.length > max ? `${clean.slice(0, max - 1)}…` : clean}\``;
}

// The comment text. It claims nothing about tags that aren't there.
export function summarize(commits, spec) {
  const levels = spec.tokens.filter((token) => token.slot === 'level');
  const top = levels[levels.length - 1].id;
  const read = commits.map((commit) => readCommit(commit, spec));
  const tagged = read.filter((c) => c.kind === 'tag');
  const unreadable = read.filter((c) => c.kind === 'unreadable');
  const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
  const out = [MARKER, '### AI Use tags on this pull request', ''];
  if (read.length === 0) {
    out.push('No commits to read.');
  } else if (tagged.length === 0 && unreadable.length === 0) {
    out.push(`No tags on ${plural(read.length, 'commit')}. Nothing is claimed.`);
  } else {
    out.push(`${plural(read.length, 'commit')}: ${tagged.length} tagged, ${read.length - tagged.length - unreadable.length} with no tag.`);
    if (unreadable.length > 0) out.push(`${plural(unreadable.length, 'tag')} couldn't be read. Run \`ai-use check\` on the range.`);
    out.push('', '| Level | Commits |', '| --- | --- |');
    for (const level of levels) {
      const n = tagged.filter((c) => c.level === level.id).length;
      if (n > 0) out.push(`| ${level.id} ${level.name} | ${n} |`);
    }
    const flagged = tagged.filter((c) => c.flagged || c.level === top);
    if (flagged.length > 0) {
      out.push('', `Worth a closer read (${top} or flagged):`);
      for (const c of flagged) out.push(`- ${c.sha.slice(0, 7)} ${span(c.line.replace(/^\S+: /, ''))} ${span(c.subject, 72)}`);
    }
  }
  out.push('', "A summary of the tags as written. It can't tell whether a tag is true.");
  return `${out.join('\n')}\n`;
}

// Posts the body, or updates the comment that carries MARKER. Returns "created", "updated" or
// "skipped: <why>". It never throws, so a refused token or an API error can't fail the caller.
export const BOT = 'github-actions[bot]';

// Only a comment by the poster counts as the summary: anyone can quote the marker on a public pull request.
export async function postComment({ body, repo, pr, token, api = 'https://api.github.com', author = BOT }) {
  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'Content-Type': 'application/json',
    'User-Agent': 'ai-use-levels-pr-summary',
  };
  const base = `${api.replace(/\/$/, '')}/repos/${repo}/issues`;
  try {
    let existing;
    for (let page = 1; page <= 20 && existing === undefined; page += 1) {
      const res = await fetch(`${base}/${pr}/comments?per_page=100&page=${page}`, { headers });
      if (!res.ok) return `skipped: GitHub answered ${res.status} reading comments`;
      const list = await res.json();
      existing = list.find((c) => c.user?.login === author && typeof c.body === 'string' && c.body.startsWith(MARKER));
      if (list.length < 100) break;
    }
    const res = existing
      ? await fetch(`${base}/comments/${existing.id}`, { method: 'PATCH', headers, body: JSON.stringify({ body }) })
      : await fetch(`${base}/${pr}/comments`, { method: 'POST', headers, body: JSON.stringify({ body }) });
    if (!res.ok) return `skipped: GitHub answered ${res.status} writing the comment`;
    return existing ? 'updated' : 'created';
  } catch (error) {
    return `skipped: ${error.message}`;
  }
}

export async function main(argv) {
  let values;
  try {
    ({ values } = parseArgs({
      args: argv,
      options: { range: { type: 'string' }, post: { type: 'boolean' }, repo: { type: 'string' }, pr: { type: 'string' }, author: { type: 'string' } },
    }));
  } catch (error) {
    console.error(`pr-summary: ${error.message}`);
    return 2;
  }
  if (!values.range || !/^[^-\s.]\S*\.\.[^\s.]\S*$/.test(values.range)) {
    console.error('pr-summary: --range <base>..<head> is required');
    return 2;
  }
  let commits = [];
  try {
    commits = commitsIn(values.range);
  } catch (error) {
    console.error(`pr-summary: git could not read ${values.range}: ${error.message.split('\n')[0]}`);
  }
  const body = summarize(commits, readJson('spec.json'));
  if (!values.post) {
    process.stdout.write(body);
    return 0;
  }
  const token = process.env.GITHUB_TOKEN;
  if (!values.repo || !/^\d+$/.test(values.pr ?? '') || !token) {
    console.log('pr-summary: no comment posted: --repo, --pr and GITHUB_TOKEN are needed');
    return 0;
  }
  const result = await postComment({ body, repo: values.repo, pr: values.pr, token, api: process.env.GITHUB_API_URL || undefined, author: values.author || BOT });
  console.log(`pr-summary: comment ${result}`);
  return 0;
}

const invoked = process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
if (invoked) process.exitCode = await main(process.argv.slice(2));
