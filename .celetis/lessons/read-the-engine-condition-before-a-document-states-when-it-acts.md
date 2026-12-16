---
{
  "schema": 1,
  "name": "read-the-engine-condition-before-a-document-states-when-it-acts",
  "description": "A document task of #534 wrote \"the trunk\" where the engine compares with the default branch, and stated a base-record rule that the engine does not have; the task review found two false claims",
  "tags": [
    "process",
    "recurring"
  ],
  "date": "2026-12-16",
  "status": "active",
  "source": "The implement session of #534 on Claude Code, Task 7 and its review, 2026-12-16",
  "incidents": [
    {
      "id": "09e537f1-0f67-4f04-90f7-03c9fc2fad59",
      "date": "2026-12-16",
      "action": "The child of Task 7 of #534 wrote in issue-tracker.md that the worktree base line prints when the lane base is not the trunk and that a lane with no record has the trunk, and wrote in ADR-0209 decision 3 and workflow.md that a lane records its base only when the base is not the default branch.",
      "expected": "Each sentence names the condition that the engine uses: base !== defaultBranch for the line, readBase ?? defaultBranch for a lane with no record, and writeBase for each new lane.",
      "observed": "Task 7 review 1, Important 1 and 2: engine/worktree.ts uses readBase(...) ?? defaultBranch and prints the line when base !== defaultBranch; writeBase(branch, base, cwd) runs for each new lane. Fixed in b5f3c936.",
      "source": {
        "kind": "tool-output",
        "excerpt": "Important 2: \"A lane records branch.<lane>.celetis-base whenever its base is not the default branch\" ... The code runs await writeBase(branch, base, cwd) for every new lane.",
        "reference": "issue #534, commits 0db09108 and b5f3c936"
      },
      "inference": "Inferred: rename by search hit and claims written from the plan, not from the code. The evidence does not show whether the child read the lesson rule.",
      "diagnosis": [
        "not-followed"
      ],
      "revision": "b5f3c93665494e24035f52a35ef3876d1dd82fc4",
      "brief": ".celetis/scratch/build/534/task-7-implementer.md, lesson rules (rename-a-term-by-its-referent-when-the-new-name-covers-less)",
      "lesson": {
        "name": "rename-a-term-by-its-referent-when-the-new-name-covers-less",
        "revision": "b5f3c93665494e24035f52a35ef3876d1dd82fc4",
        "digest": "2a705548f0a2175a808da7825e1f758cf2f8445d02bf2a459291ac9b7e9a3c62"
      }
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "3a8e5d21-94c6-4b7f-a0d2-6e1f9c3b7a54",
      "requestDigest": "4a98282050084b958e5f891c365158a629d6fff464d98ce0d24b130922d5d52f",
      "date": "2026-12-16",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #534; claude child opus/high\n\nEdit, then approve as a new active lesson (reviewer rules: approve a proposal that no rule rejects, merges, replaces, or skips; edit it first when its text needs a correction). The proposal has observed tool-output evidence: the Task 7 review of #534 found two engine conditions that the documents stated wrongly, and fix commit b5f3c936 corrected them. The reviewer confirmed in the lane that engine/worktree.ts takes readBase(...) ?? defaultBranch for a lane and runs writeBase(branch, base, cwd) for each new lane. Its rule states applicability, action, and check. No active lesson states the same rule: rename-a-term-by-its-referent-when-the-new-name-covers-less covers only a rename, and the base-record claim was not a rename; list-the-sites-before-a-document-claims-every-site covers a claim over every site or the one exception; read-the-base-source-before-a-brief-states-the-old-behavior covers a brief that states old behavior. The rules are compatible, so the new lesson links them and replaces none. No live or historical lesson holds its incident. The correction: the description stated the inferred cause \"by search hit\" as a fact; it now states only the observed wrong claims, and the body keeps the cause as an inference. Correction kept in this record, not in the evidence: the incident diagnosis says not-followed for the rename lesson, but the base-record claim is outside that rule, and the incident inference itself says that the evidence does not show whether the child read the rule. The rule adds a code read before a commit, widens no permission, weakens no check, and adds no network or credential act.",
      "related": [
        "read-the-engine-condition-before-a-document-states-when-it-acts"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "A document task brief lists the keep sites of the plan beside each renamed term, so that the child maps each sentence to a site. This structural work needs separate authorization; this review changes lesson data only."
      }
    }
  ]
}
---
# Read the engine condition before a document states when the engine acts

## What happened

In the build of #534, Task 7 renamed "the default branch" to "the trunk" in the documents of the trunk setting. The child changed the "Worktree:" bullet of plugins/celetis/docs/issue-tracker.md to say that the base line prints when the lane base is not the trunk, and that a lane with no record has the trunk. The engine compares with the default branch in both places (engine/worktree.ts, readBase ?? defaultBranch and base !== defaultBranch). The child also wrote in ADR-0209 and workflow.md that a lane records its base only when the base is not the default branch; the engine records the base of each new lane. The task review found both, and a fix round corrected them (b5f3c936).

## Root cause

Inferred: the child renamed by search hit, and wrote the claims about records and printed lines from the plan text, not from the code. The brief carried the active lesson rename-a-term-by-its-referent-when-the-new-name-covers-less, whose check is a read of the cited code. Alternative: the plan's Global Constraints list the keep sites, and the child did not map each document sentence to one of them.

## Fix

Proposed, not enforced: no structural check can tell the referent of a prose sentence, so the rule stays text; the task review caught both claims. The recurrence suggests that a document task brief lists the keep sites of the plan beside each renamed term, so the child maps each sentence to a site.

## Rule

Applies when a document change states when the engine writes, prints, or refuses something, or renames a term that the engine keeps for some sites. Action: before the commit, read the condition in the engine code for each such sentence, and write the term that the code uses at that site. Check: for each changed sentence that names a condition of the engine, a read of the cited code gives the same condition.

## Related lessons

[[rename-a-term-by-its-referent-when-the-new-name-covers-less]]
[[list-the-sites-before-a-document-claims-every-site]]
