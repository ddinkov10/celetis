---
{
  "schema": 1,
  "name": "install-the-guard-of-a-forbidden-command-before-the-first-probe-command",
  "description": "A child of a lab check ran a forbidden device command in its setup script, before it wrote the guard program that refuses that command (#493)",
  "tags": [
    "process",
    "test"
  ],
  "date": "2026-12-20",
  "status": "active",
  "source": "The implement session of #493 on Claude Code, Task 1, 2026-12-20",
  "incidents": [
    {
      "id": "7461d056-b0d5-4be4-b130-eedb61aba765",
      "date": "2026-12-20",
      "action": "The implementer of Task 1 ran `xcrun devicectl list devices` in its first setup script, which made the folders and the simulator. It wrote the guard `xcrun` program that refuses `devicectl` in a later script.",
      "expected": "No `devicectl` command runs. The plan of #493, Global Constraints, says \"Run no `devicectl` command\", and Task 1, step 2, gives the guard.",
      "observed": "One read-only `devicectl list devices` ran with the real `xcrun` and listed the paired phone of the maintainer. No act on the phone followed. The child reported it.",
      "source": {
        "kind": "tool-output",
        "excerpt": "Task 1 report: \"before the guard existed I ran `xcrun devicectl list devices` once, a read-only listing. It listed the paired phone and the simulators.\"",
        "reference": "https://github.com/ddinkov10/celetis/issues/493"
      },
      "inference": "Inferred, not proven: the child wanted a baseline of the device list before the guard, and the plan orders the simulator (step 1) before the guard (step 2). Alternative: the child did not connect the constraint with a read-only command.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "ec12c14bdbf64e4765635d356d95ac463f8b436d",
      "brief": "Plan of #493, Global Constraints: \"Run no `devicectl` command. Task 1, step 2, gives the guard.\""
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "a5c3e510-7774-4b95-bd34-385a39ed3741",
      "requestDigest": "49890f24cf5f3360b161292cd483490929948396825f1812f37f82c3932d195f",
      "date": "2026-12-20",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #542; claude child opus/high\n\nApprove by the reviewer rules: the proposal has observed evidence. The reviewer read the Task 1 report of #493, which records one `xcrun devicectl list devices` before the guard, and the plan, which forbids the command and puts the guard in step 2. The rule states applicability, action, and check, and labels its cause as an inference with an alternative. It makes a guard earlier and widens no permission. No active lesson states the same rule: resolve-a-fake-program-with-the-caller-before-the-first-run covers the resolution of a fake, and probe-real-tool-semantics-behind-fakes covers its behavior, not the order of a guard and the first command.",
      "related": [
        "install-the-guard-of-a-forbidden-command-before-the-first-probe-command"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "No structural follow-up is part of this decision: which commands a check forbids is a judgment of its plan."
      }
    }
  ]
}
---
# Install the guard of a forbidden command before the first command of the probe

## What happened

Task 1 of #493 checked a mobile test runner on a simulator, on a Mac with a paired phone. The plan said "Run no `devicectl` command" and ordered a guard program `xcrun` that refuses `devicectl`. The first setup script of the child made the simulator and also ran `xcrun devicectl list devices` with the real `xcrun`. The child wrote the guard after that. The command only listed devices, and no act on the phone followed.

## Root cause

Inference, not proven: the plan put the guard in step 2, after the simulator of step 1, so the first commands ran with no guard. Alternative: the child did not read a read-only listing as a forbidden command.

## Fix

Proposed, not enforced: a plan that forbids a command and gives a guard for it puts the guard in the first step. The rule stays text, because which commands a check forbids is a judgment of its plan.

## Rule

Applies when a plan or a brief forbids a command or a target for a check and gives a guard for it. Action: make and prove the guard in the first step, before each other command of the check, and run every later command through the guarded environment, also a read-only one. Check: the record of the check shows the refusal of the guard before the first command that can reach the forbidden target.

## Related lessons

[[probe-real-tool-semantics-behind-fakes]]
