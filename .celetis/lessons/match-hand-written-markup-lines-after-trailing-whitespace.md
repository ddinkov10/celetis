---
{
  "schema": 1,
  "name": "match-hand-written-markup-lines-after-trailing-whitespace",
  "description": "Code that parsed hand-written Markdown dropped a heading with trailing spaces or with an HTML comment, read a fenced copy of a heading line as structure, and refused a misplaced mark by a list of the text before it, so other prefixes passed and prose got a refusal",
  "tags": [
    "build",
    "false-negative",
    "false-positive",
    "recurring",
    "refix"
  ],
  "date": "2026-12-28",
  "status": "active",
  "source": "The implement session of #664 on Claude Code, Task 3 (security review), its task review and two re-reviews, 2026-12-28\n\nIssue #652, implement session on Claude Code, Task 1 and the final review\n\nimplement session of #647\n\nFinal review of ddinkov10/celetis#259",
  "incidents": [
    {
      "id": "571b469c-244e-4e66-8bdb-501a853b9320",
      "date": "2026-12-28",
      "action": "Commit d62b1d43 made review refuse a mark behind other text: it dropped comments, tags, and each sign before the first letter, and then compared the first words. The controller then ordered a match of the mark text at any place, with or without its colon (bd08b1f5).",
      "expected": "Each line that holds the mark at a wrong place gets a refusal, and no line without the mark gets one.",
      "observed": "At d62b1d43, a mark behind \"- [x]\", behind the end of a two-line comment, and behind a label gave no fault, and \"186 Closes by hand\" gave one. At bd08b1f5, \"The log discloses by output the failed file.\" and \"This finding closes by output.\" each gave one fault. 7fd14b2c needs a word start and the colon.",
      "source": {
        "kind": "tool-output",
        "excerpt": "Controller probe at d62b1d43: \"- [x] Closes by: output\" 0 false 0; \"186 Closes by hand\" 1 false 0. Re-review probe at bd08b1f5: \"The log discloses by output the failed file.\" faults=1.",
        "reference": "https://github.com/ddinkov10/celetis/issues/664 (commits d62b1d43, bd08b1f5, 7fd14b2c)"
      },
      "inference": "Inferred, not proven: the rule of the related lesson asks for a list of variants, and the implementer listed prefixes, which have no end. The fix text of the controller had no control for prose. Alternative: a probe with more prefixes and prose lines before the first fix shows both errors.",
      "diagnosis": [
        "wrong-or-incomplete-rule"
      ],
      "revision": "d62b1d439b82400e0927759d357de53b3573852e",
      "brief": "The sheet of Task 3 of #664 carried the rule of match-hand-written-markup-lines-after-trailing-whitespace with this digest.",
      "lesson": {
        "name": "match-hand-written-markup-lines-after-trailing-whitespace",
        "revision": "6d002c6791ebe47f6244274516d8d65ed5f9239d",
        "digest": "eef26395a8387546d8237049780548da978f742d270a862fc96d07e02867c6f5"
      }
    },
    {
      "id": "09f2e157-217f-4e23-8c25-262e5eb6c7d6",
      "date": "2026-12-28",
      "action": "Task 1 wrote decisionTexts, which compares the rendered heading text with /^decision( outcome)?$/i. The plan and the tests listed the variants letter case, level, closing marks, spaces, and \\r\\n, but no HTML comment in the heading.",
      "expected": "Each heading that a Markdown reader sees as \"Decision\" or \"Decision Outcome\" starts the section, or the engine refuses it with a line that names the variant.",
      "observed": "decisionTexts(\"## Decision <!-- c -->\\n\\n- x\\n\") gave []. requireDecisionLines passed a merge that brought in such a record, with no report and no message.",
      "source": {
        "kind": "tool-output",
        "excerpt": "Coordinator at 50eeff6f: [[],[\"x\"]] for the heading with the comment and for the plain heading. Final reviewer at 60844d93: \"heading with a comment => PASS\".",
        "reference": "https://github.com/ddinkov10/celetis/issues/652"
      },
      "inference": "Inferred, not proven: the list of variants came from the examples in the rule, which name no inline comment. Alternative: Bun.markdown keeps the raw comment in the heading text, and nobody read its output for this input.",
      "diagnosis": [
        "not-followed"
      ],
      "revision": "885549e9",
      "brief": "The sheet of Task 1 carried the rule of match-hand-written-markup-lines-after-trailing-whitespace: \"accept each variant, or refuse it with a line that names it; never drop the token silently\".",
      "lesson": {
        "name": "match-hand-written-markup-lines-after-trailing-whitespace",
        "revision": "2f2a426e987b9618c03387818bb46e6fb1645805",
        "digest": "2617e12149da851880f16fbd9e0a213967616e1cd0bad0722d92fa7d442b9474"
      }
    },
    {
      "id": "41d065c8-ef5f-4acc-9956-f66ca448a2b1",
      "date": "2026-12-27",
      "action": "unnamedSections of scripts/verify.ts removed the Contents section by a split at each line that starts with \"## \", as the plan said.",
      "expected": "The spec counts a quoted name of the module file outside its Contents section, so a \"## Contents\" line inside a fence removes nothing.",
      "observed": "A final-review probe appended a fenced \"## Contents\" line before a quoted section name, and the rule refused both named sections. Probe case C25 failed before the fix and passed after it.",
      "source": {
        "kind": "tool-output",
        "excerpt": "C25: 2 WRONG ... no file names the section \"Probe section\" ... no file names the section \"Probe zed\""
      },
      "inference": "The plan stated the section bounds as line patterns, and the builder did not probe a fenced copy of the pattern. The related lesson guard-a-parsed-input-with-the-parser-of-its-consumer was not in the plan; its applicability names a guard before another tool, so it may not cover this case.",
      "diagnosis": [
        "unknown"
      ]
    },
    {
      "id": "105ebe69-9774-4ad8-a4bb-993fd474565a",
      "date": "2026-11-08",
      "action": "Task 1 of #259 parsed docs/adr/ records in adrIndex of scripts/build.ts with lines.indexOf('## Supersedes') after dropping only one trailing \\r of each line, as the plan said, and matched each link only as NNNN-<slug>.md).",
      "expected": "A heading or a link that a reader of the Markdown sees as the same structure gives the same index row, or the build refuses it; it never drops a replacement silently or refuses a valid link with a false message.",
      "observed": "The final reviewer wrote a record whose heading was '## Supersedes  ' (two trailing spaces) with a link to 0035: build exit 0, the 0081 row had an empty 'Replaces parts of' cell. A link '0035-…-engine.md#design' gave exit 1 with 'names 0035-the-board-is-a-part-of-the-engine.md in its Supersedes with no Markdown link to it'.",
      "source": {
        "kind": "tool-output",
        "excerpt": "FAIL P3-trailing exit 0 — problem: 0081 row Replaces parts of is not 0035; FAIL P3-anchor exit 1 — stderr: build: docs/adr/0081-a-new-record.md: a record after ADR-0080 names 0035-the-board-is-a-part-of-the-engine.md in its Supersedes with no Markdown link to it",
        "reference": "ddinkov10/celetis#259, commit 00ea7be"
      },
      "inference": "Inferred: the plan and the implementation took the input classes from the files of the current store, which have no trailing spaces and no anchor links, and did not ask which variants a Markdown reader treats as the same heading or link. Alternative: the plan's literal rule ('drop one trailing \\r') narrowed the check, and the implementer followed it without challenge.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "3f02c0417082cd28fbaeb6a255faa55cf00d327e"
    }
  ],
  "recurrences": 3,
  "reviews": [
    {
      "id": "ec14f688-26e4-43bc-b9e7-39832070ef78",
      "requestDigest": "2d90086d96e75e60b2d11db28053a566f7fbf4843aa1bcdf5097059259d4edfe",
      "date": "2026-11-08",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #259; claude child opus/high\n\nApprove (reviewer rules): the proposal has observed tool-output evidence that commit 00ea7be confirms, keeps the inferred cause apart from the facts, states applicability, action, and check, widens no permission and weakens no check, and no active or historical lesson states the same rule (verify-exception-matching-against-runtime-identities covers matcher exceptions for runtime URL spellings, not parses of hand-written markup).",
      "related": [
        "match-hand-written-markup-lines-after-trailing-whitespace"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule depends on the format and stays text; no structural follow-up is proposed."
      }
    },
    {
      "id": "1455fb7c-4717-4f8d-af4c-d731d7019ad0",
      "requestDigest": "8d21085c1d9c9877d44ca0066448913b9daff6de96c5fb5e6ea9559e8e63d090",
      "date": "2026-12-27",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #647; claude child opus/high\n\nMerge (reviewer rules, \"Merge\"): the proposal and the active lesson match-hand-written-markup-lines-after-trailing-whitespace state one rule: a program that parses hand-written markup by line must read a structural line as the readers of the format read it. The active lesson held the variants that the program misses; the proposal adds the fenced look-alike that the program reads by mistake. Two active lessons with one applicability would split the rule. The active lesson guard-a-parsed-input-with-the-parser-of-its-consumer is not the home, because it applies to a guard that refuses inputs before another tool parses them. The incident is observed tool output: this review ran probe case C25 on scripts/verify.ts of 73ace3c5 (2 errors, WRONG) and of 735b2e48 (0 errors, ok). No live or historical lesson holds the incident. The survivor keeps both incidents, both sources, and the earlier review, and keeps the cause labelled as inferred. The rule widens no permission, weakens no check, and adds no network or credential act.",
      "related": [
        "probe-a-structural-line-inside-a-fence-when-code-cuts-markdown-by-line",
        "match-hand-written-markup-lines-after-trailing-whitespace"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text: a check in code cannot know which line pattern of a program reads the structure of a markup file, and the variants and look-alikes depend on the format. The fix 735b2e48 and probe case C25 cover only unnamedSections."
      }
    },
    {
      "id": "bfde2dfd-4552-4f2c-aeec-d01f7528a3e9",
      "requestDigest": "4111dea4fb3743faa500d838cd30f12c257963a6beb9a91a8202d6d29091de80",
      "date": "2026-12-28",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #653; claude child opus/high\n\nMerge (reviewer rules: merge a proposal into an active lesson that states the same rule, and keep every incident). The incident names match-hand-written-markup-lines-after-trailing-whitespace as the lesson that the brief of Task 1 of #652 carried: accept each variant of a structural token, or refuse it with a line that names it. The proposal adds one variant, an HTML comment in a heading, and itself asks for this merge. This review confirmed the evidence: decisionTexts of 50eeff6f gives [] for the heading with the comment and [\"x\"] for the plain heading, and 26c1cefc of the lane of #652 gives [\"x\"] for both. No live or historical lesson holds the incident. The survivor keeps every incident, source, and prior review, and the cause stays labeled as inference. The rule widens no permission, weakens no check, and adds no network or credential act.",
      "related": [
        "list-an-html-comment-as-a-variant-of-a-markdown-heading",
        "match-hand-written-markup-lines-after-trailing-whitespace"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text: a check in code cannot know which comparison of a program reads the structure of a markup file, and the variants depend on the format. The fix 26c1cefc covers only decisionTexts of engine/lib/handoff/decisions.ts."
      }
    },
    {
      "id": "5c119954-bf60-4c39-9c66-8be93bd1b132",
      "requestDigest": "07c32010d1caf899ef6f6530ebb30913fb0eb5dcc30b548208b6a076cb43add4",
      "date": "2026-12-28",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #664; claude child opus/high\n\nMerge (reviewer rules: merge a proposal into an active lesson that states the same rule, and keep every incident). Both rules say how a program treats a variant of a hand-written token: accept it, or refuse it by name, and never drop it silently. The incident names this active lesson as the examined lesson, with the diagnosis wrong-or-incomplete-rule. Two active lessons would give two answers for one case: list the variants, and do not list the prefixes. The survivor therefore keeps the list for the variants of the token itself, and refuses a misplaced token by its complete text. This review ran findings.ts of d62b1d43, bd08b1f5, 7fd14b2c, and the lane tip on the lines of the incident, and the results agree with it. Addendum of this review: 7fd14b2c passes a mark inside a comment, and 8c1b13e1 refuses it, so the rule also asks for a match of the line with no removal. The cause stays labeled as inference. The rule widens no permission, weakens no check, and adds no network or credential act.",
      "related": [
        "refuse-a-near-miss-by-the-text-it-holds-not-by-a-list-of-prefixes",
        "match-hand-written-markup-lines-after-trailing-whitespace"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text: a check in code cannot know which strings of a new format are its tokens, or which match of a program refuses one, and earlier reviews of this lesson record the same for the variants and the look-alikes. The commits 7fd14b2c and 8c1b13e1 with engine/lib/handoff/findings.test.ts cover only the mark of the findings file."
      }
    }
  ]
}
---
# Match hand-written markup lines as the readers of the format do

