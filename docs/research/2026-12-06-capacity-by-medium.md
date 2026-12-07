# AI Use Levels: capacity within a medium

Design note, 6 December 2026, plan row 1.382. Status: a proposal. Nothing here is in the spec yet. The owner decides the scope in part 9, and a spec pull request follows.

The owner asked on 6 December 2026 for 2 things:

- For music and other art, record in what capacity AI was used. His examples were lyrics, drum arrangement and mastering.
- Consider how deep the spec should go across every publishable media type.

This note builds on the 1.4 design note, [2026-12-06-1.4-design.md](2026-12-06-1.4-design.md). That note adds parts, 1 line per medium under the line for the whole. It's called "the 1.4 note" below.

## 1. The answer in short

- A part may have a capacity label. It's free text in square brackets after the medium token: `AI-Use-Part: audio [mastering] L1 made (LANDR)`.
- The label is the word the work's own credits use. The spec defines its form and never its vocabulary.
- The spec goes 2 layers below the whole and stops. The medium is a closed token that a check can read. The capacity is free text, as the Tool is.
- A suggested list of labels per medium is kept beside the spec, as `models.json` is. It changes without a new version.
- No media type gets fields of its own. The same label serves a song, a film, a book and a game.
- The label should go into 1.4 with parts, before the rule "a medium has at most 1 part" is published.

## 2. What parts by medium can't say

Take 1 track. A person wrote the lyrics from a model's draft. A tool generated the drum pattern, and the person kept it. A service mastered the mix. The person sang, played the synths and drew the cover. The person moved every output into the project, so each use is `L1`.

Under the 1.4 note the tag is:

```
AI-Use: L1 drafted (Claude Opus 5.5 + LANDR + Magenta Studio)
AI-Use-Part: text L1 drafted (Claude Opus 5.5)
AI-Use-Part: audio L1 made (LANDR + Magenta Studio)
AI-Use-Part: image L0
```

The `audio` line is the problem. Rule 2.4.3 of the 1.4 note gives a medium 1 part, at the larger Hand. The drums are `made`, so the whole medium reads `made`. A listener can't tell that the voice and the synths are a person's. That's the question listeners ask about music.

With a capacity label the same track reads:

```
AI-Use: L1 drafted (Claude Opus 5.5 + LANDR + Magenta Studio)
AI-Use-Part: text [lyrics] L1 drafted (Claude Opus 5.5)
AI-Use-Part: audio [drum arrangement] L1 made (Magenta Studio)
AI-Use-Part: audio [mastering] L1 made (LANDR)
AI-Use-Part: audio [vocals] L0
AI-Use-Part: audio [synths] L0
AI-Use-Part: image [cover] L0
```

Human form, as it would appear in the release notes:

```
L1 · drafted · Claude Opus 5.5 + LANDR + Magenta Studio
text lyrics · L1 · drafted · Claude Opus 5.5
audio drum arrangement · L1 · made · Magenta Studio
audio mastering · L1 · made · LANDR
audio vocals · L0
audio synths · L0
image cover · L0
```

Spoken, a part is "audio, mastering, level one, made, LANDR".

The 3 `L0` lines matter most to an artist. They say which contributions had no AI, by name.

## 3. Prior art

Part 12 says how each source was read.

Music already has a disclosure by capacity:

- DDEX's release message, ERN 4.3.1 and later, has 2 fields. `ContainsAI` is on a release, a sound recording, an image, a text or a video. `AiContribution` is on a contributor, beside that contributor's role.
- The usage text gives `AiContribution` 3 values: `None`, `Partly` and `All`. A contributor of the type `GenerativeAI` defaults to `All`.
- The role comes from DDEX's `ContributorRole` value set, which also allows a user-defined value.
- Spotify said on 25 September 2025 that it would show these in song credits, as "AI-generated vocals, instrumentation, or post-production". It added that "the absence of a credit doesn't mean AI wasn't used".
- Apple Music's tags, reported on 4 March 2026, cover 4 elements: artwork, track, composition and music video.

Most other rules are 1 label for the whole work:

- YouTube asks a single yes or no. Deezer tags tracks its own detector calls "fully AI-generated". Bandcamp bans music "generated wholly or in substantial part by AI".
- Amazon KDP splits "AI-generated" from "AI-assisted", for text, images and translations. Steam splits `Pre-Generated` from `Live-Generated`.
- The US Copyright Office asks for "a brief explanation of the human author's contributions" in free text.

Media metadata describes the asset or the edit, and has no credit role:

- IPTC's Digital Source Type has terms for generated media, for generative edits and for non-generative enhancement (`algorithmicallyEnhanced`). Its photo properties name the AI system and the prompt.
- A C2PA 2.2 action can hold a digital source type and the region it changed, by time span or by frame. It has no field for a stem or a credit.

One scheme outside music has a capacity dimension. The AID Framework lists AI use under 14 fixed headings modelled on CRediT, with free text under each.

Credit vocabularies exist and are large. MARC has about 300 relator codes. MusicBrainz has about 54 relationship types between an artist and a recording.

What this note takes from them:

- The industry's own design is a role beside a graded value. A labelled part has the same shape, so a label can map to a DDEX role.
- DDEX grades in 3 steps, as Hand does. The 2 scales aren't the same, and this note claims no mapping between them. DDEX has nothing for Level, Door or the flag.
- No body keeps 1 closed role list for every medium. DDEX's own list allows a user-defined value.
- Spotify's caveat matches rule 4 of part 5.2. A capacity with no part claims nothing.
- IPTC separates generative from non-generative tools. That bears on decision 5 in part 9.

## 4. Designs weighed

| Design | For | Against |
|---|---|---|
| A free-text label on a part (chosen) | 1 addition serves every media type. The credits already hold the word. No token to defend under rule 10.1 | Labels can't be compared across works. "master" and "mastering" are 2 strings |
| A closed capacity vocabulary per medium | A check can read it. Works can be counted by capacity | A token for every credit word. Each needs 3 real uses (rule 10.6) and can never change meaning (rule 10.1). Credit words differ by genre and by language. The spec becomes a credit taxonomy |
| A code from an outside vocabulary, such as a DDEX role | Reuses a maintained list | Ties the tag to another body's versions. Each medium needs a different body. A person can't type the code from memory |
| No change: 1 tag per credited contribution, each as its own piece of work | No new syntax | Nothing ties the tags to 1 work. A file has 1 `AI-Use` field. No check holds the whole to its parts |

The Tool slot set the precedent. It's free text, and a ranked list beside the spec guides it. The capacity label follows the same split.

## 5. The design

### 5.1 The label

| Form | A part with a label |
|---|---|
| Machine | `AI-Use-Part: audio [mastering] L1 made (LANDR)` |
| Human | `audio mastering · L1 · made · LANDR` |
| Spoken | "audio, mastering, level one, made, LANDR" |

- The label goes straight after the medium token. In the machine form, square brackets hold it. In the human form, it's the text between the medium token and the Level.
- It's 1 to 40 characters, in any language. It has no square brackets, parentheses, double quotes, middle dots or line breaks.
- It's never a word of another slot alone, such as `made`, `undo`, `L2` or `text`.
- It's the word the work's credits use, in lower case unless the word is a name. A plain word in front narrows it: `drum arrangement`, `backing vocals`.
- Square brackets identify it, as parentheses identify the Tool. A parser takes the bracketed text out before it reads the tokens.
- A parser reads the label and never interprets it. 2 labels are the same when they match after trimming and lower-casing.
- A part with no label rates its whole medium, as in the 1.4 note.

### 5.2 Rules

These are worded to follow the rules for parts in the 1.4 note (its part 2.4).

1. A label names a contribution a reader can point to in the final work. Ideas, research, prompts and reference material aren't parts. Section 4 of the spec already leaves ideas out of Hand.
2. A labelled part rates that contribution with the tests of sections 3 to 5:
   - Level and Door: the changes the tool made to that contribution.
   - Hand: how much of that contribution in the final is the machine's output.
