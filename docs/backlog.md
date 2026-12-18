# Backlog

Open work for this repository, one typed entry each. An entry names the symptom, the evidence, a status and an assignee. A GitHub issue is the discussion; this file is the plan of record. Finished entries leave the file.

## B1: marks: open questions from the 1.2 review

- **Type:** owner decision
- **Symptom:** 1.1 shipped the marks and left five questions open: whether `no undo` gets a mark modifier, whether a mark may stand without a full tag, the braille slot separator and tool-name rule, whether the `L0` and `L3` marks are distinct enough from U+25CB and U+25C9, and who draws the open font in section 13, step 1.
- **Evidence:** [issue 9](https://github.com/gorfednet/ai-use-levels/issues/9); SPEC.md section 12 rules 1 and 2; `marksStatus` in `spec.json` (the level strings still need a braille reader's check).
- **Status:** open. Nothing has been submitted to any standards body, and each submission needs the owner's go.
- **Assignee:** owner (the decisions); a session writes the SPEC change once each is decided.

## B2: 1.3 candidates: scope and history for tags that change over time

- **Type:** watch, no change planned
- **Symptom:** three optional additions to the tag: where a tool list came from (evidence), what a tag covers (scope: page, function or output), and how a page's earlier tags are shown to readers (history).
- **Evidence:** [issue 24](https://github.com/gorfednet/ai-use-levels/issues/24); raised 12 November 2026 while tagging heuristics, papers and 4thcltr.com. SPEC.md section 10 rule 6 asks for 3 real uses that can't be tagged honestly without a change, and there are none yet.
- **Status:** waiting. It closes into a change only when 3 such uses are recorded on the issue; until then no change.
- **Assignee:** none.
