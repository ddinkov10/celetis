---
{
  "schema": 1,
  "name": "link-only-superseded-records-in-a-supersedes-section",
  "description": "A new ADR linked a record inside a clause of its Supersedes section, and the build marked that record superseded in the index",
  "tags": [
    "process",
    "build"
  ],
  "date": "2026-11-30",
  "status": "superseded",
  "source": "The implement session of #427 on Claude Code, task review of Task 5, 2026-11-30",
  "incidents": [
    {
      "id": "79ce5302-6617-499f-af0c-f59f46d76987",
      "date": "2026-11-30",
      "action": "Task 5 of #427 wrote ADR-0170 with the clause \"its maintainer still owns that run ([ADR-0031](0031-plugin-development-is-independent-of-adoption.md))\" inside the ADR-0147 bullet of ## Supersedes, and ran scripts/build.ts.",
      "expected": "ADR-0170 supersedes nothing of ADR-0031, so the index lists no 0170 for 0031; a mention for context goes to ## Related.",
      "observed": "docs/adr/index.md:49 listed [0170] in the superseded-by column of [0031], and the [0170] row listed [0031]. The fix 428080b removed the link from ## Supersedes.",
      "source": {
        "kind": "tool-output",
        "excerpt": "docs/adr/index.md:49:| [0031](0031-plugin-development-is-independent-of-adoption.md) | Plugin development is independent of adoption | ... | [0071](0071-setup-reconciles-recorded-owned-wiring.md), [0170](0170-setup-converts-an-older-config-file.md) |",
        "reference": "https://github.com/ddinkov10/celetis/issues/427"
      },
      "inference": "scripts/build.ts reads every record link in ## Supersedes as a superseded record; the writer used the link as a citation. Uncertain: the first build refused a plain mention of ADR-0031 in ## Supersedes, which can have pushed the writer to a link.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "2c7eff7"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "d463e171-5305-447e-a2dd-b06a1a1df613",
      "requestDigest": "f4b69c9baf1b632df3610a5bcb69346aefd31463bcad22ae44a2dfdea9707ef6",
      "date": "2026-11-30",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #427; claude child opus/high\n\nEdit, then approve (reviewer rules: correct the text first). The incident is observed: docs/adr/index.md listed ADR-0170 as superseding ADR-0031 after a context link in the Supersedes section, and fix 428080b removed it. The rule agrees with AGENTS.md, \"Decision records\" (Supersedes names only the records that a record replaces in part; a mention for context goes to Context or Related) and with the skill record-architecture-decisions; it widens no permission, weakens no check or gate, and adds no network or credential act. No live or historical lesson holds the incident; search-every-record-for-the-clause-that-a-new-record-replaces covers a missed record, not an extra one. The edit corrects the action: adrIndex of scripts/build.ts counts each record link of the section wherever it stands, and refuses a number, a file name, or a title with no link, so the position of a link in an item is not the cause; the landed ADR-0170 links ADR-0017 inside its ADR-0015 item, which is correct because it also supersedes ADR-0017. The edit adds that code fact to Root cause as a reviewer observation, and keeps the structural follow-up proposed with that allowance.",
      "related": [
        "link-only-superseded-records-in-a-supersedes-section"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "A build check that refuses a record link of `## Supersedes` that is not at the start of an item, and allows a link inside an item to a record that the same section also supersedes. This structural work needs separate authorization; this review changes lesson data only.",
        "owner": "the maintainer of scripts/build.ts"
      }
    },
    {
      "id": "eec05891-78fc-41c6-a43f-7d5f79a73cb0",
      "requestDigest": "ddae31c4f6dd79316074e61986484e8aaac318a4efbaa7a5bf2bcb8122983837",
      "date": "2026-12-07",
      "decision": "retire",
      "source": "human review of #460 Task 8, prepared by the implement child of the lane; the maintainer approves each snapshot before apply\n\ncheckDecisionRecords of scripts/verify.ts refuses each ## Supersedes section of a decision record (#460), so a record cannot name a superseded record in that section.",
      "related": [
        "link-only-superseded-records-in-a-supersedes-section"
      ],
      "followUp": {
        "state": "verified",
        "detail": "Retired: the check named in the reason refuses the recorded mistake.",
        "evidence": "Gate run of #460 Task 8 with a scratch ## Supersedes section in docs/adr/0181-one-git-module-starts-each-git-process-of-the-engine.md: the line 'docs/adr/0181-one-git-module-starts-each-git-process-of-the-engine.md: A decision record has a ## Supersedes section. Edit the older record in place, and remove the section.' and verify: FAIL. The record was restored by git checkout."
      }
    }
  ],
  "reason": "checkDecisionRecords of scripts/verify.ts refuses each ## Supersedes section of a decision record (#460), so a record cannot name a superseded record in that section."
}
---
# Link only superseded records in a Supersedes section

## What happened

ADR-0170 of #427 cited ADR-0031 by a link inside a clause of its `## Supersedes` section. `scripts/build.ts` read the link as a superseded record, and `docs/adr/index.md` showed ADR-0031 as superseded by ADR-0170. The task review found it; fix 428080b removed the link.

## Root cause

Observed: the build treats each record link in `## Supersedes` as a supersede. Inferred: the writer used the link as a citation. Uncertain: an earlier build refusal of a plain mention there can have pushed the writer to a link.
Observed in `adrIndex` of `scripts/build.ts` at a33de57: for a record after ADR-0080, each record
link of the section counts as a supersede, wherever it stands in an item, and a number, a file
name, or a title of another record with no link to it fails the build.

## Fix

Proposed: in `## Supersedes`, link only the records that the new record replaces in part; cite every other record in `## Context` or `## Related`, and read the generated index rows of each linked record before the commit. The rule stays text: whether a decision replaces a part of a record needs judgment. Proposed structural follow-up (needs separate authorization, owner: the maintainer of `scripts/build.ts`): the build refuses a `## Supersedes` item whose record link is not at the start of the item, which rejects the recorded clause. Such a check must allow a link inside an item to a record that the same section also supersedes: ADR-0170 links ADR-0017 inside its ADR-0015 item and supersedes ADR-0017 in its own item.

## Rule

Applies when a decision record names other records in its `## Supersedes` section. Action: name a record there, by a link, a number, a file name, or a title, only when the decision replaces a part of it; move each other mention to `## Related` or `## Context`. Check: after `scripts/build.ts`, each record that `docs/adr/index.md` lists as superseded by the new record has a clause that the new decision replaces.

## Related lessons

[[search-every-record-for-the-clause-that-a-new-record-replaces]]
