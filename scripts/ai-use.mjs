#!/usr/bin/env node
// The AI-Use command line. No dependencies, and no copy of the tokens: every token is read from
// spec.json through test/lib/spec.mjs, and a tag is checked with the same checkTag the repository's
// own CI uses.
//
//   ai-use check <base>..<head>
//   ai-use add --level L2 --hand made --door undo --tool "Claude Code" [--unread] [file]
//   ai-use format --level L2 --hand made --door undo --tool "Claude Code" [--unread]
//
// Exit 0 on success. Exit 1 on a bad tag or a failed check. Exit 2 on a usage error.
import { spawnSync } from 'node:child_process';
import { readFileSync, realpathSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { fileURLToPath } from 'node:url';
import { checkTag, tagLines } from './check-trailers.mjs';
import { readJson } from '../test/lib/spec.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));

const USAGE = `ai-use: write and check AI-Use tags
  ai-use check <base>..<head>
  ai-use add --level L2 --hand made --door undo --tool "Claude Code" [--unread] [file]
  ai-use format --level L2 --hand made --door undo --tool "Claude Code" [--unread]
add appends one AI-Use line to a commit message file, once. Without a file it prints the line.
Tokens: see spec.json. Level and Tool are required at L1 and above, Door at L2 and L3.`;

class UsageError extends Error {}

// What a token slot may hold, read from spec.json.
function tokensOf(spec, slot) {
  return spec.tokens.filter((token) => token.slot === slot).map((token) => token.id);
}

// Turns flags into the parts of a tag, or throws a message naming the bad value.
// Whether the parts fit together (a Door at L1, a missing Tool) is checkTag's job.
export function partsFrom(flags, spec = readJson('spec.json')) {
  const parts = { level: flags.level, hand: flags.hand, door: flags.door, unread: Boolean(flags.unread), tool: flags.tool };
  if (!parts.level) throw new Error('--level is required');
  for (const slot of ['level', 'hand', 'door']) {
    const value = parts[slot];
    if (value !== undefined && !tokensOf(spec, slot).includes(value)) {
      throw new Error(`--${slot} ${JSON.stringify(value)} is not a token. Use ${tokensOf(spec, slot).join(', ')}`);
    }
  }
  if (parts.tool !== undefined && !String(parts.tool).trim()) throw new Error('--tool is empty');
  return parts;
}

// The machine-form line, in the slot order of spec.json. Throws when the tag is not well formed.
export function buildTag(parts, spec = readJson('spec.json')) {
  const words = [parts.level, parts.hand, parts.door, parts.unread ? 'unread' : undefined].filter(Boolean);
  const tool = parts.tool === undefined ? '' : ` (${String(parts.tool).trim()})`;
  const line = `${spec.machineForm.trailer}: ${words.join(' ')}${tool}`;
  const problems = checkTag(line, spec);
  if (problems.length > 0) throw new Error(`${line}\n  ${problems.join('\n  ')}`);
  return line;
}

// The human form: "L2 · made · undo · unread · Claude Code".
export function humanForm(parts, spec = readJson('spec.json')) {
  buildTag(parts, spec);
  const words = [parts.level, parts.hand, parts.door, parts.unread ? 'unread' : undefined, parts.tool?.trim()];
  return words.filter(Boolean).join(' · ');
}

// Returns the message with the tag added, or the same message when it already has one or has no
// text yet. An empty message stays empty, so git still aborts the commit. The tag joins the last
// paragraph when that paragraph is a trailer block (so it lands after Co-Authored-By) and starts
// a new paragraph otherwise. It goes above git's comment lines and above the scissors line that
// "git commit -v" adds, because git drops everything from the scissors line down.
// The comment prefix git uses: core.commentString, else core.commentChar, else "#". With
// core.commentChar=auto git picks a character per message, so it is read from the scissors line.
export function commentPrefix(message, configured) {
  const prefix = configured === undefined || configured === '' ? '#' : configured;
  if (prefix !== 'auto') return prefix;
  return /^(\S) -+ >8 -+$/m.exec(message)?.[1] ?? '#';
}

function readCommentConfig() {
  for (const key of ['core.commentString', 'core.commentChar']) {
    const result = spawnSync('git', ['config', '--get', key], { encoding: 'utf8' });
    if (result.status === 0 && result.stdout.trim() !== '') return result.stdout.trim();
  }
  return undefined;
}

export function addToMessage(message, line, prefix = '#') {
  if (tagLines(message).length > 0) return message;
  const all = message.split('\n');
  const scissors = `${prefix} ------------------------ >8 ------------------------`;
  const cut = all.findIndex((l) => l === scissors);
  const below = cut === -1 ? [] : all.slice(cut);
  const lines = cut === -1 ? all : all.slice(0, cut);
  if (!lines.some((l) => l.trim() !== '' && !l.startsWith(prefix))) return message;
  let end = lines.length;
  while (end > 0 && lines[end - 1].trim() === '') end -= 1;
  while (end > 0 && lines[end - 1].startsWith(prefix)) end -= 1;
  const comments = lines.slice(end).filter((l, i, rest) => i < rest.length - 1 || l.trim() !== '');
  const body = lines.slice(0, end);
  while (body.length > 0 && body[body.length - 1].trim() === '') body.pop();
  const paragraphs = body.join('\n').split(/\n\s*\n/);
  const last = paragraphs[paragraphs.length - 1];
  const isTrailerBlock = paragraphs.length > 1 && last.split('\n').every((l) => /^[A-Za-z][A-Za-z0-9-]*: \S/.test(l));
  const head = [...body, ...(isTrailerBlock ? [] : [''])];
  const out = [...head, line];
  if (comments.length > 0) out.push('', ...comments);
  if (below.length > 0) out.push(...(comments.length > 0 ? [] : ['']), ...below);
  else out.push('');
  return out.join('\n');
}

const OPTIONS = {
  level: { type: 'string' },
  hand: { type: 'string' },
  door: { type: 'string' },
  tool: { type: 'string' },
  unread: { type: 'boolean' },
  help: { type: 'boolean', short: 'h' },
};

export function run(argv, io = { out: console.log, err: console.error }) {
  const [command, ...rest] = argv;
  if (!command || command === '--help' || command === '-h') {
    io.out(USAGE);
    return command ? 0 : 2;
  }
  try {
    if (command === 'check') {
      const range = rest[0];
      if (rest.length !== 1 || !range) throw new UsageError('check needs one <base>..<head> range');
      const result = spawnSync(process.execPath, [path.join(HERE, 'check-trailers.mjs'), '--range', range], { encoding: 'utf8' });
      if (result.stdout) io.out(result.stdout.trimEnd());
      if (result.stderr) io.err(result.stderr.trimEnd());
      return result.status === 2 ? 2 : result.status === 0 ? 0 : 1;
    }
    if (command !== 'add' && command !== 'format') throw new UsageError(`unknown command ${JSON.stringify(command)}`);
    let parsed;
    try {
      parsed = parseArgs({ args: rest, options: OPTIONS, allowPositionals: true });
    } catch (error) {
      throw new UsageError(error.message);
    }
    const { values, positionals } = parsed;
    if (values.help) {
      io.out(USAGE);
      return 0;
    }
    const parts = partsFrom(values);
    if (command === 'format') {
      if (positionals.length > 0) throw new UsageError('format takes no file');
      io.out(humanForm(parts));
      return 0;
    }
    if (positionals.length > 1) throw new UsageError('add takes at most one file');
    const line = buildTag(parts);
    if (positionals.length === 0) {
      io.out(line);
      return 0;
    }
    const file = positionals[0];
    const before = readFileSync(file, 'utf8');
    const after = addToMessage(before, line, commentPrefix(before, readCommentConfig()));
    if (after !== before) writeFileSync(file, after);
    return 0;
  } catch (error) {
    io.err(`ai-use: ${error.message}`);
    return error instanceof UsageError ? 2 : 1;
  }
}

if (realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = run(process.argv.slice(2));
}
