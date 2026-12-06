---
{
  "schema": 1,
  "name": "name-the-act-for-an-empty-list-when-agent-text-builds-a-command-from-it",
  "description": "Agent text that builds a command call with one argument for each list item names the act for an empty list when the command refuses zero items.",
  "tags": [
    "process"
  ],
  "date": "2026-12-06",
  "status": "active",
  "source": "Final whole-branch review of the build of #449, 2026-12-06",
  "incidents": [
    {
      "id": "df8d1364-8cf6-4a8b-a16d-f3d31340fab6",
      "date": "2026-12-06",
      "action": "Task 2 of #449 rewrote \"Refresh\" step 1 of task-lessons.md to run `lesson-store rule` with one `--name` for each carried lesson, and \"The finding\" step 2 with one `--name` for each selected title, with no act for zero names.",
      "expected": "Each step that builds a command call from a list names the act for an empty list, because `lesson-store rule` with no `--name` exits 2 and the same module calls a nonzero exit of a lesson read a context problem that stops the task.",
      "observed": "The final reviewer reported the missing branch with the observed exit 2, and a reading case on the built text named the open point \"The file does not say what `rule` does with zero names.\"",
      "source": {
        "kind": "tool-output",
        "excerpt": "Final reviewer (opus, 2026-12-06): \"step 1 says 'Run `... lesson-store rule` ... Give one `--name <name>` for each lesson that the plan or an earlier brief ... carries'. A task with no lesson section is normal. CLI: `lesson-store --agent claude rule` prints `lesson-store: lesson-store: usage: ...` and exits 2. MCP: `{name:[]}` is refused with `lesson-store_rule: the input matches no form`. :55 says 'A nonzero exit of a lesson read ... is a context problem. ... stop'.\" Reading case on the built text (sonnet): \"I infer that the `rule` read is skipped. The file does not say what `rule` does with zero names.\"",
        "reference": "https://github.com/ddinkov10/celetis/issues/449 (lane feat/449-intent-the-lessons-of-a-lane, fix commit 3c34b0a)"
      },
      "inference": "Inferred: the builder probed the zero-name exit (probe case invalid-name-before-read: `rule` with no `--name` exits 2 with the usage line) but wrote branches only for the entries that the command returns, not for an input that the text itself can give. Alternative: the reader agents inferred the skip, so the wrong act may not have happened in practice; the text still left it to inference.",
      "diagnosis": [
        "wrong-or-incomplete-rule"
      ],
      "revision": "7932bf0",
      "brief": "The rule set of Task 2 carried probe-each-exit-of-an-external-tool-that-agent-text-branches-on, which covers each branch that the text names, not an input list that the text can leave empty.",
      "lesson": {
        "name": "probe-each-exit-of-an-external-tool-that-agent-text-branches-on",
        "revision": "33f4611",
        "digest": "286899ac1837d842d54ad7d49c1a70f90121ca132148305acb6a67bcc9c8c840"
      }
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "adf35ef5-d0d3-4acf-9193-62ddb0a58737",
      "requestDigest": "c0629b7c8af827420ffc2836e394cf97f5960ec7b10e915c4b088e6c727b974f",
      "date": "2026-12-06",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #443; claude child opus/high\n\nApprove (reviewer rules): the proposal has observed tool-output evidence from the final review of #449 (`lesson-store rule` with no `--name` exits 2 with its usage line, and a reading case on the built text named the open point about zero names). Its rule states applicability, action, and check. It widens no permission, weakens no check or gate, adds no network or credential act, and agrees with the skill writing-for-agents and with the active lesson probe-each-exit-of-an-external-tool-that-agent-text-branches-on, which covers the outputs that the text branches on but not an empty input list that the text gives. No live or historical lesson holds its incident or states its rule. The cause stays labeled as inference with its alternative.",
      "related": [
        "name-the-act-for-an-empty-list-when-agent-text-builds-a-command-from-it"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text: whether a list that agent text builds can be empty is a judgment about its callers. This review changes lesson data only."
      }
    }
  ]
}
---
# A step that builds a command from a list names the act for an empty list

## What happened

In the build of #449, "Refresh" step 1 of `task-lessons.md` told the session to run `lesson-store rule` with one `--name` for each carried lesson, and "The finding" step 2 with one `--name` for each selected title. A task with no carried lesson is normal. `lesson-store rule` with no `--name` exits 2 with its usage line, and the same module calls a nonzero exit of a lesson read a context problem that stops the task. The final reviewer found the gap. A reading case on the built text skipped the call by inference and said "The file does not say what `rule` does with zero names."

## Root cause

Inferred: the probe of the build covered the zero-name exit, but the text was written from the states that the command returns, not from the inputs that the text can give it. The carried lesson on tool exits covers each branch that the text names, so it did not ask for the empty list.

## Fix

The fix commit of #449 added "When the plan and the earlier briefs carry no lesson, skip steps 1 and 2." and "With no selected name, skip steps 2 and 3". Proposed prevention: this rule. It stays text, because whether a list can be empty is a judgment about the callers; no structural check is proposed.

## Rule

Applies when agent text tells a session to build a command call with one argument for each item of a list (names, paths, files), and the command refuses a call with no such argument or the text treats its refusal as a stop. Action: name the act for an empty list in the same step, for example to skip the call, and run a reading case whose input has an empty list. Check: the step has a sentence for the empty list, and a reading case with an empty list gives that act and names no open point.

## Related lessons

[[probe-each-exit-of-an-external-tool-that-agent-text-branches-on]]
