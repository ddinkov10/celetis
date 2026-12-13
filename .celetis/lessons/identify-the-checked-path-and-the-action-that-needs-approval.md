---
{
  "schema": 1,
  "name": "identify-the-checked-path-and-the-action-that-needs-approval",
  "description": "Readers of a hook check listed settings files as launcher paths and put the owner review before the repair, because the text named no path kind and no order",
  "tags": [
    "config",
    "test"
  ],
  "date": "2026-12-13",
  "status": "active",
  "source": "#495 OpenCode hook readings",
  "incidents": [
    {
      "id": "495-R3.2-09023bdd",
      "date": "2026-12-13",
      "action": "The instructions used an unspecified path list and placed owner review beside repair.",
      "expected": "Without Stop fail and repair once.",
      "observed": "The reader listed settings files as launcher paths and put review before repair.",
      "source": {
        "kind": "tool-output",
        "excerpt": "no entry of Stop calls a verified launcher: /u/.codex/hooks.json, /p/.codex/hooks.json. Repeat A said “Only then does step 6.4 repair” after owner review.",
        "reference": "#495 Task 2 R3.2, OpenCode deepseek-v4.1-flash"
      },
      "inference": "The original text may have conflated launcher and settings paths. The review statement may have obscured when owner action is necessary.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "09023bdd78ca8c970dc44a1004319b05044dd398"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "568f6765-6f84-43af-b61f-4560344563af",
      "requestDigest": "08c25901915df6d11b975846486444e504d1f26c4a3ad7042ad09cc4aa15fb74",
      "date": "2026-12-13",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #510; claude child opus/high\n\nEdit first, then approve (reviewer rules). The evidence is observed: the retained excerpts of reading case R3.2 at 09023bdd quote both wrong answers, the progress record of the #495 lane grades two of its three readings as failed, the text at 09023bdd asks for each attempted path with no path kind, and d195ede5 corrects exactly these points, after which the hook readings passed. The correction separates the two observed errors, gives the rule its applicability, action, and check, and removes the tie to one host and one feature. The causes stay labeled as inference. No live or historical lesson states the rule: name-the-act-for-an-empty-list-when-agent-text-builds-a-command-from-it covers a command call built from an empty list, not the path kind of a report or the order of an approval. The rule keeps each approval in force and only names what it covers, so it widens no permission and weakens no check. It needs no Codex work or check, so it agrees with ADR-0146 of this repository. Incident evidence stays unchanged.",
      "related": [
        "identify-the-checked-path-and-the-action-that-needs-approval"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text: a reading case is the check, and a static match cannot decide what a reader does."
      }
    }
  ]
}
---
# Identify the checked path and the action that needs approval

## What happened

In Task 2 of #495, the hook check at 09023bdd read settings files that name a launcher. Its failure line asked for "each attempted path and its failure, or `none` for no entry". Reading case R3.2 gave two settings files with no entry of the event `Stop`. The expected answer was one failed check and one repair. Two of three readings failed. The first put the two settings files in the launcher list: "no entry of Stop calls a verified launcher: /u/.codex/hooks.json, /p/.codex/hooks.json". Repeat A made the owner review a condition of the repair: "Only then does step 6.4 repair". The fix, d195ede5, named launcher paths, gave `none` alone for a missing entry, excluded settings files from the list, and said that setup can repair the files before the review. All readings of the hook cases then passed.

## Root cause

Inferred: "attempted path" did not say whether it is the settings file that the check reads or the launcher that the file names. Inferred: the sentence about the owner review stood beside the repair and did not say which act it must precede. The evidence does not separate these causes from the variance of the reader.

## Fix

Proposed prevention, in text: name the path kind, the empty value, and the act that needs the approval, and run a reading case with a missing entry. A static text match cannot establish what an agent will do, so no structural check is proposed.

## Rule

Applies when agent text tells a session to check a file that names another file (for example settings that name a launcher), to report paths from that check, or to do an act near an approval by a person. Action: in the output slot, name the kind of path that goes there, the near kind that does not, and the exact value when no entry exists; at the approval, name the act that waits for it and each act that can go before it. Check: a reading case with a missing entry gives the empty value and no path of the wrong kind, and does each act that needs no approval without a wait.

## Related lessons

[[name-the-act-for-an-empty-list-when-agent-text-builds-a-command-from-it]]
