---
{
  "schema": 1,
  "name": "make-a-new-uniquely-named-folder-for-each-probe-of-a-child",
  "description": "A final reviewer of #480 wrote its probe into a shared scratch folder and overwrote the untracked probe of Task 2",
  "tags": [
    "test",
    "process",
    "data-loss"
  ],
  "date": "2026-12-15",
  "status": "active",
  "source": "Final review of the build of #480 (agent adc2ef82ccdf214aa), reported to the coordinator session",
  "incidents": [
    {
      "id": "06af3f61-b84c-4011-9898-cec56c02c7f9",
      "date": "2026-12-15",
      "action": "The final reviewer wrote its probe files into the session scratch folder p480, which already held the untracked probe files of Task 2, and its probe.ts replaced the probe.ts of Task 2.",
      "expected": "Each mutating probe of a child uses a new folder that the child makes, with a name unique to its role, and writes no file into a folder that it did not make.",
      "observed": "The probe.ts of Task 2 is lost. The reviewer moved its own files to p480-final-review, and those scripts still point to p480.",
      "source": {
        "kind": "tool-output",
        "excerpt": "Reviewer report: \"I wrote my probe files into .../scratchpad/p480, which already held the untracked probe files of Task 2. My probe.ts overwrote the probe.ts of Task 2. That file is lost, and I cannot restore it.\" The folder held home/, proj/, nocfg/, nogit/, out_*.bin, err.txt, msg.txt and probe.ts."
      },
      "inference": "Reported by the reviewer, not confirmed: it chose a short folder name that matches the issue number and did not list the folder before the write. Coordinator inference: the brief said \"Use an owned scratch copy for any mutating probe\" but named no folder, so two children of one session chose the same name.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "dabf0c7211055330ccac059cd9ab0bdaa12b9d8f"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "7dba22fe-b6d1-4d6a-a2da-d06c0e027311",
      "requestDigest": "5bdb01d617d11e39e38f3dda70e567edb45a5701d7a4d7fc34d8040e1b4b10be",
      "date": "2026-12-15",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #480; claude child opus/high\n\nApprove: no reviewer rule rejects, merges, or replaces the proposal. The incident is observed tool output (the report of the final reviewer of #480 that its probe.ts replaced the untracked probe.ts of Task 2 in the shared folder p480), and the cause stays labeled as reported and inferred. The rule states applicability (a brief that permits a child to write probe files), action (name a new folder for that child and role, and write only there), and check (the child finds the folder new and empty before its first write). It widens no permission, weakens no check, adds no network or credential act, and agrees with review-evidence.md of the plugin celetis, which asks for an owned isolated copy for a mutating probe. No active lesson states the same rule: give-each-parallel-verify-run-a-private-output-folder covers parallel Verify host sessions and their transcripts, and keep-a-scratch-fixture-clone-outside-the-lane-tree covers the place of a project copy, not a shared scratch folder of two children.",
      "related": [
        "make-a-new-uniquely-named-folder-for-each-probe-of-a-child"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "A structural follow-up needs separate authorization: a dispatch brief that permits probe files names a new folder for the child and role, and the child checks that it is new and empty before its first write."
      }
    }
  ]
}
---
# Make a new uniquely named folder for each probe of a child

## What happened

Tool output: in the build of #480, the final reviewer wrote its probe files into the session scratch folder `p480`. Task 2 had left its untracked probe files there. The probe.ts of the reviewer replaced the probe.ts of Task 2, and that file is lost.

## Root cause

Reported by the reviewer, not confirmed: it chose a short folder name from the issue number and did not list the folder before the write. Coordinator inference: the brief asked for an owned scratch copy but named no folder, so two children of one session chose the same name.

## Fix

Proposed prevention, not proven enforcement: each brief that permits a probe names a new folder for that child and role, for example `<scratch>/<n>-<task>-<role>-<k>`. The child makes that folder, checks that it was empty, and writes no file into a folder that it did not make. This stays text: the scratch root depends on the host and the session.

## Detection signature

A child report says that a probe file of another task or role was replaced, or a probe folder holds files of two roles.

## Rule

When a brief permits a child to write probe files, name a new folder for that child and role in the brief, and tell the child to make it and to write only there. Check: before its first write, the child lists the folder and finds it new and empty.

## Related lessons

[[give-each-parallel-verify-run-a-private-output-folder]]
[[keep-a-scratch-fixture-clone-outside-the-lane-tree]]
