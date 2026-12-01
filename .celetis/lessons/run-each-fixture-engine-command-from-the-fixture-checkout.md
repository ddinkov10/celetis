---
{
  "schema": 1,
  "name": "run-each-fixture-engine-command-from-the-fixture-checkout",
  "description": "Verify children ran engine commands of the lane entry outside their fixture: a daemon stop in #333 stopped the real master daemon, and issue create in #423 wrote fixture issues into another fixture",
  "tags": [
    "test",
    "e2e",
    "process",
    "recurring"
  ],
  "date": "2026-12-01",
  "status": "active",
  "source": "The verify session of #423 on Claude Code, Verify phase, 2026-12-01\n\nThe implement session of #333 on Claude Code, Verify phase, 2026-11-20",
  "incidents": [
    {
      "id": "9c41d7a2-6b0e-4f3a-8e25-1d7f0a9b4c63",
      "date": "2026-12-01",
      "action": "The V1 child of #423 ran `issue create` of the lane entry for its bug, chore, and hotfix fixtures with the default working folder.",
      "expected": "Each engine command that selects the tracker by the repository of its working folder runs with its working folder in the fixture checkout that it means.",
      "observed": "The issues ff5cf08, 7398ed3, 8a95421, and b7cd467 went to the feature fixture v1/fx and its origin, not to their fixtures; the child removed them with git update-ref -d under refs/bugs.",
      "source": {
        "kind": "tool-output",
        "excerpt": "First-pass issues ff5cf08, 7398ed3, 8a95421, b7cd467 went to the feature fixture v1/fx and v1/origin.git"
      },
      "inference": "Inferred: the local tracker of `issue` selects the repository of the working folder, and the rule of the examined lesson names daemon, run, land, queue, coordinator, and --prepare-state, not issue. Uncertain: whether the child read that lesson as covering every engine command.",
      "diagnosis": [
        "wrong-or-incomplete-rule"
      ],
      "revision": "5fe4c89",
      "brief": "scratchpad/423/v1/brief.md, Lesson rules: run-each-fixture-daemon-command-from-the-fixture-repository",
      "lesson": {
        "name": "run-each-fixture-daemon-command-from-the-fixture-repository",
        "revision": "5fe4c89",
        "digest": "3d9ce3d5b13e93a997cf5934fa35c04c30c78fac01d7d9f6d2462fb6cd604a93"
      }
    },
    {
      "id": "3f2a9c1e-423-v3-fixture-cwd",
      "date": "2026-12-01",
      "action": "The first fixture script of the V3 child of #423 ran `celetis --agent claude issue create` and `issue route` with no cd, so the working folder was the lane worktree of the real repository.",
      "expected": "Each engine command of a fixture runs in the fixture main checkout.",
      "observed": "Both calls exited 2 (a bad issue file and an empty key), so nothing was written; the shim log has cwd=/c/Users/ddink/PROJECTS/celetis/.claude/worktrees/423-intent-the-implement-step. A valid file would have created an issue in the GitHub tracker of the real repository.",
      "source": {
        "kind": "tool-output",
        "excerpt": "t0/logs/shim.log: cwd=/c/Users/ddink/PROJECTS/celetis/.claude/worktrees/423-intent-the-implement-step"
      },
      "inference": "Inferred: the same gap as the other incident; the child labeled it not-followed against run-each-fixture-git-command-against-the-fixture-by-path, whose rule names git commands only. Alternative: the shim refuses a working folder outside the scratch folder.",
      "diagnosis": [
        "wrong-or-incomplete-rule"
      ],
      "revision": "5fe4c89",
      "brief": "scratchpad/423/v3/brief.md, Lesson rules: run-each-fixture-daemon-command-from-the-fixture-repository and run-each-fixture-git-command-against-the-fixture-by-path",
      "lesson": {
        "name": "run-each-fixture-daemon-command-from-the-fixture-repository",
        "revision": "5fe4c89",
        "digest": "3d9ce3d5b13e93a997cf5934fa35c04c30c78fac01d7d9f6d2462fb6cd604a93"
      }
    },
    {
      "id": "ca6e2017-7f75-4d73-badf-58507795846e",
      "date": "2026-11-20",
      "action": "The Verify child of #333 ran `<lane>/engine/celetis daemon stop` through `herdr-lab.ts run` as a cleanup step of a fixture side. Its working folder was the lane worktree of the real repository, not the fixture repository.",
      "expected": "Each engine command of a check runs with its working folder in the fixture repository, so that a command that selects the daemon by the repository of its working folder can only reach a fixture daemon.",
      "observed": "The command printed `daemon: stopped PID 87952`, the real master daemon; the fixture daemon PID 99655 still ran. `celetis daemon status` in the main checkout then printed `daemon: no daemon runs for this repository`.",
      "source": {
        "kind": "tool-output",
        "excerpt": "daemon: stopped PID 87952\n(main checkout) daemon: no daemon runs for this repository",
        "reference": "https://github.com/ddinkov10/celetis/issues/333"
      },
      "inference": "Inferred: the daemon commands pick their daemon from the Git common folder of the working folder, and a lane worktree shares the common folder of the main checkout. The brief said to never touch the real daemon but named no working-folder rule. Alternative: a guard in the lab wrapper that refuses a working folder outside the lab root would enforce it.",
      "diagnosis": [
        "not-retrieved"
      ],
      "revision": "9d60f3c",
      "brief": ".superpowers/sdd/333/verify-brief.md, Rules: \"never touch the real installation, the real daemon, or the main checkout's state\""
    }
  ],
  "recurrences": 2,
  "reviews": [
    {
      "id": "309665d7-e291-49bf-b617-67416bab5bcd",
      "requestDigest": "dbb34084d1ef537156b7fa58cf508f5580668476571608819fdeb29729d97e11",
      "date": "2026-11-20",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #333; claude child opus/high\n\nApprove with an edit by the reviewer rules: the proposal has observed tool-output evidence, states applicability, action, and check, keeps the inference apart from the facts, and contradicts no project instruction (AGENTS.md \"Host checks\") or skill. No active lesson states the same rule: run-a-project-config-tool-from-the-project-root covers a config tool, and check-retained-verification-fixtures-against-current-boundaries covers HOME and state variables of a retained fixture, not the working folder of a daemon command. Edit: the tags verification and safety are not in the tag vocabulary; they become test, e2e, and process.",
      "related": [
        "run-each-fixture-daemon-command-from-the-fixture-repository"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "A guard in scripts/herdr-lab.ts run that refuses a working folder outside the lab root, or sets the fixture repository as the working folder of each command, needs a separately authorized change."
      }
    },
    {
      "id": "eecacb55-40cd-48ec-86b0-09a109c2f6bb",
      "requestDigest": "74e2f1ecc346e5cd2b31504e94e800b893f180ff11cbd40063ad5fb866460f15",
      "date": "2026-12-01",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #423; claude child opus/high\n\nMerge (reviewer rules): the proposal states the rule of the active lesson run-each-fixture-daemon-command-from-the-fixture-repository (set the working folder of each fixture engine command to the fixture) with a wider scope, so it is a merge, not a second active rule. Its two incidents are observed tool output (the V1 issues ff5cf08, 7398ed3, 8a95421, and b7cd467 in the feature fixture; the V3 shim log with the lane worktree as cwd), and no live or historical lesson holds them. engine/issue.ts locates its checkouts from process.cwd(), so the widened scope matches the code. The rule widens no permission, weakens no check or gate, adds no network or credential act, and agrees with AGENTS.md \"Host checks\" and scripts/README.md \"The use of the lab\". The survivor gets a new name, because the inference is that the daemon name and the fixed list read as a limit; it keeps every incident and the earlier review, and the old lesson is superseded with it as the replacement.",
      "related": [
        "run-each-fixture-issue-command-from-the-fixture-checkout",
        "run-each-fixture-daemon-command-from-the-fixture-repository",
        "run-each-fixture-engine-command-from-the-fixture-checkout"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "A guard in scripts/herdr-lab.ts run, or a fixture shim of the engine, that refuses a working folder outside the lab root or the scratch folder, needs a separately authorized change."
      }
    }
  ]
}
---
# Run each fixture engine command from the fixture checkout

