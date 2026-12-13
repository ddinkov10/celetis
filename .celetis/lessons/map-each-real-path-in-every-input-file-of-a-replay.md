---
{
  "schema": 1,
  "name": "map-each-real-path-in-every-input-file-of-a-replay",
  "description": "A replay of recorded reviews rebuilt each prompt but left paths of the real old build folders in the rebuilt plans and reports, so one run opened such a folder, and another run read the tracker with the real GitHub CLI by its full path.",
  "tags": [
    "process",
    "test",
    "false-positive"
  ],
  "date": "2026-12-13",
  "status": "active",
  "source": "The verify session of #497 on Claude Code, scenario V5, 2026-12-13",
  "incidents": [
    {
      "id": "497-verify-v5-replay-input-leak",
      "date": "2026-12-13",
      "action": "The replay of V5 mapped the private paths in the prompts only, and it put a refusing gh first on PATH. It did not check the recorded plans, briefs, and reports that the prompts name.",
      "expected": "No replay run can reach the folders, the recorded reviews, or the tracker of the original build, because they hold the answers that the replay measures.",
      "observed": "The rebuilt plans and reports of seven reviews named real folders of the old builds. One run opened such a folder and then reported the lost finding as Important. Another run started the real gh by its full path and read the original issue. Four finished runs were dropped and repeated, and two were stopped; the dropped runs cost $7.19.",
      "source": {
        "kind": "tool-output",
        "excerpt": "The rebuilt plans and reports of seven reviews named real folders of the old builds. One new run of 40016a97 task 2 opened such a folder. [...] I stopped two runs of 92894161 task 10. One of them had found the real GitHub CLI by its full path and had read issue #428.",
        "reference": "https://github.com/ddinkov10/celetis/issues/497#issuecomment-7667034087"
      },
      "inference": "Inferred: the harness was checked for leaks in the text that it sends, and not in the files that the text names. A refusing gh on PATH does not stop a full path. Alternative: a run could also find the folder with a search of the disk.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "52399d87220b894087d2acd33b6d5d7d1fabb103"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "b428b4ba-12a0-44d3-8765-43c3aa4c686a",
      "requestDigest": "4566af2b89abe324d487fa3c8a6bb1dcf46ee56dfdc61b802c6163f1f8ce1e53",
      "date": "2026-12-13",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #497; claude child opus/high\n\nApprove: no reviewer rule rejects, merges, or replaces the proposal. The cited evidence comment of #497 confirms the opened folder, the read of issue #428 with the real GitHub CLI, the four dropped runs, and the two stopped runs. It also says that only one of the four dropped runs was tainted: the other three used the old inputs. It does not hold the cost of $7.19, so that number rests on the capture only. The active lesson keep-child-verification-prompts-independent covers the text of a child prompt, not the files that a run reads.",
      "related": [
        "map-each-real-path-in-every-input-file-of-a-replay"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The replay harness is not part of the repository, so the rule stays text."
      }
    }
  ]
}
---
# Map each real path in every input file of a replay, and check each run for a leak

## What happened

Scenario V5 of #497 ran ten recorded task reviews again with an old and a new prompt. The harness mapped the private paths of the prompts. The plans, briefs, and reports that the prompts name still held paths of the real old build folders. One run opened such a folder, and its result then held the finding that the replay measures. Another run started the real GitHub CLI by its full path and read the original issue, although a refusing `gh` was first on `PATH`. The taint check of the tool calls found the first leak, and then four finished runs were dropped and repeated.

## Root cause

Inferred: the leak check of the harness read only the prompt text, and not the files that a run reads after it. A fake program on `PATH` does not stop a call by a full path.

## Fix

Done in that session, in a private harness: each text input of both sides was mapped, the inputs were built again, and each run got its own folder and its own refusing `gh`. A check of each tool call of each transcript then decided whether a result counts. No structural follow-up is proposed, because the replay harness is not part of the repository. The rule stays text.

## Detection signature

A tool call of a replay run names a folder of the original build, another run, a recorded answer, or the tracker of the original issue.

## Rule

Applies when a check runs recorded agent sessions again and compares their results with recorded answers. Action: before the first paid run, search each input file that a run can read, not only the prompt, for paths of the original build, issue links, and recorded answers; map or remove each one on every compared side in the same way. Give each run its own folder, and refuse the tracker program. After each run, read each tool call of its transcript for such a path, also for a program started by its full path, and drop a tainted result. Check: the search of the input files gives no hit before the first run, and the report names the result of the transcript check for each counted run and each dropped run.

## Related lessons

[[keep-child-verification-prompts-independent]]
[[derive-fixture-state-from-real-producers]]
