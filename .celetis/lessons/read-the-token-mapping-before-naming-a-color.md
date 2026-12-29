---
{
  "schema": 1,
  "name": "read-the-token-mapping-before-naming-a-color",
  "description": "A session message, and later a list of design rule places, named a design color from its CSS class name: the wrong color reached DESIGN.md, and a dot with the wrong color got the grade obeys",
  "tags": [
    "ui",
    "process"
  ],
  "date": "2026-12-29",
  "status": "active",
  "source": "The verify session of #676 on Claude Code, task verify-1, 2026-12-29\n\nTask 8 of ddinkov10/celetis#631, implement step session",
  "incidents": [
    {
      "id": "55612CC9-E658-44B2-9849-D99BA95A6AFE",
      "date": "2026-12-29",
      "action": "The place list graded bg-muted-foreground as Ink Muted with \"obeys\" in block 593, and as Ink Faint with \"obeys\" in block 291",
      "expected": "One class has one token, read from the theme: muted-foreground is --fg3, Ink Faint",
      "observed": "The dot of a seen human session was Ink Faint, and line 593 asks for Ink Muted. The form check gave PASS. Commit 7cb176d4 repaired the dot",
      "source": {
        "kind": "tool-output",
        "excerpt": "engine/board/page/app.css:100: --color-muted-foreground: var(--fg3); engine/board/page/board/views.tsx:342 before 7cb176d4: bg-muted-foreground",
        "reference": "https://github.com/ddinkov10/celetis/issues/676"
      },
      "inference": "The writer read the class name as the token name. Not certain: the context of the writer was not available.",
      "diagnosis": [
        "not-followed"
      ],
      "revision": "72ea8eb4",
      "brief": "Plan of #676, Task 5 (lines 520 to 888), names .celetis/lessons/read-the-token-mapping-before-naming-a-color.md",
      "lesson": {
        "name": "read-the-token-mapping-before-naming-a-color",
        "revision": "daf0574f",
        "digest": "94e779cf1802e23d77aa937f754dc5724817dbdd3c638cee0097a14df4a03549"
      }
    },
    {
      "id": "e9ec998f-2c71-4f50-9b95-a0ea145f6981",
      "date": "2026-12-27",
      "action": "The session told the implementer of Task 8 that the agent name of the Coordinator header is Ink Muted, from the class text-muted-foreground. The implementer wrote it to DESIGN.md.",
      "expected": "The color name of DESIGN.md comes from the token mapping of app.css: muted-foreground is --fg3, Ink Faint.",
      "observed": "DESIGN.md:777 said Ink Muted. The task review found it, and commit 9e30120b corrected it.",
      "source": {
        "kind": "tool-output",
        "excerpt": "engine/board/page/app.css:98: --color-muted-foreground: var(--fg3); coordinator/panel.tsx:115: text-muted-foreground",
        "reference": "Task 8 of #631, commits 281e9c73 and 9e30120b"
      },
      "inference": "Inferred: the class name looks like the token name Ink Muted. The session did not read the mapping.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "281e9c73"
    }
  ],
  "recurrences": 1,
  "reviews": [
    {
      "id": "ea745dd9-3fe6-4428-8f51-0afce26ab7a6",
      "requestDigest": "800b53c9d183b5e1a6ee4e671c67f4242485710d543555c8992c18f5373682a8",
      "date": "2026-12-27",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #636; claude child opus/high\n\nEdit (reviewer rules, \"Approve\" with a correction): the proposal has observed evidence, and the lane confirms it: engine/board/page/app.css maps --color-muted-foreground to --fg3 and --color-card-foreground to --fg2, and the values of --fg3 and --fg2 are ink-faint and ink-muted in DESIGN.md. The correction limits the check to the brief, message, or report, because DESIGN.md names most colors by token only, and it names the color value as the link between the variable and the token. The rule states applicability, action, and check; it widens no permission, weakens no check, and contradicts no instruction. No active lesson states this rule, and no live or historical lesson holds the incident. The body labels its cause as inference.",
      "related": [
        "read-the-token-mapping-before-naming-a-color"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text, as its Fix section says: a document can name a color in many forms. This review changes lesson data only."
      }
    },
    {
      "id": "1b03ca1b-8b43-4498-98b5-7be818cf4f9f",
      "requestDigest": "0b4b1a7798b2a5be1799ecd358f1fa5b70a6630c9c970f230159149435f12420",
      "date": "2026-12-29",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #676; claude child opus/high\n\nMerge (reviewer rules): the proposal states the same rule as the active lesson read-the-token-mapping-before-naming-a-color (class, then variable, then token), for the same class, and its incident names that lesson as not followed. The survivor extends the applicability to a grade of a place against a color rule and adds the check of one token for each class in a list. It keeps every incident and the prior review. The lane confirms the facts: engine/board/page/app.css maps --color-muted-foreground to --fg3 and --color-card-foreground to --fg2, and commit 7cb176d4 changed the dot from bg-muted-foreground to bg-card-foreground. The cause stays labeled as inference. The rule widens no permission, weakens no check or gate, and adds no network or credential act. No live or historical lesson holds the incident.",
      "related": [
        "write-the-variable-of-the-class-in-each-color-row-of-a-place-list",
        "read-the-token-mapping-before-naming-a-color"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text: a document can name a color in many forms, and a place list with its form check is a scratch file of one lane that no gate reads."
      }
    }
  ]
}
---
# Read the token mapping before you name a color in a document, a message, or a list

## What happened

In Task 8 of #631, the session wrote in a message that the agent name of the Coordinator header is Ink Muted. The class is `text-muted-foreground`. The implementer wrote the claim to `DESIGN.md`. The task review read `engine/board/page/app.css` and found that the class is `--fg3`, which is Ink Faint.

In Task 5 of #676, a list with one result for each place of each design rule graded `bg-muted-foreground` as Ink Muted in block 593 and as Ink Faint in block 291. Both rows said "obeys", and the form check of the list gave PASS. The dot of a seen human session was Ink Faint where line 593 asks for Ink Muted. The Verify phase found it, and commit 7cb176d4 repaired the dot.

## Root cause

Inferred: the class name `muted-foreground` looks like the token name Ink Muted. Ink Muted is `--fg2`, with the class `card-foreground`.

Inferred for #676, not certain, because the context of the writer was not available: the writer read the class name as the token name again. The plan of the task named this lesson, and the rows did not follow it.

## Fix

Proposed, not enforced: read the mapping first. The rule stays text, because a document can name a color in many forms. In a list, a row that names the class and its variable lets a reader or a script compare two rows. A list of one lane and its check are scratch files, so no gate holds that comparison.

## Detection signature

One class with two token names in one document or list.

## Rule

Applies when an agent names a color token of `DESIGN.md` for an element, in a document, a brief, or a message, or grades a place against a rule that names a color. Action: read the class of the element, then its variable in the theme source, then the token of that variable, by the color value of the token in `DESIGN.md`. Check: the brief, the message, or the report that carries the claim names the class and the variable; the document itself needs only the token name. In a list with one result for each place, each color row names the class, its variable, and its token, and a search for each class in the list gives one token only.