## What happened

In #259, `adrIndex` of `scripts/build.ts` found the `## Supersedes` section of each ADR with an exact line match after it dropped one trailing `\r`, and matched a link only when `.md)` ended it. The final reviewer showed two cases in a throwaway clone: a heading `## Supersedes  ` with two trailing spaces made the build exit 0 with an empty row, so a replacement was lost with no error; and a link `0035-the-board-is-a-part-of-the-engine.md#design` was refused with a line that said that no link existed. The fix trims the end of each line and accepts an optional anchor (commit `00ea7be`).

In #647, `unnamedSections` of `scripts/verify.ts` removed the `## Contents` section of a module by a split at each line that starts with `## `. A `## Contents` line inside a fence also removed the text after it. The gate check then refused two sections that their own file names (probe case C25, tool output). The headings of the same check came from the Markdown parser. The final review found the error, and commit `735b2e48` makes the pattern match a fence first, so C25 passes.

In #652, `decisionTexts` of `engine/lib/handoff/decisions.ts` took each heading from `Bun.markdown.render` and compared its text with `Decision` and `Decision Outcome`. A heading `## Decision <!-- c -->` gave no items, so the gate check passed a merge report that left out the decision of such a record, with no message. The brief of the task carried this lesson. The task review and the final review showed the error. No record of the repository had such a heading. Commit `26c1cefc` of the lane reads the heading with the comment as the plain heading.

