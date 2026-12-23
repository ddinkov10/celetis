---
{
  "schema": 1,
  "name": "scan-the-changed-ui-state-not-a-fresh-load",
  "description": "A Verify detect scan by URL loaded the board with the changed panel closed, so its exit 0 said nothing about the change (#326); a design review reported 26 scans for 28 state and size pairs with no table, and its fixture showed two different states the same (#544)",
  "tags": [
    "ui",
    "e2e",
    "false-negative",
    "recurring"
  ],
  "date": "2026-12-23",
  "status": "active",
  "source": "The implement session of #544 on Claude Code, Task 10 and its review, 2026-12-23\n\nThe implement session of #326 on Claude Code, Verify phase V4, 2026-11-15",
  "incidents": [
    {
      "id": "5538bb00-f3a6-455f-aebc-6177b4d21bfb",
      "date": "2026-12-23",
      "action": "The design review of Task 10 of #544 reported 26 state and viewport pairs for 14 listed states at two sizes, with no result for each state. Its fixture sent no agent order and always sent an update offer.",
      "expected": "The report holds an element count or a capture for each of the 28 pairs, and the fixture renders each listed state.",
      "observed": "The task review found that the report did not name the 2 missing pairs (home-tabs, a URL scan only), that the capture of control-rest showed the same state as control-update-available, and that no capture showed the agent rows.",
      "source": {
        "kind": "tool-output",
        "excerpt": "Review: \"Changed states lists 14 states, which gives 28 pairs at two sizes. The report does not name the 2 pairs that have no scan. It records no element count or result for each state.\" \"The same fixture always sends an update offer. control-rest and control-update-available therefore show the same state.\"",
        "reference": "https://github.com/ddinkov10/celetis/issues/544 (commit d640ff48)"
      },
      "inference": "Inferred by the child: it did not compare the captures of states that must differ, and it wrote a total in place of one row for each pair.",
      "diagnosis": [
        "not-followed"
      ],
      "revision": "d640ff48",
      "brief": "Plan of #544, Task 10, lesson rules: \".celetis/lessons/scan-the-changed-ui-state-not-a-fresh-load.md Scan the changed UI state, not a fresh load of the page\".",
      "lesson": {
        "name": "scan-the-changed-ui-state-not-a-fresh-load",
        "revision": "main",
        "digest": "9420216eb8b435bfa69ddf36a0ab97ca5c65375f82bcbfdf711bd851b09ccda2"
      }
    },
    {
      "id": "6f962ed0-0338-45ae-9ddb-c105e1f6a4ee",
      "date": "2026-11-15",
      "action": "The plan's V4 named `impeccable detect --json --viewport <W>x<H> <url>` \"on the board of the lane daemon with the panel open\", and the Verify run accepted the URL scan's exit 0 as V4 PASS.",
      "expected": "A scan that judges a changed UI state scans the page in that state (here the coordinator panel open, in turn-ended and dialog), for example through `detect --cdp` on a browser that shows the state.",
      "observed": "The board keeps no open state of the coordinator panel, so the URL scan loaded the board with the panel closed (exit 0, []). A `detect --cdp 9333` scan of a Chromium that showed the open panel gave exit 2 in the dialog state at both sizes: tiny-text \"11.5px body text\" on `p.co-ask-head > span.co-sum`; it took the fix task verify-1.",
      "source": {
        "kind": "tool-output",
        "excerpt": "desktop 1440x900, state dialog, panel open, li = 28: exit 2. JSON: tiny-text (warning): \"11.5px body text\" on `p.co-ask-head > span.co-sum`. phone 375x812, state dialog: exit 2, the same finding. URL form (panel closed): exit 0.",
        "reference": "https://github.com/ddinkov10/celetis/issues/326 (Runtime verification for #326, V4 rounds 2 to 4)"
      },
      "inference": "Tool output plus inference: a URL scan loads its own fresh page, so it reaches only the default state; the plan's oracle assumed that the scan sees the state the tester prepared. Uncertain: whether the earlier design review of Task 8 scanned the open panel by URL.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "5b770ecdd289285ebd98e66a02ab19503d3a7be0"
    }
  ],
  "recurrences": 1,
  "reviews": [
    {
      "id": "7bd20161-1df2-4a4c-b623-8b4fb40fb002",
      "requestDigest": "75b818e8488683bb2558f79a747f87981ea29b48b8abbb5e316973569077ec59",
      "date": "2026-11-15",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #326; claude child opus/high\n\nEdit (reviewer rule: approve, edit first when the text needs a correction). The evidence is observed tool output: a URL scan with the panel closed gave exit 0, and a --cdp scan of the open panel gave exit 2 with a tiny-text finding that took a fix task. No active or historical lesson holds this incident or this rule; check-visible-surfaces-before-composing-browser-probes covers the surfaces of a probe, not the page that a scanner reaches. The rule states applicability, action, and check, and adds no permission, network act, or credential act. The edit keeps each scan that the project procedure names (\"The detect scenario\" of the design procedure of the plugin runs detect by URL), so that the lesson adds the scan of the changed state and replaces no part of that procedure.",
      "related": [
        "scan-the-changed-ui-state-not-a-fresh-load"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "Structural follow-up, not authorized here: \"The detect scenario\" of the design procedure of the plugin could name `detect --cdp <port>` for a changed state that no URL reaches."
      }
    },
    {
      "id": "b8913dc9-2cf3-4b3e-b305-ef48a77e7d38",
      "requestDigest": "36d1d973a299035efa02d76b53e5c6e3b9548c23ee46db995c5500b21ac69f9e",
      "date": "2026-12-24",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #550; claude child opus/high\n\nMerge (reviewer rule: merge a proposal into an active lesson that states the same rule, and keep every incident). The proposal has observed tool-output evidence: a task review of #544 found a total of 26 scans for 28 state and size pairs, and two listed states that the fixture showed the same. It has the name of the active lesson, and its incident names that lesson as the examined one. Both rules ask for evidence that each scan shows the named state; the proposal adds the case of a list of states. This review read the commit d640ff48, but not the report or the captures of the task, so the retained excerpt is the evidence for them. No live or historical lesson holds the incident. The survivor keeps its name, its rule for one state, and its prior review, and its rule now also asks for one row for each state and size and a comparison of the captures of states that must differ. It agrees with \"The changed states\" and \"The in-page scan of a state\" of design/review.md, which ask for the evidence of each state at each size. open-each-capture-before-a-claim-about-its-screen stays apart, because it covers what one capture shows, and it is now a related lesson. The cause stays an inference. The decision widens no permission, weakens no check, and adds no network or credential act.",
      "related": [
        "scan-the-changed-ui-state-not-a-fresh-load"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "\"The changed states\" of the design review procedure of the plugin could ask the task report for one table with a row for each listed state and size, with the evidence and the result. This structural work needs separate authorization; this review changes lesson data only.",
        "owner": "the maintainer of the plugin celetis"
      }
    }
  ]
}
---
# Scan the changed UI state, not a fresh load of the page

