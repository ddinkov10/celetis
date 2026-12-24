---
{
  "schema": 1,
  "name": "match-a-control-name-that-gains-a-count-in-its-loaded-state",
  "description": "An exact tab name matched only before the board read, so a browser suite passed in the task and failed in the final review",
  "tags": [
    "test",
    "e2e",
    "ui",
    "false-negative"
  ],
  "date": "2026-12-24",
  "status": "active",
  "source": "The implement session of #545 on Claude Code, Task 8 and the final review, 2026-12-24",
  "incidents": [
    {
      "id": "02dd48ea-8ee9-48c9-a06f-fe461fd4aa48",
      "date": "2026-12-24",
      "action": "The child of Task 8 of #545 found the Queue tab with getByRole('tab', { name: 'Queue', exact: true }) in tests/browser/queue.test.ts, and reported 12 of 12 passed. The task review did not run the suite.",
      "expected": "The locator finds the tab in each state of the page, also after the board read adds the count to its name.",
      "observed": "With entries in the queue, the name is \"Queue 3\". The final reviewer saw 6 tests fail, and the coordinator saw 2 of 2 fail, each after 60 seconds.",
      "source": {
        "kind": "tool-output",
        "excerpt": "queue.test.ts:184: \"waiting for getByRole('tab', { name: 'Queue', exact: true })\"; the page shows: tab \"Queue 3\". Scratch copy with /^Queue/: 10 passed.",
        "reference": "https://github.com/ddinkov10/celetis/issues/545 (commit 1ebb1e2b)"
      },
      "inference": "Inferred, not proven: the click came before the polled read in the runs of the task, so the exact name matched. Alternative: a different load of the machine changed the order.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "1ebb1e2b"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "bbbd4251-9640-427a-adf5-9ae86780e5ce",
      "requestDigest": "df3047db38d95aa9d81161420d590340863e590f05c5e1437ab921629fd446db",
      "date": "2026-12-24",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #545; claude child opus/high\n\nApprove (reviewer rule: approve a proposal that no other rule rejects, merges, replaces, or skips). The evidence is observed tool output: the exact name Queue did not match the tab \"Queue 3\". This review read the locator at 1ebb1e2b and its correction /^Queue( \\d+)?$/ in 2903f4ef; it did not run the suite again. The rule states applicability, action, and check, and the body labels the cause as an inference with its alternative. No live or historical lesson holds the incident or states this rule: assert-the-visible-text-not-only-the-accessible-name covers a name that hides missing text, and check-visible-surfaces-before-composing-browser-probes covers which surfaces show. The rule agrees with the principle test-behavior-not-implementation: the pattern accepts both true forms of the name and no other control, so it weakens no check. It widens no permission and adds no network or credential act.",
      "related": [
        "match-a-control-name-that-gains-a-count-in-its-loaded-state"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The locator of tests/browser/queue.test.ts accepts the name with and without a count since 2903f4ef. The rule stays text, because no static check knows which accessible names gain a count or a state."
      }
    }
  ]
}
---
# Match a control name in the state that adds a count to it

## What happened

Task 8 of #545 wrote browser tests that open the Queue tab by its exact name `Queue`. The suite passed in the task. In the final review, each test with queue entries failed, because the name of the tab was `Queue 3`. The pattern `/^Queue/` passed.

## Root cause

Inference: the page shows the tab with no count until the first board read, and the click of the earlier runs came before that read. Alternative: a different machine load changed the order. The evidence does not separate them.

## Fix

Proposed, not enforced: read the accessible name of a control in its loaded state before the locator is written, and let the pattern accept the count. The rule stays text, because no static check knows which names gain a count.

## Rule

Applies when a browser test finds a control by its accessible name, and the page adds a count or a state to that name after a read. Action: read the name in the page before and after the read, and write a pattern that accepts both forms and no other control. Check: the test passes when the board read is complete before the action, and also when the read is late.

## Related lessons

[[assert-the-visible-text-not-only-the-accessible-name]]
[[check-visible-surfaces-before-composing-browser-probes]]
