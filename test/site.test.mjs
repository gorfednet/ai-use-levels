// The tag builder (site/) must agree with SPEC.md's examples and spec.json, and its embedded copy
// of the spec must be the one the build script makes from spec.json.
import test from 'node:test';
import assert from 'node:assert/strict';
import { build, problems, slotsFor } from '../site/builder.mjs';
import { siteData, render, builderSource } from '../scripts/build-site.mjs';
import { readJson, readText } from './lib/spec.mjs';

const spec = readJson('spec.json');
const examples = readJson('examples/examples.json');
const data = siteData(spec);
const ids = (slot) => spec.tokens.filter((t) => t.slot === slot).map((t) => t.id);
const [LEVELS, HANDS, DOORS] = [ids('level'), ids('hand'), ids('door')];

// Parts from the human form, reading tokens by their spelling (spec.json), not their place.
function fromHuman(tag) {
  const parts = { level: '', hand: '', door: '', unread: false, tool: '' };
  const words = tag.split(' · ');
  parts.level = words.shift();
  for (const word of words) {
    if (HANDS.includes(word)) parts.hand = word;
    else if (DOORS.includes(word)) parts.door = word;
    else if (word === 'unread') parts.unread = true;
    else parts.tool = word === '(tool)' ? '' : word;
  }
  return parts;
}

// Parts from the machine form: the tool runs from the first "(" to the last ")".
function fromMachine(line) {
  const body = line.replace(/^AI-Use: /, '');
  const open = body.indexOf('(');
  const head = (open === -1 ? body : body.slice(0, open)).trim();
  const tool = open === -1 ? '' : body.slice(open + 1, body.lastIndexOf(')'));
  const parts = { level: '', hand: '', door: '', unread: false, tool: tool === 'tool' ? '' : tool };
  let rest = head;
  for (const door of [...DOORS].sort((a, b) => b.length - a.length)) if (rest.includes(door)) { parts.door = door; rest = rest.replace(door, ''); }
  for (const word of rest.split(/\s+/).filter(Boolean)) {
    if (LEVELS.includes(word)) parts.level = word;
    else if (HANDS.includes(word)) parts.hand = word;
    else if (word === 'unread') parts.unread = true;
  }
  return parts;
}

for (const example of examples) {
  test(`round trip from the human form: ${example.use}`, () => {
    const built = build(data, fromHuman(example.tag));
    assert.equal(built.human, example.tag);
    assert.equal(built.machine, example.machine);
  });
  test(`round trip from the machine form: ${example.use}`, () => {
    const built = build(data, fromMachine(example.machine));
    assert.equal(built.human, example.tag);
    assert.equal(built.machine, example.machine);
  });
}

test('the short form drops the Hand and keeps the rest', () => {
  const built = build(data, { level: 'L1', hand: 'made', tool: 'ChatGPT' });
  assert.equal(built.short, 'L1 · ChatGPT');
  assert.equal(built.human, 'L1 · made · ChatGPT');
  assert.equal(build(data, { level: 'L2', hand: 'made', door: 'undo', unread: true, tool: 'Claude Code' }).short, 'L2 · undo · unread · Claude Code');
});

test('an empty tool at L1 and above is the placeholder (tool)', () => {
  assert.equal(build(data, { level: 'L1', hand: '', tool: '  ' }).machine, 'AI-Use: L1 (tool)');
});

test('L0 is the whole tag', () => {
  const built = build(data, { level: 'L0' });
  assert.deepEqual([built.human, built.short, built.machine], ['L0', 'L0', 'AI-Use: L0']);
});