## What happened

The plan of #326 named a V4 `detect` scan by URL "with the panel open". The board keeps no open state of the coordinator panel, so the URL scan loaded the board with the panel closed and gave exit 0. A `detect --cdp` scan of a Chromium that showed the open panel gave exit 2 in the dialog state at both sizes (tiny-text on the summary of the dialog card), which took a fix task.

In the build of #544, the design review of Task 10 had a list of 14 changed states at two sizes. The report gave a total of 26 scanned pairs and no result for each state. The fixture sent no agent order and always sent an update offer, so two listed states looked the same and the agent rows never showed. The task review found both gaps. The fix round scanned all 28 pairs and found no product defect.

## Root cause

Inference: `detect <url>` loads its own fresh page; a state that a person reaches by acts (an open panel, a dialog) is not in that page. The plan's oracle assumed the prepared state. Uncertain whether other URL scans of earlier changes missed states the same way.

For #544, inferred by the child: it wrote a total in place of one row for each pair, and it did not compare the captures of states that must differ. The task carried this lesson.

## Fix

Proposed prevention (text): a plan or a Verify run that scans a changed UI state names how the scan reaches it: a URL that opens it, or `detect --cdp <port>` on a browser that shows it, with the element count or a screenshot of the state taken before the scan. A structural follow-up needs separate authorization: the design procedure's detect scenario could name `--cdp` for a state that no URL reaches.

Proposed after #544, not enforced: the report of the design review has one table with a row for each state and size. The rule stays text, because the check that a capture shows the named state needs a reading.

## Detection signature

A scan by URL passes while the changed element is not in the default state of the page. A report gives a total of scans with no row for each state and size, or two states that must differ have an equal capture.

## Rule

Applies when a check runs a page scanner (for example `impeccable detect`) to judge a UI state that a fresh load of the URL does not show, and when a task scans or captures a list of UI states. Action: keep each scan that the project procedure names, and also scan the page in that state: bring a browser to that state and scan the shown page (for example `detect --cdp <port>`), or use a URL that opens the state; record the state evidence (a screenshot or an element count) before each scan. For a list of states, write one row for each state and size with that evidence and the result, or with the cause of a missing result, and compare the captures of the states that must differ before the report. Check: the evidence of each scan shows the changed element present in the scanned page; a URL scan whose page lacks the changed element is no evidence for that state. For a list of states, the number of rows equals the states times the sizes, and no two states that must differ have an equal capture.

## Related lessons

[[check-visible-surfaces-before-composing-browser-probes]]
[[derive-fixture-state-from-real-producers]]
[[open-each-capture-before-a-claim-about-its-screen]]
