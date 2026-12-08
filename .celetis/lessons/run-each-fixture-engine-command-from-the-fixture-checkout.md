---
{
  "schema": 1,
  "name": "run-each-fixture-engine-command-from-the-fixture-checkout",
  "description": "Verify children ran engine commands outside their fixture: a daemon stop in #333 stopped the real master daemon, issue create in #423 wrote fixture issues into another fixture, and land in #435 ran in the lane because a cd applied only to a background list",
  "tags": [
    "test",
    "e2e",
    "process",
    "recurring"
  ],
  "date": "2026-12-03",
  "status": "superseded",
  "source": "The verify session of #435 on Claude Code, Verify run 1 of the lab scenarios V2-V18 (child report of 2026-12-03)\n\nThe verify session of #423 on Claude Code, Verify phase, 2026-12-01\n\nThe implement session of #333 on Claude Code, Verify phase, 2026-11-20",
  "incidents": [
    {
      "id": "19bb3eed-5027-48f0-8869-421a56ee8694",
      "date": "2026-12-03",
      "action": "A Verify child ran the shell line \"cd <s>/src && ( stop ) & sleep 0.25; land 13\" to send a land into a stop window of the fixture daemon.",
      "expected": "Both the stop and the land run in the fixture checkout <s>/src, and no command reaches the real daemon of the maintainer.",
      "observed": "The cd applied only to the background list \"cd <s>/src && ( stop )\". land 13 ran in the lane checkout of #435, read the status of the real daemon (engine 62d3eba4a7f1) through its common Git folder, and refused before any POST, exit 3.",
      "source": {
        "kind": "tool-output",
        "excerpt": "land: prerequisite: the daemon runs the engine at 62d3eba4a7f1 and this engine is at eb2bab7f30ff ... (exit 3)",
        "reference": ".superpowers/sdd/435/verify-lab/023-INCIDENT-land13-wrong-cwd.txt (lane worktree of #435, git-ignored)"
      },
      "inference": "Shell semantics: \"&\" ends a list, so \"a && b & c\" runs \"a && b\" in the background and \"c\" in the current folder. The version refusal of land stopped the call by chance; a matching engine revision would have sent the landing request to the real daemon. No lesson covered this.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "eb2bab7f30ffc1fbef597fa120b2341e7f9b8f9e"
    },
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
  "recurrences": 3,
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
    },
    {
      "id": "065a7aef-e718-45ab-94c4-f76a3d6b3cbc",
      "requestDigest": "005b9aad8f4bd98ed08b4c29f2f5c6df4d71c5df855d293baba7d987ba1dd0e1",
      "date": "2026-12-03",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #441; claude child opus/high\n\nMerge (reviewer rules): the proposal states the rule of the active lesson run-each-fixture-engine-command-from-the-fixture-checkout (set the working folder of each fixture engine command, land included, to the fixture checkout, and show it in the evidence). Its incident is observed tool output (land 13 ran in the lane worktree of #435 and refused with \"land: prerequisite: the daemon runs the engine at 62d3eba4a7f1 and this engine is at eb2bab7f30ff\", exit 3), and no live or historical lesson holds it. The survivor keeps every incident and review, and adds the shell form of the proposal (set the folder inside the group or spawn of each command, never by a cd of an earlier list item, and print pwd before it), so two active rules do not state one act. The rule widens no permission, weakens no check or gate, adds no network or credential act, and agrees with AGENTS.md \"Host checks\" and scripts/README.md \"The use of the lab\".",
      "related": [
        "set-the-folder-of-each-command-inside-its-own-group",
        "run-each-fixture-engine-command-from-the-fixture-checkout"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "A probe helper of a lab check, or scripts/herdr-lab.ts run, that refuses a celetis command whose working folder is not under the fixture root needs a separately authorized change; it would refuse the #435 incident."
      }
    },
    {
      "id": "2ddb589e-4c3c-4765-bc37-f7f54d19c741",
      "requestDigest": "03470af4cefda81e64d45014275eb74a3ccf554766e848344aeacac8c36b8171",
      "date": "2026-12-07",
      "decision": "retire",
      "source": "agent review: retirement of lab lessons in the lane of #458; claude child sonnet/medium\n\nThe approved spec of #458 (The lessons) retires these seven lessons, because a guard of the hermetic lab does what each rule asks. The reason of each document names its guard.\n\nThe approved spec of #458 (The lessons) retires these seven lessons, because a guard of the hermetic lab does what each rule asks. The reason of each document names its guard.",
      "related": [
        "start-a-herdr-lab-from-an-environment-with-no-session-variables",
        "keep-the-seed-terminal-of-a-lab-space-until-the-lab-ends",
        "run-each-fixture-engine-command-from-the-fixture-checkout",
        "run-each-fixture-git-command-against-the-fixture-by-path",
        "put-the-posix-form-of-a-folder-on-a-git-bash-path",
        "confirm-the-listener-of-a-retained-fixture-port",
        "give-a-fixture-login-shell-the-job-control-of-the-real-tab-shell"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "No structural follow-up: the guard of the lab holds the rule."
      }
    }
  ],
  "reason": "Replaced by the `run` folder guard, the `AGENTS.md` rule, and the checkout record: `runIn` in `scripts/herdr-lab.ts` starts each command in the fixture, and `cwdRefusal` refuses a `--cwd` folder outside the fixture and the lab root with exit 2, so the folder no longer comes from a `cd` of an earlier item of a shell list. `AGENTS.md`, \"Host checks\", says to run each engine command, fixture Git command, and fixture host session in a lab, through `run`. `readRealState` in `scripts/lab/real-state.ts` records the real checkout of the caller and the installation of Celetis at `up`, and `down` exits 1 after a change. The record does not read the PID of the real daemon (the spec of #458 excludes it). This retirement rests on the Windows evidence of the build of #458 (ADR-0181 of this repository). macOS is checked in the Mac session of the Verify phase of #458 (V12), and Linux is not checked."
}
---
# Run each fixture engine command from the fixture checkout

