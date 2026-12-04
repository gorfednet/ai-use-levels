#!/usr/bin/env node
// Keeps site/index.html in step with spec.json and site/builder.mjs. The page works from file://,
// where a module import is blocked, so the build copies both into it:
//   - the tokens and rules the page needs, as JSON, between the build:spec markers
//   - site/builder.mjs, as a classic script, between the build:builder markers
//
//   node scripts/build-site.mjs           rewrites the two blocks in site/index.html
//   node scripts/build-site.mjs --check   exit 1 when they differ from what the sources give
import { readFileSync, writeFileSync, realpathSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(import.meta.dirname, '..');
const read = (relative) => readFileSync(path.join(root, relative), 'utf8');

function byId(tokens, slot) {
  return tokens.filter((t) => t.slot === slot && !t.deprecated);
}

// "at L2 and L3" -> ["L2","L3"]; "at L1 and above" -> L1 up to the highest level.
function levelsFromRequired(text, levelIds) {
  const above = /^at (L\d) and above$/.exec(text);
  if (above) return levelIds.slice(levelIds.indexOf(above[1]));
  const list = /^at (L\d)(?: and (L\d))+$/.exec(text);
  if (list) return text.match(/L\d/g);
  throw new Error(`cannot read a level list from ${JSON.stringify(text)}`);
}

const svgUri = (relative) => `data:image/svg+xml,${encodeURIComponent(read(relative))}`;

// The slice of spec.json the page needs, with the 8 marks as data URIs so the folder stands alone.
export function siteData(spec) {
  const levels = byId(spec.tokens, 'level');
  const levelIds = levels.map((l) => l.id);
  const slot = (id) => spec.slots.find((s) => s.id === id);
  const flag = byId(spec.tokens, 'flag')[0];
  return {
    version: spec.version,
    canonical: spec.canonical,
    placeholderTool: '(tool)',
    levels: levels.map((l) => {
      const mark = spec.marks.find((m) => m.level === l.id);
      return {
        id: l.id,
        name: l.name,
        meaning: l.meaning,
        mark: { spoken: mark.spoken, light: svgUri(mark.files.light), dark: svgUri(mark.files.dark) },
      };
    }),
    hands: byId(spec.tokens, 'hand').map(({ id, meaning }) => ({ id, meaning })),
    doors: byId(spec.tokens, 'door').map(({ id, meaning }) => ({ id, meaning })),
    flag: { id: flag.id, meaning: flag.meaning },
    reach: slot('tool').reach,
    rules: {
      bareLevel: levelIds[0],
      doorLevels: levelsFromRequired(slot('door').required, levelIds),
      toolLevels: levelsFromRequired(slot('tool').required, levelIds),
    },
  };
}

export function builderSource(source) {
  if (/^\s*import\s/m.test(source) || /export\s+default/.test(source)) {
    throw new Error('builder.mjs must have no import and no default export');
  }
  // Inside an inline script, either would end the script or open an HTML comment.
  if (/<\/script/i.test(source) || source.includes('<!--')) {
    throw new Error('builder.mjs must not contain "</script" or "<!--": it is copied into an inline script');
  }
  return source.replace(/^export /gm, '');
}

function block(name, body) {
  return `<!-- build:${name} -->\n${body}\n<!-- /build:${name} -->`;
}

function replaceBlock(html, name, body) {
  const pattern = new RegExp(`<!-- build:${name} -->[\\s\\S]*?<!-- /build:${name} -->`);
  if (!pattern.test(html)) throw new Error(`index.html has no build:${name} block`);
  return html.replace(pattern, () => block(name, body));
}

export function render(html, spec, builder) {
  const json = JSON.stringify(siteData(spec), null, 1).replace(/</g, '\\u003c');
  let out = replaceBlock(html, 'spec', `<script type="application/json" id="spec-data">\n${json}\n</script>`);
  out = replaceBlock(out, 'builder', `<script>\n${builderSource(builder).trimEnd()}\n</script>`);
  return out;
}

function main() {
  const html = read('site/index.html');
  const next = render(html, JSON.parse(read('spec.json')), read('site/builder.mjs'));
  if (process.argv.includes('--check')) {
    if (next !== html) {
      console.error('site/index.html is out of step with spec.json or site/builder.mjs. Run: node scripts/build-site.mjs');
      process.exit(1);
    }
    console.log('site/index.html matches spec.json and site/builder.mjs');
    return;
  }
  writeFileSync(path.join(root, 'site/index.html'), next);
  console.log('wrote site/index.html');
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) main();