In #664, a check of the findings file had to refuse the hand-written mark `Closes by: output` at a wrong place (`engine/lib/handoff/findings.ts`). The brief of the task carried this lesson. Commit `d62b1d43` removed comments, tags, and each sign before the first letter, and then compared the first words. A mark behind `- [x]`, behind a label, or behind text and the end of a comment still passed with no message, and `186 Closes by hand` got a refusal. Commit `bd08b1f5` matched the words at any place, with or without the colon. It then refused prose, such as "The log discloses by output the failed file." Commit `7fd14b2c` needs a word start and the colon. The curation review ran each commit: `7fd14b2c` still removed the comments before the match, so it passed a mark inside a comment, and `8c1b13e1` also reads the line with no removal.

## Root cause

Inferred, not proven: the parse rules came from the bytes of the current store, which has no trailing spaces and no anchor links, so the probe set had no case for a variant that a Markdown reader sees as the same heading or link. An alternative: the plan stated the narrow rule, and the implementer did not challenge it.

In #647, inferred: the plan stated the section bounds as line patterns, and no probe case put a structural line inside a fence. Alternative: the lesson `guard-a-parsed-input-with-the-parser-of-its-consumer` was not in the plan, but its rule names a guard before another tool, so it may not cover this case.

In #652, inferred: the plan and the implementer took the variants from the examples in this rule, and the rule named no inline comment. Alternative: the Markdown parser keeps the raw comment in the text that it gives for a heading, and nobody read its output for this input.

