# AI use datasets and prior work on disclosure

Research memo, 2 December 2026. Status: a note for the owner. Nothing here changes the spec.

The plan asked how AI use datasets could be managed at 5 scales: personal, business, enterprise, industry and global. A dataset can only be managed against something, so this memo first asks what exists. Part 1 covers public datasets that record AI use. Part 2 covers prior schemes for disclosing it. Part 3 says what both mean for the spec. Part 4 answers the plan's question, one scale at a time.

## Summary

- No public dataset records Door or `unread`. Those 2 slots are the spec's own. Nothing can test them yet.
- Level is the slot datasets come closest to. The Anthropic Economic Index splits use into automation and augmentation [1]. AIDev records 7.69M pull requests opened by coding agents, with reviews and merges [6].
- AIDev's review fields look like Level evidence, but review is the spec's `unread`. A merged agent PR is still L3 at the commit. The agent pushed without waiting, and the reviewer's yes covers only the merge (part 3, finding 1).
- Hand has the most prior work. Amazon KDP, the EU icons, Not By AI and the Authors Guild all draw 1 line on a Hand-like scale [24, 21, 27, 26]. None has 3 rungs.
- Open-source projects are moving toward 1 trailer, `Assisted-by:`. OpenSSL requires it, Ansible offers it and Fedora's policy proposal used it [18, 35, 17]. It carries the Tool slot only.
- Disclosure is rare where nobody requires it. About 30% of AI-assisted commits disclose [8]. About 0.1% of papers do, though most journals have a policy [11].
- A purpose field ("used to do what") recurs in 5 schemes [12, 14, 23]. The spec has none.
- For the 5 scales, the cheapest route is the same everywhere. Keep the tag where the work is (trailer, meta, sidecar) and derive every dataset from it. Part 4 sizes each one.

## How the sources were read

- 39 numbered entries are listed at the end. Some group 2 to 4 related pages. Each was opened on 2 December 2026. The list says how much of each was reached.
- 2 Sonnet subagents gathered the facts, and a third re-opened 9 pages to check the figures this memo leans on. The memo quotes only wording that the check confirmed on the page.
- No dataset was downloaded. Every count comes from a dataset card, an abstract or a report.
- Several pages failed to open or showed nothing usable. They're named under "Not reached". Nothing here rests on them.

## 1. Datasets that record AI use

| # | Dataset | One record | Access | Slots it can inform |
|---|---|---|---|---|
| 1 | Anthropic Economic Index, 6 releases from February 2025 to June 2026 | An aggregate over conversations or API calls, by task | Open, CC BY | Level (automation and augmentation, an autonomy rating). Tool (model per release) |
| 2 | Anthropic, software development study, 2025 | A Claude.ai or Claude Code interaction, aggregated | Report only | Level. Claude Code use was about 79% automation |
| 3 | WildChat-1M, AllenAI | A chat conversation, with model and timestamp | Open, ODC-BY | Tool. Level and Hand only by reading the text |
| 4 | LMSYS-Chat-1M | A chat conversation with 1 of 25 models | Gated, research use | Tool. It isn't real work |
| 5 | How People Use ChatGPT, NBER 2025 | A classified ChatGPT message | Report only | Task type only |
| 6 | AIDev, Li, Zhang and Hassan | A pull request opened by a coding agent (Codex, Copilot, Claude Code, Cursor, Jules, Devin), with reviews and commits | Open, CC BY 4.0. 7.69M rows to 31 March 2026 | Level and `unread` by proxy. Tool by agent, not model. Hand from the diffs |
| 7 | Khosravani and Mockus 2026, on World of Code | A commit attributed to a coding agent | Abstract only, data not stated | Tool. Shows that 1 signal under-counts |
| 8 | Kraishan 2025, "The AI Attribution Paradox" | A commit made with 1 of 8 AI tools | Abstract only, data not stated | Whether a disclosure exists |
| 9 | Microsoft, Working with AI, 2025 | An aggregate over Bing Copilot conversations, by occupation | Open CSVs, CC BY 4.0 | Level, loosely. It separates what the user wanted from what the AI did |
| 10 | Liang and others 2024, LLM use in scientific papers | A paper's estimated share of LLM-modified text | Abstract only | Hand, across a population. Not per work |
| 11 | He and Bu 2025, journal AI policies | A paper and its journal's policy | Abstract only | Disclosure rate against estimated use |
| 28 | Stack Overflow Developer Survey 2025, AI section | A survey response | Charts. Data under ODbL | Prevalence. 14.1% use agents daily |
| 29 | GitHub Octoverse 2025 | A report figure | Report only | Tool (Copilot), prevalence |
| 30 | Pew Research Center, October 2025 | A survey response from a US worker | Report only | Hand, loosely. "Some" against "most" of their work |
| 31 | IPTC Metawatch, C2PA tracker | An image checked for a C2PA manifest | Page only, CC BY 4.0 | Hand, coarsely (generated against contains AI). 54 of 10,500 images carried a manifest |
| 32 | Kuipers 2025, TU Delft thesis | A short video and its AI label | Catalogue record | Whether a label exists |
| 33 | Indicator audit, October 2025 | A platform post | Partial, paywalled | Whether a label was applied. About 30% were |

