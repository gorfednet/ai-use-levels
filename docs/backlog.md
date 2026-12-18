# Backlog

Open work for this repository, one typed entry each: symptom, evidence, status, assignee. Each entry links its GitHub issue, and the issue is where discussion happens. When an issue changes, update its entry in the same turn. Finished entries leave the file. `docs/backlog.json` holds a short checked entry for each one (the kit's `check-backlog` reads it); keep the 2 in step. Its status words are the kit's: B1 and B2 are `suspected` there because nothing is confirmed, and B2's assignee is `human` there because the kit has no `none`.

## B1: marks: questions still open after 1.3

- **Type:** owner decision
- **Symptom:** 2 questions on the marks are still open: whether the `L0` and `L3` marks are distinct enough from U+25CB WHITE CIRCLE and U+25C9 FISHEYE for a Unicode proposal (argue separate semantics, or redraw), and who draws the small open font in SPEC.md section 12, step 1, and which Private Use Area code points it uses.
- **Evidence:** [issue 9](https://github.com/gorfednet/ai-use-levels/issues/9). Its other questions are settled in SPEC.md 1.3 section 8: rule 1 (a mark takes no modifier, so `no undo` stays in the full tag), rule 2 (a mark with no full tag claims nothing) and rule 6 (tactile label: space-separated, tool names left off). The braille level strings still need a braille reader's check (`marksStatus` in `spec.json`).
- **Status:** open. Nothing has been submitted to any standards body, and each submission needs the owner's go.
- **Assignee:** owner (the decisions). Issue 9's title and body still list the settled questions; trim them when the owner next touches it.

## B2: candidates for 1.4 or later: scope and history for tags that change over time

- **Type:** watch, no change planned
- **Symptom:** 3 optional additions to the tag: where a tool list came from (evidence), what a tag covers (scope: page, function or output), and how a page's earlier tags are shown to readers (history).
- **Evidence:** [issue 24](https://github.com/gorfednet/ai-use-levels/issues/24), raised 12 November 2026 while tagging heuristics, papers and 4thcltr.com. SPEC.md section 10 rule 6 asks for 3 real uses that can't be tagged honestly without a change, and there are none yet.
- **Status:** waiting. It becomes a change only when 3 such uses are recorded on the issue.
- **Assignee:** none.
