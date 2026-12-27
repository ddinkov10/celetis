---
{
  "schema": 1,
  "name": "check-retained-verification-fixtures-against-current-boundaries",
  "description": "Reused retained probes broke current fixture boundaries: a local remote in a no-remote fixture, a lab script whose tabs got the real HOME, and a fixture board restarted by hand with a wrong environment because its start command was not kept",
  "tags": [
    "e2e",
    "git",
    "process",
    "test",
    "config",
    "platform-quirk",
    "refix"
  ],
  "date": "2026-11-05",
  "status": "active",
  "source": "The implement session of #372 on Claude Code, Task 8 implementer report (child incident), 2026-11-29\n\nThe implementer of Task 4 of #252 (child t4-impl of the implement session on Claude Code), report of 2026-11-10; the implement session read the two event lines\n\nTask 5 recovery of ddinkov10/celetis#236",
  "incidents": [
    {
      "id": "3b9d7a41-5c2e-4f68-8d10-7e6a9c0b2f13",
      "date": "2026-11-29",
      "action": "The Task 8 implementer of #372 started the Task 7 fixture board with its fake hc twice with a wrong environment: first with HOME set in the command (refused by the worktree guard), then with a PATH in Windows form with colons, so the fake hc was not called.",
      "expected": "The board shows the live runs as failed cards, as in Task 7, at the first start.",
      "observed": "/api/board listed the two live issues as Idle with state null; the log of the fake hc had no new line. After the PATH was written in POSIX form (/c/...) the cards showed.",
      "source": {
        "kind": "tool-output",
        "excerpt": "/api/board: the two live issues Idle, state null; probes/t7fakedir/log.jsonl had no new line"
      },
      "inference": "Inferred by the implementer: the Task 7 start line of the board was not recorded in its report, so Task 8 rebuilt it. The brief said that a folder on PATH takes its POSIX form, so the second start did not follow it. Alternative: the brief did not carry the lesson file put-the-posix-form-of-a-folder-on-a-git-bash-path with its check (command -v of each fake before the first call).",
      "diagnosis": [
        "unknown"
      ],
      "revision": "ec43011",
      "brief": "The Task 8 brief said: \"A folder on PATH in Git Bash takes its POSIX form (/c/...).\" It did not carry the lesson file with its check.",
      "lesson": {
        "name": "put-the-posix-form-of-a-folder-on-a-git-bash-path",
        "revision": "aa67701",
        "digest": "a28424011f1ca6d86280489ad37ceb7383d6caef0dbd0a0bbc964d877ee63611"
      }
    },
    {
      "id": "3AAC42A0-799D-45C9-8117-3AE7B72C6B04",
      "date": "2026-11-10",
      "action": "The implementer restored the lab script of a retained fixture from `lab.sh.txt` (the script of an earlier task) instead of `lab-s.sh.txt` (the script of the fixture S, which the README of the folder names), and ran the first RED lab of its probe.",
      "expected": "Each tab of the lab gets the fixture `HOME`, `CELETIS_HOME`, and `CLAUDE_CONFIG_DIR`, so that no command of the check reads or writes the state of the maintainer (AGENTS.md, \"Host checks\": temporary test data).",
      "observed": "The tabs got `HOME=/Users/dinq` and no `CLAUDE_CONFIG_DIR`. Two client calls of `coordinator send` from the fixture session wrote two refusal events into the real `~/.local/state/celetis/events.jsonl`. No real host started and no other real state changed.",
      "source": {
        "kind": "tool-output",
        "excerpt": "~/.local/state/celetis/events.jsonl lines 3036 and 3037: {\"time\":\"2026-11-10T21:34:20.504Z\",\"kind\":\"refusal\",\"name\":\"exit\",\"command\":\"coordinator\",\"argv\":[\"--agent\",\"claude\",\"send\",\"1\",\"…/scratchpad/task-4/252/out/three.txt\",\"--as\",\"coordinator\"],…} and the same with three-b.txt and --as maintainer at 21:34:32.661Z",
        "reference": "https://github.com/ddinkov10/celetis/issues/252"
      },
      "inference": "Inferred cause, from the child report: two retained lab scripts with similar names lay in one folder, and the README named the right one only in a table that the copy loop of the child did not apply. Contributing: the probe had no check of its own session environment before the first command. Alternative: the brief of the implement session named the retained folder but not the script of the fixture; uncertain which weighs more.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "f8f0cae"
    },
    {
      "id": "236-task5-reentry-remote-fixture-20261105",
      "date": "2026-11-05",
      "action": "The Task 5 recovery worker reused the retained board.ts setup, which creates a bare clone and adds it as remote origin, before checking the current no-remote fixture requirement.",
      "expected": "AGENTS.md Host checks and the approved #236 plan require fake gh on PATH and a local fixture repository with no remote.",
      "observed": "The worker reported an in-progress synthetic run whose fxb/repo origin points to fxb/origin.git. Source lines 178–181 clone --bare, remote add origin, fetch origin, and remote set-head. The coordinator required a no-remote fixture with local origin refs before accepting the required proof.",
      "source": {
        "kind": "tool-output",
        "excerpt": "Task 5 worker: 'The retained board.ts probe creates fxb/repo with remote origin pointing only to fxb/origin.git (a local bare clone) ... No GitHub remote is present.' Coordinator: 'The no-remote boundary is explicit.'",
        "reference": "ddinkov10/celetis#236; implement session 01a1aa9b-f163-7b20-bc72-a1c96162cc28; /root/task5"
      },
      "inference": "Inferred: a retained probe was reused as a trusted recipe even though its topology violated the current instruction. The fixture had no GitHub remote and caused no observed external mutation. Why the earlier run introduced the local remote is uncertain.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "4d51551"
    }
  ],
  "recurrences": 2,
  "reviews": [
    {
      "id": "a7ce8229-70ce-4e82-83c2-8c758eaa5b90",
      "requestDigest": "6ebc19755f726f5163f359fb40d31116d0c92e0d4745e1dd46e12ba3bf04f653",
      "date": "2026-11-05",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #44; claude child opus/high\n\nApprove under the reviewer rules: the worker report and the cited setup lines establish the incident against the no-remote fixture boundary of the project instructions, the rule states applicability, action, and check, and the root cause is labeled as inference. The rule uses a read-only git command, grants no permission, and weakens no check. No active or historical lesson states the same rule.",
      "related": [
        "check-retained-verification-fixtures-against-current-boundaries"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "No structural follow-up is required by this decision; the proposal claims no new repository check."
      }
    },
    {
      "id": "99a2f1d3-e0c6-46e2-83fd-7e01ed83d8f4",
      "requestDigest": "87278ed65f8717482e06193b8fbb905d85b16ec46836ddda8be5e79f7a44a1c1",
      "date": "2026-11-11",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #139; claude child opus/high\n\nMerge under the reviewer rules: the active lesson check-retained-verification-fixtures-against-current-boundaries states the same rule, to compare a retained probe or fixture with the current boundaries and side effects before its reuse. The #252 incident is a reuse of a retained lab script whose session environment broke the temporary-data boundary of AGENTS.md, Host checks. The two rules are compatible, so one survivor keeps both incidents and the prior review, and its rule gains the control-tab read of HOME and the state variables and the one-start-script rule. The tool-output excerpt is observed evidence, and the cause stays labeled as inference. The rule adds a read-only check, widens no permission, and weakens no gate. Edit in the merge: the check drops the control run with the wrong script, because that control can itself write outside the scratch folder when its guard fails. The structural follow-up stays proposed.",
      "related": [
        "refuse-a-fixture-run-whose-session-environment-holds-the-real-home",
        "check-retained-verification-fixtures-against-current-boundaries"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "Structural follow-up proposed in #252, which needs separate authorization: the retained harness refuses to start a session tab whose HOME or state folder is outside the scratch folder, and a retained folder keeps one lab script. Not implemented and not proven.",
        "reference": "https://github.com/ddinkov10/celetis/issues/252"
      }
    },
    {
      "id": "2008204a-7132-411c-b5e9-388cb2421fda",
      "requestDigest": "d5682f96b9e036bc7d0e39ceefc1f07ec21dc0d7df2a2b2cd8d987831c7cdff5",
      "date": "2026-11-29",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #398; claude child opus/high\n\nMerge under the reviewer rule for a proposal that states the same rule as an active lesson: check-retained-verification-fixtures-against-current-boundaries already applies to the reuse of a retained fixture and requires one start script in a retained folder, and the #372 incident is a reuse of the Task 7 fixture board whose start command was not kept. The incident is observed tool output (/api/board listed the live issues as Idle, and the log of the fake hc had no new line), and both causes stay labeled as inference with the alternative of the proposal. The survivor keeps all three incidents and both prior reviews, and its rule gains the start script with the POSIX PATH form, its name in the report, and the command -v check of put-the-posix-form-of-a-folder-on-a-git-bash-path before the first request. The rule adds checks, widens no permission, weakens no gate, adds no network or credential act, and agrees with AGENTS.md, Host checks, and the active lesson put-the-posix-form-of-a-folder-on-a-git-bash-path. The structural follow-up stays proposed.",
      "related": [
        "keep-the-start-script-of-a-probe-board-with-its-probes",
        "check-retained-verification-fixtures-against-current-boundaries"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "A shared fixture helper that writes the start script of a probe fixture and refuses to start when a fake resolves outside its folder needs separate authorization; this review changes lesson data only."
      }
    },
    {
      "id": "499d7d83-e649-4bfa-ac3c-8aedb90633e0",
      "requestDigest": "06e028acf4949809c86b762d95abecf9c53609ae436a11e144cd7216331638ea",
      "date": "2026-12-28",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #649; claude child opus/high\n\nRecord of the check issue #649 (\"The record of a check issue\"). The claim of the lane is true for a check that starts through the lab: the control proof rejects the recorded mistakes of #252 and #372. The record names two more gaps than the claim: a folder outside the fixture in --env, and a fake that is missing from its --bin folder. Correction of the Fix section only: it now says which part is enforced and which parts stay text. The Rule section, the incidents, and the prior reviews are unchanged. The decision widens no permission, weakens no check, and adds no network or credential act.",
      "related": [
        "check-retained-verification-fixtures-against-current-boundaries"
      ],
      "followUp": {
        "state": "verified",
        "detail": "Check: the control proof of scripts/herdr-lab.ts up (judgeControl in scripts/lab/control.ts, landed by #458 in 88189180), with the fixed keys of parseUp in scripts/lab/environment.ts. up fails when the control process reports a HOME that is not the HOME of the lab (#252), or when a program of a --bin folder does not resolve into a --bin folder (#372). up refuses --env HOME and --env PATH, because the lab builds both values. Parts that stay text: the remote configuration of a fixture repository (#236), because tracked integration tests use a local file:// origin on purpose; a probe that does not start through the lab, which AGENTS.md, \"Host checks\", orders as text; a start script that a task does not keep (#372); HOME with --host claude on macOS, where the lab keeps the real HOME by design; a state or config folder outside the fixture that --env gives, for example CELETIS_HOME or, with no --host claude, CLAUDE_CONFIG_DIR, because parseUp accepts it; and a fake that is missing from its --bin folder, because the proof then does not read its name.",
        "reference": "#649",
        "evidence": "The curation child ran these checks on macOS at 03fd0077. (1) judgeControl with the recorded mistakes, a constructed control answer: for the real HOME (#252), \"herdr-lab: control: HOME is /Users/dinq, not <fixture>/home\"; for a fake hc of a --bin folder that is not reached (#372), \"herdr-lab: control: hc does not resolve into a --bin folder\", and with the path of another hc, \"herdr-lab: control: hc resolves to /opt/homebrew/bin/hc, not into a --bin folder\". With the lab HOME and the fake resolved, it gives no line. (2) The real command up --no-herdr with --env HOME=/Users/dinq: \"herdr-lab: refused: --env HOME: a fixed key of the lab\", exit 2; with --env PATH=/x: \"herdr-lab: refused: --env PATH: a fixed key of the lab\", exit 2. (3) A light lab from a caller with the real HOME, CELETIS_HOME, and CLAUDE_CONFIG_DIR: its run process had HOME=<fixture>/home, neither of the two other variables, and hc from the --bin folder. Not run: a control proof that fails inside a real up, a full lab with a tab, and Windows, the platform form of the #372 PATH mistake."
      }
    }
  ]
}
---
# Check retained verification fixtures against current boundaries

