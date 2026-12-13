---
{
  "schema": 1,
  "name": "resolve-a-fake-program-with-the-caller-before-the-first-run",
  "description": "A test put a folder in the drive form (C:/...) on a Git Bash PATH, so the fake claude was not found and the script started the real claude -p three times.",
  "tags": [
    "test",
    "platform-quirk",
    "recurring"
  ],
  "date": "2026-12-13",
  "status": "active",
  "source": "Task 7 of the build of #497, reported by its implementer child and its reviewer child",
  "incidents": [
    {
      "id": "497-task-7-real-claude-spawn",
      "date": "2026-12-13",
      "action": "The implementer ran the replay script from Git Bash with PATH=\"C:/.../fake:$PATH\", where the fake folder held claude.cmd, and read no resolved path of claude before the run.",
      "expected": "The fake program runs, and no real host process starts.",
      "observed": "The real claude -p started three times with a review prompt. Each call ended with is_error, 0 ms of API time, and 0 tokens, because its private home held no sign-in.",
      "source": {
        "kind": "tool-output",
        "excerpt": "drive form: null; posix form: ...\\w\\a\\zzprog.cmd (Bun.which of a .cmd fake, with the folder on a Git Bash PATH in each form)",
        "reference": "#497, Task 7, fix round 1; probe of the controller with Bun 1.4.4"
      },
      "inference": "Tool output: with the folder in the drive form, Bun.which does not find the fake, and with the POSIX form it finds it. Inferred: Git Bash splits C:/... at the colon, so the folder is lost and the next claude on PATH is the real host.",
      "diagnosis": [
        "not-retrieved"
      ],
      "revision": "e6bce2633af4ffb08d406b13a651a77efc7b1212",
      "brief": "The brief of Task 7 carries seven lesson rules. This rule, with its POSIX form of each PATH folder and its command -v of each fake, is not one of them.",
      "lesson": {
        "name": "check-retained-verification-fixtures-against-current-boundaries",
        "revision": "e6bce2633af4ffb08d406b13a651a77efc7b1212",
        "digest": "7f98c748bdfe6e32a754fd8883ac4e3d45d05b712a779bd4a99ff8a8cb36abe4"
      }
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "47e5a907-ee2d-4946-8da3-aaac1f955bdc",
      "requestDigest": "8d4eb95ad945408f9845bd5133748d97e927683221f845a269dab42e5109a028",
      "date": "2026-12-13",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #497; claude child opus/high\n\nEdit, then approve: no reviewer rule rejects or replaces the proposal. The rule is not the same as check-retained-verification-fixtures-against-current-boundaries, which covers reused fixtures, or check-the-program-that-a-windows-lab-tab-resolves-before-its-first-command, which covers lab tabs. The correction names the retired lesson with the general PATH rule and the reason why its retirement does not cover a check that sets its own PATH. The build notes of #497 (issuecomment-7666205047) confirm the three real starts.",
      "related": [
        "resolve-a-fake-program-with-the-caller-before-the-first-run"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "A script of a check that starts a host by its bare name stops when the resolved program is not the fake. It needs separate authorization."
      }
    }
  ]
}
---
# Resolve a fake program with the caller before the first run

## What happened

Task 7 of #497 tested a script that starts `claude` by its bare name. The test ran in Git Bash on
Windows with `PATH="C:/.../fake:$PATH"`. The fake folder held `claude.cmd`. The real `claude -p`
started three times with a review prompt. Each call ended with `is_error` and 0 tokens, because the
private home of the test held no sign-in.

## Root cause

A probe showed that Bun does not find the fake when its folder is on the Git Bash `PATH` in the drive
form, and finds it in the POSIX form. Inferred: Git Bash splits the drive form at the colon. An active
lesson names the POSIX form and a read of each fake for retained fixtures, but the task brief did not
carry it. The lesson [[put-the-posix-form-of-a-folder-on-a-git-bash-path]] had the general rule. It was
retired because the lab of `scripts/herdr-lab.ts` writes `PATH`, and this test set its own `PATH`.

## Fix

The child passed the full path of the fake to a test copy of the script. Proposed: the script of a
check stops when the resolved host is not the fake. The rule stays text, because each caller resolves
a name in its own way. A check that runs in a lab gets the `PATH` and the control proof of the lab.

## Rule

Applies when a check runs code that starts a host or another program with a cost or a side effect by
its bare name, and a fake of that program must run in its place. Action: before the first run, resolve
the name with the resolver and the environment of that code (for Bun, `Bun.which`), and stop when the
result is not the file of the fake. On a Git Bash `PATH`, write each folder in its POSIX form. Check:
the recorded resolved path names the fake before the first run, and a control with the fake folder
removed stops the check.

## Related lessons

[[check-retained-verification-fixtures-against-current-boundaries]]
[[check-the-program-that-a-windows-lab-tab-resolves-before-its-first-command]]
[[put-the-posix-form-of-a-folder-on-a-git-bash-path]]
