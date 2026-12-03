---
{
  "schema": 1,
  "name": "take-a-trust-decision-only-from-data-that-the-checked-folder-cannot-write",
  "description": "A trust check of a folder read a mark and a backlink that the folder itself can supply, so a foreign folder passed as trusted",
  "tags": [
    "config",
    "git",
    "refix"
  ],
  "date": "2026-12-03",
  "status": "active",
  "source": "The implement session of #435 on Claude Code, Task 7 security review and its re-reviews, 2026-12-02",
  "incidents": [
    {
      "id": "eac86775-8f4b-4036-8487-0eb8c944ec74",
      "date": "2026-12-02",
      "action": "The design and the build of #435 marked a trusted Celetis source by celetis.source=true in .git/config of the repository (git config --local), read with no GIT_* variable as the lesson on trust anchors asks.",
      "expected": "A trust decision about a folder uses data that the folder cannot write, for example a list outside the repository that names the path (like safe.directory).",
      "observed": "A folder with its own .git/config mark, engine/celetis, plugin.json, and a store under .git/celetis passed each command to its own engine.",
      "source": {
        "kind": "tool-output",
        "excerpt": "selectEngine passed issue 1 view, --version, and mcp to archive\\.git\\celetis\\versions\\92506d49...",
        "reference": "https://github.com/ddinkov10/celetis/issues/435#issuecomment-7356504317"
      },
      "inference": "Inferred: the rule on trust anchors covers the config sources of a tool, not the place of the anchor; a mark that the checked repository holds passed its check. The maintainer moved the mark to the global Git config on 2026-12-03.",
      "diagnosis": [
        "wrong-or-incomplete-rule"
      ],
      "revision": "8545650",
      "brief": "Task 2 brief: isSourceCheckout ... git -C <top> config --local --type=bool --get celetis.source prints true; this is the trust boundary.",
      "lesson": {
        "name": "give-a-read-of-a-trust-anchor-no-config-source-of-its-tool",
        "revision": "8545650",
        "digest": "59a138830a788eef9e5a2138f986be313e065f92c07363d878645db7ebf95739"
      }
    },
    {
      "id": "88e7f5d0-6cf5-4bde-b8fa-918dc55db3af",
      "date": "2026-12-02",
      "action": "The round-1 fix of the security finding (6ecf95b) made a folder a lane when the backlink file gitdir in its Git folder named the folder.",
      "expected": "A lane is a worktree that the marked repository registered: its Git folder under <common>/worktrees and its top in git worktree list of that repository.",
      "observed": "A foreign folder with its own admin folder (.git file to foreign/.fake, commondir to the marked repository, gitdir back to foreign) still passed to its own engine; the round-2 fix (d588eee) closed it.",
      "source": {
        "kind": "tool-output",
        "excerpt": "issue 1 view {\"kind\":\"pass\",\"root\":\"...\\\\t7r2\\\\foreign\"}",
        "reference": "https://github.com/ddinkov10/celetis/issues/435"
      },
      "inference": "Inferred: the fix trusted a file that the checked folder can write. Uncertain: whether the brief of the fix named Git registration clearly enough.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "6ecf95b"
    }
  ],
  "recurrences": 1,
  "reviews": [
    {
      "id": "2c9f4eaf-0885-418a-b5f9-35add8292567",
      "requestDigest": "fed8e1ce5fc197e787bcd476b4c0c2690e877b56c52b1d22234a39e2e7a05c91",
      "date": "2026-12-03",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #441; claude child opus/high\n\nApprove (reviewer rules): the proposal has two observed tool-output incidents of #435 (selectEngine passed a folder with its own .git/config mark to its own engine; after the round-1 fix 6ecf95b, a foreign folder with a self-made admin folder and a gitdir backlink still passed, and d588eee closed it). Its rule states applicability, action, and check, keeps the inferred cause and its alternative apart from the facts, widens no permission, weakens no check or gate, adds no network or credential act, and agrees with the principle boundary-discipline of the plugin celetis. No live or historical lesson states the same rule or holds its incidents: give-a-read-of-a-trust-anchor-no-config-source-of-its-tool removes the config sources of the tool that reads an anchor, and says nothing about where the anchor lives; refuse-at-the-parser-each-name-that-a-reader-branches-on covers a parser of a package. The two rules do not conflict, so both stay active.",
      "related": [
        "take-a-trust-decision-only-from-data-that-the-checked-folder-cannot-write"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text: which data a folder can write depends on the tool and the layout, and the security review judges it."
      }
    }
  ]
}
---
# Take a trust decision only from data that the checked folder cannot write

## What happened

In the build of #435, two trust checks of a folder passed a foreign folder. First, the mark of a trusted source was `celetis.source=true` in `.git/config` of the repository, and a folder from an archive could carry that mark. Second, the round-1 fix of that finding trusted the backlink file `gitdir` in the Git folder of the checked folder, and a self-made admin folder passed. Both passes ran the code of the folder on each `celetis` command.

## Root cause

Inferred: both checks read a fact that the checked folder can supply. The rule on trust anchors removes the config sources of the tool, but says nothing about where the anchor lives. Alternative: the threat model of the spec named only a clone, and the review widened it.

## Fix

Proposed prevention only: the rule below. Enforcement stays judgment of the security review, because which data a folder can write depends on the tool and the layout.

## Rule

Applies when code decides that a folder, a repository, or a worktree is trusted, and that decision lets code of the folder run. Action: list each fact the decision reads and who can write it; take the decision only from facts outside the checked folder (a list outside the repository that names its real path, the registration records of the trusted repository), never from a file, a config value, or a link inside the folder. Check: a probe builds a foreign folder that copies each in-folder fact (its own config mark, its own admin folder, a link into the trusted repository), and each copy gets the untrusted result.

## Related lessons

- [[give-a-read-of-a-trust-anchor-no-config-source-of-its-tool]]
