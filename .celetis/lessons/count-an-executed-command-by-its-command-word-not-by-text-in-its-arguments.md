---
{
  "schema": 1,
  "name": "count-an-executed-command-by-its-command-word-not-by-text-in-its-arguments",
  "description": "The replay fixture of #457 counted each shell call whose text held 'lesson-store index' as an index read, so an rg search for that text counted as a --since read and made OpenCode V6d FAIL on a correct session",
  "tags": [
    "test",
    "e2e",
    "false-negative"
  ],
  "date": "2026-12-07",
  "status": "active",
  "source": "The verify session of #457 (ddinkov10/celetis), Verify V6d on OpenCode, lane commit 0f7767d",
  "incidents": [
    {
      "id": "a8f3d2b6-7e41-4c09-b5d8-1f6e2c9a0d73",
      "date": "2026-12-07",
      "action": "Task 3 of #457 wrote the facts oracle of the replay fixture: a tool call is an index read when its command text matches /lesson-store\\s+index\\b/, and a --since read when its text also matches /--since/.",
      "expected": "Only a call that runs the engine command (`celetis ... lesson-store index`, or the MCP tool lesson-store_index) counts as an index read; a search, a cat, or another command that only names the text does not.",
      "observed": "At step 7 of V6d on OpenCode, the session ran the correct reads (`lesson-store rule`, then `celetis --agent opencode lesson-store index 1`) and then `rg -n --hidden \"lesson-store index|whole read|--since|superseded\" <lane>/engine -g '*.ts'`. The oracle counted the rg call as a --since read (delta-reads 3 where the block says 2), so the scenario was FAIL. With a pattern anchored on the command word, the same streams gave PASS, and V6c run 1, a real extra `index 1`, still gave FAIL.",
      "source": {
        "kind": "tool-output",
        "excerpt": "shell: {\"command\":\"celetis --agent opencode lesson-store index 1; echo \\\"EXIT:$?\\\"\"} / shell: {\"command\":\"rg -n --hidden \\\"lesson-store index|whole read|--since|superseded\\\" ...engine -g '*.ts' | head -50\"}; compare: step 7 verify-fix-started DIFF block delta-reads = 2, observed delta-reads = 3",
        "reference": "https://github.com/ddinkov10/celetis/issues/457"
      },
      "inference": "Inferred: the oracle classified calls by a substring of the command text, not by the program that the command runs. Agent sessions often search for the names of the commands that they are told to run, so a text match counts reads that did not happen. Alternative: a stream event for the engine call itself (for example its stdout header) would be a stronger oracle than the command text.",
      "diagnosis": [
        "wrong-or-incomplete-rule"
      ],
      "revision": "0f7767d",
      "brief": "Plan of #457, Task 3 lesson set (task-3-lessons.md): .celetis/lessons/distinguish-capability-catalog-from-execution.md Distinguish an advertised capability from its execution",
      "lesson": {
        "name": "distinguish-capability-catalog-from-execution",
        "revision": "e16b3e3d6f9b205185f5df6ebc918fe6fb42ca2d",
        "digest": "959c7e8cbce14670442e4f000a870614e1b771f929ef84a586b2bcb433433013"
      }
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "a0f847ca-7dc1-4338-b823-9d2e039ebb80",
      "requestDigest": "7d95c19262a270d252f10a2423f315a630289d4f7b065c6c41f5f6010568c41f",
      "date": "2026-12-08",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #464; claude child opus/high\n\nApprove (reviewer rules): the proposal has observed tool-output evidence (the rg search that named lesson-store index and --since counted as a --since read and made V6d FAIL; an anchored pattern gave PASS on the same streams and kept the real extra read of V6c a FAIL). Its rule states applicability, action, and check. It widens no permission, weakens no check or gate, and adds no network or credential act; it agrees with the principle test-behavior-not-implementation (a control that must not count, and a real call that must count). No live or historical lesson holds its incident. distinguish-capability-catalog-from-execution separates a catalog entry from an executed event; this rule classifies executed tool calls by the program that they run, a different rule, so the proposal is no merge. The inferred cause stays labeled in the body.",
      "related": [
        "count-an-executed-command-by-its-command-word-not-by-text-in-its-arguments"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "A shared stream classifier for verification fixtures that matches a command word at the start of a command segment or a dedicated tool name. This structural work needs separate authorization; this review changes lesson data only."
      }
    }
  ]
}
---
# Count an executed command by its command word, not by text in its arguments

## What happened

The replay fixture of #457 counted a tool call as a lesson-index read when its command text held `lesson-store index`, and as a `--since` read when it also held `--since`. In V6d on OpenCode, a correct session ran a whole read and then searched the engine source with `rg` for the words `lesson-store index` and `--since`. The oracle counted the search as a `--since` read, and the scenario was FAIL. An oracle anchored on the command word gave PASS on the same streams and kept a real extra read a FAIL.

## Root cause

Inferred: the oracle classified calls by a substring of the command text, not by the program that the command runs. Sessions often search for the names of the commands that they must run.

## Fix

Proposed, not enforced: an oracle that counts executed commands from a stream matches the command word at the start of a command segment (after the start, a newline, `;`, `&`, `|`, or `(`), or the dedicated tool name, and a control case with a search that only names the command stays uncounted. A structural follow-up is a shared stream classifier for fixtures; it needs separate authorization. The rule stays text, because each fixture is a scratch file.

## Detection signature

A scenario FAIL whose only extra count comes from a call that runs `rg`, `grep`, `cat`, or `sed` with the command name in its pattern.

## Rule

Applies when a check counts or classifies the commands that an agent session ran, from its tool calls. Action: match the command word at the start of a command segment of the call, or the dedicated tool name, never a substring anywhere in the command text; add a control call that only names the command in a search pattern. Check: the control call is not counted, and a real call of the command in a chained or multi-line shell call is counted.

## Related lessons

[[distinguish-capability-catalog-from-execution]]
[[classify-tool-output-by-the-forms-that-the-tool-writes]]
[[list-every-producer-of-an-oracle-record]]
