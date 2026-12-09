---
{
  "schema": 1,
  "name": "end-the-lab-before-an-edit-of-the-lane-that-it-reads",
  "description": "an implementer amended the lane commit while a Herdr lab was up, and down refused with real state head changed",
  "tags": [
    "test",
    "git",
    "process",
    "e2e"
  ],
  "date": "2026-12-08",
  "status": "active",
  "source": "The implement session of #466 on Claude Code, Task 2 implementer report (child incident), 2026-12-08",
  "incidents": [
    {
      "id": "7371abe0-b7e2-4c2f-b815-eebf37d0b3d3",
      "date": "2026-12-08",
      "action": "The Task 2 implementer of #466 amended the lane commit three times (a fix loop of RED 1 to RED 3) while the lab celetis-lab-fe93b4 was up.",
      "expected": "scripts/README.md, \"The use of the lab\": \"A session that edits its own lane during a lab ends the lab with `down` before the edit.\"",
      "observed": "down exited 1 with \"herdr-lab: violation: real state: head changed: 3b0e7dd4... -> ea1f067a...\". A second lab (bd74ce) ran on the final commit and its down exited 0.",
      "source": {
        "kind": "tool-output",
        "excerpt": "herdr-lab: violation: real state: head changed: 3b0e7dd4... -> ea1f067a... (down of celetis-lab-fe93b4, exit 1); git reflog of the lane 21:28:00 to 21:34:44 shows three amends",
        "reference": "#466 implement session, Task 2 report, \"Concerns\" item 2"
      },
      "inference": "Uncertain: the fix loop kept the lab up for speed. The task brief named the lab recipe by pointer (scripts/README.md, \"The use of the lab\") and did not repeat the down-before-edit rule. Alternative: the implementer read the rule and judged an amend to be no edit. The evidence does not separate the two.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "67ae9ca30457b182bcaf183328ba192e69890b96",
      "brief": "The dispatch said: \"Read AGENTS.md first, and each document that it tells you to read (for example scripts/README.md, The use of the lab, before a lab check)\"."
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "dcdc7525-f421-48c3-9152-1e04b8b6b513",
      "requestDigest": "f3c79efeca93c331547c1be9ac08078adb0a3278e69551c5b159b0443f28f99e",
      "date": "2026-12-09",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #466; claude child opus/high\n\nApprove (reviewer rules): the proposal has observed tool-output evidence (down of celetis-lab-fe93b4 exited 1 with \"real state: head changed\" after three amends of the lane); its rule states applicability, action, and check; it agrees with scripts/README.md, \"The use of the lab\" (\"A session that edits its own lane during a lab ends the lab with `down` before the edit\"), and widens no permission, weakens no check, and adds no network or credential act; no live or historical lesson holds its incident or states its rule (hold-a-herdr-lab-in-one-long-lived-probe-process and keep-the-seed-terminal-of-a-lab-space-until-the-lab-ends cover other lab rules). The body keeps the inferred cause apart from the facts.",
      "related": [
        "end-the-lab-before-an-edit-of-the-lane-that-it-reads"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "A structural check that refuses a commit in the lane while a lab of that lane is up needs separate authorization, as the Fix of the lesson says."
      }
    }
  ]
}
---
# End the lab before an edit of the lane that it reads

## What happened

In Task 2 of #466 on 2026-12-08, the implementer ran the perimeter probes of a new board dev server in the Herdr lab `celetis-lab-fe93b4`. Between probe runs it amended the lane commit three times. Then `down` exited 1 with `herdr-lab: violation: real state: head changed: 3b0e7dd4... -> ea1f067a...`. A second lab on the final commit ended with `down` exit 0. The real state check of the lab caught the change; no other state changed.

## Root cause

Inference, uncertain: the fix loop kept the lab up to save the setup time of a new lab. The brief cited the lab recipe by its pointer only and did not repeat the rule. Alternative: the implementer read the rule and did not count an amend as an edit. The evidence does not separate the two.

## Fix

Proposed prevention: a brief with a lab step says to develop and probe in the fixture clone, end the lab with `down`, and only then commit or amend in the lane. Proven enforcement already exists for detection: `down` refuses with `real state: head changed`. A structural follow-up that refuses a commit in the lane while a lab of that lane is up needs separate authorization; its check would reject this case (an amend during `up`). This stays a text rule until then.

## Detection signature

`herdr-lab: violation: real state: head changed` from `down`.

## Rule

Applies when a task runs a lab of `scripts/herdr-lab.ts` that reads the lane. Action: edit and probe in the fixture clone; end the lab with `down` before each commit, amend, or edit of the lane, and start a new lab for the next probe. Check: each `down` of the task exits 0, and the reflog of the lane shows no commit while a lab of the task was up.
