---
{
  "schema": 1,
  "name": "write-a-place-list-by-element-and-search-for-the-place-that-lacks-the-form",
  "description": "A list of the places of each design rule held source lines from line ranges graded obeys, and its searches found only the places that already used the owner part or already had the form",
  "tags": [
    "ui",
    "process",
    "false-negative"
  ],
  "date": "2026-12-29",
  "status": "active",
  "source": "The implement session of #676 on Claude Code, reviews of Tasks 4, 5, and 6, 2026-12-29",
  "incidents": [
    {
      "id": "9ae85f32-986a-44ea-853a-2da8a93190c6",
      "date": "2026-12-29",
      "action": "Task 4 filled the list of places with source lines from line ranges and graded each line \"obeys\"",
      "expected": "One row for each element that draws the need, with the value that the rule names, compared with the rule",
      "observed": "Rows such as `size,` and `return (` were graded \"obeys\", many values were cut before the property of the rule, and some searches did not run",
      "source": {
        "kind": "tool-output",
        "excerpt": "Task review finding 1.1: 1329 of 2851 rows are no hit of that search, and about 260 to 350 rows hold only punctuation",
        "reference": "https://github.com/ddinkov10/celetis/issues/676"
      },
      "inference": "The implementer said that it generated the rows by machine and that its check of 15 blocks compared hit counts, not values. Not verified further.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "35f8e77f"
    },
    {
      "id": "f97c03ab-2909-40a8-8376-7857f4408b8a",
      "date": "2026-12-29",
      "action": "Task 5 built the block of the busy state from a search for `aria-busy=|aria-busy:|isBusy`",
      "expected": "A search for the need: each control that sends a request",
      "observed": "Two Go buttons that send a request with no busy look had no row. The repair of the finding also found Stop and Set aside",
      "source": {
        "kind": "tool-output",
        "excerpt": "Task review I2: \"This finds only places that already draw busy.\" Red test 676-38 received \"\" for aria-busy",
        "reference": "https://github.com/ddinkov10/celetis/issues/676"
      },
      "inference": "The sheet of the task held the rule of match-a-site-scan-by-the-decisive-argument-not-by-a-callee-list, and the search still started from the form",
      "diagnosis": [
        "not-followed"
      ],
      "revision": "f596387a"
    },
    {
      "id": "8e4af312-7a8a-4c2a-8b41-1bc2e7ae0daf",
      "date": "2026-12-29",
      "action": "Task 6 searched only the names of the owner parts for the count and the section label",
      "expected": "Two searches: the uses of the owner part, and the places with their own classes",
      "observed": "The block of the section label had no row for the head that the rule itself names as a difference, and the block of the count had no row for three numbers beside a name",
      "source": {
        "kind": "tool-output",
        "excerpt": "Task review of 536a37aa: blocks 940 and 945 \"each searches only the owner-part names (IssueCount|Badge, SectionLabel)\"",
        "reference": "https://github.com/ddinkov10/celetis/issues/676"
      },
      "inference": "The search was taken from the owner column of the table. Not certain.",
      "diagnosis": [
        "not-followed"
      ],
      "revision": "536a37aa"
    }
  ],
  "recurrences": 2,
  "reviews": [
    {
      "id": "5d969196-79f9-4a69-be28-3c9a528af5a5",
      "requestDigest": "03e89300ccdab26ad244fd216b8e762da40a86a686146a4638d9912de691be0e",
      "date": "2026-12-29",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #672; claude child opus/high\n\nEdit, then approve (reviewer rules: edit a proposal whose text needs a correction). Three incidents have observed task-review evidence, and the rule states applicability, action, and check. The body said that two cases hid a real break of the page; the retained evidence shows this only for the busy state (red test 676-38), so the text now says so. No active lesson states the same rule. match-a-site-scan-by-the-decisive-argument-not-by-a-callee-list widens a scan over callee names; this rule starts the search from the need, because a search for the form cannot find the place that lacks it, and it asks for a value in each row. grade-a-rule-row-by-the-written-value-not-by-its-note covers a row whose note contradicts its grade, and list-the-sites-before-a-document-claims-every-site covers the claim that rests on a list. The rules are compatible. No live or historical lesson holds these incidents. The rule widens no permission, weakens no check or gate, and adds no network or credential act.",
      "related": [
        "write-a-place-list-by-element-and-search-for-the-place-that-lacks-the-form"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text: the list is a scratch file of a lane that no gate reads, and no check in code can tell what makes a need exist, whether a search looks for the wrong thing, or whether a grade is right."
      }
    }
  ]
}
---
# Write a place list by element, and search for the place that lacks the form

## What happened

Three tasks of #676 wrote a list with one result for each place of each design rule. In Task 4, about half of the rows were source lines from line ranges, with the grade "obeys". In Tasks 5 and 6, some searches looked for the form or for the owner part, so a place that lacked the form had no row. The reviews found each case. The missing rows of the busy state hid a real break of the page: Go buttons that send a request showed no busy look. The retained evidence shows no break of the page behind the missing rows of Task 6.

## Root cause

Inferred: a generated row carries a grade that nobody gave, and a search that starts from the form can find only the places that have it. The premise of the change was that such a list hides the broken place, and the list made the same fault again.

## Fix

Proposed: a form check for the list. The scratch tool `check-list.ts` of #676 ran each search, compared the hits with the rows, and refused a row with no letter in its value. It found the rows from line ranges. It does not prove a grade, and it does not see a search that looks for the wrong thing. The list is a scratch file of one lane, so no gate of the repository reads it. The rule stays text.

## Detection signature

A row whose value is punctuation, a signature, or a prop. A search whose pattern is the name of the owner part, or the attribute that the rule asks for.

## Rule

Applies when an agent writes or reviews a list that gives one result for each place of a rule. Action: write one row for each element that draws the need, with the value that the rule names. Start the search from what makes the need exist (a request, a number beside a name, a heading element), and add a second search for the uses of the owner part. Give each hit a row or a reason. Check: a script runs each search again and compares the hits with the rows, and a person or an agent compares a random sample of the values with the source.

## Related lessons

- [[match-a-site-scan-by-the-decisive-argument-not-by-a-callee-list]]
- [[list-the-sites-before-a-document-claims-every-site]]
- [[grade-a-rule-row-by-the-written-value-not-by-its-note]]
