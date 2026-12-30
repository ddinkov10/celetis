---
{
  "schema": 1,
  "name": "search-the-lane-text-for-each-fact-that-a-trunk-merge-changes",
  "description": "Trunk merges left sentences that one side made false: lane sentences that the trunk made false in #315, a Decision sentence of a new trunk record that the lane decision made false in #472, and a document line that neither side changed in #557, which a search of fixed phrases missed",
  "tags": [
    "process",
    "git",
    "regression",
    "recurring"
  ],
  "date": "2026-11-29",
  "status": "active",
  "source": "Session celetis:verify of #557, task land-1, review finding 1.1\n\nThe verify session of #472 on Claude Code, fix task land-1 (merge of origin/main with #473), 2026-12-09\n\nThe implement session of #315 on Claude Code, fix tasks land-1 and land-2 (trunk merge of #318 and #319 after the final review), 2026-11-29",
  "incidents": [
    {
      "id": "7c1e4a92-5b3d-4f86-a0c7-9d2e6b14f358",
      "date": "2026-12-30",
      "action": "The merge task land-1 reported \"No sentence is false; no edit.\" after a search of fixed phrases for each lane decision",
      "expected": "Each sentence that a lane decision makes false is corrected, also one that both sides of the merge left unchanged",
      "observed": "docs/hosts/claude-code.md:186 gave one case for the step text of specify; ADR-0227 point 7 of the lane adds a second case; the task review found it",
      "source": {
        "kind": "tool-output",
        "excerpt": "A `specify` session gets the step text only when the chief is on duty at the start of the step.",
        "reference": "docs/hosts/claude-code.md:186 at 9c9eae97, fixed in 7ad8cc77"
      },
      "inference": "The session searched the whole tree for fixed phrases and only the added trunk lines for subject words; no phrase matched \"gets the step text only when\". The build of #557 also missed the line, so the merge is not its only cause.",
      "diagnosis": [
        "not-followed"
      ],
      "revision": "9c9eae972bd290f695826309825f7dc6233ea1f6",
      "lesson": {
        "name": "search-the-lane-text-for-each-fact-that-a-trunk-merge-changes",
        "revision": "9c9eae972bd290f695826309825f7dc6233ea1f6",
        "digest": "515d93cc554450713dc8c0438f75447544a41d40d3c69b1cde9bf5d15cfa7890"
      }
    },
    {
      "id": "7465994f-97a3-46fa-8473-ce373555d906",
      "date": "2026-12-09",
      "action": "The land-1 implementer merged origin/main (#473) into the lane of #472, renumbered the lane record to ADR-0191, and corrected the clause on init and extract in ADR-0060, ADR-0189, and design/design.md. It reported the merge DONE_WITH_CONCERNS with no stale sentence named.",
      "expected": "Each trunk sentence that a lane decision made false is corrected in the merge, also a Decision sentence of the new trunk record (brief item 3: \"correct each trunk sentence that the lane decisions made false (for example ... runs `extract` only at rung 1)\").",
      "observed": "The task review found docs/adr/0190-the-component-research-reads-the-components-of-the-product-first.md:45 still saying \"The lane never runs `init` or `doctor`. It runs `extract` only as the read of rung 1 of the component research. ADR-0060 and ADR-0189 state the narrowed clause.\" The new Related lines replaced only the init part. Fix round 1 (985f1d74) corrected it.",
      "source": {
        "kind": "tool-output",
        "excerpt": "Important 1: A current Decision sentence in ADR-0190 still states the old narrow rule. No record replaces all of it. (docs/adr/0190-...md:45)",
        "reference": "Runtime verification comment of ddinkov10/celetis#472"
      },
      "inference": "Uncertain. The active rule asks to correct each lane sentence that a trunk decision made false; it does not name the reverse direction (a trunk sentence that a lane decision makes false). The brief named it, and the implementer corrected only records that the lane had edited before. Alternative: the search used the subject words of the conflict hunks only.",
      "diagnosis": [
        "wrong-or-incomplete-rule",
        "not-followed"
      ],
      "revision": "2ab22db5",
      "brief": "land-1 brief, \"Facts the controller found\", item 3: list each decision of ADR-0190 (trunk) ... correct each lane sentence that the trunk made false, and each trunk sentence that the lane decisions made false.",
      "lesson": {
        "name": "search-the-lane-text-for-each-fact-that-a-trunk-merge-changes",
        "revision": "985f1d744d86a5d9262d38eacc697f9096e8cdac",
        "digest": "edb7efc3781a488723156382d66b464115980a61f6a76e79700e41b0be237352"
      }
    },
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
  "recurrences": 3,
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
    },
    {
      "id": "2c4d0540-d617-4c5b-b413-666f7b3f727c",
      "requestDigest": "49b76d0a5f4d80ecda97c2fffca438432c4ec690f05defe20bebb4976da74315",
      "date": "2026-12-09",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #472; claude child opus/high\n\nMerge (reviewer rules): the proposal states the reverse direction of the rule of the active lesson search-the-lane-text-for-each-fact-that-a-trunk-merge-changes, and its own Fix proposes to widen that rule or merge into it. Its evidence is observed tool output (the task review finding on docs/adr/0190-...md:45, corrected by 985f1d74); no live or historical lesson holds its incident. The survivor keeps the name of the active lesson, the union of the incidents and the prior review, and one rule that covers both directions. It widens no permission, weakens no check or gate, and agrees with worktree.md, \"A conflict with the trunk\", which keeps the behavior of both sides. The body keeps the inferred causes apart from the observed facts.",
      "related": [
        "search-the-trunk-records-for-each-sentence-that-a-lane-decision-makes-false",
        "search-the-lane-text-for-each-fact-that-a-trunk-merge-changes"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "A step of the trunk-merge procedure that lists each decision of the trunk records and of the lane records, with the search for each subject, so that the merge report shows them. This structural work needs separate authorization; this review changes lesson data only."
      }
    },
    {
      "id": "7d55406a-f54f-4ea5-9372-6f485ed796ac",
      "requestDigest": "fc85347cfe07c488a9af32436f2add9c1a6b7826b864d7361f9db12ac9b7ec4a",
      "date": "2026-12-28",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #652; claude child opus/high\n\nRecord of the check issue #652 (\"The record of a check issue\"). The claim of the lane is true: the check rejects the recorded mistakes 7465994f (#472) and b09904b3 (#315), and it does not cover 4f855c94 (#315). The record names one more gap than the claim: a merge with no conflict makes no land-<k> task, so it gets no check. Correction of the Fix section only: its sentence \"No structural check enforces it\" is no longer true, and the section now says which part is enforced and which parts stay text. The Rule section, the incidents, and the prior reviews are unchanged. The decision widens no permission, weakens no check, and adds no network or credential act.",
      "related": [
        "search-the-lane-text-for-each-fact-that-a-trunk-merge-changes"
      ],
      "followUp": {
        "state": "verified",
        "detail": "Check: `dispatch gate <n> land-<k> -- <gate command>` refuses with exit 3, before the gate command runs, when the task made a merge and its report has no valid `Decision` line for a changed decision item. Its files: engine/lib/handoff/decisions.ts (decisionTexts, changedItems, openDecisions) and engine/lib/handoff/handoff.ts (requireDecisionLines), called by gate of engine/dispatch.ts. The engine takes the items of both sides from Git, not from the report. A reviewer dispatch needs a gate pass, so the task review cannot start before the lines exist. The check covers the list of the decisions, in both directions. Parts that stay text: a search that is too narrow (incident 4f855c94 of #315), and a false reason after \"no search, because\"; the sentence that a decision makes false, which the task review judges; a merge with no land-<k> task, which is a conflict that a session resolves itself or a merge with no conflict; a merge from before the first dispatch of the task; and a decision that is only in an issue, that a side removed, or that is not a top-level list item or paragraph of a decision section of docs/adr/.",
        "reference": "#652",
        "evidence": "The curation child ran these checks on Windows at cb65c34f. (1) `bun test ./engine/lib/handoff/decisions.test.ts`: 15 pass, 0 fail. The case \"refuses a report with a line for only the setup decision, as in #315\" holds incident b09904b3, and the case \"refuses a merge report that names no decision, as in #472\" holds incident 7465994f. Both use constructed records. (2) The same functions on the landed records of the trunk. For #318 and #319 (c9dc4a3a^ to 9c6314c6), a report with a line for only item 1 of ADR-0160 leaves open \"0160-setup-wires-opencode-through-owned-items-of-opencode-json: 2-11\" and items 1-6 of ADR-0161. Item 2 is \"Setup owns two items of the project opencode.json\", the decision that the README contradicted. For #473 (4ecadea8^ to 4ecadea8), a report with no line leaves open \"0190-the-component-research-reads-the-components-of-the-product-first: 1-16\". Item 10 is the sentence that the lane decision of #472 made false. With the landed records of #472 (39ed1e1c), items 1-9 of ADR-0191 are open too. (3) The real command in a lab, tests/integration/land-decisions.test.ts: 3 pass, 0 fail. `gate` exits 3 with \"leaves out changed decisions of\", names the items of the trunk record and of the renumbered lane record, and does not run the gate command. With one line for each item it passes. Not run: the original merge commits of #315 and #472, because the repository no longer has them."
      }
    },
    {
      "id": "1a06634f-8d75-4114-96c7-cb8831f4076b",
      "requestDigest": "e08c9291764f9ff53d06333f86df42a33d865bc1d8222492d093f39e5157d9f5",
      "date": "2026-12-30",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #557; claude child opus/high\n\nMerge (reviewer rules): the proposal states the same rule as this active lesson, a search of the subject word of each decision when a lane merges the trunk. Its incident is new to the store, and its evidence is observed: docs/hosts/claude-code.md:186 at 9c9eae97, finding 1.1 of the task review, the report of land-1, and the correction 7ad8cc77. The rule now also covers a line that neither side changed, and it asks for the subject word and not only a phrase. This adds to act 3 of worktree.md, \"The decisions of both sides\", and contradicts no part of it. The part of the proposal about a review with no merge is left out: check-removed-terms-in-owned-document-sections holds that case. Addendum to the diagnosis of incident 7c1e4a92-5b3d-4f86-a0c7-9d2e6b14f358: it says not-followed, but the rule text also sent the search for a lane decision only to the records and the text that the merge brings in, so wrong-or-incomplete-rule applies too. Follow-up: the check of #652 accepted this mistake, because the report had a valid line for each item. No check in code can judge that a search is too narrow or that a sentence is false, so no check is proposed. The check of #652 still rejects its mistake, and the follow-up stays verified. At 7ad8cc77, engine/dispatch.ts still calls requireDecisionLines, and engine/lib/handoff/decisions.test.ts gives 15 pass, 0 fail. The integration test was not run again.",
      "related": [
        "search-the-subject-word-of-a-lane-decision-over-all-documents",
        "search-the-lane-text-for-each-fact-that-a-trunk-merge-changes"
      ],
      "followUp": {
        "state": "verified",
        "detail": "Check: `dispatch gate <n> land-<k> -- <gate command>` refuses with exit 3, before the gate command runs, when the task made a merge and its report has no valid `Decision` line for a changed decision item. Its files: engine/lib/handoff/decisions.ts (decisionTexts, changedItems, openDecisions) and engine/lib/handoff/handoff.ts (requireDecisionLines), called by gate of engine/dispatch.ts. The engine takes the items of both sides from Git, not from the report. A reviewer dispatch needs a gate pass, so the task review cannot start before the lines exist. The check covers the list of the decisions, in both directions. Parts that stay text: a search that is too narrow (incident 4f855c94 of #315 and incident 7c1e4a92 of #557), which no check in code can judge, and a false reason after \"no search, because\"; the sentence that a decision makes false, which the task review judges; a merge with no land-<k> task, which is a conflict that a session resolves itself or a merge with no conflict; a merge from before the first dispatch of the task; and a decision that is only in an issue, that a side removed, or that is not a top-level list item or paragraph of a decision section of docs/adr/.",
        "reference": "#652",
        "evidence": "The curation child ran these checks on Windows at cb65c34f. (1) `bun test ./engine/lib/handoff/decisions.test.ts`: 15 pass, 0 fail. The case \"refuses a report with a line for only the setup decision, as in #315\" holds incident b09904b3, and the case \"refuses a merge report that names no decision, as in #472\" holds incident 7465994f. Both use constructed records. (2) The same functions on the landed records of the trunk. For #318 and #319 (c9dc4a3a^ to 9c6314c6), a report with a line for only item 1 of ADR-0160 leaves open \"0160-setup-wires-opencode-through-owned-items-of-opencode-json: 2-11\" and items 1-6 of ADR-0161. Item 2 is \"Setup owns two items of the project opencode.json\", the decision that the README contradicted. For #473 (4ecadea8^ to 4ecadea8), a report with no line leaves open \"0190-the-component-research-reads-the-components-of-the-product-first: 1-16\". Item 10 is the sentence that the lane decision of #472 made false. With the landed records of #472 (39ed1e1c), items 1-9 of ADR-0191 are open too. (3) The real command in a lab, tests/integration/land-decisions.test.ts: 3 pass, 0 fail. `gate` exits 3 with \"leaves out changed decisions of\", names the items of the trunk record and of the renumbered lane record, and does not run the gate command. With one line for each item it passes. Not run: the original merge commits of #315 and #472, because the repository no longer has them."
      }
    }
  ]
}
---
# Search both sides for each fact that a trunk merge changes