3. A medium has either 1 part with no label or any number of labelled parts. Each labelled part in a medium has a different label. This replaces rule 2.4.3 of the 1.4 note.
4. Labelled parts are optional and partial, as every part is. A capacity with no part claims nothing beyond what the whole says. Write `audio [vocals] L0` to say the vocals had no AI.
5. The whole holds its parts together exactly as rule 2.4.5 of the 1.4 note says. A label changes nothing there.
6. A mark and a footer bar show the whole alone. Labelled parts go where credits go: release notes, a credits roll, a colophon, a footer panel, the file's fields. A spoken credit may read them.

### 5.3 Hand inside a capacity

Rule 2 changes what Hand reads on some lines, and that's intended.

- A service that masters a mix produced the master. For the capacity `mastering`, that's `made`. A person chose it and may have asked for changes.
- For the audio as a whole, the same use is `touched`. It's polish on a person's material.
- Both are true. The label is what lets a reader tell them apart.

Section 4 of the spec has the same pattern. A translation is `made`, and the reader knows from the genre whose ideas they were.

### 5.4 Each form of the tag

| Where the tag is | Labelled parts |
|---|---|
| A commit trailer | 1 `AI-Use-Part:` trailer per part, as in the 1.4 note |
| YAML front matter | `AI-Use-Part:` is a list of strings. Quote each string. A label may hold characters that YAML reads as syntax |
| An HTML meta | 1 `<meta name="AI-Use-Part">` per part |
| Ogg, FLAC and Opus | 1 `AI-USE-PART=` comment per part. The Vorbis comment specification lets a field name repeat |
| MP3 (ID3v2.4) | 1 `TXXX` frame with the description `AI-Use-Part`, holding 1 string per part. The reason is below |
| Running text | The whole, then the parts as a list, in the human form |

ID3v2.4 allows "only one" `TXXX` frame "with the same description". It also lets a text frame hold several strings, separated by a null. So the parts share 1 frame. No tagging tool has written or read such a frame for this note. ID3v2.3 has no multiple strings, so a 2.3 file holds the whole alone.

The tag stays out of a format's own credit fields, such as ID3's `TIPL` and `TMCL`. Those name people. A reader of the file's lyricist field should find a lyricist.

### 5.5 What a check can read

`scripts/check-trailers.mjs` and `scripts/ai-use.mjs` would gain 2 checks, each with near misses:

- The label's form: brackets closed, 1 to 40 characters, none of the barred characters. The near misses are a label of 41 characters and the label `made`.
- Rule 3: no medium has a labelled part beside an unlabelled one, and no label repeats in a medium. The near miss is `[Mastering]` beside `[mastering]`.
Rule 2.4.5 of the 1.4 note is already a check in row 1.248b. It runs over every part, with or without a label.

No check reads what a label means.

## 6. How deep, by media type

Each row lists what a published work of that kind holds and the capacities its credits usually name. The capacity column shows why a closed list fails. The words are different for every kind of work.

| Published work | Media tokens it uses | Capacities its credits name | Where labelled parts go |
|---|---|---|---|
| A recorded track or album | `audio`, `text`, `image` | lyrics, composition, arrangement, each performance, production, mixing, mastering, cover | Release notes, the file's fields, the release page |
| A podcast or audiobook | `audio`, `text`, `image` | script, narration, edit, music, transcript, show notes | Show notes, the file's fields |
| A book, article or paper | `text`, `image` | draft, edit, translation, index, cover, illustrations | The copyright page or colophon, front matter |
| An illustration or photograph | `image` | generation, retouching, background, upscaling, colour | The caption and the sidecar |
| A film or video | `video`, `audio`, `text`, `image` | script, storyboard, footage, effects, edit, grade, voice, score, subtitles | The credits and the description |
| A game or app | `code`, `image`, `audio`, `text`, `video` | code, art, dialogue, voice, music, levels | The credits and the store page |
| A website | `code`, `text`, `image` | layout, copy, illustration | The footer panel (rule 13 in the 1.4 note) |

What the table shows:

- The 5 medium tokens of the 1.4 note cover every row. No row needs another token for its capacities.
- Music needs the label most. Its row names 8 capacities, and 6 of them fall inside `audio`.
- A commit rarely needs one. A commit is already a small piece of work with its own tag.
- A game that generates content while it runs gets a dated standing tag on the system (section 9 rule 4 of the spec).

So the spec goes this deep and no deeper:

