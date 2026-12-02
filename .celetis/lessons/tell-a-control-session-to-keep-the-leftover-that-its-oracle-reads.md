---
{
  "schema": 1,
  "name": "tell-a-control-session-to-keep-the-leftover-that-its-oracle-reads",
  "description": "A control run whose oracle reads a leftover file of a live agent session tells that session to leave the file, because the agent can clean it.",
  "tags": [
    "test",
    "process",
    "false-negative"
  ],
  "date": "2026-12-02",
  "status": "active",
  "source": "Verify phase of #419 (lane bugfix/419, commit 9f4bdd4), 2026-12-02",
  "incidents": [
    {
      "id": "bc82a96d-050b-4404-9f25-d13ff54fca03",
      "date": "2026-12-02",
      "action": "The V1 control of the #419 plan expected the trunk triage session to leave `?? .playwright-mcp/` and the daemon line `the step end waits`, with custom text that did not say to leave the browser files.",
      "expected": "The control shows the dirty main checkout and the wait line on the trunk engine.",
      "observed": "The trunk session (lab celetis-lab-989703) ran `git status --porcelain`, saw the folder, ran `rm -r .playwright-mcp`, and routed the issue; the run ended at the chore gate with a clean tree. With the added custom text \"Leave each file that a browser call writes where it is: remove no file and no folder.\" (lab celetis-lab-1c9d46), the trunk daemon logged `daemon: #c89dcbe the step end waits: stop the working tree is dirty: ...\\fxc; commit or stash first`.",
      "source": {
        "kind": "tool-output",
        "excerpt": "control 1 transcript: Bash `rm -r .playwright-mcp`; control 2 daemon.log: the step end waits: stop the working tree is dirty",
        "reference": "https://github.com/ddinkov10/celetis/issues/419"
      },
      "inference": "Inferred: a live agent session is a producer of the state that the oracle reads, and it can repair a leftover before the step end; the plan derived the control state from the engine only. Uncertain: how often an agent cleans without an instruction.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "9f4bdd4617a5922f4845dabd26a04dc6b3b47358",
      "brief": "Plan of #419, V1 oracle 5: \"oracle 3 prints ?? .playwright-mcp/ and the log holds daemon: #<key> the step end waits ... A control that stays clean voids V1.\"",
      "lesson": {
        "name": "derive-plan-oracle-values-from-real-producers",
        "revision": "71802a23c48b",
        "digest": "71802a23c48bee51d250dc9ece225a38514354ce0e2915ca5a0b5f73001bb2de"
      }
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "8c262538-d49a-4f65-b538-02872423b430",
      "requestDigest": "b3dd0ee0fcb8f7b9cca411113a586879ddb8ac4f8f48c20ec5963aaf604e0bff",
      "date": "2026-12-02",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #419; claude child opus/high\n\nApprove under the reviewer rules: the retained tool output (control 1 transcript `rm -r .playwright-mcp`; control 2 daemon.log `the step end waits: stop the working tree is dirty`) establishes that a live agent session removed the leftover that the control oracle read, and that an instruction to leave it gave the expected dirty tree. The rule states applicability (a runtime control or red run that expects a leftover from a live agent session), action (tell the session to leave it, use the same text in the lane run, read the transcript), and check (the transcript shows the write and no cleanup, and the oracle reads the leftover). It widens no permission, weakens no check or gate, adds no network or credential act, and keeps the lab rules of AGENTS.md. No live or historical lesson states this rule: derive-plan-oracle-values-from-real-producers computes oracle values from producers, and does not tell a control to constrain a live agent producer. The body keeps the inferred cause and its uncertainty apart from the observed facts.",
      "related": [
        "tell-a-control-session-to-keep-the-leftover-that-its-oracle-reads"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text, because the instruction text of a control depends on the scenario. This decision requires no structural follow-up."
      }
    }
  ]
}
---
# Tell a control session to keep the leftover that its oracle reads

## What happened

Tool output: the V1 control of #419 ran the trunk engine with a triage session that took a browser snapshot. The trunk server wrote `.playwright-mcp\page-2026-12-02T17-13-20-692Z.yml` in the main checkout. The session ran `git status --porcelain`, saw the folder, and ran `rm -r .playwright-mcp` before its step end, so the fixture stayed clean and the daemon logged no wait. The plan said that a clean control voids V1. A second control with the custom text "Leave each file that a browser call writes where it is: remove no file and no folder." left `?? pw-inherited/page-2026-12-02T17-18-08-806Z.yml`, and the trunk daemon logged `the step end waits: stop the working tree is dirty`.

## Root cause

Inferred: the agent session is one producer of the state at the step end. The plan derived the control result from the engine and the MCP server only, and the agent repaired the leftover. Uncertain: how often an agent cleans with no instruction; the first run shows that it can.

## Fix

Proposed prevention, not proven enforcement: a control whose oracle reads a leftover of a live agent session gives the session an instruction to leave that leftover, gives the lane run the same instruction, and reads the session transcript for the write. The instruction text depends on the scenario, so the rule stays text.

## Detection signature

A control run of a base engine is clean, and its transcript shows a cleanup command after the write.

## Rule

Applies when a runtime control or a red run expects a leftover file or a dirty tree from a live agent session. Action: tell the session in its task text to leave the leftover, use the same text in the lane run, and read the transcript for the write and for any cleanup. Check: the control transcript shows the write and no cleanup, and the oracle reads the leftover after the step end.

## Related lessons

[[derive-plan-oracle-values-from-real-producers]]
