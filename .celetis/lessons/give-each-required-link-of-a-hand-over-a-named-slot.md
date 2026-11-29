---
{
  "schema": 1,
  "name": "give-each-required-link-of-a-hand-over-a-named-slot",
  "description": "The hand-over text of the logic demo of #409 listed several link kinds in prose, and each sonnet build dropped one kind: run 1 the links to the runs of broken rules, run 2 the links to the first difference",
  "tags": [
    "process",
    "refix",
    "recurring"
  ],
  "date": "2026-11-29",
  "status": "active",
  "source": "The implement session of #409 on Claude Code, Verify V1 (h), 2026-11-29",
  "incidents": [
    {
      "id": "367cb949-6b43-4371-8495-3b98ac57d637",
      "date": "2026-11-29",
      "action": "The build wrote the hand-over rule of LOGIC.md step 4 as prose with several required link kinds (the first difference of each scenario, the first step of each run of broken rules), and two fixes (the final-review fix \"in one flow\", then verify-1 that moved the rule into one per-scenario sentence) kept the prose form.",
      "expected": "A builder that follows LOGIC.md links, for each scenario, the first step where the flows differ and the first step of each run of steps that break a rule in one flow (spec of #409, parts 5 and 10; V1 oracle (h)).",
      "observed": "Run 1 on 1db0d8b: no link to retry-after-stop step 2 or two-devices step 6. Run 2 on b6b2f9f: the hand-over said \"first difference at step 1\" in words and linked only steps 2 or 3 for stop-while-replacing, stop-while-sending, stale-choice, and repeat-sync.",
      "source": {
        "kind": "tool-output",
        "excerpt": "`stop-while-replacing`: first difference at step 1; rule R1 breaks at step 2 in both flows (`actions=sync-starts,app-stops-mid-replace,keep-server&step=2`)."
      },
      "inference": "Inferred: a prose rule with several required link kinds gets partial compliance from a builder; the per-scenario structure of verify-1 was followed, so a fixed line form with one labeled slot per link kind and \"none\" for an empty slot may make an omission visible. Uncertain: one build per run is one sample, and the verify-2 form is not yet proven by a build.",
      "diagnosis": [
        "wrong-or-incomplete-rule"
      ],
      "revision": "b6b2f9fa1bcc5947a2982203f68e585f653b5f04"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "800cdd33-a60f-4ee7-9443-95fe9e436f20",
      "requestDigest": "f89ddeae6327c7a5d7a35a291091999175e5448b8a1234ec316ad077877623ee",
      "date": "2026-11-29",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #407; claude child opus/high\n\nApprove (reviewer rules): the proposal has observed tool-output evidence (the hand-over line of run 2 on b6b2f9f names the first difference in words with no link), and its incident records the two builds and the two fixes that kept the prose form. Its rule states applicability, action, and check, and the body labels the cause as inference, with its uncertainty (one build per run) and with the verify-2 form not yet proven. It widens no permission, weakens no check or gate, and adds no network or credential act. It agrees with the skill writing-for-agents of the plugin celetis (\"Steps and completion criteria\": the strongest criteria are checkable and exhaustive) and does not conflict with the active lesson a-list-of-reads-reads-as-an-order, which covers a list that reads as ordered or complete when the base set is open; here the set of required items is complete by intent. No live or historical lesson holds its incident or states its rule.",
      "related": [
        "give-each-required-link-of-a-hand-over-a-named-slot"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text: the agent writes the report at run time, so no structural check of the source text can reject a missing slot. This review changes lesson data only."
      }
    }
  ]
}
---
# Give each required link of a hand-over a named slot

## What happened

The logic demo text of #409 (LOGIC.md step 4) told a builder in prose to link the first step where the flows differ and the first step of each run of steps that break a rule. Two sonnet builds from two versions of the prose each dropped one link kind. Run 1 (1db0d8b) linked each first difference and missed two rule runs. Run 2 (b6b2f9f) linked each rule run and named the first difference in words with no link, for four scenarios. Two fixes kept the prose form.

## Root cause

Inferred: an agent that writes a report from a prose rule with several required items fills the items that it thinks of and drops others, also when the rule is clear. Run 2 followed the per-scenario structure of the verify-1 text, which suggests that structure moves compliance more than wording. Uncertain: each run is one build sample.

## Fix

Proposed (verify-2 of #409): one line per scenario in a fixed form, with a label for each slot ("First difference", "Rule broken today from", "Rule broken in the proposed flow from") and "none" for an empty slot. Its proof is a new build run of V1 (h). A structural check that rejects a hand-over with an unlinked step is not possible in the text alone, because the builder writes the hand-over at run time; the rule stays text with a fixed form.

## Rule

Applies when agent text asks an agent to report several required items for each case (links, steps, or marks), for example a hand-over, a report, or a summary. Action: give the report a fixed line form with one labeled slot for each required item and an explicit "none" for an empty slot, in place of a prose list of what to include. Check: a build or a reading run from the text produces each slot for each case, and a case with an empty item shows "none" in its slot.
