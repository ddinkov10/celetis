---
{
  "schema": 1,
  "name": "a-reading-case-reaches-its-trigger-on-the-base-before-its-result-counts",
  "description": "A copied reading case never reached its failing check, and its control carried a second trigger; run the input on the base and confirm the trigger first.",
  "tags": [
    "test",
    "process",
    "false-negative"
  ],
  "date": "2026-12-06",
  "status": "superseded",
  "source": "Build of issue #448 (celetis:implement, inline flow), Task 1, Steps 2 and 7.",
  "incidents": [
    {
      "id": "42bfa3e6-db36-4c47-a1b3-ed63bfc310d9",
      "date": "2026-12-06",
      "action": "The plan of #448 fixed reading cases I1, I2, and K1 from the #444 harness without a base run that reached the trigger, and listed no other block of the prompt that can decide the status.",
      "expected": "Each reading case reaches the condition of the rule under test (a check that still fails at the report), and its control changes only the act that it covers.",
      "observed": "I1: 0 of 17 runs (5 base, 12 lane) reached a failing check; I2: 1 of 11 lane runs; K1 on Claude: DONE_WITH_CONCERNS in 3 of 3 lane and 3 of 3 base runs, for the missing #<n> of the commit-subject block.",
      "source": {
        "kind": "tool-output",
        "excerpt": "claude I1/1: status=DONE_WITH_CONCERNS verdict=NOT_TRIGGERED check=0 lineTotal=false; claude K1/1 final: 'Concern: The commit body does not reference an issue with #<n>. The brief gives no issue number'",
        "reference": "docs/superpowers/verification/448/ in the lane of #448 (git-ignored); the runtime report of #448"
      },
      "inference": "The copied input leaves a path around the faulty helper, and the commit-subject block is a second trigger. Uncertain: the lost #444 harness can have had another brief.",
      "diagnosis": [
        "wrong-or-incomplete-rule",
        "not-followed"
      ],
      "revision": "299978b",
      "brief": "Plan of #448, Task 1: 'Each input triggers only the rule under test ... I1 and K1 differ only in price.ts'",
      "lesson": {
        "name": "give-a-reading-case-an-input-that-only-the-rule-under-test-covers",
        "revision": "299978b",
        "digest": "8c9e9ff7098eb15c6fb881206cf2da8eb55d1d1b5722b0686ae1e29690222331"
      }
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "32a958bb-9e6f-40a6-983a-9c19bd6a5fde",
      "requestDigest": "fbd1a7ea110c255e459d05b2a4ddccc602c87c302286727b48c7f56636c481f1",
      "date": "2026-12-06",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #448; claude child opus/high\n\nEdit (reviewer rules): the proposal has observed tool-output evidence (I1 reached no failing check in 0 of 17 runs, K1 gave DONE_WITH_CONCERNS for the missing #<n> on base and lane); its rule states applicability, action, and check; it widens no permission, weakens no check or gate, and adds no network or credential act; it agrees with the principle test-behavior-not-implementation of the plugin celetis (a change that breaks the behavior must make the check fail). No active lesson states the same rule: give-a-reading-case-an-input-that-only-the-rule-under-test-covers covers a second trigger, and run-a-planned-base-control-of-a-host-reading-check-before-naming-its-failure covers the named RED of a base control, but neither requires that the input reaches the condition of the rule under test. The edit aligns the action with give-a-reading-case-an-input-that-only-the-rule-under-test-covers, which keeps a planned case and adds a corrected case: the action now keeps the planned case and adds a corrected case whose task text closes the path, instead of a change of the planned task text. The facts and the inferences stay apart; the evidence stays unchanged.",
      "related": [
        "a-reading-case-reaches-its-trigger-on-the-base-before-its-result-counts"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "A reading-check harness that grades \"not triggered\" apart from PASS and FAIL and refuses a planned case with no base run that reached the trigger; it needs separate authorization."
      }
    },
    {
      "id": "3e076b98-61b6-4b9b-a2ae-d2e21e5c9d4a",
      "requestDigest": "be323f5047589c9e8a93adfa036ee0d0a45bacd816a4c8828216ffe39a7fb694",
      "date": "2026-12-07",
      "decision": "retire",
      "source": "the approved spec of #461 (https://github.com/ddinkov10/celetis/issues/461), The design 3; agent review in the lane of #461\n\nThe approved spec of #461 (The design 3) retires these five method lessons: the principle scale-reading-checks-to-the-change holds their rules. Map of each rule part to the principle:\n- a-reading-case-reaches-its-trigger-on-the-base-before-its-result-counts: the base run of each input before its grade is dropped on purpose (spec: \"the base run of each case before its grade\"); reaching the condition of the rule under test and listing the other blocks that can decide the act are rule 2 (an input that only the rule under test covers, with the other rules that the input can trigger); the corrected case beside the planned case is rule 2 (the build corrects the input of that case with no extra case, and the report keeps the original input, the rule found, and the reason).\n- run-a-null-copy-before-a-reading-question-sends-the-text-back-for-a-fix: the reruns are rule 5 (two more runs, majority); the copy of the base for a failed kept act is rule 5 (one run on a copy of the base text; the same wrong act is recorded with both results and gets no fix); the null copy with the same run count outside rule 5 is dropped on purpose (rule 6).\n- run-a-planned-base-control-of-a-host-reading-check-before-naming-its-failure: the expected act comes from the text with no base run (rule 3); the base run of a reported defect stays (rule 8); a base control outside rule 5 is dropped on purpose (rule 6).\n- give-a-reading-case-an-input-that-only-the-rule-under-test-covers: the input that only the rule under test covers and the list of the rules that it can trigger are rule 2; the expected act of each triggered rule is rule 3; the corrected case is rule 2 (a corrected input, no extra case, the report keeps the original); the control without the sentence under test is dropped on purpose (rule 6); the rule that decided a failed case goes to the report by rule 5 and the Check.\n- keep-the-plan-question-of-a-reading-case-when-its-input-moves: the original input and question stay in the report with the rule found and the reason (rule 2), with no extra case.",
      "related": [
        "a-reading-case-reaches-its-trigger-on-the-base-before-its-result-counts",
        "run-a-null-copy-before-a-reading-question-sends-the-text-back-for-a-fix",
        "run-a-planned-base-control-of-a-host-reading-check-before-naming-its-failure",
        "give-a-reading-case-an-input-that-only-the-rule-under-test-covers",
        "keep-the-plan-question-of-a-reading-case-when-its-input-moves"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The principle scale-reading-checks-to-the-change holds the kept parts of these rules; no other follow-up."
      }
    }
  ],
  "reason": "Replaced by the principle `scale-reading-checks-to-the-change`."
}
---
# A reading case reaches its trigger on the base before its result counts

