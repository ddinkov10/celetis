---
{
  "schema": 1,
  "name": "probe-a-multi-command-input-when-a-shell-block-replaces-a-one-command-helper",
  "description": "The inline end block of #507 replaced task-done, took a free gate text, and recorded a completion line for a gate whose first command failed",
  "tags": [
    "false-negative",
    "process",
    "test"
  ],
  "date": "2026-12-13",
  "status": "active",
  "source": "Build of #507, final review (dispatch 9697990a) and its re-review (dispatch 8e1c65b5), 2026-12-13",
  "incidents": [
    {
      "id": "507-task-1-multi-line-gate",
      "date": "2026-12-13",
      "action": "Task 1 of #507 replaced the helper task-done, which takes one command, with a shell block that holds the verify gate as free text. The fix wave added set -ex to the block.",
      "expected": "A gate that fails adds no completion line and gives its exit status (the spec of #507, \"Acceptance\").",
      "observed": "At a4c863d the gate \"false\", then \"echo second ok\" on the next line, gave exit 0 and one completion line. At baca22d, with set -ex, that gate gives exit 1 and no line, but \"false && echo b\", then \"echo c\", still gives exit 0 and one line.",
      "source": {
        "kind": "tool-output",
        "excerpt": "a4c863d: false / echo second ok | exit 0 | lines 1. baca22d: false && echo b / echo c | exit 0 | lines 1",
        "reference": "plugins/celetis/references/procedures/build-folder.md, \"An inline task\""
      },
      "inference": "The probe table of the plan held only gates of one line, so no probe had a failure that a later command hides. The fix used set -e, which Bash ignores for each command of an && list but the last. An alternative cause is that the plan text said that a gate needs no wrapper, so nobody looked at the join of several commands.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "baca22d"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "d369e930-764f-40e8-9aab-e78dd946c0e1",
      "requestDigest": "6c41e50c180f1593021f1427b10fa4ec48c9e7a69931190c9a17822f1843dc5b",
      "date": "2026-12-13",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #484; claude child opus/high\n\nEdit, then activate (reviewer rules: edit a proposal first when its text needs a correction, and never leave two incompatible rules active). The evidence is retained tool output, and this review ran the two decisive forms again in Bash: under set -ex, \"false && echo b\", then \"echo c\", gave exit 0, and \"false && echo b && echo c\" gave exit 1. No live or historical lesson holds the incident. The proposed rule let the text name an uncaught form with no first act to catch it. The active lesson return-the-safe-result-for-a-known-proof-blind-spot requires the safe result before a blind spot becomes a limit. The edited rule makes the block catch each form that it can catch, and permits an exclusion only for a form that the shell cannot report, with a probe of the joined form. It also links that lesson. The facts, the incident, and the inferred cause are unchanged. It is not a merge into probe-each-exit-of-an-external-tool-that-agent-text-branches-on: that rule covers the outcomes of one command that the text names, and this rule covers a command text from another source in a wrapper. The rule widens no permission and weakens no check.",
      "related": [
        "probe-a-multi-command-input-when-a-shell-block-replaces-a-one-command-helper"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text, because each project gives the form of its gate. This decision requires no structural follow-up."
      }
    }
  ]
}
---
# Probe a multi-command input when a shell block replaces a one-command helper

## What happened

The inline end block of #507 replaced `task-done`, which takes one command. The block holds the verify gate as free text. The seven probes of the plan passed, and each gate was one line. The final review ran a gate of two lines whose first line fails: the block gave exit 0 and recorded the task as complete. The fix wave added `set -ex`. The re-review ran `false && echo b`, then `echo c`, and the block still gave exit 0.

## Root cause

Inferred: a subshell returns the status of its last command, and `set -e` does not stop at a command of an `&&` list that is not the last one. The probe table had no input with a failure that a later command hides.

## Fix

This rule stays text, because the forms of a gate come from each project. Proposed, not proven: the text tells the session to join the commands of a gate with `&&`.

## Rule

Applies when a shell block or a wrapper takes a command text from another source and decides from its exit status. Action: probe the block with several commands whose first one fails: on two lines, with `;`, and as a nonlast `a && b` line. Make the block give a status that is not 0 for each form that it can catch. For a form that the shell cannot report, for example a nonlast `a && b` line under `set -e`, state in the text how to join the commands, and exclude that form. Check: each probe gives a status that is not 0, or the text excludes its form and the joined form of the same commands gives a status that is not 0.

## Related lessons

[[probe-each-exit-of-an-external-tool-that-agent-text-branches-on]]
[[return-the-safe-result-for-a-known-proof-blind-spot]]
