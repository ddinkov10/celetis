---
{
  "schema": 1,
  "name": "confirm-the-mcp-path-of-a-fixture-engine-by-a-call-with-a-new-parameter",
  "description": "A Windows replay fixture of #457 put a POSIX shim of the lane engine first on PATH; command -v gave the shim, but the plugin MCP server of Claude Code started the installed celetis.cmd, and each MCP call ran the installed engine",
  "tags": [
    "test",
    "e2e",
    "platform-quirk",
    "false-negative"
  ],
  "date": "2026-12-07",
  "status": "active",
  "source": "The verify session of #457 (ddinkov10/celetis), Verify V0 on lane commit a78a8bb981a4e9635414ebdbf794103ab640e4a9",
  "incidents": [
    {
      "id": "c8e64483-5d31-4ac2-9198-0412e68b5236",
      "date": "2026-12-07",
      "action": "Task 3 of #457 built a replay fixture whose only lane-engine shim was the POSIX file F/bin/celetis, and the plan (fact F4) stated that the plugin MCP server starts celetis from PATH, so the MCP form reaches the lane engine. The target check of the fixture ran command -v celetis in the shell only.",
      "expected": "Each path by which a fixture session reaches the engine under test, the shell and the plugin MCP server, runs that engine, and the target check proves each path with a call that only that engine accepts.",
      "observed": "In a Claude Code control session, command -v celetis printed the fixture shim and the shell form printed the new --since header, but the MCP call with since failed: first 'Input validation error: Invalid arguments for tool lesson-store_index: Unrecognized key: \"since\"'; after a celetis.cmd shim of the lane engine was added, 'celetis: the installed engine does not serve contract 21 of the tools of this session; start a fresh session' (exit 3). With a temporary installation under CELETIS_HOME that holds a copy of the lane commit, the same call gave exit 0 and the --since header.",
      "source": {
        "kind": "tool-output",
        "excerpt": "CALL Bash command -v celetis -> /tmp/celetis-457-w-v0/bin/celetis; CALL mcp__plugin_celetis_celetis__lesson-store_index {page:1, since:HEAD} -> Unrecognized key: \"since\"; then -> {\"code\":3,\"class\":\"prerequisite\",\"stderr\":\"celetis: the installed engine does not serve contract 21 of the tools of this session; start a fresh session\"}",
        "reference": "https://github.com/ddinkov10/celetis/issues/457"
      },
      "inference": "Inferred: a native Windows process (Claude Code) resolves the command of an MCP server by PATHEXT, so it finds celetis.cmd of the real installation and not the extensionless POSIX shim. Read in the source: pickEngine of engine/lib/mcp/engine.ts runs each MCP call of a checkout that is not a Celetis source checkout with the installed engine under CELETIS_HOME, and refuses when that engine does not serve the contract of the session. So a .cmd shim alone is not sufficient; the fixture needs a temporary installation. Uncertain: whether the earlier V6 runs of this build used the MCP path or the shell path.",
      "diagnosis": [
        "wrong-or-incomplete-rule"
      ],
      "revision": "a78a8bb981a4e9635414ebdbf794103ab640e4a9",
      "brief": "Plan of #457, Task 3, Lesson rules: `.celetis/lessons/put-the-posix-form-of-a-folder-on-a-git-bash-path.md` Put the POSIX form of a folder on a Git Bash PATH; plan fact F4: the MCP server of the plugin starts `celetis --agent claude mcp` from PATH.",
      "lesson": {
        "name": "put-the-posix-form-of-a-folder-on-a-git-bash-path",
        "revision": "c9dc4a3a5c99301be2c8352e114beeff8f23ae46",
        "digest": "408353141e3ec5f8c6f4f98295ae210fc748209f0490d249f9847dcb7edc8beb"
      }
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "7bb79e04-5675-4cb9-a1bf-3e6a94a1178d",
      "requestDigest": "f833155c683a9aeaa4bbb060f47fcd9ba4d00e605c4b27b954d4ee183f8ce1d5",
      "date": "2026-12-07",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #457; claude child opus/high\n\nApprove (reviewer rules: approve a proposal that no rule rejects, merges, replaces, or skips). The incident is observed tool output of Verify V0 of #457: `command -v celetis` printed the fixture shim, while the MCP call lesson-store_index with `since` failed with `Unrecognized key: \"since\"`, then exited 3 with `the installed engine does not serve contract 21 of the tools of this session`; a temporary installation under CELETIS_HOME made the call exit 0. The source agrees: pickEngine of engine/lib/mcp/engine.ts runs a checkout that is not a Celetis source checkout with the installed engine, and refuses with that line when the installed engine does not serve the contract of the session. No live or historical lesson holds the incident or states the rule: put-the-posix-form-of-a-folder-on-a-git-bash-path covers the form of a PATH entry in Git Bash, check-retained-verification-fixtures-against-current-boundaries the reuse of a retained fixture, and distinguish-capability-catalog-from-execution an advertised capability; the proposal links them. The PATHEXT cause stays labeled as inference. The rule states applicability, action, and check; the temporary installation is a scratch engine copy, not a separate signed-in host installation, so it agrees with the host-check rules of AGENTS.md. The tags are in the vocabulary. The rule adds a check, weakens none, widens no permission, and adds no network or credential act.",
      "related": [
        "confirm-the-mcp-path-of-a-fixture-engine-by-a-call-with-a-new-parameter"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "A shared fixture helper that writes a temporary installation of the engine under test under CELETIS_HOME and makes one MCP call with a new parameter before the first scenario. This structural work needs separate authorization; this review changes lesson data only."
      }
    }
  ]
}
---
# Confirm the MCP path of a fixture engine by a call with a new parameter