## What happened

The #236 Task 5 recovery reused a retained board probe. That probe created a local bare clone and configured remote origin. The current project instructions and approved plan require a fixture repository with no remote. The worker identified the local-only topology; the coordinator required local refs without a remote before accepting the required proof. No GitHub remote or external mutation was observed.

In Task 4 of #252 on 2026-11-10, the retained probe folder held two lab scripts, `lab.sh.txt` (Task 1) and `lab-s.sh.txt` (the fixture S, which the README of the folder names). The implementer restored the first one and ran its first RED lab. The tabs got `HOME=/Users/dinq` and no `CLAUDE_CONFIG_DIR`. The synthetic host crashed, and two `coordinator send` calls of the fixture session wrote two refusal events into the real `~/.local/state/celetis/events.jsonl` (lines 3036 and 3037; the implement session read both lines). No real host started.

In the build of #372, Task 8 reused the fixture board of Task 7 with a fake `hc`. Its first start set `HOME` in the command, which the worktree guard refused. Its second start put a Windows-form folder on `PATH`, so the fake `hc` was not called: `/api/board` listed the two live issues as Idle with state null, and the log of the fake had no new line. The third start, with the POSIX form, worked.

## Root cause

Inferred: reuse of a retained probe substituted for checking its fixture setup against the current boundary. The earlier reason for adding the remote is uncertain.

