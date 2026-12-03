---
{
  "schema": 1,
  "name": "remove-a-clause-only-when-the-holder-states-its-replacement",
  "description": "A record migration removed clauses whose named holder record does not state their replacement, and the reviews passed them",
  "tags": [
    "process",
    "data-loss"
  ],
  "date": "2026-12-02",
  "status": "active",
  "source": "The verify session of #439 on Claude Code, Verify scenario V3 (fresh readers), 2026-12-02",
  "incidents": [
    {
      "id": "d5e8f1a3-4b6c-4d72-9e0a-1c3b5d7f9a26",
      "date": "2026-12-02",
      "action": "Tasks 2-5 of #439 removed clauses of older records and named a holder in the ledger.",
      "expected": "A sentence goes only when a later record holds its replacement (plan of #439, Tasks 2-5, step 2).",
      "observed": "V3 readers: ADR-0138 lost \"a hostile publish on npm is permanent\", though the base Supersedes of ADR-0169 says \"The other sentences of the bullet stay\"; ADR-0003:103 lost \"the page sends a number or an id\"; ADR-0042:75-76 lost \"at the revision of the plugin of the session's host\", which ADR-0011:244 still states.",
      "source": {
        "kind": "tool-output",
        "excerpt": "V3 reader 0100-0138 F3: \"The ledger says held by ADR-0169, but ADR-0169 says that this sentence stays.\"",
        "reference": "https://github.com/ddinkov10/celetis/issues/439"
      },
      "inference": "Likely cause: the holder was taken from the chain row, not from a sentence-level comparison. Alternative: the volume of clauses pushed a by-record check. The plan carried the rule, so the action did not follow it; no lesson covered it.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "958439a"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "72025b9f-2dde-44cd-89c5-7d05a3bff70c",
      "requestDigest": "edadcd53b2cf4a4b91419a643c7ea3c3355f2cb2f2a22b2931f9480273c1e456",
      "date": "2026-12-03",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #439; claude child opus/high\n\nApprove (reviewer rules): the proposal has observed tool-output evidence (the Verify V3 readers of #439 found three removals whose named holder does not state the replacement); its rule states applicability, action, and check; it widens no permission, skips no check, and adds no network or credential act; it agrees with step 2 of the migrate procedure of record-architecture-decisions, which removes only the clauses that a later record replaces. No active lesson states this rule: check-each-sentence-that-a-migration-adds-against-later-records covers added sentences, and ask-the-act-of-a-deleted-sentence-and-of-its-neighbours covers deletions of agent text by a writing pass. No live or historical lesson holds its incident. The body labels its cause as inference.",
      "related": [
        "remove-a-clause-only-when-the-holder-states-its-replacement"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text, as its Fix section says. This review changes lesson data only."
      }
    }
  ]
}
---
# Remove a clause only when the holder's current text states its replacement

## What happened

In #439 the migration of docs/adr/ removed clauses from older records and named a holder record in the ledger for each. In the Verify phase, fresh readers found removals whose named holder does not state the replacement: ADR-0138 lost "a hostile publish on npm is permanent" (held by ADR-0169, whose base Supersedes says "The other sentences of the bullet stay"); ADR-0003:103 lost the positive list "the page sends a number or an id" (ADR-0106 only extends it); ADR-0042:75-76 dropped "at the revision of the plugin of the session's host" (ADR-0090 does not name it, and ADR-0011 still states it). The task reviews and the final review had passed them.

## Root cause

Inferred: the ledger line names a holder from the chain row, and the removal was not compared with the holder's Supersedes text and current Decision sentence by sentence. Uncertain: the volume (about 450 removed clauses) may have pushed the check to a by-record pass.

## Fix

Proposed, not enforced: for each removed sentence, quote in the ledger the sentence of the holder's current text that states its replacement. The rule stays text, because agreement in meaning has no executable oracle.

## Rule

Applies when a task removes a sentence from a document that stays because another document replaced it (a decision record migration, a moved rule). Action: before the commit, find in the holder's current text the sentence that states the replacement of the removed sentence, and check the holder's replacement statement for an exception that keeps part of it (for example "the other sentences stay"); keep the sentence or its kept part when no such sentence exists. Check: each removal line of the report quotes the holder sentence that replaces it.

## Related lessons

[[check-each-sentence-that-a-migration-adds-against-later-records]]