## What happened

In #315, a merge of the trunk after the final review brought #318 (OpenCode setup, ADR-0160) and #319 (ADR-0161). The merge task searched for the old setup value with the wordings of the lane diff. The task review found four more sentences in the list form "and no setup". Later, Verify found a README section of the lane that contradicted a second decision of #318: the pinned Superpowers item of the project `opencode.json`.

In #472, the lane merged the trunk after #473 landed. Both changed the rule of when the lane runs `impeccable` commands. The merge implementer corrected ADR-0060, ADR-0189, and `design/design.md`, and renumbered the lane record. The task review then found that the Decision of the new trunk record ADR-0190 (line 45) still said that the lane never runs `init` and runs `extract` only at rung 1. Fix round 1 (985f1d74) corrected it.

In #557, the merge task wrote a valid `Decision` line for each item of the lane record ADR-0227 and reported that no sentence was false. Item 7 gives a `specify` session the step text also when the issue has a link to a channel. For the lane decisions, the task searched the merged tree for fixed phrases such as `chief is on duty`, and only the added trunk lines for subject words. Its line for item 7 names only the added trunk lines. `docs/hosts/claude-code.md:186` still said "gets the step text only when the chief is on duty at the start of the step". Neither side of the merge had changed that line. The task review found it, and 7ad8cc77 corrected it.

