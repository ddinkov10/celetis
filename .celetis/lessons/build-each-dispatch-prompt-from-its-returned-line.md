---
{
  "schema": 1,
  "name": "build-each-dispatch-prompt-from-its-returned-line",
  "description": "The implement session of #409 built the verify-4 reviewer prompt by string replacements on the verify-3 prompt, a replacement dropped the issued CAP line, and dispatch report stopped the task with a setup mismatch (exit 6)",
  "tags": [
    "process"
  ],
  "date": "2026-11-29",
  "status": "superseded",
  "source": "The implement session of #409 on Claude Code, the verify-4 task review, 2026-11-29",
  "incidents": [
    {
      "id": "4d719ac7-2ff6-432c-85ce-c4075001c907",
      "date": "2026-11-29",
      "action": "The coordinator made the verify-4 reviewer prompt with a chain of .replace() calls on the verify-3 reviewer prompt; one call removed the old CAP line and the next one found no CAP line to replace, so the prompt started with an empty line and the reviewer ran.",
      "expected": "The first line of each child prompt equals the line that dispatch returned for that dispatch (plugin dispatch.md, \"The task loop\").",
      "observed": "dispatch report printed: dispatch: setup: dispatch f6377e7f-e9d3-411c-8f80-9fde1467bcff: the first message line must equal the issued CAP line [exit 6], and each later act of verify-4 exits 6.",
      "source": {
        "kind": "tool-output",
        "excerpt": "{\"status\":\"setup\",\"task\":\"verify-4\",\"reason\":\"dispatch f6377e7f-e9d3-411c-8f80-9fde1467bcff: the first message line must equal the issued CAP line\"}"
      },
      "inference": "Inferred: reusing an earlier prompt by text replacement hides a dropped or stale line; a check of the first line against the returned line before the spawn would have caught it. Alternative: none found.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "8da257a92795899c90db54d5ca03ebea392b0bfb"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "4b97150b-e371-4cdb-94f0-cca673933884",
      "requestDigest": "614b7b64c0a8f8be9983ae6c9e324587a0225d34cc47438dc4dc7a9f22cf8018",
      "date": "2026-11-30",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #409; claude child opus/high\n\nApprove under the reviewer rules. The proposal has observed tool-output evidence: dispatch report refused the verify-4 reviewer execution of #409 with \"the first message line must equal the issued CAP line\" (exit 6). Its rule states applicability, action, and check. It widens no permission, weakens no check or gate, and adds no network or credential act. It agrees with plugin dispatch.md, \"The task loop\", which says that the returned line goes first in the prompt, unchanged, and that the engine refuses a report whose first line differs; the rule adds a check before the spawn. No live or historical lesson holds its incident. The related active lessons report-the-exact-arguments-of-a-dispatched-call (the report equals the sent prompt) and take-the-spawn-pair-from-each-returned-dispatch (the spawn model and effort) state different rules. The body keeps the cause as an inference.",
      "related": [
        "build-each-dispatch-prompt-from-its-returned-line"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "A structural check before the spawn, for example an engine act that writes the child prompt with the returned line as its first line, so that no session builds the line by text edits. This structural work needs separate authorization; this review changes lesson data only."
      }
    },
    {
      "id": "8002b5c0-f327-4a5c-b771-b717ef95cdb1",
      "requestDigest": "31e6191f48be7bd7dd9c98f92036d6c0876f18985e9621783c16291076eccfb2",
      "date": "2026-12-07",
      "decision": "retire",
      "source": "maintainer request: the approved spec of #459 (https://github.com/ddinkov10/celetis/issues/459), Design 15\n\nthe engine enforces the rule on Claude Code and OpenCode (ADR-0185), and this repository runs no Codex task loop (ADR-0146).",
      "related": [
        "build-each-dispatch-prompt-from-its-returned-line",
        "take-the-spawn-pair-from-each-returned-dispatch",
        "copy-the-native-model-into-a-dispatch-report",
        "report-the-exact-arguments-of-a-dispatched-call",
        "give-each-probe-dispatch-run-its-own-session-id"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The engine enforces each rule on Claude Code and OpenCode; no follow-up."
      }
    }
  ],
  "reason": "the engine enforces the rule on Claude Code and OpenCode (ADR-0185), and this repository runs no Codex task loop (ADR-0146)."
}
---
# Build each dispatch prompt from its returned line

## What happened

In the implement session of #409, the coordinator made the reviewer prompt of the fix task verify-4 by text replacements on the prompt of verify-3. A replacement removed the CAP line, so the prompt started with an empty line. The reviewer ran, and `dispatch report` refused the execution with a setup mismatch (exit 6). Each later act of that task exits 6 in the session.

## Root cause

Inferred: a prompt copied from an earlier dispatch and changed by replacement can lose or keep a line that each dispatch must set anew. Nothing checked the first line before the spawn.

## Fix

Proposed: build each child prompt from the `line` that `dispatch` returned, as its first line, and assert before the spawn that the first line of the prompt equals that line. The engine already enforces the rule after the call; the check before the spawn keeps a worker from running on a refused dispatch.

## Rule

Applies when a session spawns or resumes a child for a ready dispatch. Action: write the returned `line` as the first line of a new prompt or message, not by a replacement in an earlier prompt, and compare the first line of the prompt with `line` before the call. Check: the first line of each sent prompt equals the returned `line`, and `dispatch report` accepts each execution.
