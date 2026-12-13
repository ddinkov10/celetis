---
{
  "schema": 1,
  "name": "check-embedded-inputs-before-promising-unchanged-generated-files",
  "description": "A plan excluded a generated file from its change, but the build embeds the whole text file that the plan edits, so the generated file changed",
  "tags": [
    "build",
    "process"
  ],
  "date": "2026-12-12",
  "status": "active",
  "source": "#495 Task 1, checkout build",
  "incidents": [
    {
      "id": "49efbe1f-9966-43a8-88c4-7f6d553c3291",
      "date": "2026-12-12",
      "action": "Edited entry.md as the plan specified and ran scripts/build.ts.",
      "expected": "No generated hook changes.",
      "observed": "The generated Claude hook changed by one line.",
      "source": {
        "kind": "tool-output",
        "excerpt": "git diff --numstat -- plugins/celetis/hooks/entry.js gave 1 1 plugins/celetis/hooks/entry.js",
        "reference": "engine/hooks/entry.ts:2,54 at 1918b390"
      },
      "inference": "The likely mistaken assumption was that unused text was eliminated at build time.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "1918b390a383599e911ba690ceb250414ec1c9a3",
      "brief": "#495 plan 7649732641, Task 1, require no generated hook diff."
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "e28ef54d-72b4-40f3-ae0c-331628c3396b",
      "requestDigest": "7ed71616bc7c4153ab6cd46c1bd748afca46254b74f8ec6b8baa95c46ee5b1e9",
      "date": "2026-12-13",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #510; claude child opus/high\n\nEdit first, then approve (reviewer rules). The evidence is an observed tool output, and it holds in the repository: at 1918b390, engine/hooks/entry.ts imports the whole entry.md as text and selects the sections at runtime, and plugins/celetis/hooks/entry.js has no diff between 1918b390 and 94eadc04, after the rule moved to the host file. The correction gives the rule its applicability, action, and check, names the whole-file import as the mechanism, and keeps the assumption of the plan labeled as inference. No live or historical lesson holds the incident or states the rule: derive-plan-oracle-values-from-real-producers computes a value from its producer but does not cover an input that a build embeds whole. The rule widens no permission, weakens no check, adds no network or credential act, and needs no Codex work or check, so it agrees with ADR-0146 of this repository. Incident evidence stays unchanged.",
      "related": [
        "check-embedded-inputs-before-promising-unchanged-generated-files"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "A check that compares each generated file that a plan excludes with its base after a regeneration. It needs separate authorization. This review changes lesson data only."
      }
    }
  ]
}
---
# Check embedded inputs before promising that a generated file will stay unchanged

## What happened

The plan of #495 required no diff of the generated Claude hook. Its Task 1 edited the Codex section of `entry.md`, as the plan specified, and ran `scripts/build.ts`. `git diff --numstat -- plugins/celetis/hooks/entry.js` printed `1 1 plugins/celetis/hooks/entry.js`. The task then moved the rule to the host file `entry/codex.md`, which the hook does not embed, and the generated file equalled its base again.

## Root cause

Observed: `engine/hooks/entry.ts` imports the whole `entry.md` as text and selects the sections at runtime. So each edit of `entry.md` changes the bundle, also an edit of a section that the hook never uses. Inferred: the plan assumed that the build removes the unused text. The plan session was not read.

## Fix

Proposed prevention, in text: trace the edited input to each generated file before a plan excludes that file, and compare the bytes after the build. A separate proposal for the maintainer of the build is a comparison of each excluded artifact with its base after a regeneration. That comparison would have refused the first edit. No such check exists.

## Rule

Applies when a plan or a task edits a source file and states that a generated file stays unchanged. Action: find each build entry that imports or reads the edited file, and treat a whole-file text import as a change of the generated file, also when the runtime uses only one section. When the generated file must not change, put the edit in a file that its build does not read; otherwise name the generated file in the plan. Check: run the build after the edit, and `git diff --numstat <base> -- <generated file>` prints nothing for each excluded file.

## Related lessons

[[derive-plan-oracle-values-from-real-producers]]
