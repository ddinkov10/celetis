---
{
  "schema": 1,
  "name": "take-each-identity-value-of-a-fake-host-from-its-real-reader",
  "description": "A plan gave a synthetic host the status app claude, and the step end, which reads claude-code, never ended a session",
  "tags": [
    "test",
    "false-negative",
    "platform-quirk"
  ],
  "date": "2026-12-08",
  "status": "active",
  "source": "verify session of ddinkov10/celetis#156, rebuild of the lab fixture of Task 8",
  "incidents": [
    {
      "id": "11461ac3-f1ee-4018-baa2-a02349679ca1",
      "date": "2026-12-08",
      "action": "Task 8 of the plan of #156 told the synthetic Claude host of the lab fixture to report its status as `\\x1b]7501;state=working:app=claude\\x1b\\\\` (the task facts of Task 8), and the Verify fixture first used that value.",
      "expected": "The synthetic host reports the status that the step end of the daemon accepts as the status of a Claude step, so the daemon ends the session at its idle turn as it ends a real Claude Code session.",
      "observed": "The session reported `done`, and the daemon never sent `/exit`. `sessionTurn` in `engine/lib/run/activities.ts` returns null when `view.host !== host`, and `readTerminal` maps the status app through `hostAdapter(host).app`, which is `claude-code` for Claude. With `app=claude-code` the step end sent `/exit` and the host exited 0.",
      "source": {
        "kind": "tool-output",
        "excerpt": "claude.log: `#5824aff report done` and no `typed \"/exit\"` line for 15 s; hc get: `\"status\":\"done\"`; after the fix: `#d7e2e8f typed \"/exit\\n\"`, `#d7e2e8f exit 0`; engine/lib/terminal/terminal.ts:46 `const hostOf = (app: unknown): Host | null => hosts.find((host) => hostAdapter(host).app === app) ?? null;`",
        "reference": "https://github.com/ddinkov10/celetis/issues/156#issuecomment-7515077877"
      },
      "inference": "The plan took the value from the form that the engine writes for its own hold status (`app=celetis-hold`) and the host name, not from the reader of the status. Uncertain: the implement session may have used another value in its own fixture, which this container did not have.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "637bf27f29ea47c4f9a0ad6161e6daf16a7792a1"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "2ca4d979-3045-4bd1-b9e5-adb8de911c6c",
      "requestDigest": "b9073ed6d068d81a905a3ae61e647fda901b4ddc22ea8182b4c59400a2cb7ef2",
      "date": "2026-12-08",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #156; claude child opus/high\n\nEdit, then approve (reviewer rules: Approve, with Edit first when its text needs a correction). The proposal has observed tool-output evidence (claude.log with no typed /exit line under app=claude, and /exit with exit 0 under app=claude-code), and its rule states applicability, action, and check; it widens no permission, skips no check, and adds no network or credential act. No live or historical lesson holds its incident or states its rule: derive-fixture-state-from-real-producers covers derived state of a fixture from real producers, derive-plan-oracle-values-from-real-producers covers expected oracle values, and probe-real-tool-semantics-behind-fakes covers the target inputs of a faked tool. Correction: a value taken only from the product reader can hide a mismatch between that reader and the real program that the fake stands for, which probe-real-tool-semantics-behind-fakes and take-a-native-result-shape-from-a-recorded-real-call guard against; the edit adds one recorded real emission when the check can run the real program, else an explicit not-confirmed label, so that the rules stay compatible. The edit also links take-a-native-result-shape-from-a-recorded-real-call. Evidence, incidents, tags, and description are unchanged.",
      "related": [
        "take-each-identity-value-of-a-fake-host-from-its-real-reader"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "No structural follow-up beyond the prevention that the lesson body names as proposed; this review changes lesson data only."
      }
    }
  ]
}
---
# Take each identity value of a fake host from the code that reads it

## What happened

The plan of #156 described a synthetic Claude Code host for a lab fixture. Its task facts gave the status report `\x1b]7501;state=working:app=claude\x1b\\`. A fixture built from that value started real step sessions, but the daemon never ended one at its idle turn: the step end found no current turn, because `readTerminal` maps the status app with `hostAdapter(host).app`, which is `claude-code`. With `app=claude-code` the step end sent `/exit` and the session ended as a real one does.

## Root cause

Inferred: the plan named the value from the host name and from the form of another status that the engine writes, and read no code that consumes the value. Alternative: the implement session used another value that was not recorded.

## Fix

Proposed prevention, not enforced: before a fake host, a fake tool, or a fixture writes an identity value (an app name, a host name, a session ID form, a transcript row), find the code that reads that value in the target and copy the value from it, with its file and line in the fixture. When the real program that the fake stands for can run in the check, one recorded real emission confirms that the reader value is the value that the real program writes. Only a run of the behavior can confirm the value, so the rule stays text.

## Detection signature

A fixture session reports an idle or done status, and the daemon never sends the exit request; `hc get` shows the status, and the step-end record is absent or `checking`.

## Rule

Applies when a plan, a fixture, or a probe makes a fake host, tool, or service emit an identity value that the product reads (a status app, a host or agent name, an ID format, a record field). Action: find each reader of the value in the product code, and take the value from that reader, citing its file and line; do not derive it from a name or from another value of the same kind. When the check can run the real program that the fake stands for with no network or credential act that the task does not already permit, record one real emission of the value and confirm that it equals the reader value; else name the value in the report as taken from the reader and not confirmed against the real program. Check: the fixture names the reader file and line of each identity value, the report gives the recorded real value or that label for each one, and one control run shows the reader accepting the value (for example the step end sends its exit request to the fake host).

## Related lessons

[[probe-real-tool-semantics-behind-fakes]]
[[derive-fixture-state-from-real-producers]]
[[take-a-native-result-shape-from-a-recorded-real-call]]
