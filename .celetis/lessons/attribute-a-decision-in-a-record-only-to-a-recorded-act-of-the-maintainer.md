---
{
  "schema": 1,
  "name": "attribute-a-decision-in-a-record-only-to-a-recorded-act-of-the-maintainer",
  "description": "two ADRs of #466 said that the maintainer chose or approved an option that the issue records only as a criterion that a session applied",
  "tags": [
    "process"
  ],
  "date": "2026-12-08",
  "status": "active",
  "source": "The implement session of #466 on Claude Code, task review of Task 3 and the final whole-branch review, 2026-12-08",
  "incidents": [
    {
      "id": "5b0c1f2e-8a3d-4c6e-9f71-2d4a6b8c0e13",
      "date": "2026-12-08",
      "action": "Task 3 wrote in ADR-0060 that the maintainer picked generate and quoted a session paraphrase as the maintainer; the coordinator repair brief then asked for \"the maintainer approved the plan that carries this reading\"; Task 1 wrote in ADR-0024 \"The maintainer chose the value of the person on 2026-12-08\".",
      "expected": "A record attributes a decision to the maintainer only with a recorded act: the Root cause of #466 says the answer \"picked no option by name. It gave the criterion ... The session applied the criterion and took its recommendations, A and 1.\"",
      "observed": "The task review of Task 3 found the paraphrase (Important); the final review found both sentences (Important); the issue history has no approval comment.",
      "source": {
        "kind": "tool-output",
        "excerpt": "final review: \"Two ADRs say the maintainer made a decision that the issue does not record: ADR-0060:83-84 ... ADR-0024:89-91\"",
        "reference": "#466 implement session, final-review.md"
      },
      "inference": "Uncertain: the plan text said \"the maintainer decided\" in places and the writers copied it; the coordinator brief repeated the shortcut. Alternative: writers read the plan answers (\"2 - b\") as approval of the whole reading.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "c959fea9ad4df9e28eec665062eb7933b52341ad"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "6aa69074-ef84-4322-81d2-3c355a1c1fe1",
      "requestDigest": "580b48d61db55ffce162527be28efd43f0a10a618cb5c81463b596546dc81868",
      "date": "2026-12-09",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #466; claude child opus/high\n\nApprove (reviewer rules): the proposal has observed tool-output evidence (the final review of #466 found two ADR sentences that attribute a decision to the maintainer with no recorded act, and commits d1e04717 and 766c50c0 of the lane corrected them); its rule states applicability, action, and check; it widens no permission, weakens no check, adds no network or credential act, and agrees with the skill record-architecture-decisions; no live or historical lesson holds its incident or states its rule (cite-only-durable-sources-in-a-landed-record covers a cited report that is not yet posted, not the attribution of a decision). The body keeps the inferred cause apart from the facts.",
      "related": [
        "attribute-a-decision-in-a-record-only-to-a-recorded-act-of-the-maintainer"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text: which act of the maintainer counts as a decision needs judgment, as the Fix of the lesson says."
      }
    }
  ]
}
---
# Attribute a decision in a record only to a recorded act of the maintainer

## What happened

In #466 on 2026-12-08, ADR-0060 (Task 3) said that the maintainer picked `generate` and quoted a session paraphrase as the maintainer. The coordinator's repair brief then asked for the sentence "The maintainer approved the plan that carries this reading". ADR-0024 (Task 1) said "The maintainer chose the value of the person on 2026-12-08". The issue records only a criterion of the maintainer, which the bug session applied, and two plan-session answers ("q1 - yes", "2 - b"). The task review of Task 3 and the final review each found the claims (Important). The final fix wave corrected them.

## Root cause

Inference, uncertain: the plan and the briefs used "the maintainer decided" as shorthand, and each writer copied it into a record. Alternative: a writer read a narrow plan-session answer as approval of the whole reading. The evidence does not separate the two.

## Fix

Proposed prevention: before a record or a brief says that the maintainer decided, chose, or approved something, find the comment or the answer on the issue that holds it, and quote only its literal words; else name the session that applied the criterion. A coordinator brief follows the same rule. This stays a text rule: which act counts as a decision needs judgment.

## Rule

Applies when a record, a document, or a brief states a decision of the maintainer. Action: cite the recorded act (an issue comment or a recorded answer) and quote only its literal words; attribute an applied criterion to the session that applied it. Check: each such sentence has a source on the issue that a reader can find.
