---
{
  "schema": 1,
  "name": "audit-each-written-document-with-a-fresh-reader",
  "description": "Document changes passed writer-side checks and reviews, and a later fresh reader found faults: about 40 unsourced statements in six written documents (#354), and lost facts in four cut documents (#415)",
  "tags": [
    "process",
    "false-negative",
    "recurring"
  ],
  "date": "2026-11-30",
  "status": "active",
  "source": "The implement session of #415 on Claude Code, Verify phase V6, 2026-11-30\n\nimplement #354, Verify V7 (claim audit) of the documents of Task 3",
  "incidents": [
    {
      "id": "fc3572d1-ac51-44df-99c9-8447f4ebcc05",
      "date": "2026-11-30",
      "action": "The plan of #415 put the fresh-reader audit of the four cut documents in the Verify phase (V6), after the task reviews and the final review, and its Tasks 2-5 carried no lesson audit-each-written-document-with-a-fresh-reader.",
      "expected": "Each cut task of a document runs the independent fresh-reader audit before its commit, so a lost fact goes back to the writer of that task.",
      "observed": "After the task reviews, their fix rounds, and an opus final review approved the cuts, V6 listed lost facts with no other owner: AGENTS.md lost the reason of the lane rule; engine/board/README.md lost a Windows caveat (the foreground stays the program argv until the tab closes), the queue order surviving a reload and a restart, and the rule that the update status reads do no remote discovery; engine/README.md lost the 60-second wait of auto mode, the lane-test order, the broken-session refusal, and the auto-on-while-ending rule. Two fix tasks after the final review (verify-1 at 7754034, verify-2 at 648c81f..2a7abdb) restored them.",
      "source": {
        "kind": "tool-output",
        "excerpt": "V6 engine/board/README.md: \"Count of lost items: 7\" ... \"2. On Windows, the foreground stays the program argv until the tab closes.\" V6 AGENTS.md: \"The new text keeps the rule but drops changes the behavior of each product project\".",
        "reference": "https://github.com/ddinkov10/celetis/issues/415"
      },
      "inference": "Inferred: the lesson did not reach the plan tasks, because the plan selected lessons for the cut by other terms (pointers, removed terms, sites); the reviewers then read each section with the writer ledger. Alternative: the reviewers had the means and missed the facts anyway; the evidence does not separate the two.",
      "diagnosis": [
        "not-retrieved"
      ],
      "revision": "919edf6",
      "brief": "Plan of #415, Task 3 lesson rules: read-the-diff-of-each-edit-before-the-commit-and-the-report, check-removed-terms-in-owned-document-sections, a-pointer-to-a-shared-rule-restates-no-part-of-it, keep-the-whole-class-of-a-condition-when-a-pass-co-locates-it, list-the-sites-before-a-document-claims-every-site (no fresh-reader audit).",
      "lesson": {
        "name": "audit-each-written-document-with-a-fresh-reader",
        "revision": "b210112",
        "digest": "f2a238a5cd66fdbbaf1c98257d3402b12df7a4fbcf5539a06260e68a0b13c259"
      }
    },
    {
      "id": "67e325b3-65c3-49be-a7ea-2b06c18f57d0",
      "date": "2026-11-20",
      "action": "The parent session of the skill document accepted six child-written explanation documents after its step 5 check that each claim names a source",
      "expected": "Each statement of each document comes from a file of the checkout (the anti-goal of the spec of #354: no claim without a source)",
      "observed": "The V7 audit of the six documents at dc9d2c7 listed about 40 statements with no source or a conflicting source; after two fix tasks the third audit still listed accepted items in board.md and records.md",
      "source": {
        "kind": "tool-output",
        "excerpt": "change-lifecycle.md: 'The feature lane has the most steps.' This is wrong. workflow.ts gives feature and bug four steps each. board.md: 'four homes' ... The records give five homes.",
        "reference": "https://github.com/ddinkov10/celetis/issues/354"
      },
      "inference": "The writer and the checker share the context of the sources, so a synthesis past a source looks sourced to both; or the writers did not follow the rule. Not distinguished.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "dc9d2c7"
    }
  ],
  "recurrences": 1,
  "reviews": [
    {
      "id": "3300c70b-3e1e-4082-8761-befb381bc4a1",
      "requestDigest": "421f560cc908a3d43fec80c9ad7d56c8a78366dd2e2156fb2ac6596607199c54",
      "date": "2026-11-20",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #333; claude child opus/high\n\nApprove by the reviewer rules: the proposal has observed tool-output evidence of the #354 claim audit, states applicability, action, and check, labels its cause as an unproven inference with the alternative, and uses tags of the vocabulary. The rule adds an independent check before a commit and widens no permission. It does not contradict step 5 of the skill document on the branch of #354, which the reviewer read: that step keeps its parent check, and the rule adds a reader that did not write the document. No active lesson states the same rule; keep-child-verification-prompts-independent covers the prompt of a verification child, not an audit of written claims.",
      "related": [
        "audit-each-written-document-with-a-fresh-reader"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "Step 5 of the skill document (branch of #354) runs one fresh audit child for each written document and sends each listed statement back to the writer once; this needs a separately authorized change of the skill."
      }
    },
    {
      "id": "09a07820-912a-4953-89d7-849156253146",
      "requestDigest": "3797cf9ef9284dc8d4988567d9da8c95f27d265a0796b1b010b45b324ac11d0b",
      "date": "2026-11-30",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #415; claude child opus/high\n\nMerge (reviewer rule: a proposal into an active lesson that states the same rule). The proposal has observed tool-output evidence (the V6 audit of #415 listed lost facts after the task and final reviews approved the cuts) and states applicability, action, and check. Its rule is the rule of audit-each-written-document-with-a-fresh-reader, an independent fresh reader before the commit of the writing task, applied to a cut; its own incident names that lesson. Two active lessons, one of which only says to carry the other, would split one rule, so the survivor keeps the name, every incident, and the prior review, and its applicability now names a cut and a lost fact. Inference kept apart from facts: that the old applicability did not name a cut is a possible cause of the not-retrieved diagnosis, not a proven one. The rule adds a check, widens no permission, weakens no gate, adds no network or credential act, and agrees with plan step \"Carry matched lesson rules\" and task-lessons.md, which the reviewer read; ask-the-act-of-a-deleted-sentence-and-of-its-neighbours and check-removed-terms-in-owned-document-sections cover other checks of a cut (reading cases, term searches), not a fresh-reader audit.",
      "related": [
        "audit-each-cut-of-a-document-with-a-fresh-reader-inside-its-task",
        "audit-each-written-document-with-a-fresh-reader"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "The plan skill selects this rule for each task that writes, rewrites, or cuts a document, and step 5 of the skill document runs one fresh audit child for each written document. This structural work needs separate authorization; this review changes lesson data only."
      }
    }
  ]
}
---

