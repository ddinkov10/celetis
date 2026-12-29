---
{
  "schema": 1,
  "name": "grade-a-rule-row-by-the-written-value-not-by-its-note",
  "description": "A rule list graded a DESIGN.md rule as obeyed while its own note named rows with another value, and Verify had to fail it",
  "tags": [
    "process",
    "ui",
    "false-negative"
  ],
  "date": "2026-12-29",
  "status": "active",
  "source": "verify of #674, scenario V4, 2026-12-29",
  "incidents": [
    {
      "id": "c1f84a27-93de-4b60-a7f5-2d1e67400867",
      "date": "2026-12-29",
      "action": "The rule list of #674 graded line 867 of DESIGN.md as \"obeys\" and wrote in the same row that the status rows of Board status use 8px, because lines 423-424 \"give their form\".",
      "expected": "DESIGN.md:867 says \"Each row has ... 10px above and below\". Lines 423-424 give the status rows no padding value, so they are no exception. The row is a break: repair the page, or change the text with a reason.",
      "observed": "Verify measured the three rows of #ctl-status at 8px and each other settings row of Control at 10px. The fix 8cac9657 changed py-2 to py-2.5 in StatusRow, and the new browser test 33 failed with \"8px 8px\" before it.",
      "source": {
        "kind": "tool-output",
        "excerpt": "| 867 | Top hairline, Frame padding, 10px above and below, 48px at least | obeys | ..., Status rows of Board status use 8px (lines 423-424 give their form) |",
        "reference": "the comment \"Rule list of #674, corrected\", part 2 of 2"
      },
      "inference": "Inferred: the author read a passage that describes the same part as an exception, although that passage gives no value for the property. Alternative: the author saw the difference late and noted it in place of a repair.",
      "diagnosis": [
        "not-retrieved"
      ],
      "revision": "7e9af22edaff4cdfed44fc98bdbe650c6c378450",
      "brief": "The lesson lines of the plan of #674 name no line for this lesson: a search of the plan for its name gives no match.",
      "lesson": {
        "name": "compare-each-known-limit-with-the-spec-rule-that-it-narrows",
        "revision": "7e9af22edaff4cdfed44fc98bdbe650c6c378450",
        "digest": "8f277e2bcd8ac12cc21ce70f8cde6b9a024ebe06e9cc4ef79923a401c1ca6efd"
      }
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "38f52897-0046-4e3c-aef7-47bdc769a1c3",
      "requestDigest": "4afe391d4ec3219da2c21f0927af6d34160959b12c849d7afe46cd88e959c0b3",
      "date": "2026-12-29",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #674; claude child opus/high\n\nApprove (reviewer rule: approve a proposal that no rule rejects, merges, replaces, or skips). The incident is observed: this review read the row of line 867 in the posted list of #674 (result \"obeys\", note \"Status rows of Board status use 8px (lines 423-424 give their form)\"), lines 423, 424, and 867 of DESIGN.md, the diff summary of 8cac9657, and the Verify comment with the FAIL of V4 at 7e9af22e. Lines 423 and 424 give no padding. The digest of the examined lesson matches its file at 7e9af22e, and the plan of #674 does not name that lesson. The cause stays an inference with its alternative. Not a merge: compare-each-known-limit-with-the-spec-rule-that-it-narrows covers a concern, a Minor grade, a deferral, a known limit, or a claim that the spec is silent, and assert-the-value-that-a-check-name-claims covers a runtime check and an observation of a Verify runner. This rule covers a passing grade of a written list whose own note holds another value, and it gives the test for a claimed exception: a quoted sentence with a value for the same property. The rules agree, and the lesson links both. The rule widens no permission, weakens no check, and adds no network or credential act.",
      "related": [
        "grade-a-rule-row-by-the-written-value-not-by-its-note"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The note of a row is prose, and whether another passage gives a value for the same property needs judgment, so no check in code can reject this mistake. Browser test 33 of tests/browser/written-rules.test.ts holds only the value of the Control rows."
      }
    }
  ]
}
---
# Grade each row of a compliance list by the written value, not by its note

## What happened

The rule list of #674 compared each rule of DESIGN.md with the board. One row had the result "obeys" and a note that three rows of the part use 8px where the rule says 10px. The scenario V4 of Verify measured the 8px and failed the row.

## Root cause

Inferred: the author took a second passage about the same part as an exception. That passage gives other properties (width, height, dot, words) and no padding. Not proven: the author can also have noted the difference in place of a repair.

## Fix

Proposed: a row whose note names a site with another value is a break until a written sentence gives that value for that site. The page got the repair, and browser test 33 of `tests/browser/written-rules.test.ts` holds the value for these rows. A general check in code is unsuitable, because the note is prose.

## Rule

Applies when a list, an audit, or a report grades a part against a written rule, and a note or an observation of the same row names a site with another value. Action: quote the sentence that gives that site its own value for the same property; with no such sentence, grade the row as a break, and repair the page or change the text with its reason. A passage that describes the site and gives no value for the property is no exception. Check: each row with a passing result has no note with another value, or its note quotes the sentence that gives that value.

## Related lessons

[[compare-each-known-limit-with-the-spec-rule-that-it-narrows]]
[[assert-the-value-that-a-check-name-claims]]