In #252, inferred from the child report: two retained scripts had similar names, the README named the right one only in a table that the copy step did not apply, and the probe had no check of its own session environment before the first command. Alternative: the brief of the implement session named the retained folder but not the script of the fixture. Which cause weighs most is not settled.

In #372, inferred by the implementer, not proven: Task 7 kept its probes but not the exact start command of the board (its environment and the form of each `PATH` folder), so Task 8 rebuilt it by hand. Alternative: the brief of Task 8 named the POSIX rule as text but did not carry the lesson put-the-posix-form-of-a-folder-on-a-git-bash-path with its `command -v` check. The evidence does not tell the two causes apart.

## Fix

The proposed focused correction seeds refs/remotes/origin/main and refs/remotes/origin/HEAD locally, without a remote configuration, then runs the same behavioral assertions. This is not yet proof that the corrected probe passes. Proposed prevention remains a contextual rule because the fixture prerequisites vary by scenario; no new repository check is authorized.

In #252 the child added a guard to that probe: it stops when the coordinator session has no fixture `CELETIS_HOME` or `CLAUDE_CONFIG_DIR`, and it wrote the trap into the README of the folder. This guards one probe. Proposed structural follow-up, which needs separate authorization: the retained harness refuses to start a session tab whose `HOME` or state folder is outside the scratch folder, and a retained folder keeps one lab script. Not proven.