What the table shows:

- Per-work records are rare. Only AIDev, the 2 chat sets and the commit studies hold 1 record per piece of work. The rest are aggregates or surveys.
- No set has a field for reversibility, and none has a field for whether a person read the result.
- The commit studies find AI use by fingerprints: config files, bot accounts, messages. Bot accounts found 3.3% of the Claude Code commits in 1 snapshot [7]. A fixed trailer would let a study count instead of guess.
- Tool is the easiest slot to fill. Most sets name it. Only the chat sets give a model version.

## 2. Prior schemes for disclosing AI use

SPEC.md section 13 already cites the levels of automation, SAE J3016, DoD 3000.09, the AI Assessment Scale, the agent autonomy papers, the CSA framework, CRediT, IPTC, C2PA and Creative Commons. This part covers what it doesn't.

| # | Scheme | Unit | Level | Hand | Door | Tool | `unread` | What it has that the spec lacks |
|---|---|---|---|---|---|---|---|---|
| 12 | IBM AI Attribution Toolkit, 2025 | A piece of work, as a statement | No | Free text | No | No | Who reviewed it | A task field and a reviewer's name |
| 13 | He, Houde and Weisz, CHI 2025 | A study of credit | Initiative, the same idea | Content against form | No | No | No | Evidence that people want more than "AI was used" |
| 14 | AI Usage Cards, Wahle and others 2023 | A paper | No | Partly | No | Yes | No | Purpose, use per section, a machine-readable card |
| 15 | Avery, Abril and del Riego 2024, AIA icons | A work, as a badge | No | By stage (research to editing) | No | No | No | Icons |
| 16 | W3C AI Content Disclosure Community Group, 2026 | Part of a web page | Merged with `unread` | Partly | No | No | Merged with Level | Element-level scope, aimed at Article 50 |
| 34 | `ai-disclosure` HTML attribute proposal, W3C list, January 2026 | An element | `autonomous` | `ai-assisted`, `ai-generated` | No | No | No | 1 attribute on any element |
| 22 | W3C draft policy on AI tools, October 2026 | A contribution | No | "Substance" generated | No | No | A human must review | A rule that someone accountable reviewed it |
| 17 | Fedora AI-assisted contributions policy, October 2025 | A contribution | No | A threshold ("significantly assisted") | No | `Assisted-by:` | A review statement | A suggested sentence of attestation |
| 18 | OpenSSL AI contribution policy | A commit | No | Trivial against non-trivial | No | `Assisted-by: {agent}:{model}` | No | An AI clause in the CLA |
| 19 | Linux kernel, generated content | A patch | No | "A meaningful amount" | No | Yes | The submitter's sign-off | The prompts, for largely generated code |
| 20 | Apache Software Foundation, generative tooling | A commit | No | No | No | `Generated-by: <tool> <version>` | No | A provenance aim for release tools |
| 35 | Ansible, Ghostty, curl | A contribution | No | Free text | No | Yes | Ghostty: a person must understand it | Disclosure by role (curl: who found the bug) |
| 36 | QEMU, Gentoo | A contribution | No | No | No | No | No | A ban, so nothing to tag |
| 23 | ICMJE, Elsevier, Nature, ICLR 2027 | A paper | No | Nature: light polish against extensive editing | No | Yes | Elsevier: the extent of human oversight | A purpose field. ICLR lists required and recommended uses |
| 21 | EU icons for AI-generated content, 2026 | An image, audio, video or text | No | Fully generated against partially modified | No | No | No | Prompting doesn't count as human control |
| 37 | EU Code of Practice on AI-generated content, June 2026 | Generated output | No | No | No | Machine marks | No | A legal duty from 2 August 2026 |
| 38 | China, labelling measures, September 2025 | Generated content | No | No | No | In metadata | No | A visible label that survives export |
| 39 | YouTube, Steam | A video, a game | Steam: content generated at runtime | YouTube: realistic or not | No | No | No | A realism test. A runtime class |
| 24 | Amazon KDP | A book | No | AI-generated against AI-assisted | No | No | No | A line between the 2 that decides whether to disclose |
| 26, 27 | Authors Guild "Human Authored", Not By AI | A book, a work | No | 1 threshold (Not By AI: 90% human) | No | No | No | A registry. A fee |
| 25 | Schilke and Reimann 2025, and NN/g PACED 2026 | Studies of trust | No | NN/g reports "generated" costs more trust than "edited" | No | No | No | Evidence that disclosure costs the discloser |