## What happened

The replay fixture of #457 put a POSIX shim of the lane engine first on PATH. In a Claude Code control session, `command -v celetis` printed the shim, and the shell form of `lesson-store index --since HEAD 1` printed the new header. The MCP call `lesson-store_index` with `since` failed: the tool had no `since` parameter. After a `celetis.cmd` shim of the lane engine was added, the call exited 3: the installed engine does not serve contract 21. A temporary installation under `CELETIS_HOME` with a copy of the lane commit made the call exit 0 with the new header.

## Root cause

Inferred: on Windows, Claude Code finds the command of an MCP server through PATHEXT, so it starts `celetis.cmd`, not the extensionless shim. Read in the source: outside a Celetis source checkout, the MCP server runs each call with the installed engine under `CELETIS_HOME` (`pickEngine`). The shell check `command -v` proves only the shell path.

## Fix

Proposed, not enforced: a fixture that puts an engine under test on PATH gives each session a temporary installation of that engine under `CELETIS_HOME`, and its target check makes one MCP call with a parameter that only the engine under test accepts. A structural follow-up is a shared fixture helper that writes the temporary installation and runs that MCP call before the first scenario; it needs separate authorization. The rule stays text until then, because each fixture is a scratch file.

## Detection signature

An MCP call fails with `Unrecognized key` for a new parameter, or exits 3 with `the installed engine does not serve contract <n> of the tools of this session`, while the shell form of the same command succeeds.

## Rule

Applies when a check runs host sessions against an engine that is not the installed engine, and a session can reach the engine through the plugin MCP server. Action: give the sessions a temporary installation of the engine under test (`CELETIS_HOME` with the real shim forms and a copy of the tested commit), and do not rely on a POSIX shim on PATH for the MCP path. Before the first scenario, make one MCP call with a parameter or form that only the engine under test accepts. Check: the evidence holds that MCP call with exit 0 and its new output, beside the `command -v` line of the shell path.

## Related lessons

[[put-the-posix-form-of-a-folder-on-a-git-bash-path]]
[[check-retained-verification-fixtures-against-current-boundaries]]
[[distinguish-capability-catalog-from-execution]]