Proposed after #372, not enforced: a task that starts a fixture server or board for a probe keeps the start command as a script next to the probes and names it in its report, and a later task starts the fixture only through that script. This stays text, because the fixture differs per task.

Enforced since #458 for a check that starts through `scripts/herdr-lab.ts up`. The lab builds `HOME` and `PATH` itself and refuses `--env HOME=...` and `--env PATH=...`. Its control proof (`judgeControl` in `scripts/lab/control.ts`) fails `up` when `HOME` is not the `HOME` of the lab, or when a program of a `--bin` folder does not resolve into a `--bin` folder. These parts stay text: the remote configuration of a fixture repository (#236); a probe that does not start through the lab; a start script that a task does not keep (#372); the real `HOME` that the lab keeps with `--host claude` on macOS; a state or config folder outside the fixture that `--env` gives, for example `CELETIS_HOME`; and a fake that is missing from its `--bin` folder.

## Detection signature

A configured remote in `git remote -v` of a fixture that must have no remote; a control tab of a lab that prints the real home for `HOME`; an event of a probe (an argv with a scratch path) in the real event record; a fixture board that shows live runs as Idle while the call log of its fake has no new line.

## Rule

Applies when a check reuses a retained verification probe, fixture, or lab script, and when a task starts a fixture server or board that a later task or a reviewer can reuse. Action: before the first command of the check, compare the fixture topology and side effects with the current project instructions and approved scenario, and confirm the required remote configuration with `git remote -v`. When the check starts sessions or engine commands, read `HOME` and each state or config variable in a control tab that starts as a session tab starts, and stop when a value is outside the scratch folder of the check. Keep one start script in a retained folder, with each environment value and each `PATH` folder in its POSIX form, or name the script in the first line of its README; the task that first starts the fixture writes that script and names it in its report, and a later task starts the fixture only through that script and runs `command -v` of each fake before the first request. Keep nonconforming earlier results separate, and renew the affected checks after correcting the fixture. Check: the evidence holds the remote configuration and the control-tab values from before the first command, and each value is under the scratch folder; the probes folder holds the start script, the report names it, and the first start by a later task shows each fake under the fixture folder.

## Related lessons

[[give-a-probe-a-private-home-before-a-case-unsets-a-home-variable]]
[[keep-launch-variables-when-a-launch-moves-terminals]]
[[put-the-posix-form-of-a-folder-on-a-git-bash-path]]
