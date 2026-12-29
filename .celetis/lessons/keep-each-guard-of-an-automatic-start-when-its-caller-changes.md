---
{
  "schema": 1,
  "name": "keep-each-guard-of-an-automatic-start-when-its-caller-changes",
  "description": "The acceptance of an epic moved from auto mode to an order of the chief, and the set-aside check and the limit of one attempt went away with the old caller",
  "tags": [
    "process",
    "false-negative"
  ],
  "date": "2026-12-29",
  "status": "active",
  "source": "The implement session of #672 on Claude Code, final review, 2026-12-29",
  "incidents": [
    {
      "id": "7c1f0b52-3d0e-4c57-9a86-5e2b9d41f672",
      "date": "2026-12-29",
      "action": "The plan of #672 took the acceptance of an epic out of auto mode and gave it to the request run accept, which the chief can order. Its line \"A set-aside issue still starts\" and the build removed the set-aside check and the reader of the row for one attempt for each state.",
      "expected": "An automatic start keeps the guards of the start that it replaces. ADR-0109: only the maintainer starts a set-aside issue again.",
      "observed": "After a real Stop, run accept from the coordinator session gave code 0 and a second session. Three acceptances in sequence with no change each started.",
      "source": {
        "kind": "tool-output",
        "excerpt": "Lab probe at 0f86902be3: ASIDE \"5133025\\n\"; AGAIN 0 run: #5133025: accepted as run b9ff2713; SPAWNS 2",
        "reference": "#672, final review, finding F1.1 and F1.2"
      },
      "inference": "Probable cause: the plan treated run accept as an act of a person, like run <n>, while its main caller is the chief session. Alternative: the plan saw the guards as rules of auto mode, and auto mode no longer picks an epic.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "0f86902b"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "b3b2e5a0-9d0e-4fcf-80ad-ca40823972ce",
      "requestDigest": "d01a9254965ec614e32ab1afe77e8337dcb30f62d3065ed3b5a0752f19762aed",
      "date": "2026-12-29",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #672; claude child opus/high\n\nApprove (reviewer rules: an evidenced incident, and a distinct rule with applicability, action, and check). The incident has observed lab output at 0f86902b. The facts hold in the repository: acceptRun had no such guard at 0f86902b, fc940b73 adds both refusals in engine/lib/daemon/server.ts, and tests/integration/chief-duty.test.ts tests them. The cause is labeled as inference. No live or historical lesson holds the incident. exclude-the-lanes-that-only-a-person-starts-from-each-new-start-permission covers lanes only, keep-each-effect-of-a-removed-helper-call covers one removed call, and move-each-guard-of-the-first-writer-to-the-unit-that-owns-the-target covers a second writer to a shared target. This rule covers a start that moves to another caller, and it is compatible with them. It widens no permission, weakens no check or gate, and adds no network or credential act.",
      "related": [
        "keep-each-guard-of-an-automatic-start-when-its-caller-changes"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The landed integration tests of the chief duty reject this mistake for `run accept`: a set-aside epic takes no acceptance, and an acceptance that changed nothing starts again only after a change of the epic. For another automatic start, the set of guards comes from reading the old path, so the rule stays text."
      }
    }
  ]
}
---
# Keep each guard of an automatic start when its caller changes

## What happened

Before #672, auto mode started the acceptance of a finished epic. It skipped an epic that the maintainer set aside, and it made one attempt for each state of the epic. The change moved this start to the request `run accept`, which the chief session orders while the maintainer is away. The plan said that a set-aside epic still starts, as for `run <n>` of a person. The build removed both guards. Each task review passed, because the diff agreed with the plan. The final review found that the chief can start again what the maintainer stopped, with no limit.

## Root cause

Not certain. Inferred: the plan sorted the new command as an act of a person by its form, and not by its callers. A second session gives the order, so the start is automatic.

## Fix

The repair moved both checks into the request in the daemon. Proposed prevention: the plan lists the guards of the old automatic path and gives each one a new place or a recorded decision. The rule stays text, because the set of guards comes from reading the old path. The tests of the two refusals are the check for this case.

## Rule

Applies when a change moves an automatic start (a run, a retry, a landing, or an acceptance) to another caller, or gives an agent session a command that starts work. Action: list each guard that the old path applied (a set-aside record, a no-progress record, a hold, a lane that only a person starts, a limit of attempts, a slot). For each one, name its place on the new path, or quote the decision of the maintainer that drops it. Sort the command by its callers: a command that an agent session can order is an automatic start. Check: a test of the new path for each kept guard gives the refusal, and a second start after a Stop of the maintainer starts nothing.

## Related lessons

[[exclude-the-lanes-that-only-a-person-starts-from-each-new-start-permission]]
[[keep-each-effect-of-a-removed-helper-call]]
