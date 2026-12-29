---
{
  "schema": 1,
  "name": "compare-two-acts-from-each-start-state-before-a-text-states-their-difference",
  "description": "A design document gave a reason for two names of one act, and the reason was wrong two times, because nobody compared the two acts from each start state",
  "tags": [
    "ui",
    "process",
    "refix"
  ],
  "date": "2026-12-29",
  "status": "active",
  "source": "The implement session of #665 on Claude Code: the reviews of Task 9",
  "incidents": [
    {
      "id": "6d9b51f6-db5c-4628-8d2a-034d88b5b899",
      "date": "2026-12-29",
      "action": "The finish review of #665 kept the name `Go to #<n>` beside `Show the details`, and DESIGN.md gave the reason \"because it also moves the Board to the card\".",
      "expected": "The reason names a difference that the code has.",
      "observed": "`Show the details` opens the area Board too, so both acts met the reason.",
      "source": {
        "kind": "tool-output",
        "excerpt": "openDetails sets area: \"board\" (page/board/state.ts:290-300); only Go to calls setTab(\"agents\") (page/palette/items.ts:151-156)",
        "reference": "Commits 78f5a61c (defect) and e5b336f1 (fix) of #665"
      },
      "inference": "Stated by the implementer: it read the call site and did not compare the two acts in the browser.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "78f5a61c"
    },
    {
      "id": "ba844f5e-e3d5-4bb5-8cd4-e8ddcf502026",
      "date": "2026-12-29",
      "action": "The repair and the ledger said that the running page shows no other difference between the two acts.",
      "expected": "The comparison covers each start state that changes the path through the code.",
      "observed": "From Home, with the tab Queue open on the Board, Escape ends on the Board after `Go to` and on Home after `Show the details`.",
      "source": {
        "kind": "tool-output",
        "excerpt": "Go to #904: \"homeShown\":false,\"boardShown\":true; Show the details: \"homeShown\":true,\"boardShown\":false",
        "reference": "Probe of the reviewer at e5b336f1 of #665"
      },
      "inference": "Uncertain: the comparison probably ran only with a Board tab that draws the card.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "e5b336f1"
    }
  ],
  "recurrences": 1,
  "reviews": [
    {
      "id": "251c423a-1a23-44f0-b27e-293f49ceb6b6",
      "requestDigest": "a0fe59d064e06fe06629043c1b1005997f99b5efdd002157e475332d3146713c",
      "date": "2026-12-29",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #665; claude child opus/high\n\nApprove: no reviewer rule rejects, merges, or replaces the proposal. The commits 78f5a61c and e5b336f1, page/board/state.ts, page/palette/items.ts, and the two corrections in the decision record of #665 agree with both incidents. The rule gives applicability, action, and check. The nearest active lesson, list-the-sites-before-a-document-claims-every-site, asks for the sites of a claim. This rule asks for a run of two acts from each start state, which that lesson does not name, so the two rules are compatible and stay apart.",
      "related": [
        "compare-two-acts-from-each-start-state-before-a-text-states-their-difference"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text: whether a sentence states a difference between two acts, and which start states change their path, needs judgment about the meaning and the code."
      }
    }
  ]
}
---
# Compare two acts from each start state before a text states their difference

## What happened

A document kept two names for one act and gave a reason. The first reason was true for both acts. The corrected text, with its record, said that no other difference existed. A probe from another start screen showed that the two acts end in different places.

## Root cause

Inferred: the reason came from the call site of one act, not from a comparison of both. The first comparison ran from one start state.

## Fix

The document now states the difference that the code has, and the decision record names the second difference. The choice of the start states needs judgment, so the rule stays text.

## Rule

Applies when a document, a ruling, or a decision states why two acts, controls, or commands with a similar effect keep different names or forms, or says that they are equal. Action: read the code of both acts, list each start state that changes a branch in one of them (the open screen, the open tab, the focus, the filter), and run both acts from each listed state, also the return path. State only a difference that this comparison shows. Check: the report holds one row for each start state with the result of both acts, and the stated reason is false for the act that it excludes.

## Related lessons

[[list-the-sites-before-a-document-claims-every-site]]
[[plan-condition-must-not-narrow-a-spec-rule]]
