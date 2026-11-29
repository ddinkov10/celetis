---
{
  "schema": 1,
  "name": "search-the-lane-text-for-each-fact-that-a-trunk-merge-changes",
  "description": "A trunk merge after the final review of #315 left lane sentences that the trunk made false: four no-setup claims and a global Superpowers recipe",
  "tags": [
    "process",
    "git",
    "regression",
    "recurring"
  ],
  "date": "2026-11-29",
  "status": "active",
  "source": "The implement session of #315 on Claude Code, fix tasks land-1 and land-2 (trunk merge of #318 and #319 after the final review), 2026-11-29",
  "incidents": [
    {
      "id": "4f855c94-d756-48b1-8f00-3c6d8e7cb1c2",
      "date": "2026-11-29",
      "action": "The land-1 implementer resolved the merge, searched the lane documents for the old setup value, and reported that no stale sentence remained.",
      "expected": "Each lane sentence that states a fact that the merged trunk changed (OpenCode setup: false became setup: true by #318) is corrected in the merge task.",
      "observed": "The task reviewer found four sentences that still said OpenCode runs no setup.",
      "source": {
        "kind": "tool-output",
        "excerpt": "engine/README.md:63 \"...and no `setup`\"; docs/explanation/overview.md:248 and :310 \"...and the subagent dispatch, and no setup\"; docs/explanation/agent-text.md:152 \"...and no setup\" (git grep on 5647734)"
      },
      "inference": "The search used the wordings of the lane diff (\"setup: false\", \"cannot run setup\") and missed the list form \"and no setup\". Uncertain: a search of the subject word alone can still miss text with no shared word.",
      "diagnosis": [
        "wrong-or-incomplete-rule"
      ],
      "revision": "5647734",
      "lesson": {
        "name": "check-removed-terms-in-owned-document-sections",
        "revision": "5647734",
        "digest": "df5bc94ba36fc70441cc102c92f8268132ed6e06eb70ae349cbda81eef36fcc3"
      }
    },
    {
      "id": "b09904b3-f655-493b-b29d-bb333324f8aa",
      "date": "2026-11-29",
      "action": "The land-1 implementer and its reviewer checked the lane text against #318 for the setup capability only.",
      "expected": "Each other decision of the trunk records (#318: setup writes the pinned Superpowers item of the project opencode.json) is checked against the lane text too.",
      "observed": "In Verify, the controller found that plugins/celetis/README.md, \"Each machine: OpenCode\", still told the maintainer to add an unpinned global Superpowers entry and said \"Celetis writes no OpenCode configuration file\".",
      "source": {
        "kind": "tool-output",
        "excerpt": "README.md:426 \"Celetis writes no OpenCode configuration file.\" against docs/setup.md: \"Setup owns two items of opencode.json in the root of the project: the direct-merge policy in policies and the Superpowers plugin in plugins.\""
      },
      "inference": "The brief named one changed fact (setup) as the assessment scope, so neither child listed the other decisions of ADR-0160 and ADR-0161.",
      "diagnosis": [
        "wrong-or-incomplete-rule"
      ],
      "revision": "f4bb970"
    }
  ],
  "recurrences": 1,
  "reviews": [
    {
      "id": "22394233-53bc-4dda-8b5d-9be6a0f5cddd",
      "requestDigest": "f460dd68da504786bc2eb1b5fdcf8903e3b5119152225eeb27f7b9ecbd3e2816",
      "date": "2026-11-29",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #315; claude child opus/high\n\nApprove (reviewer rules): both incidents have observed tool-output evidence, rechecked in the lane: git grep on 5647734 gives the four \"and no setup\" sentences, and plugins/celetis/README.md:426 at f4bb970 holds \"Celetis writes no OpenCode configuration file.\" The rule states applicability, action, and check; it widens no permission, weakens no check or gate, and adds no network or credential act. It agrees with references/procedures/worktree.md, \"A conflict with the trunk\", which reads the trunk commits and their issues and keeps the behavior of both sides, and with implement, \"A conflict with the trunk\". No live or historical lesson holds its incidents. It is not a merge into check-removed-terms-in-owned-document-sections or search-membership-claims-when-a-boundary-moves: those apply when the change itself removes a fact or moves a boundary, while this rule applies when a trunk merge changes a fact that the lane text states, and takes the list of facts from the trunk decision records, not from the conflict hunks. The body keeps the inferred cause apart from the observed facts.",
      "related": [
        "search-the-lane-text-for-each-fact-that-a-trunk-merge-changes"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "A step of the trunk-merge procedure that lists each decision of the trunk records and issues that the merge brings in, with the search for each subject, so that the merge report shows them. This structural work needs separate authorization; this review changes lesson data only."
      }
    }
  ]
}
---
# Search the lane text for each fact that a trunk merge changes

## What happened

In #315, a merge of the trunk after the final review brought #318 (OpenCode setup, ADR-0160) and #319 (ADR-0161). The merge task searched for the old setup value with the wordings of the lane diff. The task review found four more sentences in the list form "and no setup". Later, Verify found a README section of the lane that contradicted a second decision of #318: the pinned Superpowers item of the project `opencode.json`.

## Root cause

Inference: the brief and the search took the changed facts from the conflict hunks, not from the decision records of the trunk commits. Uncertain: a wider word search alone can still miss a fact with no shared word.

## Fix

Proposed prevention, a text rule: list the decisions of each trunk record and issue that the merge brings in, then search the merged tree for each lane claim on those subjects. No structural check enforces it.

## Rule

Applies when a lane merges the trunk after its documents or records were written. Action: list each decision of each record and issue that the trunk commits bring in (each item of "Decision"), not only the facts of the conflict hunks; for each, search the merged tree, outside historical records, for the subject word in every form (a value, a list item such as "and no setup", a recipe), and correct each lane sentence that the decision made false. Check: the merge report lists each trunk decision and the search for it, and a fresh search of each subject word finds no lane sentence that contradicts the merged code or records.

## Related lessons

[[check-removed-terms-in-owned-document-sections]]
[[search-membership-claims-when-a-boundary-moves]]
