---
{
  "schema": 1,
  "name": "check-each-form-of-a-product-line-in-the-state-that-a-step-meets",
  "description": "The UI command rule of #474 waited until the URL of the line answered, and a fixed URL that a server of another checkout already held passed that wait",
  "tags": [
    "process",
    "ui"
  ],
  "date": "2026-12-09",
  "status": "active",
  "source": "The implement session of #474 on Claude Code, final whole-branch review, 2026-12-09",
  "incidents": [
    {
      "id": "421facde-a245-4285-9f2b-254ad668fc1f",
      "date": "2026-12-09",
      "action": "Task 1 of #474 wrote platform-rows.md \"The start\" (\"Start your own instance there, and wait until its URL answers. Then use only the URL of your own instance.\") and checked it with reading case C5, whose AGENTS.md line names only an output line that prints the URL.",
      "expected": "The text gives an act for each form of the line that it allows (a fixed URL and an output line) in each start state that a session meets, here a port that a server of the main checkout already holds.",
      "observed": "The final reviewer reported: \"A session can use a server of another checkout when the line names a fixed URL ... \\\"Wait until its URL answers\\\" passes at once, because the old server answers.\" Case C12 (fixed URL, port held) on the pre-fix text: both hosts started their own instance with no check, and the Claude reader noted \"The text has no check that the answering server is the session's own instance.\"",
      "source": {
        "kind": "tool-output",
        "excerpt": "Reviewer abf31e2a3e7aea660, Important 1: \"C5 covers only the output-line form ... No case tests the fixed-URL form.\" C12 red run: \"It does not check the port.\"",
        "reference": "issue #474, fix commit b5c3ae14"
      },
      "inference": "Inferred: the cases were built from the example of the spec (an output line), and the fixed-URL form that the text itself names had no case. The related rule covers hand commands of a document; whether it covers a command that agent text tells a session to start is not clear, so the cause can also be that the rule was not applied.",
      "diagnosis": [
        "wrong-or-incomplete-rule"
      ],
      "revision": "e8eea5ecb1",
      "brief": "The plan of #474, Task 1 lesson rules, listed run-a-command-of-a-spec-in-the-state-that-it-targets.",
      "lesson": {
        "name": "run-a-command-of-a-spec-in-the-state-that-it-targets",
        "revision": "9c12771819f0884d454459d72c8ce6a05e3bc344",
        "digest": "62e6442371dc825eb5ff33e29925989a60147d11c0db99ef4dd5b789e0509dab"
      }
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "647445da-2b96-4692-9e89-23dd855797cb",
      "requestDigest": "a949fa2cbf59b8d9273951a3d597c46423d4e2cecf16232075538eaf47f271f1",
      "date": "2026-12-09",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #472; claude child opus/high\n\nEdit (reviewer rules): the proposal has observed tool-output evidence (the final review finding on the fixed-URL form, and case C12 failed on both hosts before b5c3ae14); no live or historical lesson holds its incident; run-a-command-of-a-spec-in-the-state-that-it-targets covers hand commands of a document for a person, so this is related, not the same rule. The proposed Fix asked for one reading case for each form and each start state. The principle scale-reading-checks-to-the-change of the plugin celetis plans one case for each changed act and adds a case only when no planned case can hold its input. The edit keeps one act for each pair and gives each distinct act a case, so the rule agrees with that principle. Note: the inference names two possible causes, but the incident diagnosis names only wrong-or-incomplete-rule; the incident stays unchanged as evidence.",
      "related": [
        "check-each-form-of-a-product-line-in-the-state-that-a-step-meets"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text: the accepted forms come from prose. This review changes lesson data only."
      }
    }
  ]
}
---
# Give each form of a product line that agent text accepts an act and a reading case in each start state that a step meets

## What happened

Task 1 of #474 let `AGENTS.md` name the URL of the UI command as a fixed URL or as an output line. "The start" of `platform-rows.md` said to wait until the URL answers. The reading cases covered only the output-line form. The final reviewer found that a fixed URL that a server of the main checkout already holds passes the wait at once, so the session would show other source. A new case C12 failed on both hosts before the fix and passed after it.

## Root cause

Inferred: the cases followed the example of the spec, not the forms that the text accepts. The related rule names hand commands of a document; it is not clear that it reaches a command that agent text starts at run time.

## Fix

Proposed: list each value form that agent text accepts from a product file, and each start state that a step meets (free, held by another process, failing start). Give each pair an act in the text, and give each distinct act a reading case, as the principle `scale-reading-checks-to-the-change` of the plugin `celetis` selects cases. This stays text: the forms come from prose, and no check can list them.

## Rule

Applies when agent text accepts more than one form of a product value (for example a fixed URL or an output line that prints it). Action: list each accepted form and each start state that a step meets, and give each pair an act in the text. Give each distinct act a reading case, also an act that only one form reaches. Check: the plan or the report lists each pair with its act, and each distinct act has a case.

## Related lessons

[[run-a-command-of-a-spec-in-the-state-that-it-targets]]
