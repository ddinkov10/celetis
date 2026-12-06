---
{
  "schema": 1,
  "name": "treat-a-missing-current-value-as-unknown-in-a-change-detector",
  "description": "A change detector of the board Inbox read a blocked card with no step as a step end, so a Needs you row resolved by a run stayed as a Done row",
  "tags": [
    "ui",
    "false-positive"
  ],
  "date": "2026-12-06",
  "status": "active",
  "source": "The verify session of #374 on Claude Code, Verify scenario V4, 2026-12-06",
  "incidents": [
    {
      "id": "0193c2b3-425c-4896-b445-60531b8fb24e",
      "date": "2026-12-06",
      "action": "The Inbox model (engine/board/page/inbox/inbox.ts, advance) computed a step end as view.step !== stored step for each card in a column, also when the card carried step null because it was blocked or starting.",
      "expected": "Spec of #374, Design, The rows: a Needs you or Failed row goes away with no handle when the stop is resolved (a step starts); only a real step end makes a Done row.",
      "observed": "V4 on the fixture board at ffbe628: step 2 step-started gave stage Unread row, listed true, unread true; the stored entry had done=true, ended={step: specify, next: null}. A real step end after the stop was also missed when no read showed a step between.",
      "source": {
        "kind": "tool-output",
        "excerpt": "Step 2 step-started: FAIL stage: got Unread row want No row; listed: got true want false; unread: got true want false | stored entry e=1 base=0 read=0 done=true",
        "reference": "https://github.com/ddinkov10/celetis/issues/374 (runtime verification report); fix commits f1d1277 and 9035c42"
      },
      "inference": "Inferred: the model treated null as a value of the step, not as no data. A blocked card and a starting card of a blocked issue have step null on the board, so the entry into Needs you set the done flag and overwrote the stored step. Uncertain: whether the Task 1 probe fed blocked cards with a step; the probe file is gone.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "ffbe62882b88db76e943a5a6441b5159801b36c0",
      "lesson": {
        "name": "derive-fixture-state-from-real-producers",
        "revision": "active",
        "digest": "6b5a3120b18883a52f50e20e8b0b0936d0dda4c502c1aec327a6f2539f133660"
      }
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "32c3f417-9d21-4b49-96a1-93530d3b0d9d",
      "requestDigest": "f829a4a075f74e85a2b57bae02aa2b116e6a1e26560e6ca201d885140d7ffdf3",
      "date": "2026-12-06",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #374; claude child opus/high\n\nEdit (reviewer rules: approve a proposal that no rule rejects, merges, replaces, or skips; edit it first when its text needs a correction). The proposal has observed tool-output evidence (Verify V4 of #374: \"Step 2 step-started: FAIL stage: got Unread row want No row\"), keeps the observed facts apart from the inferred cause, and its rule states applicability, action, and check. It widens no permission, weakens no check, and adds no network or credential act. No live or historical lesson holds its incident or states its rule: take-a-change-poll-baseline-before-the-first-full-read covers the start of a poll baseline, a-failed-process-read-is-not-an-exit covers a failed read of a process, and list-each-remover-before-a-state-read-proves-a-past-event covers a proof of a past event from file state. The correction removes the tag regression: the Inbox model engine/board/page/inbox/inbox.ts is new in this lane and is not on origin/main, so the failure was a defect of new code before its landing, not a regression of earlier behavior.",
      "related": [
        "treat-a-missing-current-value-as-unknown-in-a-change-detector"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text: which fields a state of a record can blank is a judgment about the domain, as the Fix section says."
      }
    }
  ]
}
---
# Treat a missing current value as unknown in a change detector

## What happened

In the verify step of #374 on 2026-12-06, Verify scenario V4 ("Resolved by a run") failed on the fixture board. The Inbox model compared the step of each card with the stored step and counted any difference as a step end. A blocked card in Needs you has `step: null`, and a starting card of a blocked issue has `step: null` too. The entry into Needs you therefore set the done flag, and when a run resolved the stop the row stayed as an unread Done row. The model also stored `null` as the seen step, so a real step end after the stop was missed. The fix (f1d1277, 9035c42) treats a held card with no step as stepless and keeps the stored step.

## Root cause

Observed: the board gives `step: null` for a blocked or starting card, and `advance` read null as a new step. Inferred: the detector had no notion of "no data" for a field that a state can blank. Uncertain: whether the Task 1 probe used real producer states for blocked cards; its file is gone, so the recurrence label is unknown.

## Fix

Proposed prevention: when a detector compares a stored value with a current value, a state that blanks the current value keeps the stored value and raises no change. A probe of the detector feeds the real blanked state of each producer. This stays text because which fields a state can blank is a judgment about the domain.

## Rule

Applies when code detects a change by comparing a stored field with the current field of a record, and some state of the record can give null or no value for that field. Action: list each producer state that blanks the field, treat a blank current value as unknown (no change, keep the stored value), and probe each such state through its real producer. Check: a probe moves the record through each blanking state and back, and the detector raises no change on the blank and one change at the next real value.

## Related lessons

[[derive-fixture-state-from-real-producers]]
[[drive-a-transition-projection-probe-through-the-real-machine-paths]]