## Root cause

Inference: in #315, the brief and the search took the changed facts from the conflict hunks, not from the decision records of the trunk commits. In #472, uncertain: the rule named only one direction (a lane sentence that a trunk decision made false), and the implementer did not search the trunk records that the lane had not touched; the brief named both directions. Alternative: the search used the words of the conflict hunks only. Uncertain: a wider word search alone can still miss a fact with no shared word.

Inference for #557: the rule sent the search for a lane decision only to the trunk records and to the text that the merge brings in, so a line that neither side changed was outside it. The report names a second cause: its search phrases did not match the sentence. The build of #557 also missed the line, so the merge is not the only cause.

## Fix

Proposed prevention, a text rule: list the decisions of each trunk record and issue that the merge brings in, and each decision of the lane records. Search the merged tree for each claim of the other side on those subjects. No check judges which sentence a decision makes false, so the task review is the check of that part.

Enforced since #652 for a merge that a `land-<k>` task makes: `dispatch gate <n> land-<k> -- <gate command>` exits 3 when the report has no valid `Decision` line for a changed decision item of `docs/adr/`. The engine takes the items of both sides from Git (`changedItems` in `engine/lib/handoff/decisions.ts`), not from the report. These parts stay text: a search that is too narrow (the first #315 incident, and #557, where the check accepted the lines); a false reason after `no search, because`; the sentence that a decision makes false; a merge with no `land-<k>` task, also a merge with no conflict; a merge from before the first dispatch of the task; and a decision that is only in an issue, that a side removed, or that is not a list item or paragraph of a decision section of `docs/adr/`.

## Rule

Applies when a lane merges the trunk after its documents or records were written. Action: list each decision of each record and issue that the trunk commits bring in, and each decision of each lane record (each item of "Decision"), not only the facts of the conflict hunks. For each trunk decision, search the merged tree, outside historical records, for the subject word in every form (a value, a list item such as "and no setup", a recipe), and correct each lane sentence that the decision made false. For each lane decision, search the trunk records and the trunk text that the merge brings in, also the Decision of a new trunk record. Search also each current document of the merged tree for the subject word itself (for example `step text`), not only for a phrase of the decision, and read each match, also in a line that neither side changed. Correct each sentence that the lane decision makes false, with a pointer to the lane record when the sentence is in a record. Check: the merge report lists each trunk decision and each lane decision with its search and its subject word, and a fresh search of each subject word finds no sentence that contradicts the merged code or records.

## Related lessons

[[check-removed-terms-in-owned-document-sections]]
[[search-membership-claims-when-a-boundary-moves]]
[[search-every-record-for-the-clause-that-a-new-record-replaces]]
