---
{
  "schema": 1,
  "name": "keep-text-of-other-people-out-of-a-printed-command",
  "description": "Two repairs of a printed gh command still let label text of the tracker run in the shell of the person who copies the line",
  "tags": [
    "refix",
    "process"
  ],
  "date": "2026-12-20",
  "status": "active",
  "source": "The implement session of #540 on Claude Code, Task 11 (security review), 2026-12-20",
  "incidents": [
    {
      "id": "a8837af6-3a42-4a1b-8f65-2373b2c8d0da",
      "date": "2026-12-20",
      "action": "In Task 11 of #540, the first two repairs of the line `complete it by hand` of engine/issue.ts left label text of the tracker where a shell can run it: 99eea2fb quoted the labels for a POSIX shell only, and b7737874 put the raw label text after the printed gh command and a semicolon.",
      "expected": "No text of a label that is not plain follows the start of the printed command, and the safety depends on no quoting rule of one shell.",
      "observed": "A reviewer ran the printed text of b7737874 from gh to the end in sh, bash, and zsh with a stub gh. The label `domain:x;touch PWNED` made the file PWNED in all three.",
      "source": {
        "kind": "tool-output",
        "excerpt": "gh issue edit 12 --remove-label domain:legacy; remove the label domain:x;touch PWNED\nremove: command not found",
        "reference": "ddinkov10/celetis#540, commits 99eea2fb, b7737874, 007b8aad"
      },
      "inference": "Likely cause: each repair made the label text safe by its form (quotes, then prose) and did not check its place in the line that a person copies. The cmd and PowerShell part of the first repair is source reading, not a run.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "b7737874"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "48ef6ee0-26f9-4e94-bf1d-53fe33a18ac5",
      "requestDigest": "bfb62aa985e2158f81c126eef5ab22368377e07d86f7594cc1125cc53f361ce2",
      "date": "2026-12-20",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #540; claude child opus/high\n\nApprove (reviewer rule: approve a proposal that no rule rejects, merges, replaces, or skips). The evidence is retained tool output, and this review repeated the probe: with a stub gh, the printed text of b7737874 from gh to the end of the line made the file PWNED in sh, bash, and zsh, and the command text of 007b8aad made no file. This review also read ghSteps in the lane: it puts only a plain label into the command, and the command is last. The rule states applicability, action, and check. It widens no permission, weakens no check, adds no network or credential act to the product, and agrees with the principle boundary-discipline. It is not a merge: list-each-server-value-that-a-printed-line-holds sends each external value of a line through a filter for control characters and length, and this rule governs the place and the form of a value beside a command that a person copies. No live or historical lesson holds the incident. Known limit: the check covers a copy from the start of the command, not a copy of the whole line with its words. The cmd and PowerShell part stays labeled as source reading, and the cause stays an inference.",
      "related": [
        "keep-text-of-other-people-out-of-a-printed-command"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The unit test of ghSteps in engine/lib/setup/labels.test.ts holds the rule for the issue command. No general check is known, because the origin of a printed value needs judgment."
      }
    }
  ]
}
---
# Keep text of other people out of a printed command, and print nothing after the command

## What happened

In Task 11 of #540, `engine/issue.ts` printed a `gh` command that a person completes by hand, with label text of the tracker in it. The first repair (99eea2fb) quoted each label for a POSIX shell, but the product also supports cmd and PowerShell. The second repair (b7737874) put each label that is not plain in prose after the command and `; `. A reviewer ran the text from `gh` to the end of the line in sh, bash, and zsh with a stub `gh`: the label `domain:x;touch PWNED` made the file. The third repair (007b8aad) prints the prose first and the command last, and the same probe ran no label text.

## Root cause

Inference: both repairs made the text safe by its form and did not check its place in the line that a person copies. The cmd and PowerShell part of the first repair is source reading, not a run.

## Fix

Proposed prevention: the rule below. `ghSteps` of `engine/lib/setup/labels.ts` holds it for the issue command, with a unit test. No check finds other printed commands, because the origin of a value needs judgment, so the rule stays text.

## Rule

Applies when a program prints a command for a person to run, and a value of it comes from a tracker, a file, or another person. Put the value into the command only when its whole text matches a plain pattern that needs no quotes in each supported shell. Name each other value in words before the command, and print nothing after the command. Check: run the text from the start of the command to the end of the line, with a stub program and a value such as `x;touch PWNED`, and see that no file appears.
