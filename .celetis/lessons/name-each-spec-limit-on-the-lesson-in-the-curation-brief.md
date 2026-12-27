---
{
  "schema": 1,
  "name": "name-each-spec-limit-on-the-lesson-in-the-curation-brief",
  "description": "The brief of the curation child of #644 did not give the spec limit on the lesson rule, and the child changed the rule that the spec excluded from the change",
  "tags": [
    "process"
  ],
  "date": "2026-12-27",
  "status": "active",
  "source": "The verify session of #644 on Claude Code, curation at the landing, 2026-12-27",
  "incidents": [
    {
      "id": "d196beca-efcd-49e2-9152-ba0ae53bda1b",
      "date": "2026-12-27",
      "action": "The session wrote the brief of the curation child for the record of the check issue #644 with the claim of the lane and no word of the spec non-goal on the lesson rule.",
      "expected": "The record names the check and leaves the Rule section unchanged, because the spec of #644 excludes a change of the rule of the lesson.",
      "observed": "The child changed the line form in the Rule section in commit bccfd622. The session reverted it, and the child wrote the record again with the rule unchanged in commit 057d3166.",
      "source": {
        "kind": "tool-output",
        "excerpt": "Two corrections of the text. The Rule section now gives the line with the lesson name, because the check refuses the earlier form",
        "reference": "issue #644, commit bccfd622, review source of the lesson audit-each-written-document-with-a-fresh-reader"
      },
      "inference": "Inferred: the child applied \"Keep the rule text unchanged, unless the evidence needs a correction\" correctly for the facts that it had. The brief lacked the spec limit. The curation module does not name the spec as an input of the brief.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "5b219132"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "b48e209c-b75d-4c7a-b8d8-a2a3c94aba6f",
      "requestDigest": "39898fe9d7154e0ef2fba61bf0559a98a39e50f2fb35fbc7371d20b6ab65ca9f",
      "date": "2026-12-27",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #642; claude child opus/high\n\nApprove (reviewer rules, \"Approve\": no other rule rejects, merges, replaces, or skips the proposal). The evidence is observed and this review confirmed it: the spec in issue #644 has the non-goal \"A change of the rule of the lesson\", commit bccfd622 changed the Rule section, commit 6d45ce3b took it back, and commit 057d3166 wrote the record with the rule unchanged. The missing limit in the brief is the statement of the capturing session; this review did not read that brief. The rule states applicability, action, and check. No live or historical lesson holds the incident or states the same rule: give-each-agent-rule-a-check-where-its-actor-reads covers constraints that agent text adds, and plan-condition-must-not-narrow-a-spec-rule covers a changed spec rule. It agrees with \"One child\" of the dispatch procedure, whose brief gives the child its constraints, and with \"The record of a check issue\": a copied limit gives no verdict on the claim, so the child still judges the claim itself. It widens no permission, weakens no check, and adds no network or credential act. The cause stays labeled as inferred.",
      "related": [
        "name-each-spec-limit-on-the-lesson-in-the-curation-brief"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text: which statement of a spec limits a lesson record is a judgment, so no check in code can reject a brief that lacks one. A change of the brief list in the curation procedure would change only agent text."
      }
    }
  ]
}
---
# Name each spec limit on the lesson in the curation brief

## What happened

The verify session of #644 started the curation child for the record of the check issue. The brief gave the claim of the lane. It did not give the non-goal of the spec, which excludes a change of the rule of the lesson. The child changed the rule text. The session reverted the commit and asked for the record again.

## Root cause

Inferred: the brief list of the curation procedure names the title and the result of the lane, and no spec limit. The child had no source for the limit.

## Fix

Proposed prevention, not enforced: the coordinator puts each spec statement on the lesson into the brief. The rule stays text, because no check in code can read which statement of a spec limits a lesson record.

## Rule

Applies when a step starts a curation child for the record of a check issue. Action: read the spec of the issue, and copy into the brief each non-goal, anti-goal, or assumption that names the lesson or its rule. With none, say that the spec sets no limit. Check: the brief holds the copied statements, or the sentence that there is none.