## What happened

In the Verify phase of #333, a child ran `<lane>/engine/celetis daemon stop` through `herdr-lab.ts run` to clean up a fixture side. The working folder was the lane worktree. The command stopped PID 87952, the master daemon of the real repository; the fixture daemon still ran. Sessions of #354, #64, and the Coordinator were live at that time.

In the Verify phase of #423, two children ran `issue create` of the lane entry from a folder outside the fixture that they meant. The V1 child wrote four fixture issues into another fixture and removed them by hand. The V3 child ran `issue create` and `issue route` in the lane worktree of the real repository; both exited 2, so nothing was written.

In the Verify phase of #435 on 2026-12-03, a child ran `cd <s>/src && ( stop ) & sleep 0.25; land 13` to send a land into a stop window of the fixture daemon. The `cd` applied only to the background list, so `land 13` ran in the lane worktree of #435. It read the status of the real daemon through the common Git folder and refused before any request (exit 3, a version skew).

## Root cause

Inferred: an engine command selects its daemon, its lock, its state, or its tracker by the repository of its working folder, and a lane worktree shares the Git common folder of the main checkout. In #333 the brief forbade a touch of the real daemon but gave no working-folder rule. In #423 the carried rule listed `daemon`, `run`, `land`, `queue`, `coordinator`, and `--prepare-state`, and the git lesson named git commands, so no carried rule named `issue`. Uncertain: whether a complete list would have changed the act of the children. Not checked: whether `herdr-lab.ts run` sets a working folder of its own.

In #435, observed: `&` ends the list `cd <s>/src && ( stop )`, so the next command keeps the old folder. Inferred: only the version refusal stopped a landing request to the real daemon; with equal engine revisions the request would have reached it. Uncertain: whether the child read this lesson; its rule named the working folder, but no shell form that sets it.

## Fix

Proposed prevention (text): the rule covers each engine command of a fixture check, not a fixed list of commands. Proposed structural follow-up, which needs separate authorization: `herdr-lab.ts run` or a fixture shim of the engine refuses a working folder outside the lab root or the scratch folder; it would refuse each of the three incidents. Enforcement is not proven, so the rule stays text.

Proposed after #435 (text): set the folder of each such command inside its own group or spawn (`{ cd <dir> && cmd; }`, `( cd <dir> && cmd ) &`, or the cwd of the spawn), and print `pwd` into the evidence right before it. The structural follow-up above would also refuse the #435 incident.

## Detection signature

A shim or command log with a working folder outside the scratch folder; fixture issues in another fixture; a `daemon: stopped PID` line with a PID that is not the fixture daemon; a `land: prerequisite: the daemon runs the engine at` refusal in a fixture check.

## Rule

Applies when a check runs an engine command in a fixture, for example `issue`, `daemon`, `run`, `land`, `queue`, `coordinator`, `worktree`, or `--prepare-state`, also a cleanup step. Action: set the working folder of each such command to the fixture checkout that it means, never a lane worktree or the main checkout. Set it inside the group or the spawn of that command, never by a `cd` of an earlier item of a background or a sequenced shell list, and print `pwd` into the evidence right before the command. Read `git rev-parse --show-toplevel` from that folder before the first command; before a daemon stop or a write, print the daemon status from that folder and compare its PID with the fixture daemon. Check: the evidence of each engine call shows its working folder in the intended fixture by a `pwd` line, the real `daemon status` in the main checkout shows the same PID before and after the check, and each project checkout and its tracker are unchanged after the check.

## Related lessons

[[run-each-fixture-git-command-against-the-fixture-by-path]]
[[run-a-project-config-tool-from-the-project-root]]
