---
{
  "schema": 1,
  "name": "test-a-text-fit-estimate-with-wide-and-non-latin-samples",
  "description": "a name cut to an estimated width still overlapped its mark, because the repair and its tests used only Latin text",
  "tags": [
    "ui",
    "test"
  ],
  "date": "2026-12-26",
  "status": "active",
  "source": "The implement session of #616 on Claude Code, Task 1 review rounds, 2026-12-26",
  "incidents": [
    {
      "id": "7c1f0a9e-2b3d-4e61-9a57-5d0c8f2b6a41",
      "date": "2026-12-26",
      "action": "The repair of the group header in engine/demo/draw.ts cut the name with textWidth, an estimate of the glyph widths, and tested only Latin and German text",
      "expected": "The name ends before the mark \"You are here\" and inside its box for each stage name",
      "observed": "At eb4d940b, 1440 px, a Chinese stage ended at x 229 and the mark started at x 156; a capital Cyrillic stage ended at x 162",
      "source": {
        "kind": "tool-output",
        "excerpt": "cjk 1440 step 1 {\"box\":224,\"texts\":[[\"(Chinese name)…\",18,229],[\"You are here\",156,218]]}; cyr-caps 1440 step 1: name ends at 162, mark starts at 156",
        "reference": "#616, Task 1 re-review; fixed in fe0a9e8b"
      },
      "inference": "Probably the estimate was taken as a measurement. textWidth gave each letter outside ASCII 0.56 em. Not certain.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "eb4d940b"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "553ec24d-ef66-4f01-926b-7d606c50ebe4",
      "requestDigest": "9ee805d066d89e1fca96b9c2ccc4c648a4287af148989219719f4f4e4d8d0023",
      "date": "2026-12-26",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #546; claude child opus/high\n\nApprove under the reviewer rules: the incident is observed tool output (the measured end of each name against the start of the mark), and commit fe0a9e8b corrects the glyph widths and adds the Chinese and Cyrillic samples. The rule states applicability, action, and check, adds a check, and weakens none. No active or historical lesson states it; measure-a-new-size-rule-at-the-phone-width covers a phone rule of an element, not an estimated glyph width. The cause stays labeled as inference. The samples of the rule beyond Chinese and Cyrillic (emoji, one long word, a short name that fits) are prevention, not part of the observed incident.",
      "related": [
        "test-a-text-fit-estimate-with-wide-and-non-latin-samples"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "Commit fe0a9e8b of #616 holds the Chinese and Cyrillic samples in tests/browser/demo.test.ts. No general check knows which code estimates a width, so the rule stays text."
      }
    }
  ]
}
---
# Test a text-fit estimate with wide and non-Latin samples

## What happened

The logic demo cut a group name to the room beside a mark. The first repair used an estimate of the glyph widths. Its tests held only Latin and German names. A Chinese name and a capital Cyrillic name still covered the mark.

## Root cause

Inferred: the estimate was taken as a measurement. The function gave one width to each letter outside ASCII.

## Fix

Proposed: a browser test of a text fit holds samples of other scripts. The rule stays text, because no check knows which code estimates a width.

## Rule

Applies when code cuts, wraps, or places text by an estimated width, not by a measurement of the rendered text. Action: add samples with wide glyphs (Chinese), capitals of a non-Latin script (Cyrillic), one long word with no space, and emoji to the browser test before the fix is called done; add also a short name in a non-Latin script that fits and must stay whole. Check: the test reads the rendered boxes at each width of the plan, and each long sample ends inside its place while the short sample shows whole.

## Related lessons

- [[measure-a-new-size-rule-at-the-phone-width]]
