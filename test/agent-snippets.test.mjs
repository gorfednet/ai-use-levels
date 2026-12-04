// docs/agent-snippets.md: every example tag passes the checker, the tools are in order, and no snippet
// is long or copies a token list out of the spec.
import test from 'node:test';
import assert from 'node:assert/strict';
import { checkStanding, checkStandingPlacement, checkTag } from '../scripts/check-trailers.mjs';
import { orderTools, splitTools } from '../scripts/order-tools.mjs';
import { readJson, readText } from './lib/spec.mjs';

const spec = readJson('spec.json');
const models = readJson('models.json').models;
const doc = readText('docs/agent-snippets.md');

// Every fenced block, with the heading above it.
export function blocksOf(text) {
  const out = [];
  let heading = '';
  let current = null;
  for (const line of text.split('\n')) {
    if (current === null) {
      if (/^## /.test(line)) heading = line.slice(3);
      else if (/^```/.test(line)) current = { heading, lines: [] };
    } else if (/^```/.test(line)) {
      out.push(current);
      current = null;
    } else {
      current.lines.push(line);
    }
  }
  return out;
}

const blocks = blocksOf(doc);

export function tagsIn(lines) {
  return lines.map((l) => l.trim()).filter((l) => l.startsWith('AI-Use: '));
}
export function standingIn(lines) {
  return lines.map((l) => l.trim()).filter((l) => l.startsWith('AI-Use-Standing: '));
}

// "L2 · made · undo · Claude Code" -> "AI-Use: L2 made undo (Claude Code)"
export function machineFromHuman(human) {
  const parts = human.split(' · ');
  const tool = parts.pop();
  return `AI-Use: ${parts.join(' ')} (${tool})`;
}

test('the doc has 4 snippets, each with a tag and a standing line', () => {
  assert.deepEqual(blocks.map((b) => b.heading), ['CLAUDE.md', 'Cursor', 'Copilot', 'Claude Code slash command']);
  for (const block of blocks) {
    assert.equal(tagsIn(block.lines).length, 1, `${block.heading}: 1 tag`);
    assert.equal(standingIn(block.lines).length, 1, `${block.heading}: 1 standing line`);
  }
});

test('every example tag passes check-trailers', () => {
  for (const block of blocks) {
    const [tag] = tagsIn(block.lines);
    const [standing] = standingIn(block.lines);
    assert.deepEqual(checkTag(tag, spec), [], `${block.heading}: ${tag}`);
    assert.deepEqual(checkStanding(standing, spec), [], `${block.heading}: ${standing}`);
    assert.deepEqual(checkStandingPlacement(`subject\n\n${tag}\n${standing}`), [], block.heading);
  }
});

test('the human-form draft in a snippet is the same tag as its trailer', () => {
  let seen = 0;
  for (const block of blocks) {
    const human = block.lines.join('\n').match(/(L\d · .+)$/m)?.[1];
    if (!human) continue;
    seen += 1;
    assert.equal(machineFromHuman(human.trim()), tagsIn(block.lines)[0], block.heading);
  }
  assert.equal(seen, 3, 'CLAUDE.md, Cursor and Copilot carry a draft; the slash command prints it');
});

test('several tools in an example are in the order models.json gives', () => {
  for (const block of blocks) {
    const [tag] = tagsIn(block.lines);
    const tool = /\((.*)\)(?: v\d+)?$/.exec(tag)[1];
    const tools = splitTools(tool);
    assert.deepEqual(orderTools(tools, models), tools, `${block.heading}: ${tool}`);
  }
});

export const MAX_LINES = 24;

test('each snippet is under 25 lines', () => {
  for (const block of blocks) {
    assert.ok(block.lines.length <= MAX_LINES, `${block.heading} has ${block.lines.length} lines`);
  }
});

// A token list in a snippet is a copy of the spec. A snippet may use 1 token of a slot, in its example.
export function tokensBySlot(text, spec) {
  const found = new Map();
  let rest = text;
  for (const token of [...spec.tokens].sort((a, b) => b.id.length - a.id.length)) {
    const re = new RegExp(`(?<![\\w-])${token.id}(?![\\w-])`, 'g');
    if (re.test(rest)) {
      found.set(token.slot, [...(found.get(token.slot) ?? []), token.id]);
      rest = rest.replace(re, ' ');
    }
  }
  return found;
}

test('no snippet lists 2 tokens of one slot, and every level it names exists', () => {
  const levels = new Set(spec.tokens.filter((t) => t.slot === 'level').map((t) => t.id));
  for (const block of blocks) {
    const text = block.lines.join('\n');
    // A prose "unread" and the flag are the same token, so the flag may repeat. Slots with a ladder may not.
    for (const [slot, ids] of tokensBySlot(text, spec)) {
      assert.equal(ids.length, 1, `${block.heading} names ${ids.join(' and ')} (${slot})`);
    }
    for (const level of text.match(/\bL\d+\b/g) ?? []) assert.ok(levels.has(level), `${block.heading}: ${level} is not a level`);
  }
});

// The 3 checks of docs/for-agents.md before an agent writes a tag under a delegation.
export const CHECKS = [/the person's own/, /dated, not ended/, /cover(s)? this work/];
export const missingChecks = (text) => CHECKS.filter((re) => !re.test(text.replace(/\s+/g, ' ')));

test('every snippet carries the 3 delegation checks', () => {
  for (const block of blocks) {
    assert.deepEqual(missingChecks(block.lines.join('\n')), [], block.heading);
  }
});

test('the guards catch a broken snippet', () => {
  const [tag] = tagsIn(blocks[0].lines);
  assert.notDeepEqual(checkTag(tag.replace('undo ', ''), spec), [], 'a missing Door fails');
  assert.notDeepEqual(checkTag(tag.replace('L2', 'L4'), spec), [], 'an unknown level fails');
  assert.notDeepEqual(orderTools(['Cursor', 'Claude Sonnet 5.5'], models), ['Cursor', 'Claude Sonnet 5.5'], 'a wrong order is caught');
  const listed = blocks[0].lines.join('\n') + '\nLevels: L1, L2, L3';
  assert.ok([...tokensBySlot(listed, spec).values()].some((ids) => ids.length > 1), 'a token list is caught');
  assert.notDeepEqual(checkStanding('AI-Use-Standing: ../x.md 2026-12-01', spec), [], 'a bad pointer fails');
  const text = blocks[1].lines.join('\n');
  assert.equal(missingChecks(text.replace('dated, not ended', 'dated')).length, 1, 'a missing check is caught');
  const long = blocksOf('## T\n```\n' + 'x\n'.repeat(25) + '```\n');
  assert.ok(long[0].lines.length > MAX_LINES, 'a 25-line block is over the limit');
});
