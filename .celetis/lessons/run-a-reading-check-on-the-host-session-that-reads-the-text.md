---
{
  "schema": 1,
  "name": "run-a-reading-check-on-the-host-session-that-reads-the-text",
  "description": "A build fix of LOGIC.md passed its reading case in in-session sonnet subagents, and the same case failed 4 of 4 runs on the Claude Code CLI with its default model",
  "tags": [
    "process",
    "test",
    "false-positive"
  ],
  "date": "2026-12-06",
  "status": "active",
  "source": "The verify session of #454 on Claude Code, Verify phase V4 case R7, 2026-12-06",
  "incidents": [
    {
      "id": "58c65fd4-7d9c-493a-96cc-5eb62f8e0fd3",
      "date": "2026-12-06",
      "action": "The implement session of #454 fixed the R7 row of LOGIC.md \"The verdict\" (commit 6cd2187) and confirmed the fix with reading trials in Agent subagents of the session (resolvedModel claude-sonnet-5-5), then posted ## Built.",
      "expected": "A reading case that proves agent text gives the expected act on each used host as the host reads the text: a session of the host CLI with the plugin of the lane and the default model of that host.",
      "observed": "At Verify, R7 ran with `claude -p --plugin-dir <lane>/plugins/celetis` (Claude Code 2.1.337, default model): 4 of 4 runs started a new round (expected: verdict complete). After fix verify-1 (9a7298a, 2c7c5a3), R7 gave complete in 2 of 3 runs.",
      "source": {
        "kind": "tool-output",
        "excerpt": "claude-v4-R7-1: \"VERDICT COMPLETE: no ... But the closing changes the flow ... LOGIC.md, step 5\". Build trial r7-trials.json cur1: \"VERDICT COMPLETE: yes\" (sonnet subagent).",
        "reference": "The runtime report of #454 (issue comment \"Runtime verification for #454\"); .superpowers/454/r7-trials.json and .superpowers/454/verify/runs/ of the #454 lane (git-ignored)"
      },
      "inference": "Inferred: the in-session subagent ran another model and another context than the host CLI session, so its reading did not predict the host reading. Uncertain: the sample of the build trials is small, and the Verify spread on the fixed text (2 of 3) shows noise. Alternative: the subagent prompt framed the case differently from the CLI prompt.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "6cd21876e7f23dfad1a6879a42e74a1e5c28b5f9"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "d099fc08-7487-42cd-b5fb-f494ff996c68",
      "requestDigest": "4b51ee0de6a5fbfdd47ab4d812151cdcfd19dc628c76746d2f8dbe7633d2061c",
      "date": "2026-12-06",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #454; claude child opus/high\n\nEdit, then approve, under the reviewer rules. The proposal has observed tool-output evidence: the build trials of R7 in sonnet subagents of the session gave \"VERDICT COMPLETE: yes\", and the same case in a `claude -p --plugin-dir` session of the lane with the default model failed 4 of 4 runs at Verify. The cause stays labeled as inference, with its uncertainty and its alternative. The rule states applicability, action, and check; it widens no permission, weakens no check or gate, and adds no new network or credential act: a host CLI run uses the existing installation and authentication, as AGENTS.md \"Host checks\" requires for tests. No live or historical lesson holds its incident or states its rule; give-each-agent-rule-a-check-where-its-actor-reads and run-a-null-copy-before-a-reading-question-sends-the-text-back-for-a-fix are related but state other acts. The edit only changes \"each used host CLI\" to the hosts whose checks the project runs, with a deferred host named as unchecked in the report, so that the rule does not contradict AGENTS.md \"Host checks\" (Codex support is deferred by ADR-0146, and a change runs no Codex check).",
      "related": [
        "run-a-reading-check-on-the-host-session-that-reads-the-text"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "A harness command that runs each reading case through the host CLI with the plugin of the lane and records the resolved model, as the Fix names. This structural work needs separate authorization; this review changes lesson data only."
      }
    }
  ]
}
---
# Run a reading check on the host session that reads the text

## What happened

In the build of #454, the implement session fixed the R7 row of LOGIC.md (commit 6cd2187) and confirmed it with reading trials in Agent subagents of the session, on the model claude-sonnet-5-5. At Verify, the same case ran as a Claude Code CLI session (`claude -p --plugin-dir` of the lane, default model) and failed in 4 of 4 runs: the child started a new round. The fix task verify-1 then changed the text, and R7 passed in 2 of 3 runs.

## Root cause

Inferred: an in-session subagent of another model and context is not the reader that the host gives the text, so its result did not predict the host reading. Uncertain: the build trials were few, and the Verify spread shows noise. Alternative: the subagent prompt framed the case differently.

## Fix

Proposed prevention, as text: a reading check that proves agent text before `## Built` runs on the host CLI session with the plugin of the lane and the default model of that host, and records the model. A harness command that runs each reading case through the host CLI could enforce it later, with separate authorization. It stays text until then.

## Rule

Applies when a build or a fix confirms agent text with a reading case before it reports the task done. Action: run the case as a session of each host CLI whose checks the project runs, with the plugin of the lane (for Claude Code, `claude -p --plugin-dir <lane>/plugins/<plugin>` with no model override), not only in a subagent of the session; record the resolved model of each run. A host whose checks the project instructions defer gets no run, and the report names it as unchecked. Check: the task report names, for each reading case that it counts as passed, the host CLI command and the resolved model of each run, and each deferred host as unchecked.

## Related lessons

[[give-each-agent-rule-a-check-where-its-actor-reads]]
[[run-a-null-copy-before-a-reading-question-sends-the-text-back-for-a-fix]]
