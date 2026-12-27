---
{
  "schema": 1,
  "name": "read-the-token-mapping-before-naming-a-color",
  "description": "A session message named a design color from its CSS class name, and the wrong color reached DESIGN.md",
  "tags": [
    "ui",
    "process"
  ],
  "date": "2026-12-27",
  "status": "active",
  "source": "Task 8 of ddinkov10/celetis#631, implement step session",
  "incidents": [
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
  "recurrences": 0,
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
    }
  ]
}
---
# Read the token mapping before you name a color in a document or a message

## What happened

In Task 8 of #631, the session wrote in a message that the agent name of the Coordinator header is Ink Muted. The class is `text-muted-foreground`. The implementer wrote the claim to `DESIGN.md`. The task review read `engine/board/page/app.css` and found that the class is `--fg3`, which is Ink Faint.

## Root cause

Inferred: the class name `muted-foreground` looks like the token name Ink Muted. Ink Muted is `--fg2`, with the class `card-foreground`.

## Fix

Proposed, not enforced: read the mapping first. The rule stays text, because a document can name a color in many forms.

## Rule

Applies when an agent names a color token of `DESIGN.md` for an element, in a document, a brief, or a message. Action: read the class of the element, then its variable in the theme source, then the token of that variable, by the color value of the token in `DESIGN.md`. Check: the brief, the message, or the report that carries the claim names the class and the variable; the document itself needs only the token name.
