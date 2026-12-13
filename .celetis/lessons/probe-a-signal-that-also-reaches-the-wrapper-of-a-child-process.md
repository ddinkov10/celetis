---
{
  "schema": 1,
  "name": "probe-a-signal-that-also-reaches-the-wrapper-of-a-child-process",
  "description": "A plan fixed a bash wrapper from a probe that signaled only the child; a child that signaled its process group also ended the wrapper, and the caller read exit 0 as a pass.",
  "tags": [
    "process",
    "platform-quirk",
    "false-negative"
  ],
  "date": "2026-12-13",
  "status": "active",
  "source": "Task 4 of the build of #497, reported by its implementer child",
  "incidents": [
    {
      "id": "497-task-4-windows-wrapper-false-pass",
      "date": "2026-12-13",
      "action": "The plan of #497 fixed the Windows start of a gate as bash -c '\"$@\"; exit $?' from a probe in which the signal ended only the gate command.",
      "expected": "A gate that a signal ends on Windows is never a recorded pass.",
      "observed": "With the planned wrapper, the gate trap 'kill 0' EXIT; exit 3 gave exit code 0, which the engine records as a pass.",
      "source": {
        "kind": "tool-output",
        "excerpt": "\"trap 'kill 0' EXIT; exit 3\" {\"kind\":\"exit\",\"code\":0}",
        "reference": "#497, Task 4, commit 89d8be3"
      },
      "inference": "Inferred: kill 0 signals the process group, so it also ends the wrapper bash, and Bun reports exit 0 for a Git Bash program that a signal ends. The probe of the plan session did not cover that case.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "89d8be3c1da7830946e04f91bf44e111743df084"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "a4bf582d-544f-4316-a778-a9972f23d68a",
      "requestDigest": "52adf389c5f54de2c8fdcd51f16c3452481b3def39322ab1f3fe9aa9e3b14f93",
      "date": "2026-12-13",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #497; claude child opus/high\n\nEdit, then approve: no reviewer rule rejects, merges, or replaces the proposal. The text described the wrapper of commit 89d8be3 and its unit test as the present repair, but commit fa2a5d0 of the same task removed both. The correction states the later repair, the low 8 bits of the exit code as the found cause, and the simpler action before the encoded status. A local probe of this review repeated the false exit 0 with the planned wrapper. The incident keeps its first inference unchanged.",
      "related": [
        "probe-a-signal-that-also-reaches-the-wrapper-of-a-child-process"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "Commit fa2a5d0 of #497 removed the wrapper from the status path of a gate. The ways in which another wrapper can end need judgment, so the rule stays text."
      }
    }
  ]
}
---
# Probe a signal that also reaches the wrapper of a child process

## What happened

The plan of #497 gave the exact text of a bash wrapper that carries the exit status of a gate to the
engine on Windows. Its probe sent SIGTERM to the gate command only, and the wrapper gave 143. In the
build, a gate that signaled its own process group gave exit code 0, which the engine records as a pass.

## Root cause

Inferred: the signal also ended the wrapper. The fix round of the same task found why the caller read 0:
Bun 1.4.4 keeps only the low 8 bits of a Windows exit code, and a signal end of the MSYS runtime (3840
for SIGTERM) has 0 there. The probe covered the end of the child, not the end of the wrapper.

## Fix

Commit 89d8be3 of #497 made the wrapper give a positive proof of its own end: it exited with the status
exclusive-or a constant, and the caller decoded it. Commit fa2a5d0 replaced that repair. The shell now
replaces itself with the gate through `exec`, and `windowsExitCode` in `engine/lib/process/windows.ts`
reads the whole exit code, so a signal end is a fail. The general rule stays text, because the set of ways in which a
wrapper can end depends on the platform and needs judgment.

## Rule

Applies when a plan or code starts a command through a wrapper process and reads the exit status of
the wrapper as the result of the command. Action: probe each end of the command and each end of the
wrapper itself, also a signal to the whole process group and a signal to the parent, on each
platform that the code supports. When a killed wrapper can report the status of a success, first read the
whole exit code of the platform and remove the wrapper from the status path, for example with `exec`.
When that is not possible, make the wrapper give a value that only its normal end produces, and
decode it. Check: a recorded probe
shows that a command that signals its process group gives a fail, and no status that the caller
reads as a pass comes from a wrapper that did not reach its last statement.

## Related lessons

[[probe-each-exit-of-an-external-tool-that-agent-text-branches-on]]
[[a-failed-process-read-is-not-an-exit]]
