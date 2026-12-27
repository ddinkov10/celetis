---
{
  "schema": 1,
  "name": "write-the-web-guidance-line-before-a-ui-task-reports-done",
  "description": "A UI task reported DONE with no web guidance consult and no Web guidance line, although its Read first list named the module",
  "tags": [
    "ui",
    "process"
  ],
  "date": "2026-12-27",
  "status": "active",
  "source": "The implement session of #640 on Claude Code, review of Task 1, 2026-12-27",
  "incidents": [
    {
      "id": "8d2f6a1c-640b-4c3e-9a57-task1-web-guidance",
      "date": "2026-12-27",
      "action": "The implementer of Task 1 of #640 edited three .tsx files of the board and reported DONE. Its report had no web guidance consult on record.",
      "expected": "A task that the web guidance module covers does the consult before the edit, and its report has the line `Web guidance:`.",
      "observed": "The report file had no such line. The repair child did the consult after the review, and it changed no code.",
      "source": {
        "kind": "tool-output",
        "excerpt": "`grep -n \"Web guidance\" task-1-report.md` gave no line at commit c857dc14.",
        "reference": "#640, Task 1"
      },
      "inference": "Inferred: the child read or skipped the module as one of seven files of the list Read first, and no check asks for the line. The transcript of the child was not read, so the cause is open.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "c857dc14"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "87b1ecb0-f2db-4cb6-a3b4-15b061bfd1a9",
      "requestDigest": "3d76e7618f7729a34559e6a6bd7c70f84d51d12fdf0fa09cda652810563743f8",
      "date": "2026-12-27",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #576; claude child opus/high\n\nEdit, then approve (reviewer rules: approve a proposal that no other rule rejects, merges, replaces, or skips; edit it first when its text needs a correction). The evidence is observed: this review read the accepted findings of the review of Task 1 of #640, which record the missing line, the brief, whose list \"Read first\" names the module as one of seven files, and commit 97f361a5, which changes three .tsx files. No live lesson holds the incident or states this rule: give-each-agent-rule-a-check-where-its-actor-reads binds the author of agent text, not the implementer of a task. Correction: the proposed rule said to add the line when it is missing, which permits a line with no consult. The rule now requires the consult first and cites the sections of the module web-guidance.md, with which it agrees. The Fix now names the place of the check and its limit. The rule widens no permission, weakens no check, and adds no network or credential act of its own.",
      "related": [
        "write-the-web-guidance-line-before-a-ui-task-reports-done"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "`dispatch gate` refuses the gate of a plan task whose list \"Read first\" names web-guidance.md and whose task report has no line that starts with `Web guidance:`. The place is the act `gate` of engine/dispatch.ts. It would refuse the report of Task 1 of #640. It does not show that the consult ran."
      }
    }
  ]
}
---
# Write the web guidance line before a UI task reports done

## What happened

Task 1 of #640 changed three `.tsx` files of the board. The implementer reported `DONE`. Its report had no line `Web guidance:`. The reviewer found the gap, and it cost one repair and one re-review. The consult then changed no code.

## Root cause

Inference: nothing asks for the line between the build and the review. The list "Read first" named the module as one of seven files. The transcript was not read, so it is not known if the child read the module.

## Fix

Proposed, not built: `dispatch gate` reads the report of a plan task when the list "Read first" of the task names `web-guidance.md`, and refuses the gate when no line of the report starts with `Web guidance:`. The place is the act `gate` of `engine/dispatch.ts`; `engine/lib/handoff/handoff.ts` already gives the path of the report. The check shows only that the line exists, not that the consult ran, so that part stays text. The task review already grades a missing line as a finding, but only after the build.

## Rule

Applies when the list "Read first" of a task names `web-guidance.md`. Action: before the first edit, follow "The consult" of that module, and write its record into the task report by "The record". Check: before the report says `DONE`, search it for a line that starts with `Web guidance:`. When the line is missing, do the consult first, and then write the line from its result; never write the line without the consult.

## Related lessons

- [[give-each-agent-rule-a-check-where-its-actor-reads]]
