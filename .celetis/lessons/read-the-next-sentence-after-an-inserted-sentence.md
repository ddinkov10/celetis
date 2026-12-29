---
{
  "schema": 1,
  "name": "read-the-next-sentence-after-an-inserted-sentence",
  "description": "A sentence inserted before a sentence that starts with \"So does\" reversed the rule of the lane quick in a decision record",
  "tags": [
    "process",
    "refix"
  ],
  "date": "2026-12-29",
  "status": "active",
  "source": "The implement session of #672 on Claude Code, re-review of Task 8 round 1, 2026-12-29",
  "incidents": [
    {
      "id": "3f6a9d27-58c1-4b0e-a4d9-672008070001",
      "date": "2026-12-29",
      "action": "Repair round 1 of Task 8 (commit 248009a7) left a sentence on chief resume between a sentence on direct orders and the sentence \"So does each start, resume, or retry of the lane quick\".",
      "expected": "\"So does\" keeps its meaning: a start of the lane quick needs a direct order of the maintainer (ADR-0221).",
      "observed": "\"So does\" followed \"chief resume needs no order\", so the record said that a start of the lane quick needs no order. Commit 39be9e01 corrects it.",
      "source": {
        "kind": "tool-output",
        "excerpt": "\"chief resume needs no order, because the daemon holds its rules (ADR-0225). So does each start, resume, or retry of the lane quick\"",
        "reference": "docs/adr/0224-a-chief-session-decides-for-the-maintainer.md, decision 2, at 248009a7"
      },
      "inference": "Probable cause: the writer read the inserted sentence and not the sentence after it. Alternative: a sentence between the two was removed, and the writer did not see the new neighbour.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "248009a7"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "3b962b6a-2f78-4e69-a60f-ed3a1c1de398",
      "requestDigest": "f2e77e0ad228d59862bfc18cacd207d111a36fa8c8f85ec7a18f03ab1a242a82",
      "date": "2026-12-29",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #672; claude child opus/high\n\nApprove (reviewer rules: an evidenced incident, and a distinct rule with applicability, action, and check). The facts hold in the history of docs/adr/0224-a-chief-session-decides-for-the-maintainer.md: at 8aea4041 the sentence that starts with \"So does\" followed the sentences on direct orders, at 248009a7 it followed \"chief resume needs no order\", and 39be9e01 moved the new sentence to the end. The cause is labeled as inference. No live or historical lesson holds the incident. ask-the-act-of-a-deleted-sentence-and-of-its-neighbours covers a deleted or shortened sentence with reading cases, and this rule covers the reference of the sentence after an insertion, so the two are compatible. It widens no permission, weakens no check or gate, and adds no network or credential act.",
      "related": [
        "read-the-next-sentence-after-an-inserted-sentence"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text: no check in code can tell what a word such as \"so\" or \"this\" refers to in prose."
      }
    }
  ]
}
---
# Read the next sentence after an inserted sentence

## What happened

In the build of #672, a repair of ADR-0224 put a sentence on `chief resume` before a sentence that starts with "So does". The second sentence then referred to the new sentence, and the record gave the opposite rule for the lane `quick`. The re-review found it.

## Root cause

Not certain. Inferred: the writer checked the new sentence alone and not the sentence after it.

## Fix

The fix moved the new sentence to the end of the decision. Proposed prevention: read the paragraph as a whole after an insertion. The rule stays text, because no check can tell what "so" refers to.

## Rule

Applies when an edit puts a sentence into a paragraph, moves one, or removes one. Action: read the next sentence, and find what each "so", "this", "it", "such", and "the same" of it now refers to. Put the sentence at another place, or name the subject, when the reference changed. Check: the report quotes the sentence after each insertion, and its reference is the one of the base text.

## Related lessons

[[ask-the-act-of-a-deleted-sentence-and-of-its-neighbours]]
