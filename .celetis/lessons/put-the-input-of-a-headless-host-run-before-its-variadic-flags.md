---
{
  "schema": 1,
  "name": "put-the-input-of-a-headless-host-run-before-its-variadic-flags",
  "description": "Put the input of a headless host run before each flag that takes a list of values",
  "tags": [
    "test",
    "platform-quirk",
    "process"
  ],
  "date": "2026-12-07",
  "status": "active",
  "source": "Build of #462, Task 4 implementer report (celetis worker, sonnet/medium), received by the implement coordinator session",
  "incidents": [
    {
      "id": "7c2f3bf1-53d1-4181-ae62-5a220e2c9e12",
      "date": "2026-12-07",
      "action": "The plan of #462 gave the reading-case command as `claude -p --plugin-dir <lane>/plugins/celetis --disallowedTools Bash Write Edit NotebookEdit mcp__plugin_celetis_celetis \"<case input>\"`, with the case input after `--disallowedTools`.",
      "expected": "The headless Claude Code run receives the case input as its prompt.",
      "observed": "The Task 4 implementer reported that a `claude -p` call whose prompt came after `--disallowedTools` lost the prompt: the flag took the prompt as one more tool name. It put the prompt first, and cases H1-H7 then ran.",
      "source": {
        "kind": "tool-output",
        "excerpt": "Task 4 report: \"a `claude -p` call whose prompt came after `--disallowedTools` (the variadic flag took the prompt as a tool name)\". `claude --help` (2.1.337): \"--disallowedTools, --disallowed-tools <tools...>  Comma or space-separated list of tool names to deny\"."
      },
      "inference": "The `<tools...>` argument of `--disallowedTools` takes each following word, so a positional prompt after it becomes a tool name. Uncertain: the exact symptom of the failed run (an empty prompt or an error) is not retained; only the implementer's statement and the help text are.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "654145c8fcfe2afe06a3c2759db3ebf61d4ee824"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "9bd428c0-f74e-4760-a22a-0da30da6be30",
      "requestDigest": "dc0a215f563d84540cb1fd9d0e85e800df2a2215f81c538829575a497c3847aa",
      "date": "2026-12-08",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #462; claude child opus/high\n\nApprove under the reviewer rules. The proposal has observed tool-output evidence: the Task 4 implementer report of #462 that a `claude -p` prompt after `--disallowedTools` was taken as a tool name, and the `claude --help` text that shows `--disallowedTools, --disallowed-tools <tools...>`; the review saw the same variadic form in `claude --help` of Claude Code 2.1.339. The cause stays labeled as inference with its uncertainty. The rule states applicability, action, and check. It widens no permission, weakens no check or gate, adds no network or credential act, and contradicts no project instruction, skill, or principle: no agent text of the plugin names these flags, and the related lesson run-a-reading-check-on-the-host-session-that-reads-the-text gives only the `claude -p --plugin-dir` prefix, which the rule keeps. No live or historical lesson holds its incident or states its rule, so it is not a merge or a duplicate. Its tags test, platform-quirk, and process are in the tag vocabulary.",
      "related": [
        "put-the-input-of-a-headless-host-run-before-its-variadic-flags"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "A check of the plan text that refuses a `claude -p` command with a quoted input after `--disallowedTools` or `--allowedTools`, as the Fix names. This structural work needs separate authorization; this review changes lesson data only."
      }
    }
  ]
}
---
# Put the input of a headless host run before each flag that takes a list of values

## What happened

The plan of #462 gave each reading case the command `claude -p --plugin-dir <lane>/plugins/celetis --disallowedTools Bash Write Edit NotebookEdit mcp__plugin_celetis_celetis "<case input>"`. In Task 4 of the build, the implementer reported that a run with the input after `--disallowedTools` lost its prompt, because the flag took the input as one more tool name. With the input put directly after `-p`, the cases H1-H7 ran. `claude --help` (Claude Code 2.1.337) shows the flag as `--disallowedTools, --disallowed-tools <tools...>`.

## Root cause

Inference: a flag with a `<values...>` argument takes each following word until the next flag, so a positional input after it is not the prompt. The plan copied the command form `claude -p --plugin-dir ...` of the lesson [[run-a-reading-check-on-the-host-session-that-reads-the-text]] and appended the flag and the input. Uncertain: the exact output of the failed run is not retained.

## Fix

Proposed prevention: write the input of a headless host command directly after `-p`, before each flag that takes a list of values. Proposed structural follow-up, which needs separate authorization: a check of the plan text that refuses a `claude -p` command with a quoted input after `--disallowedTools` or `--allowedTools`. The rule stays text until then.

## Detection signature

A headless run answers with no relation to the case input, or reports a missing prompt, while the command line holds the input after `--disallowedTools`.

## Rule

Applies when a plan, a brief, or a check writes a headless host command (for example `claude -p`) with a flag that takes a list of values. Action: put the input directly after `-p`, before each such flag. Check: in each written command, no quoted input follows `--disallowedTools` or `--allowedTools`.

## Related lessons

[[run-a-reading-check-on-the-host-session-that-reads-the-text]]