What the table shows:

- No scheme has Door. No scheme keeps Level and `unread` apart. The W3C group's 4 rungs fold them together: "AI-authored but human reviewed" against "fully automated with no human oversight".
- Every Hand scheme draws 1 or 2 lines. KDP's line sits between `made` and the rest [24]. The EU's sits between fully generated and modified [21].
- The EU icons exclude prompting from human control ("apart from prompting") [21]. That matches SPEC.md section 4: choosing one output isn't reworking it.
- Open source uses trailers and names the tool. OpenSSL adds the model [18]. The kernel asks for disclosure when "a meaningful amount" wasn't written by a person, and closes with "If in doubt, choose transparency" [19].
- Publishers want a sentence of purpose. Elsevier's statement names the tool and what it was used for [23].

## 3. What it means for the spec

Each finding is a lead for a later version. None changes 1.3.

1. **Review isn't Level, and data that records review needs a rule to map it.** AIDev's merged and reviewed fields look like L2 evidence [6]. Under section 3, an agent that pushed commits to a branch made changes without waiting, so the commits are `L3 · undo`. A reviewer's yes before the merge lowers nothing, because the merge is the person's own act. What the review does decide is `unread`. A short crosswalk would help anyone who tags a dataset after the fact. Candidate for 1.4: an informative section, "Tagging records after the fact".
2. **Door and `unread` have no outside evidence.** No dataset or scheme records them. That makes them the spec's main contribution and its main unproven claim. A small public set of tagged commits would be the first evidence. Most gorfednet repositories write the trailer on agent commits under the 18 November 2026 delegation. This repository and papers.4thcltr.com don't.
3. **Hand needs a crosswalk to the 1-line schemes.** A reader of a KDP or EU label should be able to read off a Hand rung. Proposed reading: KDP "AI-generated" and EU "Fully AI-Generated" are `made`. KDP "AI-assisted" and EU "Partially AI-Modified" are `touched` or `drafted`. Not By AI's 90% rule fits `touched` and nothing larger. The reverse doesn't hold. 1 line can't tell `drafted` from `touched`.
4. **Read `Assisted-by:` and `Generated-by:` beside `AI-Use:`.** Section 12 asks tools that read `Co-Authored-By` to read `AI-Use` too. The same request fits `Assisted-by:`. OpenSSL requires it, Ansible offers it and Fedora's proposal used it [18, 35, 17]. An `AI-Use` Tool slot can be copied into an `Assisted-by:` line, and the reverse gives a Tool and nothing else. `scripts/check-trailers.mjs` could accept both on a commit and warn when they disagree.
5. **A purpose field keeps coming up.** 5 schemes ask what the AI was used for: IBM's toolkit, AI Usage Cards, ICMJE, Elsevier and ICLR [12, 14, 23]. Section 10 rule 6 accepts a token after 3 real uses that can't be tagged honestly without it. Purpose is free text, so it fails the closed-vocabulary rule for a slot. Better to recommend it as text beside the tag, as Elsevier's sentence does.
6. **Disclosure stays rare without a requirement.** About 30% of AI-assisted commits disclose [8], and about 0.1% of papers [11]. Section 11 says CRediT spread only when publishers required it. These figures support that line, and it could cite them.
7. **A single signal under-counts.** Bot accounts found 3.3% of agent commits [7]. A fixed, parseable trailer is the cheapest fix. That is the argument for section 12's request to tool makers.
8. **Graded disclosure may cost less trust.** NN/g reports that "generated" costs more trust than "edited" [25]. That favours 3 Hand rungs over 1 label. The finding is second-hand, and nobody has tested the spec's rungs with readers.
9. **The W3C group is the nearest route for the machine form.** Its scope is per element and tied to Article 50 [16]. Section 12 plans a meta name. A crosswalk sent to that group would show where its 4 rungs split into Level and `unread`.

