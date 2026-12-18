# AI Use Levels

"I used AI for this" has stopped meaning anything. It covers a chatbot that polished one paragraph and an agent that ran all night with the keys to production. AI Use Levels is a tag of 4 words, Level · Hand · Door · Tool, that says in one breath what one piece of work owes to generative AI. With it, 2 people can tell whether they're talking about the same kind of use. A tag describes what happened on one piece of work, and what the tool was capable of doesn't change it.

## The tag

```
L2 · made · undo · Claude Code
```

- Level: could it change anything by itself, and did each change wait for a yes? `L0` none, `L1` suggested, `L2` supervised, `L3` unattended.
- Hand: how much of the result is its output. `touched`, `drafted` or `made`.
- Door: can what it changed be taken back? `undo` or `no undo`. It's tagged only at L2 and L3, because at L1 the tool changed nothing.
- Tool: name it as specifically as you can. A model version is better than a product name.
- One flag, `unread`, for work no accountable person has read.

No tag means nothing is claimed. It never means L0. `L0` is a tag of its own, 1 word with no Hand, Door, flag or Tool, and it's a person's claim about their own work.

## Use it

The machine form uses the same tokens and puts the tool in parentheses. Add one line wherever the work already keeps its metadata:

- In a commit message, as the last line, beside `Co-Authored-By`: `AI-Use: L2 made undo (Claude Code)`. A tool may draft the line, and the person accountable for the work confirms it or has delegated the confirmation in a dated standing statement.
- Beside it, a pointer to a dated standing statement the reader can open: `AI-Use-Standing: docs/ai-use.md 2026-09-01`. A tag an agent wrote under a delegation always has one, and it points to the delegation. The same line works in front matter, and in HTML it's `<meta name="AI-Use-Standing" content="docs/ai-use.md 2026-09-01">`. The pointer changes no Level.
- In YAML front matter, the same line unchanged: `AI-Use: L2 made undo (Claude Code)`
- In an HTML page: `<meta name="AI-Use" content="L2 made undo (Claude Code)">`
- In a LinkedIn post, or any running text, at the end: `(This post: L1 · drafted · Claude Opus 5.5)`

Or build the tag in 10 seconds with [site/index.html](site/index.html). It's one page that works from a file and makes no network calls. It copies the short and full tags, the commit trailer, the HTML meta, a front matter line and a one-line footer. It writes no `AI-Use-Standing` pointer. `node scripts/build-site.mjs` refreshes its copy of `spec.json`.

Where 4 words don't fit, a mark can stand for the Level. It's a circle for the work with a dot for the tool, placed outside the circle, on its edge or inside it. The SVGs are in [marks/](marks/) under CC0.

[SPEC.md](SPEC.md) has the rules, the test for each token and 18 worked examples.

## Use it in your repository

Shortest tag first. In a commit message:

```
AI-Use: L1 (ChatGPT)
```

A commit with no tag claims nothing. A tool for the rest needs Node 22 and nothing else:

```
git clone https://github.com/gorfednet/ai-use-levels
node ai-use-levels/scripts/ai-use.mjs add --level L2 --hand made --door undo --tool "Claude Code" .git/COMMIT_EDITMSG
```

- `ai-use add` appends the line to a commit message file once, after `Co-Authored-By`. It refuses a bad token or a tag that doesn't fit (an L2 with no Door).
- `ai-use format` prints the human form, `L2 · made · undo · Claude Code`, from the same flags.
- `ai-use check <base>..<head>` checks the form of every tag in a range. A missing tag passes.
- Run `sh ai-use-levels/hooks/install.sh` inside your repository once. After that, set `AI_USE_LEVEL`, `AI_USE_HAND`, `AI_USE_DOOR`, `AI_USE_TOOL` (and `AI_USE_UNREAD=1`) and each commit gets its line. With `AI_USE_LEVEL` unset, the hook does nothing. It tags a message given with `-m` or `-F`, and an amended commit (`--amend`, `-c`, `-C`). It skips everything else: an editor or template message, a merge or squash message, a merge, squash, cherry-pick, rebase or revert that git marks as in progress, and the message git drafts for a revert (it says `This reverts commit`). Closing an untouched editor still aborts the commit.
  - The hook can't tell whose work a commit holds. A commit after `git cherry-pick --no-commit` is tagged like any other, because git marks nothing then. So is an amend of someone else's commit. When the variables are set, the tag is yours, and you own it.
