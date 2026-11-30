// Delegated confirmation (SPEC.md section 3, spec.json "confirmation"): the machine form, the spec
// text and the agent note say the same thing.
import test from 'node:test';
import assert from 'node:assert/strict';
import { checkStanding } from '../scripts/check-trailers.mjs';
import { readJson, readText } from './lib/spec.mjs';

const spec = readJson('spec.json');
const specText = readText('SPEC.md');
const forAgents = readText('docs/for-agents.md');

const delegation = readText('docs/delegation.md');

// The delegation statement of 18 November 2026, quoted in SPEC.md section 9, in for-agents.md and
// in docs/delegation.md, where a reader of a tag can open it.
const STATEMENT = "I'm accountable for the `AI-Use` tags on commits in the gorfednet repositories. The agents that do the work write these tags under the AI Use Levels specification. I don't confirm each tag before it's committed. I may correct any of them at any time.";
const POINTER = 'AI-Use-Standing: https://github.com/gorfednet/ai-use-levels/blob/main/docs/delegation.md 2026-11-18';

test('spec.json says who confirms a tag, and when delegation arrived', () => {
  const { confirmation } = spec;
  assert.equal(confirmation.since, '1.3');
  assert.ok(confirmation.delegation.includes('dated standing statement'), 'delegation is by a dated statement');
  assert.ok(confirmation.delegation.includes('accountable'), 'the person stays accountable');
  assert.deepEqual(confirmation.statementNames, ['date', 'accountable person', 'what it covers']);
  assert.ok(confirmation.statementPlace.includes('a reader of the tags can open it'), 'the statement is where a reader can open it');
  assert.equal(confirmation.underDelegation.length, 4);
  for (const word of ['unread unless it saw the person read', 'larger', 'higher', 'pointer to the delegation statement']) {
    assert.ok(confirmation.underDelegation.some((rule) => rule.includes(word)), `spec.json says: ${word}`);
  }
});

test('SPEC.md and docs/for-agents.md quote the same delegation statement', () => {
  // Each check runs from the opening quotation mark to the closing one, so a sentence added
  // anywhere inside the quote fails it.
  assert.ok(specText.includes(`: "Delegation, 18 November 2026. ${STATEMENT}" `), 'SPEC.md quotes the statement whole');
  assert.ok(forAgents.includes(`: "Delegation, 18 November 2026. ${STATEMENT}" `), 'for-agents.md quotes the statement whole');
  assert.ok(delegation.includes(`\n"Delegation, 18 November 2026. ${STATEMENT}"\n`), 'docs/delegation.md holds the statement whole');
});

test('the statement sits where a reader can open it, and each copy of the pointer is the same well-formed line', () => {
  const rule = specText.split('\n').find((line) => line.startsWith('6. A delegation of the confirmation'));
  assert.ok(rule, 'section 9 has the rule');
  assert.ok(rule.includes('It sits where a reader of the tags can open it'), 'a reader can open it');
  assert.ok(rule.includes("A copy in a rules file that only the person and their agents can read isn't enough"), 'a private rules file is not enough');
  assert.ok(rule.includes('[docs/delegation.md](docs/delegation.md)'), 'the worked example names its place');
  for (const [name, text] of [['SPEC.md', specText], ['for-agents.md', forAgents], ['docs/delegation.md', delegation]]) {
    assert.ok(text.includes(POINTER), `${name} shows the pointer`);
  }
  assert.deepEqual(checkStanding(POINTER, spec), []);
  // The file the pointer names is read from disk: it exists in this repository and holds the statement.
  const target = /^AI-Use-Standing: https:\/\/github\.com\/gorfednet\/ai-use-levels\/blob\/main\/(\S+) \d{4}-\d{2}-\d{2}$/.exec(POINTER)?.[1];
  assert.ok(target, 'the pointer names a file in this repository');
  assert.ok(readText(target).includes(STATEMENT), `${target} holds the statement the pointer promises`);
});

test('the statement names its scope, and this repository is outside it', () => {
  // The exceptions stand beside the quote, never inside it: the quote is the owner's wording.
  const EXCEPTIONS = "it doesn't cover the ai-use-levels repository or papers.4thcltr.com";
  for (const [name, text] of [['SPEC.md', specText], ['for-agents.md', forAgents], ['docs/delegation.md', delegation]]) {
    assert.ok(text.includes(EXCEPTIONS), `${name} names the 2 exceptions`);
    assert.ok(text.includes('The author set 2 exceptions the same day'), `${name} says who set them and when`);
  }
  for (const file of ['CLAUDE.md', 'REVIEW.md']) {
    const text = readText(file);
    assert.ok(text.includes("doesn't cover this repository"), `${file} says the delegation does not cover this repository`);
    assert.ok(!/unless the owner has confirmed that tag|has not confirmed/.test(text), `${file} dropped the 1.2 wording`);
  }
});

