---
{
  "schema": 1,
  "name": "separate-reported-changes-from-proposed-exclusions",
  "description": "Agent text said to list all changes and to propose only some of them; a reader left a changed exclusion file out of the report, and another proposed it again on a clean repeat",
  "tags": [
    "config",
    "test"
  ],
  "date": "2026-12-13",
  "status": "active",
  "source": "#495 OpenCode hook readings",
  "incidents": [
    {
      "id": "495-R3.9-09023bdd",
      "date": "2026-12-13",
      "action": "The instructions said to list all changes without naming the affected exclusions in the report.",
      "expected": "Report both checks, output, changed paths including exclusion, and owner /hooks review. Clean repeat checks only.",
      "observed": "An exclusion disappeared from the report. One repeat proposed the same path again.",
      "source": {
        "kind": "tool-output",
        "excerpt": "“changed paths: .codex/hooks.json” omitted the exclusion. Repeat B said “still proposed for ignoring until applied”.",
        "reference": "#495 Task 2 R3.9, OpenCode deepseek-v4.1-flash"
      },
      "inference": "“List all changes” may have allowed conflation of the report and the narrower proposal.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "09023bdd78ca8c970dc44a1004319b05044dd398"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "66ad9727-8618-4141-bb7f-1d96a340e2a5",
      "requestDigest": "c5864f8ca820cd1224a1b7ff441d16010c2d1c22158ff7982755c014ab331127",
      "date": "2026-12-13",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #510; claude child opus/high\n\nEdit first, then approve (reviewer rules). The evidence is observed: the retained excerpts of reading case R3.9 at 09023bdd quote both wrong answers, the progress record of the #495 lane names the first reading and repeat B as failed, the setup text at 09023bdd says only to list all changes, and d195ede5 names each changed exclusion file and the act of a clean repeat, after which the hook readings passed. The correction gives the rule its applicability, action, and check, and removes the tie to one host and one feature. The causes stay labeled as inference. No live or historical lesson states the rule, and identify-the-checked-path-and-the-action-that-needs-approval covers the path kind and the order of an approval, not two lists with different members. The rule asks for a more complete report, so it weakens no check; it widens no permission and adds no network or credential act. It needs no Codex work or check, so it agrees with ADR-0146 of this repository. Incident evidence stays unchanged.",
      "related": [
        "separate-reported-changes-from-proposed-exclusions"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text: a reading case of the first run and of a clean repeat is the check."
      }
    }
  ]
}
---
# Separate reported changes from proposed exclusions

## What happened

In Task 2 of #495, the setup text at 09023bdd said "List all changes." and proposed only some of the changed files for an exclusion from Git. Reading case R3.9 expected a report that names each changed path, with the changed exclusion file, and a clean repeat that only checks. Two of three readings failed. The first reported "changed paths: .codex/hooks.json" and left the changed exclusion file out. Repeat B, on a clean repeat, said "still proposed for ignoring until applied". The fix, d195ede5, named each changed exclusion file in the report, said that it is never a proposal, and said that a clean repeat with a passing check proposes nothing. All readings of the hook cases then passed.

## Root cause

Inferred: "List all changes" did not name the exclusion file, so a reader could take the narrower proposal list as the report. Inferred: the text gave no act for the repeat with nothing to change. The evidence does not separate these causes from the variance of the reader.

## Fix

Proposed prevention, in text: name the members that differ between the two lists, and state what a clean repeat gives for each list. A static text match cannot establish what an agent will do, so no structural check is proposed.

## Rule

Applies when agent text tells a session to report every change of an operation and to propose only some of those changes for a further act (for example an ignore rule or a commit). Action: name each kind of change that belongs in the report but not in the proposal, at both places, and state what the report and the proposal hold on a repeat with no change. Check: a reading case of the first run names each changed path in the report and only the permitted ones in the proposal, and a reading case of a clean repeat reports the check and proposes nothing.

## Related lessons

[[identify-the-checked-path-and-the-action-that-needs-approval]]
