# Delegation of the `AI-Use` tag confirmation

This is the author's own delegation, the worked example in [SPEC.md](../SPEC.md) section 9, rule 6. A tag written under it points here.

## The statement

"Delegation, 18 November 2026. I'm accountable for the `AI-Use` tags on commits in the gorfednet repositories. The agents that do the work write these tags under the AI Use Levels specification. I don't confirm each tag before it's committed. I may correct any of them at any time."

Michael Duncan McArthur, 18 November 2026. The quote is his wording, confirmed 18 November 2026 and reworded by him on 20 November 2026. Everything below it on this page describes the delegation and isn't a quote.

## What it covers

- Commit trailers in the gorfednet repositories, from 18 November 2026.
- The author set 2 exceptions the same day, outside the quote: it doesn't cover the ai-use-levels repository or papers.4thcltr.com. There an agent drafts the tag in the pull request, marked as a draft, and the author confirms it.
- It doesn't cover the tag on a published page, except on heuristics.4thcltr.com (next section). Every other site keeps its own rule for those.

## What an agent does under it

- It rates its own session by the tests in SPEC.md sections 3 to 5.
- It writes `unread` unless it saw the author read the result.
- When it's unsure, it takes the larger Hand and the higher Level.
- It puts this pointer beside the tag:

```
AI-Use-Standing: https://github.com/gorfednet/ai-use-levels/blob/main/docs/delegation.md 2026-11-18
```

A commit made under the delegation before 1.3 has no pointer. Those commits stay as they are.

## Page tags on heuristics.4thcltr.com

"Delegation, 30 November 2026. I'm accountable for the `AI-Use` tags on the pages of heuristics.4thcltr.com. The agents that write or edit those pages set the tags under the AI Use Levels specification. Just publish them and change the tag accordingly based on the rules. I don't confirm each tag first. I may correct any of them at any time."

Michael Duncan McArthur, 30 November 2026. The wording is a draft built from his words of 18 and 30 November 2026 ("just publish them and change tag accordingly based on rules - for heuristics"), and it stands only once he confirms it on this pull request. Everything below it on this page describes the delegation and isn't a quote. The delegation starts on 30 November 2026.

- It covers the AI Use tag on pages of heuristics.4thcltr.com, under the spec version that site pins (1.3).
- It covers no other site and no other repository, and it adds nothing to the commit trailer delegation above.
- An agent that writes or edits a heuristics page sets the page's tag in the same pull request. It rates the change by the tests in SPEC.md sections 3 to 5, and the rules above apply: `unread` unless it saw the author read the result, the larger Hand and the higher Level when unsure.
- The page carries the pointer beside its tag, with the date this delegation starts:

```
<meta name="AI-Use-Standing" content="https://github.com/gorfednet/ai-use-levels/blob/main/docs/delegation.md 2026-11-30">
```

- The heuristics repository's own rule still decides the tag's fields and the check that a changed page has a restated tag.

## Corrections

A wrong tag on a pushed commit is corrected by a note on its pull request or by a later commit. Nobody rewrites the commit. A wrong page tag on heuristics is corrected by a later pull request that restates it.