| Layer | What it holds | Who keeps it | Checked |
|---|---|---|---|
| 1. The whole | Level, Hand, Door, flag, Tool | The spec, closed except the Tool | Yes |
| 2. The medium | 5 tokens | The spec, closed | Yes |
| 3. The capacity | A free-text label | The work's own credits | Form only |
| Beside the spec | Suggested labels per medium | A list file, as `models.json` is | No |

Not proposed:

- Fields of its own for any media type.
- A level below the capacity, such as a bar range, a scene or a layer.
- A share or a percentage per part. The 1.4 note already rejected shares.
- A split by person. 2 lyricists who worked 2 ways still share 1 part.
- A new medium token. 3D models, typefaces and datasets stay candidates until each has 3 real uses.

## 7. The suggested list

A new file would go beside `models.json`, named `capacities.json`. It suggests labels and requires none. It changes without a new version of the scheme, because a label isn't a token.

A sample to start from, for the media the owner publishes. Part 6 names more labels than this.

| Medium | Suggested labels |
|---|---|
| `text` | lyrics, script, copy, translation, captions, transcript, edit |
| `audio` | composition, arrangement, vocals, an instrument's name, sound design, production, mixing, mastering, narration, cleanup |
| `image` | cover, illustration, photo, retouching, background, upscaling |
| `video` | footage, animation, effects, edit, grade |
| `code` | none |

Each entry would hold the label and 1 line on what it covers. Where an outside vocabulary has a near term, the entry names it. Part 3 lists those vocabularies.

## 8. What changes in the 1.4 note's design

- Rule 2.4.3, "a medium has at most 1 part", becomes rule 3 of part 5.2.
- Rule 10.3 of the spec says a new slot has its own closed vocabulary. The label is free text. Rule 10.3 would gain 1 sentence. It would say the Tool and the capacity label are the 2 free-text slots, each with its own delimiter.
- The 1.4 note gives no pattern for a part. This note proposes `AI-Use-Part: <medium> <level> [hand] [door] [flag] [(<tool>)]`. A label may follow the medium, inside literal square brackets. A part takes no version token, because the whole has it.
- `tokens-stable` is unchanged by the label. A label isn't a token.
- The 1.4 note puts each part of a whole-work file "under the key `AI-Use-Part`". In ID3 that can't be 1 frame per part. Part 5.4 has the fix, and it applies with or without labels.

If 1.4 ships first with rule 2.4.3 as written, a tag with 2 `audio` parts breaks a published rule. A reader built to 1.4 may refuse it. Rule 10.4 asks a minor version to stay backward compatible. That's the reason to settle the label before row 1.248a merges. No pull request for 1.248a was open on 6 December 2026.

## 9. For the owner to decide

Scope, 1 of 3:

| Scope | What the spec pull request holds |
|---|---|
| A. The label alone | Parts 5 and 8: the label, its rules, its forms and its checks. 3 real works as evidence |
| B. The label and a music list (recommended) | A, plus `capacities.json` with the `text`, `audio` and `image` rows of part 7 |
| C. The label and every list | B, plus `video` and labels for every row of part 6 |

B is recommended. The owner publishes music, so those labels can be checked against real releases. No fleet work has tested the `video` labels.

5 more decisions:

1. Version. Put the label into 1.4 with parts (recommended). The other course publishes 1.4 as the 1.4 note has it and adds the label in 1.5. Then 1.5 loosens rule 2.4.3, which part 8 warns about.
2. Rule 3: a medium has 1 unlabelled part or several labelled ones, never both.
3. Hand inside a capacity (part 5.3): a mastering service is `made` for `mastering`.
4. The syntax: square brackets in the machine form, and the label after the medium token in the human form.
5. Which tools count. Section 1 of the spec says "generative AI", and section 7 counts Grammarly. IPTC keeps non-generative enhancement as a separate term. Audio and image tools make this harder: a mastering assistant, pitch correction, stem separation, noise removal, upscaling. A proposed test: the tool counts when it made a choice that a credited person would otherwise make. A compressor with fixed settings doesn't. This needs the owner's own wording.

The spec pull request also needs 3 real works that medium parts can't tag honestly. They come from the owner's releases. This note names none, because its session could read only this repository.