## 4. Managing AI use datasets at 5 scales

The plan asked for options per scale, with cost and needs. The same rule holds at every scale. The tag lives on the work, and a dataset is a query over the tags. A hand-kept register drifts, and a derived one can't.

| Scale | What the dataset is | Where it comes from | Cost | What it needs |
|---|---|---|---|---|
| Personal | 1 person's commits, posts and documents | `git log` trailers, front matter, image sidecars | None beyond writing the tag | The tag on each piece of work. A script that lists them |
| Business | A team's work across its repositories | The same trailers, gathered by a scheduled job | 1 small job. No model calls | A dated delegation statement (section 9). A trailer check in CI, as `check-trailers.mjs` does here |
| Enterprise | Every system and team, plus standing tags for bots | Trailers, meta tags and standing tags, loaded into a store the company already runs | A collector and a store. Staff time to keep standing tags dated | A list of systems with standing tags. A mapping to its governance framework, such as the CSA levels |
| Industry | A shared, public set across projects | Datasets like AIDev and World of Code, parsing `AI-Use:` and `Assisted-by:` | A parser added to an existing dataset | The schema in `spec.schema.json`. The crosswalk in finding 4 |
| Global | Labels on published media and text | C2PA manifests, IPTC fields, platform labels, the EU icons | Paid by standards bodies and platforms | A registered meta name and an IPTC value set (section 12). The Hand crosswalk in finding 3 |

Options to decide, cheapest first:

1. Personal and business: publish a small script that lists `AI-Use` trailers from a repository's history. It costs a few hours and no spend. It also builds the tagged-commit set that finding 2 needs.
2. Industry: offer the AIDev maintainers a parser for `AI-Use:` and `Assisted-by:`. It costs a pull request to their tooling. It depends on their interest.
3. Global: send the Hand and Level crosswalks to the W3C community group. It costs a written note and a membership. It's the route section 12 already names.
4. Enterprise: no action until a company asks. It needs a buyer to say which store and framework to map onto.

## Limits of this memo

- No dataset was downloaded or queried. Every count is the publisher's own.
- Most papers were read at the abstract only. Their methods weren't checked.
- The NN/g figures summarize other studies second-hand.
- The Linux kernel's `Assisted-by:` form couldn't be confirmed on a primary page. Search results showed 2 forms, and a July 2026 mailing list thread proposes changing it. The memo cites only the generated-content page.
- No IEEE or ISO standard on AI use disclosure turned up in 1 search.
- The 5 scales in part 4 are sketched from these sources. Nobody has run any of them.

## Sources

