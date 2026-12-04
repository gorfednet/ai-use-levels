# Snippets for coding agents

Paste one of these into a repository. The agent that works there then drafts the `AI-Use` tag itself. Each snippet is short on purpose. It points to [for-agents.md](for-agents.md) for the tests and doesn't restate them, so it can't drift from the spec. If a snippet and the spec disagree, [SPEC.md](../SPEC.md) wins.

## Before you paste

- A person owns the tag. The snippets tell the agent to draft it. It writes the tag on a commit only when a dated standing statement covers the repository.
- The standing statement is yours. The snippets use `docs/ai-use.md 2026-12-01` as a placeholder. Replace it with the path or URL of your own statement and its date. [delegation.md](delegation.md) is the author's and covers his repositories only.
- With no statement, delete the "Standing statement" bullet from the snippet. The agent then writes no trailer and drafts the tag in the pull request body.
- To order several tools, the agent needs a clone of this repository. `node scripts/order-tools.mjs "<tools>"` prints the order.

## CLAUDE.md

Add this to `CLAUDE.md`.

```markdown
## AI Use tag
A person owns the tag. You draft it.
Tests: https://github.com/gorfednet/ai-use-levels/blob/main/docs/for-agents.md
- Level, Hand and Door: apply the test for each, in that note's order.
- Unsure between 2 Levels, take the higher. Between 2 Hands, the larger.
- Write `unread` unless you saw a person read the diff in this session.
- Name the tool as exactly as you can. Join several with a plus, in the
  order `node scripts/order-tools.mjs "<tools>"` prints.
- Standing statement: this repository has docs/ai-use.md, dated 2026-12-01.
  Open it first. It must be the person's own, dated, not ended, and cover
  this work. Then end every commit with your own tag and a pointer, in
  this form (example only):
  AI-Use: L2 made undo (Claude Code)
  AI-Use-Standing: docs/ai-use.md 2026-12-01
- With no statement, write no trailer. Draft the tag in the pull request
  body, labelled draft: L2 · made · undo · Claude Code
```

## Cursor

Cursor reads `.cursor/rules/ai-use.mdc`. The older `.cursorrules` file takes the same text without the front matter.

```markdown
---
description: AI Use tag on every commit
alwaysApply: true
---
A person owns the AI Use Levels tag. You draft it.
Tests: https://github.com/gorfednet/ai-use-levels/blob/main/docs/for-agents.md
- Level, Hand and Door: apply the test for each, in that note's order.
- Unsure between 2 Levels, take the higher. Between 2 Hands, the larger.
- Write `unread` unless you saw a person read the diff in this session.
- Name the models and Cursor. Order them with
  `node scripts/order-tools.mjs "<tools>"`.
- Standing statement: docs/ai-use.md, dated 2026-12-01. Open it first.
  It must be the person's own, dated, not ended, and cover this work.
  Then end every commit with your own tag and a pointer, in this form
  (example only):
  AI-Use: L2 drafted undo (Claude Sonnet 5.5 + Cursor)
  AI-Use-Standing: docs/ai-use.md 2026-12-01
- With no statement, write no trailer. Draft the tag in the pull request
  body, labelled draft: L2 · drafted · undo · Claude Sonnet 5.5 + Cursor
```

## Copilot

Copilot reads `.github/copilot-instructions.md`. The Copilot coding agent works without waiting for anyone, so its example is L3.

```markdown
## AI Use tag
A person owns the AI Use Levels tag. You draft it.
Tests: https://github.com/gorfednet/ai-use-levels/blob/main/docs/for-agents.md
- Level, Hand and Door: apply the test for each, in that note's order.
- Unsure between 2 Levels, take the higher. Between 2 Hands, the larger.
- Write `unread` unless you saw a person read the diff in this session.
- Name the tool with its reach, such as `Copilot (agent)`.
- Standing statement: docs/ai-use.md, dated 2026-12-01. Open it first.
  It must be the person's own, dated, not ended, and cover this work.
  Then end every commit with your own tag and a pointer, in this form
  (example only):
  AI-Use: L3 made undo unread (Copilot (agent))
  AI-Use-Standing: docs/ai-use.md 2026-12-01
- With no statement, write no trailer. Draft the tag in the pull request
  body, labelled draft: L3 · made · undo · unread · Copilot (agent)
```

## Claude Code slash command

Save this as `.claude/commands/ai-use.md`. Type `/ai-use` at the end of a session. It changes nothing. A person reads the draft and decides.

```markdown
---
description: Draft the AI Use tag for this session's work
---
Draft the AI Use Levels tag for the work done in this session.
Tests: https://github.com/gorfednet/ai-use-levels/blob/main/docs/for-agents.md
1. Answer the Level, Hand and Door tests in one line each. Unsure between
   2 Levels, take the higher. Between 2 Hands, the larger.
2. Add `unread` unless you saw a person read the diff.
3. Name the tools. Order several with `node scripts/order-tools.mjs "<tools>"`.
4. Print the tag in the human form for the pull request body, labelled draft.
5. Open docs/ai-use.md. If it is the person's own, dated, not ended, and
   covers this work, also print your 2 trailer lines (example only):
   AI-Use: L2 made undo (Claude Code)
   AI-Use-Standing: docs/ai-use.md 2026-12-01
Don't amend, rebase or push anything. A person confirms the tag.
```

## What the tests check

[test/agent-snippets.test.mjs](../test/agent-snippets.test.mjs) runs every example tag above through `scripts/check-trailers.mjs`, checks the tool order, and keeps each snippet under 25 lines. It also fails a snippet that lists 2 tokens of one slot, such as 2 Levels. That would copy the spec, and the copy would go stale.