test('SPEC.md section 3 says what an agent writes under a delegation', () => {
  const rule = specText.split('\n').find((line) => line.startsWith('- A tag written under a delegation follows'));
  assert.ok(rule, 'section 3 has the rule');
  assert.ok(rule.includes('It writes `unread` unless it saw the person read the result'), 'unread unless seen');
  assert.ok(rule.includes('between 2 Hand rungs it takes the larger, and between 2 Levels the higher'), 'larger Hand, higher Level');
  assert.ok(rule.includes('carries a pointer to the delegation statement'), 'the pointer');
  assert.ok(rule.includes("it doesn't mark the tag as delegated"), 'the pointer alone does not say delegated');
  assert.ok(!/can tell it from a tag a person confirmed|pointer says the confirmation was delegated/.test(specText), 'no claim that the pointer marks a delegated tag');
});

test('SPEC.md section 3 keeps the delegation apart from a yes to a change', () => {
  const rule = specText.split('\n').find((line) => line.startsWith('- The accountable person may delegate'));
  assert.ok(rule, 'section 3 has the delegation rule');
  assert.ok(rule.includes("It isn't a yes to any change"), 'a delegation is not a yes');
  assert.ok(rule.includes('A standing instruction to act is still L3'), 'a standing instruction is still L3');
  assert.ok(rule.includes('A model never confirms its own tag'), 'a model does not confirm its own tag');
});

test('docs/for-agents.md tells an agent to check the statement before it writes a tag', () => {
  for (const check of ["It's dated", 'It covers this work', 'it sits where a reader of your tag can open it']) {
    assert.ok(forAgents.includes(check), `for-agents.md says: ${check}`);
  }
});

test('docs/for-agents.md no longer leaves Hand and unread to the person under a delegation', () => {
  assert.ok(!forAgents.includes('for the person to fill in'), 'the 1.2 wording is gone');
  assert.ok(forAgents.includes('Write it unless you saw the person read the result'), 'unread');
  assert.ok(forAgents.includes("If you're unsure between 2 rungs, write the larger"), 'Hand');
  assert.ok(forAgents.includes("If you're unsure between 2 levels, write the higher"), 'Level');
  assert.ok(forAgents.includes('Under a delegation you always write it'), 'the pointer');
});

const heuristicsSection = (text) => text.slice(text.indexOf('## Page tags on heuristics.4thcltr.com'), text.indexOf('## Corrections'));
// The scope holds only if this section names no site or repository but heuristics.4thcltr.com and the
// pointer's own repository, and makes no sweeping claim.
const widensScope = (section) => {
  const rest = section.replace(/https:\/\/github\.com\/gorfednet\/ai-use-levels\/blob\/main\/docs\/delegation\.md/g, '');
  const hosts = rest.match(/\b[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com|net|org|io|app|dev|ca)\b/gi) ?? [];
  return hosts.some((h) => h.toLowerCase() !== 'heuristics.4thcltr.com')
    || /\b(?:every|all|any|other) (?:gorfednet )?(?:sites?|repositor(?:y|ies)|pages?|projects?)\b/i.test(rest.replace('It covers no other site and no other repository', ''))
    || /this repository|ai-use-levels repository|gorfednet repositories|\bgorfednet\.github\b/i.test(rest);
};

test('the heuristics page-tag delegation is scoped to heuristics and carries the HTML pointer', () => {
  const section = heuristicsSection(delegation);
  assert.ok(section.startsWith('## Page tags on heuristics.4thcltr.com'), 'docs/delegation.md has the section');
  assert.ok(section.includes('It covers no other site and no other repository'), 'the scope is heuristics only');
  assert.ok(!widensScope(section), 'the section names no other site or repository');
  // SPEC.md section 3: the statement names a date, the accountable person and what it covers.
  const quote = section.match(/\n"(Delegation, [^"]+)"\n/)?.[1] ?? '';
  assert.equal(quote, "Delegation, 30 November 2026. I'm accountable for the `AI-Use` tags on the pages of heuristics.4thcltr.com. The agents that write or edit those pages set the tags under the AI Use Levels specification.", 'the quote is the owner\'s 2 sentences, exactly');
  assert.ok(!/draft/i.test(section), 'the section is no longer marked as a draft');
  assert.ok(quote.includes("I'm accountable"), 'the quote names the accountable person');
  assert.ok(quote.includes('heuristics.4thcltr.com'), 'the quote names what it covers');
  assert.ok(!/18 November/.test(section), 'the section carries 1 date');
  assert.ok(section.includes('<meta name="AI-Use-Standing" content="https://github.com/gorfednet/ai-use-levels/blob/main/docs/delegation.md 2026-11-30">'), 'the pointer date is the statement date');
});

test('the scope guard fails on a section that widens the delegation (near-miss)', () => {
  const section = heuristicsSection(delegation);
  for (const extra of ['It also covers papers.4thcltr.com.', 'It covers heuristics and the ai-use-levels repository.', 'It also covers 4thcltr.com.', 'It covers every gorfednet site.', 'It also covers this repository.', 'It covers all repositories.', 'It covers every page Michael publishes.', 'It covers any project.']) {
    assert.ok(widensScope(`${section}\n${extra}`), `caught: ${extra}`);
  }
});