All opened on 2 December 2026. Reach: F full page, A abstract only, C catalogue record or partial page, S page summarized by a fetch tool.

| # | Source | Reach |
|---|---|---|
| 1 | Anthropic, Economic Index dataset card. https://huggingface.co/datasets/Anthropic/EconomicIndex. Reports: https://www.anthropic.com/research/anthropic-economic-index-september-2025-report, https://www.anthropic.com/research/anthropic-economic-index-january-2026-report, https://www.anthropic.com/research/economic-index-june-2026-report | F |
| 2 | Anthropic, impact on software development. https://www.anthropic.com/research/impact-software-development | F |
| 3 | AllenAI, WildChat-1M. https://huggingface.co/datasets/allenai/WildChat-1M | F |
| 4 | LMSYS-Chat-1M. https://huggingface.co/datasets/lmsys/lmsys-chat-1m | F |
| 5 | Chatterji and others, How People Use ChatGPT, NBER w34255, 2025. https://www.nber.org/papers/w34255 | A |
| 6 | Li, Zhang and Hassan, AIDev. https://arxiv.org/abs/2507.15003 and https://huggingface.co/datasets/hao-li/AIDev | A, F |
| 7 | Khosravani and Mockus, Detecting AI Coding Agents in Open Source, 2026. https://arxiv.org/abs/2606.24429 | A |
| 8 | Kraishan, The AI Attribution Paradox, 2025. https://arxiv.org/abs/2512.00867 | A |
| 9 | Tomlinson and others, Working with AI, Microsoft, 2025. https://arxiv.org/abs/2507.07935 and https://github.com/microsoft/working-with-ai | A, F |
| 10 | Liang and others, Mapping the Increasing Use of LLMs in Scientific Papers, 2024. https://arxiv.org/abs/2404.01268 | A |
| 11 | He and Bu, Academic journals' AI policies fail to curb the surge in AI-assisted academic writing, 2025. https://arxiv.org/abs/2512.06705 | A |
| 12 | IBM Research, AI Attribution Toolkit, 2025. https://www.research.ibm.com/blog/AI-attribution-toolkit | F (blog only) |
| 13 | He, Houde and Weisz, Which Contributions Deserve Credit?, CHI 2025. https://arxiv.org/html/2502.18357v1 | Two thirds |
| 14 | Wahle and others, AI Usage Cards, 2023. https://arxiv.org/abs/2303.03886 | A |
| 15 | Avery, Abril and del Riego, Attributing AI Authorship, Nw. J. Tech. & IP 22(1), 2024. https://scholarlycommons.law.northwestern.edu/njtip/vol22/iss1/1/ | A |
| 16 | W3C AI Content Disclosure Community Group. https://www.w3.org/groups/cg/ai-content-disclosure | F |
| 17 | Fedora Council, policy proposal on AI-assisted contributions, 2025. https://communityblog.fedoraproject.org/council-policy-proposal-policy-on-ai-assisted-contributions/ | F (proposal) |
| 18 | OpenSSL, AI Code and Documentation Contribution Policy. https://openssl-library.org/policies/general/ai-policy/ | F |
| 19 | Linux kernel, generated content. https://docs.kernel.org/process/generated-content.html. Also opened: https://docs.kernel.org/process/coding-assistants.html | F |
| 20 | Apache Software Foundation, Generative Tooling. https://www.apache.org/legal/generative-tooling.html | S |
| 21 | European Commission, EU icons for labelling AI-generated content. https://digital-strategy.ec.europa.eu/en/policies/eu-icons-labelling-ai-generated-content | F |
| 22 | W3C, draft policy on AI tools, 2026. https://www.w3.org/2026/10/draft-ai-policy.html | S |
| 23 | ICMJE, https://www.icmje.org/recommendations/browse/artificial-intelligence/ai-use-by-authors.html. Elsevier, https://www.elsevier.com/about/policies-and-standards/the-use-of-generative-ai-and-ai-assisted-technologies-in-writing-for-elsevier. Nature Portfolio, https://www.nature.com/nature-portfolio/editorial-policies/ai. ICLR 2027, https://iclr.cc/Conferences/2027/AIPolicyForAuthors | S |
| 24 | Amazon KDP, AI content. https://kdp.amazon.com/en_US/help/topic/G200672390 | F |
| 25 | Schilke and Reimann, The transparency dilemma, OBHDP 188, 2025, https://ideas.repec.org/a/eee/jobhdp/v188y2025ics0749597825000172.html (A). Dykes, NN/g, The PACED Framework, 2026, https://www.nngroup.com/articles/disclose-ai-paced/ (F) | A, F |
| 26 | Authors Guild, Human Authored. https://authorsguild.org/human-authored/ | S |
| 27 | Not By AI. https://notbyai.fyi | S |
| 28 | Stack Overflow, Developer Survey 2025, AI. https://survey.stackoverflow.co/2025/ai | F |
| 29 | GitHub, Octoverse 2025. https://blog.github.com/news-insights/octoverse/octoverse-a-new-developer-joins-github-every-second-as-ai-leads-typescript-to-1/ | F |
| 30 | Pew Research Center, About 1 in 5 US workers now use AI in their job, 2025. https://www.pewresearch.org/short-reads/2025/10/06/about-1-in-5-us-workers-now-use-ai-in-their-job-up-since-last-year/ | F |
| 31 | IPTC, Metawatch C2PA tracker. https://metawatch.iptc.org/c2pa/ | F |
| 32 | Kuipers, Labeling AI-generated Content on Short-Form Video Platforms, TU Delft, 2025. https://repository.tudelft.nl/record/uuid:1e377ebb-838d-47e2-9a7d-2ad363d20b9d | C |
| 33 | Indicator, platform AI label audit, 2025. https://indicator.media/p/tech-platforms-fail-to-label-ai-content-c2pa-metadata | C |
| 34 | `ai-disclosure` attribute proposal, W3C public-webai list. https://lists.w3.org/Archives/Public/public-webai/2026Jan/0006.html | F |
| 35 | Ansible, https://docs.ansible.com/projects/ansible/13/community/ai_policy.html. Ghostty, https://github.com/ghostty-org/ghostty/blob/main/AI_POLICY.md. curl, https://curl.se/dev/contribute.html | S |
| 36 | QEMU, https://www.qemu.org/docs/master/devel/code-provenance.html. Gentoo, https://wiki.gentoo.org/wiki/Project:Council/AI_policy | S |
| 37 | European Commission, Code of Practice on marking and labelling AI-generated content. https://digital-strategy.ec.europa.eu/en/news/commission-publishes-code-practice-marking-and-labelling-ai-generated-content | S |
| 38 | Loeb & Loeb, China's AI labeling measures, 2025 (law-firm summary). https://www.loeb.com/en/insights/publications/2025/03/chinas-ai-labeling-measures-and-mandatory-national-standards-take-effect-september-1 | S |
| 39 | YouTube Help, https://support.google.com/youtube/answer/14328491. Steam content survey, https://partner.steamgames.com/doc/gettingstarted/contentsurvey#aicontent | S |

## Not reached

- docs.fedoraproject.org, the Fedora policy page itself: an access-denied page from a bot filter. The proposal post was read instead [17].
- COPE position statement (publicationethics.org) and ACM authorship policy (acm.org): 403.
- chinalawtranslate.com, the Chinese measures in translation: 403. A law-firm summary was read instead [38].
- rai.apache.org, Apache's authored-by tags page: 404.
- Meta's AI info help page and aiattribution.github.io: a title and nothing else.
- anthropic.com/economic-index: the data view didn't render.
- The Linux kernel's `Assisted-by:` section: not shown on the pages opened.
- The Fedora forum thread on a generic `Assisted-by:` value, the ICLR 2026 and NeurIPS 2026 policies, a later GitHub agent figure, an EU DSA label audit and an EMNLP disclosure study: seen in search results only, not opened.
- NetBSD, any US state law, TikTok, IEEE P3119 and ISO/IEC 42001: not opened.
