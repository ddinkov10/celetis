---
{
  "schema": 1,
  "name": "read-every-argument-source-before-a-spec-claims-a-start-lacks-an-argument",
  "description": "The spec of #317 said runInteractive never passes the Claude Code session ID, but prepareUsage already passed it, so the plan argv doubled --session-id",
  "tags": [
    "process",
    "false-positive"
  ],
  "date": "2026-11-29",
  "status": "active",
  "source": "The implement session of #317 on Claude Code, Task 2, 2026-11-29",
  "incidents": [
    {
      "id": "b8ae5796-5ede-4cde-977f-341efae4d285",
      "date": "2026-11-29",
      "action": "Design D7 and R6 of the spec of #317, and Task 2 of its plan, stated that runInteractive announces a Claude Code startId that it never passes, and told the build to add sessionArguments (--session-id <uuid>) for each host.",
      "expected": "Before a spec claims that a start lacks an argument, read every list that the start spreads into its argv, including the usage preparation, and state the delta from that read.",
      "observed": "The Task 2 implementer found that prepareClaudeUsage (engine/lib/host/claude/usage.ts:137 at aa67701) returns ['--session-id', attempt.sessionId, '--settings', settings], which runInteractive (engine/lib/host/interactive.ts:88) already spreads; RED case G1 already logged --session-id <uuid>. The plan argv gave Claude Code the option two times. The maintainer chose option A (issue comment 7255229497): add sessionArguments only when the usage-preparation list does not hold the ID.",
      "source": {
        "kind": "tool-output",
        "excerpt": "prepareClaudeUsage: return ['--session-id', attempt.sessionId, '--settings', settings]; runInteractive: const extra = await adapter.prepareUsage(attempt, layout); spawn(executable, [...pin, ...extra, ...args])",
        "reference": "https://github.com/ddinkov10/celetis/issues/317#issuecomment-7255229497"
      },
      "inference": "The specify and plan sessions read interactiveArguments and the two daemon paths, but not the prepareUsage list of the CLI path. Uncertain: no transcript of those sessions; the active lesson derive-plan-oracle-values-from-real-producers may cover this case and not have been applied.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "aa67701",
      "lesson": {
        "name": "derive-plan-oracle-values-from-real-producers",
        "revision": "aa67701",
        "digest": "6e007bcafabe0a07421d89db27d32855d8a41a31e1228328390b702734ebd88c"
      }
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "4a1e843e-691d-4438-bf2c-da6ce7b5dbbd",
      "requestDigest": "66ae07451948d8f42bac3321a6f4c1244805f97a84495ee1c5caa0837ba06b97",
      "date": "2026-11-29",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #317; claude child opus/high\n\nApprove (reviewer rules): the proposal has observed tool-output evidence and a durable reference (issue comment 7255229497). This review read aa67701: prepareClaudeUsage of engine/lib/host/claude/usage.ts returns ['--session-id', attempt.sessionId, '--settings', settings], and runInteractive of engine/lib/host/interactive.ts spawns [...pin, ...extra, ...args] with extra from prepareUsage, as the incident says. Its rule states applicability, action, and check, and the body labels the cause as inference with its uncertainty. It widens no permission, weakens no check, and adds no network or credential act. No live or historical lesson holds its incident. derive-plan-oracle-values-from-real-producers covers an expected oracle value of a check, and read-the-base-source-before-a-brief-states-the-old-behavior covers a fact of old behavior that a brief hands to a document; neither names the enumeration of each list that a start spreads into its argv, so this is no merge.",
      "related": [
        "read-every-argument-source-before-a-spec-claims-a-start-lacks-an-argument"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text: the set of argument sources is different for each start path, and which claim of a spec states a missing argument is a judgment. This review changes lesson data only."
      }
    }
  ]
}
---
# Read every argument source before a spec claims that a start lacks an argument

## What happened

The spec of #317 (D7, R6) and Task 2 of its plan said that `runInteractive` never passes the Claude Code session ID, and told the build to add `sessionArguments` for each host. The Task 2 implementer found that `prepareClaudeUsage` already returns `--session-id <uuid>`, and `runInteractive` already spreads that list into the argv. The plan argv gave Claude Code the option two times. The maintainer chose to add `sessionArguments` only when the usage-preparation list does not hold the ID.

## Root cause

Inference: the design read `interactiveArguments` and the daemon paths, and not the other list (`prepareUsage`) that the CLI start spreads into the same argv. No transcript of the specify and plan sessions exists, so it is unknown whether the lesson derive-plan-oracle-values-from-real-producers was read.

## Fix

Proposed: a spec or a plan that claims an argument is missing from a start, or that adds one, lists each array that the start spreads into the argv and cites the producer that gives each one. This stays text: the set of argument sources is different for each start path.

## Rule

Applies when a spec, a plan, or a brief states that a process start lacks an argument, or adds an argument to a start. Action: read the spawn call of that start, list each list or function that contributes to the argv (also usage, settings, pin, and plugin preparation), and read each one on the planned inputs before writing the delta. Check: a probe of the base start prints the argv, and the stated delta matches it, with no duplicate option after the change.

## Related lessons

[[derive-plan-oracle-values-from-real-producers]]