- To check pull requests in CI, add this step after a checkout with `fetch-depth: 0`. It sets up Node 22 for later steps, so put it after your own tests if they run on another Node:

```yaml
- uses: gorfednet/ai-use-levels@d3aff2696477d12dd765a5a7f62bc9159e1a4bcf # v1.3.1
```

Pin the commit, as above. It fails a pull request whose commits carry a malformed tag. The tools read the tokens from [spec.json](spec.json), so they follow the spec.

### A summary comment on each pull request

One comment per pull request counts its commits' tags by Level. It flags each commit that is `unread` or at the highest Level for a closer read. It only comments and never fails a pull request, with no tags, a tag it can't read, or a token that can't comment (a pull request from a fork). Each push updates the same comment.

```markdown
### AI Use tags on this pull request

3 commits: 2 tagged, 1 with no tag.

| Level | Commits |
| --- | --- |
| L2 Supervised | 1 |
| L3 Unattended | 1 |

Worth a closer read (L3 or flagged):
- 3f9a2c1 `L3 made undo unread (Claude Code)` `Add retry to the sync job`
```

Add a workflow to your repository. Pin one commit for both lines:

```yaml
on:
  pull_request:
    types: [opened, synchronize, reopened, ready_for_review]
jobs:
  summary:
    if: ${{ github.event.pull_request.head.repo.full_name == github.repository }}
    permissions:
      contents: read
      pull-requests: write
    uses: gorfednet/ai-use-levels/.github/workflows/ai-use-summary.yml@<commit>
    with:
      ref: <commit>
```

With no tags on the range it says "No tags" and claims nothing. `node scripts/pr-summary.mjs --range <base>..<head>` prints the comment without posting it.

## Read it

- [SPEC.md](SPEC.md): the specification, version 1.3.
- [spec.json](spec.json): the same scheme as data, with the slots, the tokens and the machine form.
- [spec.schema.json](spec.schema.json): the JSON Schema that `spec.json` has to fit.
- [examples/examples.json](examples/examples.json): the worked examples with their machine form.
- [models.json](models.json): the ranked model list that orders several tools in one tag.
- [docs/delegation.md](docs/delegation.md): the author's delegation of the tag confirmation.
- [CHANGELOG.md](CHANGELOG.md): what each version changed.
- [docs/for-agents.md](docs/for-agents.md): what an agent may draft, what a person confirms and how a person delegates the confirmation.
- [docs/agent-snippets.md](docs/agent-snippets.md): text to paste into `CLAUDE.md`, Cursor rules, Copilot instructions or a Claude Code command, so the agent drafts the tag itself.

The canonical page is https://papers.4thcltr.com/ai-use-levels/. It serves each version at its own URL, so a tag can cite a version that never moves.

## Cite it

> AI Use Levels 1.3. 4th Culture, Toronto, 2026. https://papers.4thcltr.com/ai-use-levels/

In running text, "AI Use Levels 1.3" with the link is enough. A tag with no version token is version 1.

## Argue with it

I'd like the argument to happen here, in this repository. Open an issue to report a use the scheme can't tag honestly, or to propose a token; a token is accepted when 3 real uses can't be tagged honestly without it. For a typo, skip the issue and open a pull request. [CONTRIBUTING.md](CONTRIBUTING.md) covers everything else.

## Licence

Text and data are both under CC BY 4.0 ([LICENSE](LICENSE)). If you embed the token list in a tool, a document or a form, a link to the canonical URL satisfies attribution.

## Repository

Run `npm ci` once, then `npm test` runs the checks with `node --test`. They confirm that `spec.json` has the right shape and validates against `spec.schema.json`, that every example tokenizes and that the examples match the Worked examples section of SPEC.md. They also confirm that every token published in an earlier `v*` tag is still in the current `spec.json` and unchanged, because a published token never changes meaning. CI also runs the verification kit's checks (`npm run check:kit`), the voice lint on the published prose (`npm run check:voice`) and 5 canaries (`node verification-kit/bin/mutation-canary.mjs --file canaries.json`). CI also checks the form of any `AI-Use:` trailer on a pull request's commits, and a commit with no trailer passes. CI runs on GitHub-hosted runners because this repository is public.

Claude Code wrote the text in this repository from my data sheet and later rewrote it at my direction. Each time it worked under supervision, on a branch, and I read the result before it was merged. Version 1.3 was written the same way, but I set its decisions and didn't read the result before it merged.

```
AI-Use: L3 made undo unread (Claude Fable 5.2 + Claude Sonnet 5.5)
```
