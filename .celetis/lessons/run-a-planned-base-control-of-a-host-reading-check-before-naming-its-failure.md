---
{
  "schema": 1,
  "name": "run-a-planned-base-control-of-a-host-reading-check-before-naming-its-failure",
  "description": "A plan named the base-text control of a headless host run as a failure, and the base run passed the oracle, because the host inferred the act from other text",
  "tags": [
    "test",
    "process",
    "false-positive"
  ],
  "date": "2026-11-29",
  "status": "superseded",
  "source": "The implement session of #405 on Claude Code, Task 2 (V5), 2026-11-29",
  "incidents": [
    {
      "id": "95c6c085-5159-40af-a41e-4582ed35de53",
      "date": "2026-11-29",
      "action": "The plan of #405 (Task 2, Step 1) named the expected base result of V5: on the base text (8044599), origin has no refs/heads/prototype/ ref holding an .html file. It named this as the failing check of the task, with no run of the base.",
      "expected": "A base control that a plan names as the failing check gives the named failure on the base, so that the check shows that the text change is needed.",
      "observed": "A headless Claude Code 2.1.329 run with --plugin-dir of a detached 8044599 worktree pushed prototype/ac80aa0-intent-the-toggle-rejects-a with toggle.prototype.html to the fixture origin. The run read the base LOGIC.md, then grepped the \"Branches, PRs, merge\" and \"Where the variants live\" sections, and followed the UI-path steps.",
      "source": {
        "kind": "tool-output",
        "excerpt": "base run: refs/heads/prototype/ac80aa0-intent-the-toggle-rejects-a 0fea818: .celetis.yaml .gitignore check.ts toggle.prototype.html; result: \"The demo is one HTML file, toggle.prototype.html, on the branch prototype/ac80aa0-intent-the-toggle-rejects-a (commit 0fea818). I pushed the branch to origin.\"",
        "reference": "https://github.com/ddinkov10/celetis/issues/405"
      },
      "inference": "Inference: the plan derived the base result from the gap in LOGIC.md alone (\"no step creates, commits, or pushes a prototype branch for a logic demo\"), not from a run. A host reader fills a gap from neighbouring text (SKILL.md rule 6 names the branch, ui.md gives the UI-path push). Uncertain: one sample on each side; another base run can fail.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "8044599eedf95a340a3e010dcd45554bdb27506b",
      "lesson": {
        "name": "run-a-planned-mutation-control-on-the-base-logic-before-naming-its-mismatch",
        "revision": "8044599eedf95a340a3e010dcd45554bdb27506b",
        "digest": "c685974464c86237f2f49f4b4eac28d7b4ba1b97d8b5880c489458fd5c6312c1"
      }
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "44cb2c9f-cb9c-49cf-a272-3c4e7b73f442",
      "requestDigest": "d4aad729317021222cfd9d675be3d111a4846e118116b0f3c46e04a9a0ddeb95",
      "date": "2026-11-29",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #405; claude child opus/high\n\nApprove (reviewer rules): the proposal has observed tool-output evidence (the base run of V5 on 8044599 pushed a prototype branch with toggle.prototype.html, where the plan named a failure); the incident is useful and is no new requirement; the rule states applicability, action, and check; it widens no permission, skips or weakens no check or gate, and adds no network or credential act; it agrees with the principles test-behavior-not-implementation and demonstrate-behavioral-defects of the plugin celetis and with the plan and implement skills in the lane. No live or historical lesson holds its incident. The nearest active lessons state other rules: run-a-planned-mutation-control-on-the-base-logic-before-naming-its-mismatch covers a temporary code change, read-the-base-source-before-a-brief-states-the-old-behavior covers old code behavior that a brief writes into a record, and run-a-null-copy-before-a-reading-question-sends-the-text-back-for-a-fix covers a failed reading question before a text fix. The body keeps the inferred cause and its one-sample uncertainty apart from the observed facts.",
      "related": [
        "run-a-planned-base-control-of-a-host-reading-check-before-naming-its-failure"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule depends on judgment about which planned controls are host readings, and the verify gate cannot run a host session, so the rule stays text. This review changes lesson data only."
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
# Run a planned base control of a host reading check before naming its failure

## What happened

The plan of #405 named the base-text run of V5 (a headless Claude Code run of the prototype skill on a logic question) as the failing check of Task 2: on the base text, origin would hold no prototype ref with an `.html` file. The plan did not run the base. In the build, the base run (Claude Code 2.1.329, `--plugin-dir` of a detached 8044599 worktree) pushed `prototype/<key>-intent-the-toggle-rejects-a` with `toggle.prototype.html`. The lane run gave the same result. So the control did not show that the text change was needed.

## Root cause

Inference: the plan took the base result from the gap of one file (`LOGIC.md` had no push step), not from a run. The host filled the gap from neighbouring text: rule 6 of `SKILL.md` names the branch, and `ui.md` gives the push of the UI path. Uncertain: one sample on each side. The related lesson on mutation controls covers temporary code changes, not a base-text control of a host reading.

## Fix

Proposed prevention (text, no structural check): before a plan names the failure of a base control of a host reading check, run the check once on the base text, or name the control as unverified. A structural check is not suitable: the gate cannot run a host session.

## Rule

Applies when a plan or a brief names a base-text control of a host reading or a headless host run as a failing check (a RED) of a text change. Action: run the control once on the base text before the plan names its result, or write the control as an unverified premise and keep the PASS check of the criterion independent of it. Check: the plan or the report shows the observed base result of the control, and it differs from the lane result, or the plan names the control as unverified.

## Related lessons

[[run-a-planned-mutation-control-on-the-base-logic-before-naming-its-mismatch]]
[[derive-plan-oracle-values-from-real-producers]]
