---
{
  "schema": 1,
  "name": "fix-a-destructive-defect-in-each-path-of-the-change-that-reaches-it",
  "description": "A probe showed that git worktree remove deletes through a junction on Windows; the fix covered one path of the change, and --remove still deleted the target",
  "tags": [
    "git",
    "data-loss",
    "platform-quirk"
  ],
  "date": "2026-12-15",
  "status": "active",
  "source": "The implement session of #520 on Claude Code, review of Task 3, 2026-12-15",
  "incidents": [
    {
      "id": "a3c24344-d833-47d4-9959-f2b135e78015",
      "date": "2026-12-15",
      "action": "The implementer of Task 3 of #520 found the junction hazard of `git worktree remove`, fixed it in the removal of the temporary worktree, and reported the same hazard in removeBranch of the same change as \"older code\".",
      "expected": "A destructive defect that a probe shows in one path of a change is fixed in each path that the change can reach.",
      "observed": "`land --branch <branch> --remove` still deleted the content behind an ignored junction in the clean worktree of the branch.",
      "source": {
        "kind": "tool-output",
        "excerpt": "FAIL Y1 ... the target of the junction stays (at 16d266cc). Session probe, git 2.40.0.windows.1: `git status --porcelain` empty, `git worktree remove ../w` exit 0, the folder behind the junction is empty."
      },
      "inference": "Inferred: the implementer took the owner of the called function, not the caller, as the border of the scope. Alternative: the constraint on the Git acts of the landing of an issue read as a rule for each caller.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "16d266cc"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "b6f2d9a4-3c1e-4e7a-9f05-8d2c6a1e4b37",
      "requestDigest": "f63db3ce2e5edbfdb2d7f7a999f9dcd08d096ba8b99b49d4d57dca0e97db406c",
      "date": "2026-12-15",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #520; claude child opus/high\n\nReviewer rule \"Approve ... Edit it first when its text needs a correction\": the proposal has observed tool-output evidence, states applicability, action, and check, widens no permission, and no live or historical lesson states the same rule. The edit keeps the inferred removeCheckout hazard apart from the observed facts (a source read, no probe), adds the alternative cause of the incident to Root cause, names dropWorktree and commit d033b5a4 in Fix, and labels the Action of the Rule.",
      "related": [
        "fix-a-destructive-defect-in-each-path-of-the-change-that-reaches-it"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "Give removeCheckout of engine/lib/workflow/worktree.ts the order of dropWorktree (remove the files first, then the registration), after a probe of a junction in a lane worktree on Windows. Not authorized by this review."
      }
    }
  ]
}
---
# Fix a destructive defect in each path of the change that reaches it

## What happened

`git worktree remove` of git 2.40.0.windows.1 deletes the content behind a junction in an ignored folder, also with no force and with a clean status. Task 3 of #520 found this, fixed the removal of its temporary worktree, and reported the removal of the worktree of the branch as older code. The new option `--remove` reached that older code, and a probe showed the same loss. Commit d033b5a4 fixed the second path. A source read shows that the removal of a lane (`removeCheckout`) runs `git worktree remove` with no removal of the files first. No probe ran on that path, so its hazard is inferred, not observed.

## Root cause

Inferred: the implementer set the border of the scope at the called function, not at the new caller. Alternative: the implementer read the constraint on the Git acts of the landing of an issue as a rule for each caller. The evidence does not tell the two causes apart.

## Fix

In the change, `dropWorktree` removes the files first (`rm` removes only the link), then the registration (commit d033b5a4). Proposed, not authorized: give `removeCheckout` the same order. This rule stays text, because no check knows which shared function destroys data for a new caller.

## Rule

Applies when a probe shows that a shared command or function destroys data. Action: search each other call that the change makes or newly reaches, and fix each one in the same change. Check: run the probe against each of these paths.
