// Builds AI Use Levels tags from their parts. No imports and no network, so the build script can copy
// this file into index.html as a classic script and the page works from file://.
// Tokens and rules come in as `data`, a build-time copy of spec.json (scripts/build-site.mjs).
// Keep every export a plain `export function` or `export const`: the build script strips the word.

const SEP = ' · ';

// What each slot allows at a Level. SPEC.md section 2: L0 has no Hand, Door, flag or Tool; a Door
// belongs to the levels data.rules.doorLevels names; a Tool belongs to data.rules.toolLevels.
export function slotsFor(data, level) {
  const known = data.levels.some((l) => l.id === level);
  if (!known) return { known: false, hand: false, door: false, flag: false, tool: false };
  const bare = level === data.rules.bareLevel;
  return {
    known: true,
    hand: !bare,
    door: data.rules.doorLevels.includes(level),
    flag: !bare,
    tool: data.rules.toolLevels.includes(level),
  };
}

function cleanTool(tool) {
  return String(tool ?? '').replace(/\s+/g, ' ').trim();
}

function balanced(text) {
  let depth = 0;
  for (const ch of text) {
    if (ch === '(') depth += 1;
    if (ch === ')') depth -= 1;
    if (depth < 0) return false;
  }
  return depth === 0;
}

// Returns a list of problems. Empty means the parts make a valid tag.
export function problems(data, parts) {
  const out = [];
  const level = parts.level;
  const slots = slotsFor(data, level);
  if (!slots.known) return ['Pick a Level.'];
  const hand = parts.hand || '';
  const door = parts.door || '';
  const tool = cleanTool(parts.tool);
  if (hand && !data.hands.some((h) => h.id === hand)) out.push(`${hand} is not a Hand.`);
  if (door && !data.doors.some((d) => d.id === door)) out.push(`${door} is not a Door.`);
  if (hand && !slots.hand) out.push(`${level} has no Hand.`);
  if (door && !slots.door) out.push(`${level} has no Door: nothing to undo.`);
  if (!door && slots.door) out.push(`${level} needs a Door: undo or no undo.`);
  if (parts.unread && !slots.flag) out.push(`${level} has no unread flag.`);
  if (tool && !slots.tool) out.push(`${level} has no Tool.`);
  if (!balanced(tool)) out.push('The tool has unbalanced parentheses.');
  // The human form is split on its separator and read by token spelling, so a tool that holds the
  // separator or spells a token would be misread as a Hand, a Door, the flag or a Level.
  if (tool.includes(SEP)) out.push('The tool cannot hold " · ".');
  const words = [...data.levels.flatMap((l) => [l.id, l.name]), ...data.hands, ...data.doors, data.flag]
    .map((t) => (typeof t === 'string' ? t : t.id).toLowerCase());
  if (words.includes(tool.toLowerCase()) || /^l\d+$/i.test(tool)) out.push(`The tool cannot be the word "${tool}": it is a tag token.`);
  return out;
}

const escapeAttr = (text) =>
  text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// SPEC.md puts the same line in front matter. A plain YAML value is cut at " #" and fails on ": ",
// so a value holding either (or a quote or backslash) goes in double quotes.
function yamlLine(body) {
  if (!/: | #|["\\]/.test(body)) return `AI-Use: ${body}`;
  return `AI-Use: "${body.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
}

// The tag in every form the page offers. Throws when the parts are not a valid tag.
export function build(data, parts) {
  const bad = problems(data, parts);
  if (bad.length > 0) throw new Error(bad.join(' '));
  const slots = slotsFor(data, parts.level);
  const given = slots.tool ? cleanTool(parts.tool) : '';
  // The placeholder already carries its brackets in the human form, and the machine form has them anyway.
  const tool = slots.tool ? given || data.placeholderTool : '';
  const machineTool = slots.tool ? (given ? `(${given})` : data.placeholderTool) : '';
  const hand = slots.hand ? parts.hand || '' : '';
  const door = slots.door ? parts.door : '';
  const flag = slots.flag && parts.unread ? data.flag.id : '';

  const human = [parts.level, hand, door, flag, tool].filter(Boolean).join(SEP);
  const short = [parts.level, door, flag, tool].filter(Boolean).join(SEP);
  const machineBody = [parts.level, hand, door, flag, machineTool].filter(Boolean).join(' ');
  const machine = `AI-Use: ${machineBody}`;
  return {
    short,
    human,
    machine,
    meta: `<meta name="AI-Use" content="${escapeAttr(machineBody)}">`,
    frontMatter: yamlLine(machineBody),
    footer: `AI use: ${human}. AI Use Levels ${data.version}: ${data.canonical}`,
  };
}