test('the meta and front matter forms match README', () => {
  const built = build(data, { level: 'L2', hand: 'made', door: 'undo', tool: 'Claude Code' });
  assert.equal(built.meta, '<meta name="AI-Use" content="L2 made undo (Claude Code)">');
  assert.equal(built.frontMatter, 'AI-Use: L2 made undo (Claude Code)');
  assert.match(built.footer, /^AI use: L2 · made · undo · Claude Code\. AI Use Levels 1\.3: https:\/\/papers\.4thcltr\.com\//);
});

test('a tool with quotes and angle brackets cannot break out of the meta attribute', () => {
  const built = build(data, { level: 'L1', tool: 'A "B" <i>&' });
  assert.equal(built.meta, '<meta name="AI-Use" content="L1 (A &quot;B&quot; &lt;i&gt;&amp;)">');
});

test('the front matter line is quoted only when plain YAML would break', () => {
  const fm = (tool) => build(data, { level: 'L1', tool }).frontMatter;
  assert.equal(fm('Claude Code'), 'AI-Use: L1 (Claude Code)');
  assert.equal(fm('Tool #2'), 'AI-Use: "L1 (Tool #2)"');
  assert.equal(fm('GPT-5: Thinking'), 'AI-Use: "L1 (GPT-5: Thinking)"');
  assert.equal(fm('A "B"'), 'AI-Use: "L1 (A \\"B\\")"');
  assert.equal(fm('Tool#2'), 'AI-Use: L1 (Tool#2)');
});

test('a nested reach parenthetical is kept', () => {
  assert.equal(build(data, { level: 'L1', hand: 'touched', tool: 'Copilot (IDE)' }).machine, 'AI-Use: L1 touched (Copilot (IDE))');
});

const invalid = [
  ['no Level', { level: '' }],
  ['an unknown Level', { level: 'L4' }],
  ['Hand at L0', { level: 'L0', hand: 'made' }],
  ['unread at L0', { level: 'L0', unread: true }],
  ['a Tool at L0', { level: 'L0', tool: 'ChatGPT' }],
  ['a Door at L0', { level: 'L0', door: 'undo' }],
  ['a Door at L1', { level: 'L1', door: 'undo', tool: 'x' }],
  ['no Door at L2', { level: 'L2', hand: 'made', tool: 'x' }],
  ['no Door at L3', { level: 'L3', tool: 'x' }],
  ['an unknown Hand', { level: 'L1', hand: 'wrote' }],
  ['an unknown Door', { level: 'L2', door: 'maybe' }],
  ['a tool that holds the separator', { level: 'L1', tool: 'A · made' }],
  ['a tool that is the word unread', { level: 'L1', tool: 'unread' }],
  ['a tool that is the word undo', { level: 'L2', door: 'undo', tool: 'undo' }],
  ['a tool that is the word touched', { level: 'L1', tool: 'touched' }],
  ['a tool that is the word drafted', { level: 'L1', tool: 'drafted' }],
  ['a tool that is the word made, in capitals', { level: 'L1', tool: 'MADE' }],
  ['a tool that is the words no undo', { level: 'L3', door: 'undo', tool: ' no   undo ' }],
  ['a tool that is a Level name', { level: 'L1', tool: 'None' }],
  ['a tool that is the Level name Unattended, in capitals', { level: 'L1', tool: 'UNATTENDED' }],
  ['a tool that is an L and a digit', { level: 'L1', tool: 'L4' }],
  ['a tool that is a Level token', { level: 'L1', tool: 'L2' }],
  ['a tool with an open bracket', { level: 'L1', tool: 'Copilot (IDE' }],
  ['a tool that closes before it opens', { level: 'L1', tool: ') x (' }],
];
for (const [name, parts] of invalid) {
  test(`rejects ${name}`, () => {
    assert.ok(problems(data, parts).length > 0);
    assert.throws(() => build(data, parts));
  });
}

test('the slots the page disables match SPEC.md for every Level', () => {
  const want = {
    L0: { hand: false, door: false, flag: false, tool: false },
    L1: { hand: true, door: false, flag: true, tool: true },
    L2: { hand: true, door: true, flag: true, tool: true },
    L3: { hand: true, door: true, flag: true, tool: true },
  };
  for (const level of LEVELS) {
    const { known, ...got } = slotsFor(data, level);
    assert.ok(known);
    assert.deepEqual(got, want[level], level);
  }
  assert.equal(slotsFor(data, 'L9').known, false);
});

test('every valid combination of the tokens builds a tag that reads back to its parts', () => {
  let count = 0;
  for (const level of LEVELS) {
    for (const hand of ['', ...HANDS]) {
      for (const door of ['', ...DOORS]) {
        for (const unread of [false, true]) {
          const parts = { level, hand, door, unread, tool: level === 'L0' ? '' : 'Tool X' };
          if (problems(data, parts).length > 0) continue;
          count += 1;
          const back = fromMachine(build(data, parts).machine);
          assert.deepEqual(back, { level, hand, door, unread, tool: level === 'L0' ? '' : 'Tool X' });
        }
      }
    }
  }
  // L0: 1. L1: 4 hands x 2 flags. L2 and L3: 4 hands x 2 doors x 2 flags each.
  assert.equal(count, 1 + 8 + 16 + 16);
});

const html = readText('site/index.html');
const builderText = readText('site/builder.mjs');

test('the embedded spec copy and builder are what the build script makes', () => {
  assert.equal(render(html, spec, builderText), html);
});

test('a hand-edited token in the embedded copy is caught', () => {
  const broken = html.replace('"id": "made"', '"id": "mad"');
  assert.notEqual(broken, html);
  assert.notEqual(render(broken, spec, builderText), broken);
});

test('a changed spec.json is caught', () => {
  const changed = structuredClone(spec);
  changed.tokens.find((t) => t.id === 'undo').id = 'undone';
  assert.notEqual(render(html, changed, builderText), html);
});

test('the embedded copy lists no token that spec.json lacks', () => {
  const embedded = JSON.parse(/id="spec-data">([\s\S]*?)<\/script>/.exec(html)[1]);
  const all = new Set(spec.tokens.map((t) => t.id));
  for (const id of [...embedded.levels, ...embedded.hands, ...embedded.doors, embedded.flag].map((t) => t.id)) {
    assert.ok(all.has(id), id);
  }
  assert.deepEqual(embedded.levels.map((l) => l.id), LEVELS);
  assert.deepEqual(embedded.rules.doorLevels, ['L2', 'L3']);
});

test('the page makes no network call and loads nothing from outside the folder', () => {
  const page = html.replace(/<!-- build:spec -->[\s\S]*?<!-- \/build:spec -->/, '');
  assert.deepEqual(networkUses(page), []);
  assert.deepEqual(networkUses(builderText), []);
});

test('the network guard catches each way a page could reach out', () => {
  const planted = [
    'fetch("/x")', 'new XMLHttpRequest()', 'navigator.sendBeacon("/x")', 'new WebSocket("wss://x")',
    'new EventSource("/x")', 'import("./x.js")', 'new Image()', 'new Worker("w.js")',
    'a { background: url(https://x.test/a.png) }', '@import "x.css";',
    '<script src="https://x.test/a.js"></script>', '<link href="//x.test/a.css">',
    '<img src="http://x.test/a.png">', '<iframe src="https://x.test"></iframe>',
    '<form action="https://x.test">', '<meta http-equiv="refresh" content="0;url=https://x.test">',
  ];
  for (const text of planted) assert.notDeepEqual(networkUses(text), [], text);
  // near misses the page does use: a data: URI and an inline style with no url()
  assert.deepEqual(networkUses('<img src="data:image/svg+xml,%3Csvg%3E">'), []);
  assert.deepEqual(networkUses('a { color: red }'), []);
});

function networkUses(text) {
  const checks = [
    /\b(fetch|XMLHttpRequest|sendBeacon|WebSocket|EventSource|Worker|SharedWorker)\b/,
    /\bimport\s*\(/,
    /\bnew\s+Image\b/,
    /url\(\s*['"]?(?!data:)/i,
    /@import\b/,
    /<(script|link|img|iframe|source|video|audio|embed|object)\b[^>]*\b(src|href|data)\s*=\s*["']?(https?:)?\/\//i,
    /<form\b[^>]*\baction\s*=/i,
    /http-equiv\s*=\s*["']?refresh/i,
  ];
  return checks.filter((re) => re.test(text)).map(String);
}

test('a tool that only contains a token word is still allowed', () => {
  assert.equal(build(data, { level: 'L1', tool: 'Made by Hand AI' }).human, 'L1 · Made by Hand AI');
  assert.equal(build(data, { level: 'L1', tool: 'unread-bot' }).human, 'L1 · unread-bot');
  assert.equal(build(data, { level: 'L1', tool: 'L4 Bot' }).human, 'L1 · L4 Bot');
});

test('builderSource refuses text that would break out of an inline script', () => {
  assert.throws(() => builderSource('const a = "</script>";'), /inline script/);
  assert.throws(() => builderSource('const a = "</SCRIPT >";'), /inline script/);
  assert.throws(() => builderSource('// <!-- note'), /inline script/);
  assert.equal(builderSource('const a = "<b>";'), 'const a = "<b>";');
});

test('builder.mjs is safe to copy in as a classic script', () => {
  assert.throws(() => builderSource("import x from 'y';\nexport function a() {}"));
  assert.throws(() => builderSource('export default 1;'));
  assert.doesNotMatch(builderSource(builderText), /^export /m);
});