# Audit each written or cut document with a fresh reader inside its task

## What happened

The first run of the skill `document` on this repository (issue #354, Task 3, commit fb6a0d2) wrote six explanation documents in six child agents. The parent read each file and checked that it "names a source for each claim" (SKILL.md step 5), and it passed all six. The plan's claim audit (V7: a fresh `claude -p` reader with Read, Grep, and Glob that lists each statement with no file that states it) then listed about 40 items across the six documents: wrong facts (the feature lane "has the most steps"; the board "had four homes"; a stop of the daemon "ends no session"), wrong citations, and reasons with no record. Three fix tasks (verify-1, verify-2, and their repairs) and three audits followed. At the third audit, board.md and records.md still had accepted items.

The plan of #415 cut four documents (AGENTS.md, engine/README.md, engine/board/README.md, plugins/celetis/README.md) in four tasks. Each task had a task review, and the branch had an opus final review. The plan ran the fresh-reader audit (V6) only in the Verify phase, and the lesson rules of the cut tasks did not include this lesson. V6 then listed facts with no other owner that the cuts lost and that every review approved: the reason of a lane rule in AGENTS.md, a Windows caveat and two invariants of the board, and four rules of auto mode and the resume refusal in engine/README.md. Two fix tasks after the final review restored them.

## Root cause

Inference, not proven: the writer and each check that reads with the writer's context (the parent source check of #354, the task reviews with the writer's ledger in #415) share one view of the sources, so a synthesis past a source looks sourced, and a dropped fact with a plausible owner looks owned. An independent reader that must find a file for each statement, or an owner for each deleted statement, finds the gap. Alternatives: in #354 the writers did not follow the rule "Write each claim only from a source"; in #415 the reviews had the means and missed the facts anyway. The evidence does not separate these causes.

For #415, a further inference: the rule of this lesson named a document whose claims must each come from a source, and did not name a cut, so a plan that selects lessons by the task scope did not select it for the cut tasks.

## Fix

Proposed, not enforced: step 5 of the skill `document` runs one fresh audit child for each written document and sends each listed statement back to the writer once; and the plan carries this rule in each task that writes, rewrites, or cuts a document, so the audit runs inside that task and not only in a later Verify phase. Both need a separately authorized change of a skill. The rule stays text: whether a statement is a synthesis of its sources, and whether a deleted fact has another owner, need judgment, and which tasks change a document is a judgment of the plan.

## Rule

Applies when an agent writes, rewrites, or cuts a document (a task that adds, deletes, shortens, merges, or moves statements of a document), and the writer, its coordinator, or a reviewer that reads with the writer's context checks the result. Action: in that task, before the commit, have one independent reader that wrote no part of the change read the task diff and list each new statement with no file that states it and each deleted statement with no other owner; settle each item in the same task: cut, correct, or cite a new statement; restore, move, or name the owner of a deleted statement with a quote. Check: the task report names the audit, its list, and the act on each item, before the task review.

## Related lessons

[[ask-the-act-of-a-deleted-sentence-and-of-its-neighbours]]
[[check-removed-terms-in-owned-document-sections]]
