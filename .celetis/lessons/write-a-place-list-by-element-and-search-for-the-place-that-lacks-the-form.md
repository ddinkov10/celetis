---
{
  "schema": 1,
  "name": "write-a-place-list-by-element-and-search-for-the-place-that-lacks-the-form",
  "description": "A list of the places of each design rule held source lines from line ranges graded obeys, and its searches missed places: they started from the owner part or the form, named one spelling of a class, or left out the server files that send text to the page",
  "tags": [
    "ui",
    "process",
    "false-negative"
  ],
  "date": "2026-12-29",
  "status": "active",
  "source": "The verify session of #676 on Claude Code, V4 and the review of task verify-1, 2026-12-29\n\nThe implement session of #676 on Claude Code, reviews of Tasks 4, 5, and 6, 2026-12-29",
  "incidents": [
    {
      "id": "7498B35B-ACE7-453C-986D-3C9ED00EDF16",
      "date": "2026-12-29",
      "action": "The place list of #676 was written with searches that named one spelling of a property",
      "expected": "Each place that draws the need of a rule has a row or a reason, in each spelling that gives the property",
      "observed": "The Verify scenario V4 took a random sample of blocks and found places with no row in blocks 296, 492, 960, and 332, while the form check gave PASS. One missing place broke the rule of line 332: the epic group row had no line of a label",
      "source": {
        "kind": "tool-output",
        "excerpt": "Task brief verify-1: \"The checker check-list.ts compares the rows with the hits of the stated search. It cannot see a search that is too narrow.\" engine/board/tiles.ts:91 was in no row of the middle-dot rule",
        "reference": "https://github.com/ddinkov10/celetis/issues/676"
      },
      "inference": "Each search started from one utility class, not from all the forms that draw the property. Not certain: the context of the writer was not available.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "72ea8eb4",
      "lesson": {
        "name": "write-a-place-list-by-element-and-search-for-the-place-that-lacks-the-form",
        "revision": "daf0574f",
        "digest": "bc0b0094a677d23485fbd1289fff63c538fc9d9a91f84fd73b00c4d936d7b004"
      }
    },
    {
      "id": "1E7350EE-D99A-4EB9-BC46-D8933EE61DC4",
      "date": "2026-12-29",
      "action": "The blocks about words and SVG of the place list searched only the folder engine/board/page",
      "expected": "The search covers each file that sends text or SVG to the page, also a server file",
      "observed": "The task review found the product name in small letters in engine/board/presses.ts and the dot of the tab icon in engine/board/view.ts:266 with no row. The repair found a second text in engine/lib/terminal/terminal.ts. The form check gave PASS",
      "source": {
        "kind": "tool-output",
        "excerpt": "Red test 676-53 received \"Go failedno herdr agent of this repository has that id\" before b9114ef6",
        "reference": "https://github.com/ddinkov10/celetis/issues/676"
      },
      "inference": "The folder of the page was read as the whole source of the page text. Not certain.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "7cb176d4",
      "lesson": {
        "name": "write-a-place-list-by-element-and-search-for-the-place-that-lacks-the-form",
        "revision": "daf0574f",
        "digest": "bc0b0094a677d23485fbd1289fff63c538fc9d9a91f84fd73b00c4d936d7b004"
      }
    },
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
  "recurrences": 4,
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
    },
    {
      "id": "989aae63-a47f-47d4-99a6-d1e36fea0e52",
      "requestDigest": "d2f3ae1b761ed49b276e0295c937fbce34e8a203855b54a2f9b4813d087f1031",
      "date": "2026-12-29",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #676; claude child opus/high\n\nMerge (reviewer rules): the proposal states the same rule as the active lesson write-a-place-list-by-element-and-search-for-the-place-that-lacks-the-form (find each place of a rule by a search that does not miss places), for the same list of #676, and both incidents name that lesson as examined. They show a gap of its rule: it did not say that a search must cover each spelling of the property and each file that sends text to the page, and its form check cannot see a search that is too narrow. The survivor adds both parts and a check by an independent search, and it keeps every incident and the prior review. Commits f68d2fab and b9114ef6 of the lane hold the two repairs. The causes stay labeled as inference. The rule widens no permission, weakens no check or gate, and adds no network or credential act. No live or historical lesson holds the two incidents.",
      "related": [
        "search-each-spelling-and-each-source-of-page-text-for-a-place-list",
        "write-a-place-list-by-element-and-search-for-the-place-that-lacks-the-form"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text: the list is a scratch file of a lane that no gate reads, and no check in code can tell what makes a need exist, whether a stated search is too narrow or looks for the wrong thing, or whether a grade is right."
      }
    }
  ]
}
---
# Write a place list by element, and search for the place that lacks the form

## What happened

Three tasks of #676 wrote a list with one result for each place of each design rule. In Task 4, about half of the rows were source lines from line ranges, with the grade "obeys". In Tasks 5 and 6, some searches looked for the form or for the owner part, so a place that lacked the form had no row. The reviews found each case. The missing rows of the busy state hid a real break of the page: Go buttons that send a request showed no busy look. The retained evidence shows no break of the page behind the missing rows of Task 6.

In the Verify phase of the same change, scenario V4 compared a random sample of blocks with its own searches. It found places with no row in blocks 296, 332, 492, and 960, while the form check gave PASS. One of them broke its rule: the epic group row had no line of a label. The review of the repair found two more places with no row, in server files that send text or SVG to the page: the product name in small letters in `engine/board/presses.ts`, and the dot of the tab icon in `engine/board/view.ts`. The repair found a second such text in `engine/lib/terminal/terminal.ts`.

## Root cause

Inferred: a generated row carries a grade that nobody gave, and a search that starts from the form can find only the places that have it. The premise of the change was that such a list hides the broken place, and the list made the same fault again.

Inferred for the Verify phase, not certain, because the context of the writer was not available: each search named one spelling of the property, and the searches about words and SVG named only the folder of the page. A form check compares the rows with the stated search, so it cannot see a search that is too narrow.

## Fix

Proposed: a form check for the list. The scratch tool `check-list.ts` of #676 ran each search, compared the hits with the rows, and refused a row with no letter in its value. It found the rows from line ranges. It does not prove a grade, and it does not see a search that looks for the wrong thing. The list is a scratch file of one lane, so no gate of the repository reads it. Also proposed: before the blocks, make one wide list for each property family, over each spelling and each file that gives text or SVG to the page, and compare each block with it. The rule stays text.

## Detection signature

A row whose value is punctuation, a signature, or a prop. A search whose pattern is the name of the owner part, or the attribute that the rule asks for. A form check with PASS beside a search with one class name, or a search about words that names only the folder of the page.

## Rule

Applies when an agent writes or reviews a list that gives one result for each place of a rule. Action: write one row for each element that draws the need, with the value that the rule names. Start the search from what makes the need exist (a request, a number beside a name, a heading element), and add a second search for the uses of the owner part. Write each search over each spelling that gives the property (the utility class, a bracket value, a variant prefix, a rule in a CSS file) and over each file that sends text or SVG to the page, server files too. Give each hit a row or a reason. Check: a script runs each search again and compares the hits with the rows, and a person or an agent compares a random sample of the values with the source, and a random sample of the blocks with a new search that it writes from the rule, not from the stated search.

## Related lessons

- [[match-a-site-scan-by-the-decisive-argument-not-by-a-callee-list]]
- [[list-the-sites-before-a-document-claims-every-site]]
- [[grade-a-rule-row-by-the-written-value-not-by-its-note]]
