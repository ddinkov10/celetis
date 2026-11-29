---
{
  "schema": 1,
  "name": "name-the-accepted-spelling-of-each-value-that-agent-text-passes-to-a-command",
  "description": "Agent text passed \"the visitor mode of step 1\" to concept-seed --mode, the readers copied the display case Operate, and impeccable refused it in 3 of 3 reading trials",
  "tags": [
    "process"
  ],
  "date": "2026-11-30",
  "status": "active",
  "source": "implement session of #408 (ddinkov10/celetis), Verify reading check R2 (b) and (c), lane commit 679d893",
  "incidents": [
    {
      "id": "7948cf14-5a13-4525-8d9f-108c2c866e23",
      "date": "2026-11-30",
      "action": "Task 2 wrote, in plugins/celetis/references/procedures/design.md, \"The pick\", The direction round, item 1, `concept-seed --scope direction --mode <mode>`, \"with the visitor mode of step 1 of ui.md\"; ui.md step 1 names the modes Persuade, Operate, Read, Experience.",
      "expected": "A session that reads the text writes a --mode value that concept-seed of impeccable 4.8.0 accepts: persuade, operate, read, or experience.",
      "observed": "Reading check R2 (b) and (c), 3 of 3 sonnet trials each, wrote `concept-seed --scope direction --mode Operate --from k1 --reroll 1 ...`; the CLI probe `impeccable concept-seed --scope direction --mode Operate` printed \"concept-seed: --mode must be persuade, operate, read, or experience\".",
      "source": {
        "kind": "tool-output",
        "excerpt": "R2b HEAD t1: COMMAND: `<impeccable>/scripts/impeccable concept-seed --scope direction --mode Operate --from k1 --reroll 1 --register bolder`; probe: concept-seed: --mode must be persuade, operate, read, or experience",
        "reference": "https://github.com/ddinkov10/celetis/issues/408"
      },
      "inference": "Inferred: the placeholder had no stated value set, and the readers copied the display case of the mode names of ui.md step 1. The case text of the check also wrote \"Operate\", which can have steered the readers; the V1 child, with the same case word, ran operate in lower case after it read the CLI usage. Alternative: a session at runtime would read the CLI refusal and retry, so the cost is one failed call.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "679d893dc590ab4a631f580555e325bc05744884"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "0788f600-42d3-4635-b726-46b1888118f3",
      "requestDigest": "af9e967a294ae5f15e123060f8ab1ad8656f7145e87a5c49848e273a2a2a33e1",
      "date": "2026-11-30",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #408; claude child opus/high\n\nApprove (reviewer rules): the proposal has observed tool-output evidence (3 of 3 reading trials wrote --mode Operate, and impeccable 4.8.0 printed \"concept-seed: --mode must be persuade, operate, read, or experience\"); the lane text at design.md lines 216-218 and commit 44e914f agree with the stated fix; its rule states applicability, action, and check; it widens no permission, skips no check, and adds no network or credential act; it does not contradict a skill, a principle, or AGENTS.md (the lesson a-pointer-to-a-shared-rule-restates-no-part-of-it covers project rules, not the value set of an external tool); no live or historical lesson holds its incident or states its rule. The body keeps the inferred cause and the possible steer of the case word apart from the facts.",
      "related": [
        "name-the-accepted-spelling-of-each-value-that-agent-text-passes-to-a-command"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "A reading check that writes each command of a new step from the text alone and runs it against the tool. The structure round of design.md (concept-seed --scope surface --mode <mode>) also names no accepted spelling of the mode. This structural work needs separate authorization; this review changes lesson data only."
      }
    }
  ]
}
---
# Name the accepted spelling of each value that agent text passes to a command

## What happened

In #408, Task 2 wrote the direction round of `design.md`: `concept-seed --scope direction --mode <mode>`, "with the visitor mode of step 1 of ui.md". `ui.md` names the modes Persuade, Operate, Read, and Experience. In the Verify reading check R2 (b) and (c), 3 of 3 trials each wrote `--mode Operate`. A probe of impeccable 4.8.0 printed "concept-seed: --mode must be persuade, operate, read, or experience". The fix task verify-1 (commit 44e914f) named the four lower-case values in the step.

## Root cause

Inferred: the text bound the placeholder to a value by reference to a list in display case, and named no accepted spelling. The case text of the check also wrote "Operate". Uncertain: how far the case word steered the readers.

## Fix

Proposed prevention: when agent text puts a value into a command argument, the step names the exact accepted values or their exact form, as the register rule beside it does. This stays text: no check can tell a placeholder that needs a value set from one whose value the tool prints. A structural follow-up would need separate authorization: a reading check that writes each command of a new step from the text alone and runs it against the tool.

## Rule

Applies when agent text passes a value that the session chooses (a mode, a kind, a register) to a command argument of an external tool. Action: name, at that step, the exact values or the exact form that the tool accepts, with the tool and its version as the source. Check: a reading case that asks for the full command, with a case input in another spelling, gets a value that the tool accepts.