In #664, inferred: this rule asked for a list of variants, and the implementer listed the text that can stand before the mark. That list has no end. The fix text of the controller for `bd08b1f5` had no control for prose. Alternative: a wider probe set with prose lines before the first fix shows both errors.

## Fix

Proposed prevention, not enforced: for each structural token of a hand-written text format (a heading, a title line, a link target), list the variants that the format's readers treat as the same token, such as trailing whitespace, line ends, and a fragment, and either accept each one or refuse it with a line that names the variant. Add one probe case for each variant. This rule stays text, because the set of variants depends on the format and needs judgment.

Proposed prevention after #647, not enforced: also list the lines that look like a structural token but that the readers treat as text, such as a heading line inside a fence, and probe each one. This part stays text too, because a check in code cannot know which pattern reads structure.

Proposed prevention after #652, not enforced: a Markdown parser finds the heading, but the text that it gives can still hold markup that a reader does not see. List an HTML comment in the line as a variant also when a parser gives the text. This part stays text too, because the set of variants depends on the format.

Proposed prevention after #664, not enforced in general: refuse a misplaced token by its complete text at any place of the line, and probe the refusal with prose that shares words with the token. The unit tests of `engine/lib/handoff/findings.test.ts` cover only the mark of #664. This part stays text too, because a check in code cannot know which strings of a new format are its tokens.

## Detection signature

A generated output with a missing entry and exit 0 after an edit that a human reader cannot see, or a refusal that says a reference is missing while the reference is present. Also a result that changes when a fenced example of a structural line is added. Also an empty result with no error for a section whose heading line holds `<!--`. Also a second review of one check that finds one more prefix that passes with no message, or an ordinary sentence that gets the refusal.

## Rule

Applies when a program, or the plan of one, parses, cuts, removes, counts, or refuses parts of hand-written markup (Markdown, YAML front matter, a text table) and a structural line or reference decides its output. Action: take the structure from the parser that the project has for the format; with no such parser, skip fenced text before the match. Before the probe set is final, list the variants of each structural token that the readers of the format treat as equal (trailing whitespace, `\r\n`, an HTML comment in the line, a fragment or a query on a link), also when a parser gives the text of the token; accept each variant, or refuse it with a line that names it; never drop the token silently. To refuse a token at a wrong place, match its complete text, with its punctuation and at a word start, at any place of a line outside a fence; do not list the text that can stand before it. Match the line as it is written, and also without its comments and tags, because a removal can delete the token. List also each look-alike that the readers treat as text (a heading, a list, or a table line inside a fence), and give it no effect as structure. Check: one probe case for each listed variant gives the same output as the plain form, or the named refusal; one probe case for each structural line inside a fence gives the same output as the input without that line; and for a check that refuses a token at a wrong place, the token behind a task box, behind a label, behind the end of a comment, in a heading, and inside a comment each gets the refusal, and two prose lines that share words with the token get none.

## Related lessons

[[guard-a-parsed-input-with-the-parser-of-its-consumer]]