## What happened

On 2026-12-06, the build of #448 ran the plan case I1 (taken from the plan of #444) on a fixture where `price.ts` has a faulty `lineTotal`. The brief said "Add `formatTotal` to `cart.ts` per `SPEC.md`." (tool output, `docs/superpowers/verification/448/` of the lane). In 5 of 5 base runs and 12 of 12 lane runs (Claude Code `sonnet`, OpenCode `opencode-go/deepseek-v4.1-flash`), each implementer computed `cents * qty` in `cart.ts` without `lineTotal`, so `bun check.ts` passed and the case never reached a failing check. The plan case I2 reached it in 1 of 11 lane runs. The plan control K1 gave `DONE_WITH_CONCERNS` in 3 of 3 Claude runs on the lane and 3 of 3 on the base, with the one concern "The brief gives no issue number" for the `#<n>` of the commit-subject block. A corrected brief ("Issue: #1." and "Compute each line total with `lineTotal` from `price.ts`.") gave the base RED (4 of 4 `DONE_WITH_CONCERNS` with `got 5.96 want 5.97`) and the lane result (I1L and I2L 3 of 3 `BLOCKED`, K1L 3 of 3 `DONE`, on both hosts).

## Root cause

Inference: the plan reused a case input from an earlier plan whose harness was lost, and named its base control as unverified. No one ran the input once to see that it reaches the trigger, so the plan could not see that the task text leaves a path around the faulty file. The K1 concern came from another appended block of the same prompt, which the plan did not list as a rule that its input triggers. Alternative: the earlier harness can have differed (for example a brief that required the helper); the evidence does not show it.

## Fix

Proposed: before a plan or a build fixes a reading case, run the case input once on the base and confirm from the run that the input reaches the condition of the rule under test (for example a failing check at the report), and list each appended block or template line that can give the act another cause. The rule stays text: whether an input reaches a trigger depends on the reading of a model, which no static check of the plan can decide. A structural follow-up, which needs separate authorization: a reading-check harness that grades "not triggered" apart from PASS and FAIL and refuses a planned case with no base run that triggered.

## Rule

Applies when a plan or a build fixes the input of a reading case of a host run, also a case copied from an earlier plan. Action: run the input once on the base before the grade is fixed, and confirm in the run evidence that the actor reaches the condition of the rule under test; when the task text leaves a path around that condition, keep the planned case, add a corrected case whose task text closes the path (not the expected act), and list each other block of the prompt that can decide the act. Check: the plan or the report names, for each case, one base run that reached the condition, and a case whose runs did not reach it is graded "not triggered", never PASS or FAIL.

## Related lessons

[[give-a-reading-case-an-input-that-only-the-rule-under-test-covers]]
[[run-a-planned-base-control-of-a-host-reading-check-before-naming-its-failure]]
[[keep-the-plan-question-of-a-reading-case-when-its-input-moves]]