## What happened

In the Verify phase of #333, a child ran `<lane>/engine/celetis daemon stop` through `herdr-lab.ts run` to clean up a fixture side. The working folder was the lane worktree. The command stopped PID 87952, the master daemon of the real repository; the fixture daemon still ran. Sessions of #354, #64, and the Coordinator were live at that time.

In the Verify phase of #423, two children ran `issue create` of the lane entry from a folder outside the fixture that they meant. The V1 child wrote four fixture issues into another fixture and removed them by hand. The V3 child ran `issue create` and `issue route` in the lane worktree of the real repository; both exited 2, so nothing was written.

## Root cause

Inferred: an engine command selects its daemon, its lock, its state, or its tracker by the repository of its working folder, and a lane worktree shares the Git common folder of the main checkout. In #333 the brief forbade a touch of the real daemon but gave no working-folder rule. In #423 the carried rule listed `daemon`, `run`, `land`, `queue`, `coordinator`, and `--prepare-state`, and the git lesson named git commands, so no carried rule named `issue`. Uncertain: whether a complete list would have changed the act of the children. Not checked: whether `herdr-lab.ts run` sets a working folder of its own.

## Fix

Proposed prevention (text): the rule covers each engine command of a fixture check, not a fixed list of commands. Proposed structural follow-up, which needs separate authorization: `herdr-lab.ts run` or a fixture shim of the engine refuses a working folder outside the lab root or the scratch folder; it would refuse each of the three incidents. Enforcement is not proven, so the rule stays text.

## Detection signature

A shim or command log with a working folder outside the scratch folder; fixture issues in another fixture; a `daemon: stopped PID` line with a PID that is not the fixture daemon.

## Rule

Applies when a check runs an engine command in a fixture, for example `issue`, `daemon`, `run`, `land`, `queue`, `coordinator`, `worktree`, or `--prepare-state`, also a cleanup step. Action: set the working folder of each such command to the fixture checkout that it means, never a lane worktree or the main checkout, and check `git rev-parse --show-toplevel` from that folder before the first command; before a daemon stop or a write, print the daemon status from that folder and compare its PID with the fixture daemon. Check: the evidence of each engine call shows its working folder in the intended fixture, the real `daemon status` in the main checkout shows the same PID before and after the check, and each project checkout and its tracker are unchanged after the check.

## Related lessons

[[run-each-fixture-git-command-against-the-fixture-by-path]]
[[run-a-project-config-tool-from-the-project-root]]
