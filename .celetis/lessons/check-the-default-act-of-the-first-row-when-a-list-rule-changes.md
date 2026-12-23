---
{
  "schema": 1,
  "name": "check-the-default-act-of-the-first-row-when-a-list-rule-changes",
  "description": "A new row rule of the search put a Run row first for a partial number, so Enter started a run that the old page did not start",
  "tags": [
    "ui",
    "regression"
  ],
  "date": "2026-12-24",
  "status": "active",
  "source": "The implement session of #544 on Claude Code, the final review of the branch, 2026-12-23",
  "incidents": [
    {
      "id": "d1492631-5cd0-4818-9462-da656e376f98",
      "date": "2026-12-23",
      "action": "The spec and Task 1 of #544 gave each issue whose number starts with the query one row with its main action, and dropped its Go to row.",
      "expected": "Enter on a partial issue number goes to the card and starts no act, as on the merge base and as engine/board/README.md said.",
      "observed": "With one ready card #120 and no card #12, the query #12 and Enter sent POST /api/run. The merge base sent nothing.",
      "source": {
        "kind": "tool-output",
        "excerpt": "Probe in Chromium. Branch: rows [\"#120 Fixture card 120 Run implement *\"], sent [\"POST /api/run\"]. Merge base: first row \"Go to #120 Enter to go *\", sent [].",
        "reference": "https://github.com/ddinkov10/celetis/issues/544 (commit affcbf29)"
      },
      "inference": "Inferred: the spec named the act of Enter for an exact number only, and no unit case or task review asked which row is highlighted first for a partial number.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "affcbf29"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "1e3ace48-ecb0-4240-9d4a-236dd224da60",
      "requestDigest": "108459553f18c979d35f36a44deaf2a3c1c7396c8b06e18d39eeb37db66dea1a",
      "date": "2026-12-24",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #550; claude child opus/high\n\nEdit (reviewer rule: approve, edit first when the text needs a correction). The evidence is observed tool output: on the branch of #544 the query #12 and Enter sent POST /api/run, and the merge base sent nothing. This review read the correction d10079d4 with its unit cases, and the comment of #544 that records the answer of the maintainer. No live or historical lesson holds the incident or states this rule. The edit makes two corrections. It replaces the tag spec, which is not in the tag vocabulary, with regression. It also limits the question to the maintainer to a class where the default key newly starts work or changes data with no recorded decision, because the proposed text asked for each such act, also an unchanged one, and stop/decide.md asks only for a different result for a real user. The incident and the inferred cause stay unchanged. The rule widens no permission, weakens no check, and adds no network or credential act.",
      "related": [
        "check-the-default-act-of-the-first-row-when-a-list-rule-changes"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The search has unit cases for the partial number since d10079d4. The rule stays text, because the classes of a query and the safe act need a reading."
      }
    }
  ]
}
---
# Check the default act of the first row when a list rule changes

## What happened

In #544, a new rule of the board search gave each issue one row with its main action. For a partial number, the rule dropped the `Go to` row. The first row was then `Run`, and Enter started an agent on an issue whose number the person did not finish. The unit cases held the wrong rows as the expected rows. The final review found it, and the maintainer chose the `Go to` row.

## Root cause

Inferred: the spec named the act of Enter for an exact number only. No check asked which act Enter has for each other class of query.

## Fix

The search shows the `Go to` row for a partial number, with unit cases of the rows. The rule stays text, because the classes of a query and the safe act need a reading.

## Rule

Applies when a spec, a plan, or a task changes which rows a list or a search shows, or their order, and a key acts on the first or highlighted row. Action: list each class of query (empty, word, exact, partial, no match), write the act of the default key for each one, and compare it with the act of the old page, read from its source or a run. When the key starts work or changes data in a class where the old page did not, and no recorded decision names that class and act, ask the maintainer, because a real user gets a different result. Check: a probe or a unit case for each class names the first row and its act, and no class starts an act that the old page did not start, except a recorded decision.
