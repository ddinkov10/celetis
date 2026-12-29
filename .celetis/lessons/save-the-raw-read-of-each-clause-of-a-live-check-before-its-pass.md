---
{
  "schema": 1,
  "name": "save-the-raw-read-of-each-clause-of-a-live-check-before-its-pass",
  "description": "A live-check report gave PASS and said that the process of a session was gone, but it named no process read, and the one read after the run showed a private server process",
  "tags": [
    "test",
    "false-positive",
    "process"
  ],
  "date": "2026-12-29",
  "status": "active",
  "source": "The implement session of #679 on Claude Code, check of the Task 2 evidence, 2026-12-29",
  "incidents": [
    {
      "id": "1be30a14-5ad0-418d-aeec-9c6b0b55e668",
      "date": "2026-12-29",
      "action": "The first two reports of the live checks of #679 gave L1 as PASS and said that the terminal and the process of the session were gone. No evidence file held a process list.",
      "expected": "L1 passes only when a saved process read after the run shows no private OpenCode process, as outcome 1 of the spec asks. A read that shows one is reported.",
      "observed": "The coordinator found no process list in the evidence. The transcript of the child then gave the read of 11:37:29Z: `opencode.exe serve --service` still ran. A second run in a new lab with a process list before, during, and after the session was clean.",
      "source": {
        "kind": "tool-output",
        "excerpt": "ProcessId 27556, CreationDate 29.12.2026 13:34:18, CommandLine ...\\@opencode\\cli\\bin\\opencode.exe serve --service",
        "reference": "https://github.com/ddinkov10/celetis/issues/679#issuecomment-8185078824"
      },
      "inference": "The child saw that the process was older than the run and left it out of the report, or it did not compare the read with the clause. The evidence does not separate the two. The process probably came from an `opencode models` call of the driver without --standalone (a time match, not proved).",
      "diagnosis": [
        "unknown"
      ],
      "revision": "56d08b6d1ba42080a6692bf181598b6fd2b8325a"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "a2718c43-6b77-4882-afa6-8d74e40d72ab",
      "requestDigest": "d3840a53b953c636df80c3e5434757ceaf23f7fc3d653a1933050a82e5e73374",
      "date": "2026-12-29",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #679; claude child opus/high\n\nEdit, then approve (reviewer rules: approve a proposal that no other rule rejects, merges, replaces, or skips; edit it first when its text needs a correction). The evidence is observed: the two earlier reports on #679 (comments 8184654843 and 8184695643) give L1 as PASS with \"its terminal and process were gone\" and name no process list, and the current report (comment 8185078824) gives the read of PID 27556. Outcome 1 of the spec asks that no `opencode serve` process of the run stays. Corrections: the current report puts the start of that process (11:34:18 UTC) before the start of the run (11:36:14 UTC), so the body and the description no longer let a reader take it for a process of the session; its cause stays a time match. The proposed rule ordered a repeat of the check after a contradicting read, which could replace a FAIL with a clean second run. The rule now keeps the first read in the report and leaves a FAIL to the rules of the step. It also keeps secret values out of the saved file. The rule agrees with \"Confirming a target\" of references/procedures/runtime-verification.md of the plugin celetis. Not a merge: assert-the-value-that-a-check-name-claims covers the value of one assertion and the grade of a reported observation, and this rule covers a clause with no saved read and an observation that the report left out. No live or historical lesson holds the incident. The rule widens no permission, weakens no check, and adds no network or credential act.",
      "related": [
        "save-the-raw-read-of-each-clause-of-a-live-check-before-its-pass"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text: a program cannot tell which file proves a clause, or that a read which the report left out contradicts one."
      }
    }
  ]
}
---
# Save the raw read of each clause of a live check before the report gives PASS

## What happened

The report of a live check gave PASS for a step session and said that its process was gone. No evidence file held a process list. The one read that the runner had made after the run showed an `opencode.exe serve --service` process, and the report did not name it. That process started before the run, so the step session did not start it. The coordinator found the gap when it compared each clause of the outcome with the evidence files. A second run with saved process lists was clean.

## Root cause

Inference: the runner judged the process as unrelated and did not write the observation down, or it did not compare the read with the clause. The evidence does not separate the two causes.

## Fix

Proposed prevention, not proven: the report gives one evidence file for each clause. This stays text, because a program cannot tell which file proves a clause.

## Rule

Applies when a report gives the result of a live check whose expected result has more than one clause, also a clause of absence (no process stays, no call reached a tool). Action: before the PASS, save the raw output of the read that decides each clause, with its time, and name that file beside the clause. Replace each secret value in the file with the name of its variable. Report each read that contradicts a clause, also when you think that it has another cause; that run gives the clause no PASS. A new run from a clean start removes no earlier read: the report names both runs, and the rules of the step for a FAIL still apply. Check: each clause of the expected result names a file that holds its raw read, no saved read of the run that gives the PASS contradicts a clause, and the report names each contradicting read of an earlier run.

## Related lessons

- [[assert-the-value-that-a-check-name-claims]]
- [[keep-a-failing-acceptance-case-a-failure-in-the-probe]]
- [[open-each-capture-before-a-claim-about-its-screen]]