## 10. Limits of this design

- No listener or reader has seen a labelled part. A track with 8 credits makes a tag of 9 lines.
- Labels are free text. Nobody can count "all works with AI mastering" without cleaning the strings first.
- The label rates a contribution in the final. It can't record that a model suggested the idea for a song.
- A cloned or licensed voice raises consent, which is the `whose` candidate of rule 10.5. A label doesn't answer it.
- Hand inside a capacity reads higher than Hand on the whole (part 5.3). A reader who sees 1 line alone may misread it.
- Platforms strip file metadata on upload, and players don't show custom fields. The 20 November memo found the same.
- A check reads a label's form. It can't tell that the label fits the work.

## 11. Rows that follow

The ids are proposals, and the plan's owner writes the rows.

| Row | Repository | Work | Agent and model |
|---|---|---|---|
| 1.382b | ai-use-levels | After the owner's decision: the label in the 1.4 spec text and data, folded into row 1.248a's pull request or its own. `capacities.json` when the scope is B or C | `builder`, Sonnet, then a Fable `editor` pass on SPEC.md |
| 1.382c | ai-use-levels | The label in `check-trailers.mjs`, `ai-use.mjs` and `pr-summary.mjs`, with the 2 checks of part 5.5. Folded into row 1.248b. CI enforces it, so it's R2 | `builder`, Sonnet, then a Fable `reviewer` read |
| 1.382d | the music sites | Labelled parts in release notes and file fields for 1 release, as the first real use | `builder`, Sonnet |

## 12. How the sources were read

- A Sonnet research agent opened the sources on 6 December 2026 and reported quotes and field names. The author of this note didn't open them again. The spec pull request should re-open each one it relies on.
- Opened at the publisher's own page:
  - DDEX's data dictionary and ERN release notes
  - Spotify's, Deezer's and Bandcamp's posts, and YouTube's help page
  - the ID3v2.4 frames specification and the Vorbis comment specification
  - IPTC's vocabulary (released 23 October 2024) and its photo metadata guide
  - C2PA 2.2
  - the Copyright Office's guidance of March 2023
  - the KDP, Steam and AID Framework pages
- From a secondary report only: Apple Music's tags, and the date Spotify's credits went live.
- Not found or not opened:
  - the allowed-value definition for `AiContribution`, whose 3 values come from usage text
  - a SoundCloud labelling policy
  - C2PA 2.3
  - the Copyright Office's Part 2 report
  - ONIX's contributor roles for books
- DDEX's dictionary calls `ContainsAI` a true or false flag. Its usage text treats it as `All` or `None`. This note relies on neither reading.
- The role counts for MARC and MusicBrainz are rough.

Sources:

- https://service.ddex.net/dd/DD-ERN-432/dd/ddex_ContainsAI.html
- https://service.ddex.net/dd/DD-ERN-432/dd/ddex_AiContribution.html
- https://kb.ddex.net/reference-material/current-allowed-value-sets
- https://newsroom.spotify.com/2025-09-25/spotify-strengthens-ai-protections/
- https://www.musicbusinessworldwide.com/apple-music-launches-ai-transparency-tags/
- https://newsroom-deezer.com/2025/06/deezer-launches-worlds-first-ai-tagging-system-for-music-streaming/
- https://blog.bandcamp.com/2026/01/13/keeping-bandcamp-human
- https://support.google.com/youtube/answer/14328491
- https://id3.org/id3v2.4.0-frames
- https://xiph.org/vorbis/doc/v-comment.html
- https://cv.iptc.org/newscodes/digitalsourcetype
- https://iptc.org/std/photometadata/documentation/userguide/
- https://spec.c2pa.org/specifications/specifications/2.2/specs/C2PA_Specification.html
- US Copyright Office, registration guidance for works containing AI-generated material, 88 FR 16190, 16 March 2023
- https://kdp.amazon.com/en_US/help/topic/G200672390
- https://partner.steamgames.com/doc/gettingstarted/contentsurvey
- https://subjectguides.uwaterloo.ca/AIDFramework
- https://www.loc.gov/marc/relators/relaterm.html
- https://musicbrainz.org/relationships
