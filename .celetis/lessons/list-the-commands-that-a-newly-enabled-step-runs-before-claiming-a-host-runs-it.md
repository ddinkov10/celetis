---
{
  "schema": 1,
  "name": "list-the-commands-that-a-newly-enabled-step-runs-before-claiming-a-host-runs-it",
  "description": "The capability of #315 let OpenCode start every step, but the lane skills run setup status first, and setup still refuses OpenCode, so bug, chore, feature, and hotfix stop before step 1",
  "tags": [
    "process",
    "false-negative",
    "platform"
  ],
  "date": "2026-11-29",
  "status": "active",
  "source": "The implement session of #315 on Claude Code, Verify V1 in a Herdr lab on Windows 11, 2026-11-29",
  "incidents": [
    {
      "id": "a6a3eac2-83d0-4f5e-b454-e665a35d8e20",
      "date": "2026-11-29",
      "action": "Task 1 of #315 changed the OpenCode capability to steps all and checked only the code callers of requireCan and canRun, then claimed that no other site refuses an OpenCode step.",
      "expected": "Each step that the capability now lets OpenCode start can pass its own first commands on OpenCode.",
      "observed": "In the V1 fixture, celetis --agent opencode setup status exits 3 (opencode cannot run setup; in this version OpenCode runs every step), and lane-start.md, \"Before step 1\", runs that command as the first act of bug, chore, feature, and hotfix and ends the lane on any exit but 0.",
      "source": {
        "kind": "tool-output",
        "excerpt": "celetis: opencode cannot run setup; in this version OpenCode runs every step. Use --agent claude or --agent codex. [exit 3]; lane-start.md:19 Run `celetis --agent <host> setup status` once ... It is the first act of the lane",
        "reference": "https://github.com/ddinkov10/celetis/issues/315"
      },
      "inference": "The caller search covered engine callers of the refusal functions, but not the commands that the agent text of each newly enabled step runs. Uncertain: the implementer listed setup.ts:1140 and judged it off the step path; the rule names code callers only.",
      "diagnosis": [
        "wrong-or-incomplete-rule"
      ],
      "revision": "c3b88b9..46a773f",
      "brief": "Task 1 brief of #315 carried find-every-caller-of-a-refusal-before-claiming-an-input-now-passes; the Task 1 report claims no other site refuses an OpenCode step or land.",
      "lesson": {
        "name": "find-every-caller-of-a-refusal-before-claiming-an-input-now-passes",
        "revision": "46a773fd5bcde09cecf215d8f5e3dd76670d198b",
        "digest": "46f76552383aa6f21ab56e72e3def857be7d532d2e22fe32301d4e97411be7b8"
      }
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "814d7ec9-0135-47ce-a86e-bd073a3ca786",
      "requestDigest": "18c1cd2ebe05d0584278c1ba24e9783228493b83bd1ced2664ac249f453b7b29",
      "date": "2026-11-29",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #318; claude child opus/high\n\nApprove (reviewer rules): the proposal has observed tool-output evidence (setup status exits 3 on OpenCode, and lane-start.md, \"Before step 1\", runs it first in each lane); its rule states applicability, action, and check; it widens no permission, skips no check, and adds no network or credential act. The active lesson find-every-caller-of-a-refusal-before-claiming-an-input-now-passes covers code callers of a refusal; this rule covers the commands that the agent text of a newly enabled step runs, so the two rules are compatible and neither states the other. No live or historical lesson holds its incident.",
      "related": [
        "list-the-commands-that-a-newly-enabled-step-runs-before-claiming-a-host-runs-it"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "No structural follow-up beyond the one that the lesson body names as proposed; this review changes lesson data only."
      }
    }
  ]
}
---
# List the commands that a newly enabled step runs before claiming a host runs it

## What happened

Issue #315 changed the OpenCode capability to `steps: 'all'`. Task 1 grepped the code callers of `requireCan` and `canRun` and claimed that no other site refuses an OpenCode step. In Verify V1, `celetis --agent opencode setup status` exited 3, and `lane-start.md`, "Before step 1", runs it as the first act of `bug`, `chore`, `feature`, and `hotfix`. So those lanes stop on OpenCode before step 1. The spec also gave OpenCode setup to a later issue (#318), so the spec contradicted its own "Done when".

## Root cause

Inferred: the caller search looked at engine code only, not at the commands that the skills of each newly enabled step run. Uncertain: the implementer saw `engine/setup.ts` in the caller list and judged it off the step path.

## Fix

Proposed text rule; no structural check exists. A structural follow-up needs separate authorization: a probe that runs the first commands of each newly enabled step with the new host, for example `setup status` for the lane skills.

## Rule

Applies when a change lets a host or a mode start a step, a command, or a lane that it could not start before. Action: list each command that the agent text of that step runs before its first issue write (the skill, each module that it cites at entry, and the step text), and run each one with the new host on a fixture before a document claims that the host runs the step; name each command that still refuses. Check: the task report lists the first commands of each newly enabled step with their exit on the new host, and the claim names each refusal that remains.

## Related lessons

- [[find-every-caller-of-a-refusal-before-claiming-an-input-now-passes]]
