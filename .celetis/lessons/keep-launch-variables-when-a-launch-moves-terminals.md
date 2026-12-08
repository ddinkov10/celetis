---
{
  "schema": 1,
  "name": "keep-launch-variables-when-a-launch-moves-terminals",
  "description": "A launch into an hc terminal lost the ADR-0024 variables, a lab start through open gave the app every shell value, the login shell of a Herdr lab tab ran the real host in three lab checks, once after a seed tab, the tool shell of a real Codex host with the real HOME ran the installed engine, and a lab core started with the real HOME ran the real host in a session tab, and on Windows a lab tab took PATH, HOME, and USERPROFILE from the user profile, not from the up env, and a value of a lab check set only in the daemon command never reached a session, and on Windows a daemon session tab of #435 ran the real claude with the real HOME",
  "tags": [
    "platform-quirk",
    "regression",
    "process",
    "platform",
    "test",
    "e2e",
    "recurring",
    "config"
  ],
  "date": "2026-12-03",
  "status": "superseded",
  "source": "The verify session of #435 on Claude Code, Verify run 1 of the lab scenarios V2-V18 (child report of 2026-12-03)\n\nVerify phase of #419 (lane bugfix/419, commit 9f4bdd4), 2026-12-02\n\nThe implement session of #363 on Claude Code, Task 1 implementer (lab run cases of run-probe.ts), 2026-11-21\n\nimplement #340, Verify V4 (lab of scripts/herdr-lab.ts), session 1ea3f530\n\nThe implement session of #288 on Claude Code, Verify V4 (a real Codex coordinator from the page), 2026-11-13\n\nVerify phase of ddinkov10/celetis#269 (implement step), V3 renewal attempt 2, verifier child report\n\nVerify phase of ddinkov10/celetis#276 (first V5 attempt), reported by the verification child\n\nTask 1 of ddinkov10/celetis#141 (implement session, child t1-impl); recorded by the coordinator\n\nFinal review of ddinkov10/celetis#271 (implement step, Claude Code)\n\nTask 3 review of ddinkov10/celetis#232",
  "incidents": [
    {
      "id": "6a1313a1-6d1b-40e2-b6e0-77ec3db26f50",
      "date": "2026-12-03",
      "action": "A Verify child started a lab of scripts/herdr-lab.ts on Windows with the fixture bin first on the PATH of up and ran \"run 2\" through the fixture daemon; the daemon opened a session tab with no control-tab check of command -v before the first launch.",
      "expected": "Each lab tab resolves claude and gh to the fixture bin, with the fixture HOME and USERPROFILE, and a control tab shows this before the first launch.",
      "observed": "The session tab ran the real claude (PID 26136) with the real HOME; the child killed it, and it saved no turn. V4 step 6, V13, the V17 assist and coordinator starts, and the V18 run in a product checkout stayed BLOCKED.",
      "source": {
        "kind": "tool-output",
        "excerpt": "Early in the session, run 2 started the real claude (PID 26136) with the real home from a tab that the daemon opened. I killed it, and it saved no turn.",
        "reference": ".superpowers/sdd/435/verify-lab/report.md (lane worktree of #435, git-ignored)"
      },
      "inference": "Uncertain. The active lesson keep-launch-variables-when-a-launch-moves-terminals states that on Windows a lab tab takes PATH, HOME, and USERPROFILE from the user profile and must get them as env pairs of the tab launch, and that a control tab must read command -v first. The child brief told it to read lessons that name a lab, but its transcript does not show whether it read or applied this one. Alternative: the daemon session launch gives no env pairs for the tab, so no fixture setting of up can reach it on Windows.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "eb2bab7f30ffc1fbef597fa120b2341e7f9b8f9e",
      "brief": ".superpowers/sdd/435/verify-lab-brief.md: \"Lesson rules that bind lab checks: .celetis/lessons/ of the checkout ... read each record whose description names a lab ... and apply each rule that constrains your checks.\"",
      "lesson": {
        "name": "keep-launch-variables-when-a-launch-moves-terminals",
        "revision": "eb2bab7f30ffc1fbef597fa120b2341e7f9b8f9e",
        "digest": "f65c1c87135e905a597e72b0986927eb33a216d6ee4d081f66760e11f097af41"
      }
    },
    {
      "id": "4f5f7479-2588-477a-8d4c-e1c34d2bbf97",
      "date": "2026-12-02",
      "action": "The plan of #419 put PLAYWRIGHT_MCP_OUTPUT_DIR=<fixture main>/pw-inherited only in the environment of the lab command that ran `daemon start`, as the inherited-value case of V1.",
      "expected": "The inherited value reaches the step session, so V1 tests that the session value of the engine replaces it.",
      "observed": "In lab celetis-lab-989703 the trunk control session (engine 7162098, env file \"{}\") wrote its snapshot to `.playwright-mcp\\page-2026-12-02T17-13-20-692Z.yml`, not to pw-inherited: the value never reached the session. In lab celetis-lab-1c9d46, started with the value in the environment of `herdr-lab.ts up`, a control tab printed `TABENV=pw-inherited`, and the trunk session wrote `?? pw-inherited/page-2026-12-02T17-18-08-806Z.yml`.",
      "source": {
        "kind": "tool-output",
        "excerpt": "control lab 2: [Snapshot](.playwright-mcp\\page-2026-12-02T17-13-20-692Z.yml); lab 3 control tab: TABENV=pw-inherited; lab 3 trunk session: ?? pw-inherited/page-2026-12-02T17-18-08-806Z.yml",
        "reference": "https://github.com/ddinkov10/celetis/issues/419"
      },
      "inference": "Inferred: a session tab runs under `hc run`, which gives the command the environment of the hc core, and the daemon writes only its env file into the tab; so a value in the daemon process does not reach the session. Uncertain: whether a step session ever reads a daemon-only variable through another path.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "9f4bdd4617a5922f4845dabd26a04dc6b3b47358",
      "brief": "Plan of #419, V1 Setup: \"Start the lab daemon from a shell whose environment holds PLAYWRIGHT_MCP_OUTPUT_DIR=<fixture main>/pw-inherited (the inherited-value case).\"",
      "lesson": {
        "name": "keep-launch-variables-when-a-launch-moves-terminals",
        "revision": "c7722ffe3e14",
        "digest": "c7722ffe3e14863aed9c0f5460e67ed15ecee03eca76443cc141573b9ca736b4"
      }
    },
    {
      "id": "31615fa2-ecd7-4046-ae28-277804709439",
      "date": "2026-11-21",
      "action": "The first green run of the lab cases of #363 put the fixture PATH, HOME, and USERPROFILE into the environment of `herdr-lab.ts up`, as keep-launch-variables-when-a-launch-moves-terminals says. The control-tab check failed, and the probe only counted the failure and went on to start runs.",
      "expected": "Each tab of the lab gets the fixture PATH, HOME, and USERPROFILE, and the probe launches a run only after each control answer is under the fixture bin and the fixture folders.",
      "observed": "On Windows the tab got Path equal to the registry PATH of the user (with C:\\Users\\ddink\\.local\\bin, which holds the real claude.exe), HOME=C:\\Users\\ddink, and USERPROFILE=C:\\Users\\ddink, while CELETIS_HOME, CLAUDE_CONFIG_DIR, CODEX_HOME, and HC_SESSION of the up env did pass. The run stopped at `claude plugin list --json`; no real session started, and hc ls of the lab showed only seed terminals.",
      "source": {
        "kind": "tool-output",
        "excerpt": "control tab: Path=<user registry PATH incl. C:\\Users\\ddink\\.local\\bin>, HOME=C:\\Users\\ddink, USERPROFILE=C:\\Users\\ddink; CELETIS_HOME/CLAUDE_CONFIG_DIR/CODEX_HOME under the probe folder",
        "reference": "https://github.com/ddinkov10/celetis/issues/363"
      },
      "inference": "Inferred, not confirmed: hc on Windows builds the tab environment from the user profile block (as CreateEnvironmentBlock does) and overlays only the other variables of the core. Alternative: the tab shell reads the profile again. The fix that worked: the probe adds PATH, HOME, USERPROFILE, CELETIS_HOME, CLAUDE_CONFIG_DIR, and CODEX_HOME as env pairs of openTab (applied by tabWrapper), and throws before any run when a control value is outside the fixture.",
      "diagnosis": [
        "wrong-or-incomplete-rule",
        "not-followed"
      ],
      "revision": "e51e3be",
      "brief": "Task 1 brief of the plan of #363 carried keep-launch-variables-when-a-launch-moves-terminals: 'For a lab of scripts/herdr-lab.ts ... put the fixture HOME, each state and config variable, ZDOTDIR, and the fixture PATH into the environment of herdr-lab.ts up, because each tab takes the environment of the lab core'.",
      "lesson": {
        "name": "keep-launch-variables-when-a-launch-moves-terminals",
        "revision": "8365fe7",
        "digest": "6c71bc4baea5616ffa2fc0d0b9d3ef2edc8e186fc0a482eeea018c2e59ffb5aa"
      }
    },
    {
      "id": "e2fd372e-2a03-4296-a6f4-c68294f227f5",
      "date": "2026-11-19",
      "action": "Ran `herdr-lab.ts up` from the session environment (the real HOME and PATH), built a new fixture with a private HOME, CELETIS_HOME, CLAUDE_CONFIG_DIR, ZDOTDIR, and a fixture bin only in the environment of `herdr-lab.ts run`, checked `command -v claude` and HOME with `run <id> sh -c`, and then started `celetis run 1` of the base engine in the lab.",
      "expected": "Each session tab of the lab runs the synthetic claude of the fixture bin with the fixture HOME, and no host binary outside the fixture runs in the lab.",
      "observed": "The session tab ran the real `/Users/dinq/.local/bin/claude` with `HOME=/Users/dinq` for about two minutes (hc ls: status blocked, turn 0) until the session ended it by PID. The `run <id> sh -c` control printed the fixture paths, because that process takes the environment of the caller.",
      "source": {
        "kind": "tool-output",
        "excerpt": "ps eww of the lab: 44007 /Users/dinq/.local/bin/claude --session-id 473b1c78-... --settings <fixture>/repo/.git/celetis/usage-captures/.../settings.json ... HOME=/Users/dinq; engine/lib/terminal/terminal.ts: \"hc gives a tab the environment of its server, not of the caller.\"; no entry for the fixture path in /Users/dinq/.claude.json afterwards"
      },
      "inference": "The hc server of the lab keeps the environment of `up`, and `tabArgv` starts each tab from that environment with only the attempt variables added. A control by `run <id> sh -c` does not start the way a session tab starts. Uncertain: whether the stopped session wrote other files of the real Claude configuration; the project transcript folder and .claude.json show no entry.",
      "diagnosis": [
        "wrong-or-incomplete-rule"
      ],
      "revision": "9730c9f4837f75162de111d9b9661d2a89f16996",
      "brief": "Plan of #340, Verify lesson rules: the rule applies when a check reuses a retained fixture; this check built a new one.",
      "lesson": {
        "name": "check-retained-verification-fixtures-against-current-boundaries",
        "revision": "e16b3e3d6f9b205185f5df6ebc918fe6fb42ca2d",
        "digest": "6d507c776018629a9729b31b67a2410bcead06ff653d6f5a82febb940db96fe9"
      }
    },
    {
      "id": "c7e4a9d2-3b58-4f61-8e0a-2d9b6f4c1e73",
      "date": "2026-11-13",
      "action": "The codex wrapper of the 1440 run of V4 set HOME=/Users/dinq so that the real host kept its sign-in, as the claude wrapper of #252 V7 does.",
      "expected": "Each celetis and gh that the real session runs resolves to the fixture bin (lesson keep-launch-variables-when-a-launch-moves-terminals).",
      "observed": "The Codex login shell loaded the user's profile; command -v celetis printed /Users/dinq/.local/bin/celetis, and coordinator status refused with the installed engine.",
      "source": {
        "kind": "tool-output",
        "excerpt": "coordinator: the daemon runs the engine at fe9856707ec6 and this engine is at d1f587dff30b"
      },
      "inference": "The control tab checked only the fixture shell, not the shell that a real host starts for its tools. Correction in the same run: CODEX_HOME=/Users/dinq/.codex with the fixture HOME; the 375 session then gave the lane answers (inferred from the outputs; no command -v was printed there).",
      "diagnosis": [
        "not-followed"
      ],
      "revision": "fe9856707ec6656a107da50ea7ace841fd6f1ad3",
      "brief": "The Verify brief of #288 (verify-lab-brief.md) carried keep-launch-variables-when-a-launch-moves-terminals with this digest.",
      "lesson": {
        "name": "keep-launch-variables-when-a-launch-moves-terminals",
        "revision": "fe9856707ec6656a107da50ea7ace841fd6f1ad3",
        "digest": "eaf0e66e2a17928e3579feb03b54e323c5564a20d1427d938defb011f7b5a01e"
      }
    },
    {
      "id": "ad543543-10c1-4419-8c45-a71be86c4cdb",
      "date": "2026-11-09",
      "action": "The V3 renewal (attempt 2, lab celetis-lab-70f939) started the lane daemon with a fixture PATH and a fixture CLAUDE_CONFIG_DIR, made the lab space with a seed tab, and pressed Run on fixture issue #7 in the board.",
      "expected": "The plan of #269 says that no scenario starts a real claude or codex; the session tab runs the synthetic host <fixture>/bin/claude.",
      "observed": "The session tab t2 (argv /bin/zsh -lic ...) ran /Users/dinq/.local/bin/claude --session-id 3bd601c1-... -n \"#7 specify\" /celetis:feature #7 (pid 95691) for about 20 s, until hc kill t2. The fake claude log holds only plugin list --json calls. The fixture CLAUDE_CONFIG_DIR afterwards has a .claude.json with no oauthAccount and no completed onboarding, a fetched public changelog, and no projects/ transcript, so no account session is in evidence. Attempt 3 gave the lab a fixture ZDOTDIR whose .zshenv/.zprofile/.zshrc put the fixture bin first, and a control tab started like the session tab answered the fixture claude before the press; then the tab ran the fixture host.",
      "source": {
        "kind": "tool-output",
        "excerpt": "Step 5 check failed: the session tab (terminal `t2`, argv `/bin/zsh -lic ...`) ran `/Users/dinq/.local/bin/claude --session-id 3bd601c1-... --effort high -n \"#7 specify\" /celetis:feature #7` (process 95691), the REAL host binary, not `<fixture>/bin/claude`. ... the login shell of the tab reads the user profile, which puts `~/.local/bin` before the fixture `bin` in `PATH`.",
        "reference": "https://github.com/ddinkov10/celetis/issues/269"
      },
      "inference": "Inferred: the seed tab of the active rule removes only the space.new path; every later tab of the lab still starts through the login shell of the lab app, which reads the profile of the user and reorders PATH. The verifier confirmed the binary of the session tab only after the launch, while the rule asks that each launch path resolve to the intended binary. Uncertain: whether hc run tabs of the daemon always use the login shell of the app, or only in some lab setups (#141 observed a fixture SHELL for later tabs).",
      "diagnosis": [
        "not-followed",
        "wrong-or-incomplete-rule"
      ],
      "revision": "5cda6ed392602198489d81b979fe46fa1eea6503",
      "brief": "The Verify brief of #269 (verify-lessons.md of the lane workspace) carried keep-launch-variables-when-a-launch-moves-terminals sha256:a98ad5f2… with its seed-tab instruction and its Check (confirm for each session tab that its process runs a host binary under the fixture bin).",
      "lesson": {
        "name": "keep-launch-variables-when-a-launch-moves-terminals",
        "revision": "567b86f",
        "digest": "a98ad5f2652aecf68ae0da6eae2673cbc6528339d3b4cbafc58cf0ccca92aa2c"
      }
    },
    {
      "id": "541d7b6a-5351-43df-a1ff-78a4c7b9cc5c",
      "date": "2026-11-08",
      "action": "The #276 V5 probe ran `celetis --agent claude run 1` in lab celetis-lab-8a7546 with no Herdr space of the fixture repository, so the run's first session tab went through space.new and its login shell.",
      "expected": "Every session tab of a lab runs a synthetic host binary under the fixture bin; for a Herdr lab the space is made first, so no session tab goes through space.new.",
      "observed": "The login shell put ~/.local/bin before fx/bin, and the tab ran the real /Users/dinq/.local/bin/claude (PID 94597, CLAUDE_CONFIG_DIR = the fixture home, prompt /celetis:chore #1, --permission-mode auto) for a few seconds until the probe guard sent SIGKILL.",
      "source": {
        "kind": "tool-output",
        "excerpt": "v: FAIL: a real host binary runs in the lab: [{\"pid\":94597,\"args\":\"/Users/dinq/.local/bin/claude --session-id 0beea581-07db-402f-9c60-33060920de82 --settings /private/tmp/celetis-276-checks/fx/repo/.git/celetis/usage-captures/… --permission-mode auto --effort high -n #1 chore …",
        "reference": "docs/superpowers/verification/276-verify/V5-contaminated-1/run.out in the #276 lane; the #276 runtime report on the issue"
      },
      "inference": "Inferred: the probe author reused the run path of the daemon without the space-first step that the carried rule names; the guard caught it, so it held as a detection but not as prevention. Not known: whether the real binary made an API call in those seconds (no transcript under the fixture config folder; a later re-prepare may have overwritten one).",
      "diagnosis": [
        "not-followed"
      ],
      "revision": "90aa8bb000dc8ab155ff55506e60fe0ef9e23177",
      "brief": "The #276 Verify dispatch (.superpowers/sdd/276/verify-dispatch.md) cites the plan Verify phase, whose lesson rules carry keep-launch-variables-when-a-launch-moves-terminals sha256:195e3f54… (\"for a Herdr lab make the space first, so that no session tab goes through space.new\").",
      "lesson": {
        "name": "keep-launch-variables-when-a-launch-moves-terminals",
        "revision": "2fc548691a802b56b8be30acacb0ce82eae057d1",
        "digest": "195e3f542ec7db9c6e9f6e94c1dca75794707ab60047ce03caf8a97290a9f0ce"
      }
    },
    {
      "id": "288b1628-5e8c-41dd-b3ea-20eab96a2b80",
      "date": "2026-11-06",
      "action": "The Task 1 implementer reused the #248 lab fixture after a check of its Git remotes only, and ran the cli.ts probe and one debug run in lab celetis-lab-c00d86.",
      "expected": "Each session tab of the lab runs the synthetic host fx/bin/claude: the plan of #141 says that hosts are synthetic stand-ins and that no real Claude or Codex session runs.",
      "observed": "The first session tab of each new Herdr space ran /Users/dinq/.local/bin/claude (Claude Code 2.1.318), three times (base #1, lane #1, one debug run). Each had CLAUDE_CONFIG_DIR=fx/claude-home with no credentials, stopped at the onboarding screen, wrote only fixture files, fetched the public changelog, and ended at hc kill. No account session ran. The probe saw only a timeout for the session of #1.",
      "source": {
        "kind": "tool-output",
        "excerpt": "27834 27808 S+ ttys002 /Users/dinq/.local/bin/claude --session-id e93399c3-… -n #1 plan … under the barrier …/engine/daemon.ts --session-start …; a space.new terminal printed PATH=/opt/homebrew/opt/ruby/bin:/Users/dinq/.local/bin:…:/private/tmp/celetis-141-checks/fx/bin:… and which=/Users/dinq/.local/bin/claude; its shell was /bin/zsh -lic \"$@\"; exec \"$0\" -li … under the lab hc hold.",
        "reference": "ddinkov10/celetis#141 Task 1 report; lane evidence docs/superpowers/verification/141-t1/attempt-1/incident.txt"
      },
      "inference": "Inferred from the tool output: openTab makes the first tab of a missing space with herdr-app do space.new --argv; the lab app, started by scripts/herdr-lab.ts with only the lab keys, has SHELL=/bin/zsh and runs that argv through /bin/zsh -lic, and the login profile of the user puts ~/.local/bin before the fixture bin. Later tabs come from hc run with SHELL=fx/shell. The #248 probes have the same hazard; whether they started the real host is unknown. Whether scripts/herdr-lab.ts should give the app a fixture PATH is an open alternative.",
      "diagnosis": [
        "not-followed"
      ],
      "revision": "28439a99528bb53f75f29dd6c6123b2c423eb97a",
      "brief": "The Task 1 brief carried check-retained-verification-fixtures-against-current-boundaries (compare the fixture topology and side effects) and keep-launch-variables-when-a-launch-moves-terminals; the worker compared the remote topology but not the host binary of an app-made tab.",
      "lesson": {
        "name": "check-retained-verification-fixtures-against-current-boundaries",
        "revision": "28439a99528bb53f75f29dd6c6123b2c423eb97a",
        "digest": "afab3339d2b5440c1e57d9bd8e6906a0b9d28211a83c6720dfe68f0ea58589d5"
      }
    },
    {
      "id": "9d3a6c2e-1f4b-4a8d-b7e5-3c2f1a9d8e64",
      "date": "2026-11-06",
      "action": "Task 1 of #271 ran open -n -g --env <lab keys> -a Herdr.app through run() with the full labEnv as the environment of open.",
      "expected": "The spec of #271: no other shell value than the lab keys, PATH, and the telemetry opt-out reaches the lab app.",
      "observed": "With CELETIS_SECRET_TOKEN=s3cr3tvalue exported, ps eww of the lab app held CELETIS_SECRET_TOKEN, CLAUDE_CODE_MESSAGING_TOKEN, and the other shell values.",
      "source": {
        "kind": "tool-output",
        "excerpt": "probe.sh on 626eddf: 'secret-in-env: 1', app env keys '... CELETIS_SECRET_TOKEN CLAUDE_CODE_MESSAGING_TOKEN ... SSH_AUTH_SOCK ...'; after fix c0d6806: 'secret-in-env: 0'",
        "reference": "ddinkov10/celetis#271, runtime verification comment 6684702541"
      },
      "inference": "Inferred: macOS open passes its own environment to the launched app; the spec probe checked only keys that labEnv removes, which were absent from the caller too. Uncertain for other macOS versions.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "626eddf"
    },
    {
      "id": "4f438dd2-d3f8-49d4-b72a-3f7de1cec581",
      "date": "2026-11-02",
      "action": "The plan of #232 gave the session barrier argv as [process.execPath, ...bunArgs(celetis-flow.ts, ['--session-start', ...])] for hc run, and the Task 3 implementer built it as given. The old barrier was a spawn child with env childEnv(...), which sets BUN_RUNTIME_TRANSPILER_CACHE_PATH=0 and DO_NOT_TRACK=1.",
      "expected": "Each Bun launch of plugin code sets BUN_RUNTIME_TRANSPILER_CACHE_PATH=0 and DO_NOT_TRACK=1 (ADR-0024 of the plugin celetis; engine/lib/program.ts:39 uses exec env ... bun ...).",
      "observed": "hc run gives an explicit command the environment of the hc server, then the login shell; neither sets the variables. The barrier wrote Bun transpiler cache files and had crash reports enabled.",
      "source": {
        "kind": "tool-output",
        "excerpt": "r1-env.sh on 73866ca: 'tab: files under HOME: 10' (Library/Caches/bun/@t@/*.pile); control with both variables: 'childenv: files under HOME: 0'. Fixed in a557af9 with an env prefix; rerun: 0 files.",
        "reference": "ddinkov10/celetis#232, Task 3 review of 73866ca, fix a557af9"
      },
      "inference": "Inferred: the plan moved the launch across a process boundary (spawn child to hc terminal) and kept only the argv, not the environment that the old spawn applied. Uncertain whether the plan author knew that hc run drops the caller environment; the spec's External facts state it.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "73866ca"
    },
    {
      "id": "236-reentry-herdr-core-environment-20261105",
      "date": "2026-11-05",
      "action": "The native recovery probe started its lab with the normal environment, then set PATH, native fixture homes, and SHELL only in the runner. A second attempt changed only the runner shell.",
      "expected": "Both native interactive attempts use the controlled loopback provider through the retained native proxy.",
      "observed": "Both attempts bypassed the proxy, made zero loopback requests, and reached the real Claude weekly-limit dialog. hc get t2 showed argv[0] /bin/zsh despite the runner SHELL override. No Codex replacement began.",
      "source": {
        "kind": "tool-output",
        "excerpt": "nativeStarts:0; requests:[]; editedAt:null. hc get t2 argv begins [\"/bin/zsh\",\"-lic\"]. Runner: \"the exit request failed. No other agent starts.\"",
        "reference": "#236 re-entry on ae60ba8; docs/superpowers/verification/236-reentry-20261105/native-continuation-invalid-app-target/terminal.json and premise-check.md"
      },
      "inference": "The new-space branch asks the Herdr app to wrap raw argv. That app uses its own inherited shell and core environment, so changing only the runner cannot configure the first terminal. The exact earlier operator reasoning is unknown.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "ae60ba8b15b8d60498eeeb7b13ea4b073265b4ab"
    }
  ],
  "recurrences": 10,
  "reviews": [
    {
      "id": "16ab5145-be94-4fce-b6b5-049bc72834c7",
      "requestDigest": "deea9dfa3b6b3a0af1e76ec4713a82f4489e6f64b40e6f0c580d5bbc09135752",
      "date": "2026-11-05",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #44; claude child opus/high\n\nEdit, then approve, under the reviewer rules: the cache-file probe of #232 and the zero-proxy records of #236 establish two incidents of one omission, and the root cause is labeled as inference with its alternative. The edit widens only the applicability and the check of the rule so that they also cover the second incident, a temporary check that set variables only in the runner; the Fix already stated that case. The rule grants no permission and weakens no check. The structural follow-up stays proposed. No active or historical lesson states the same rule.",
      "related": [
        "keep-launch-variables-when-a-launch-moves-terminals"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "Structural follow-up named in the Fix, which needs separate authorization: one helper that builds the Bun argv of plugin code with the ADR-0024 variables for every launcher, a verify-gate check that rejects a process.execPath argv given to openTab or startHidden without them, and a probe assertion of the expected native proxy start before a Herdr recovery wait."
      }
    },
    {
      "id": "e33fbf23-bbb5-4163-850c-23d077c65eef",
      "requestDigest": "ea816276eb5cb3b7b8d6d24471e466ef598316c4b7e9a441f0363856385d732c",
      "date": "2026-11-06",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #271; claude child opus/high\n\nMerge, under the reviewer rules: the proposal states the rule of the active lesson keep-launch-variables-when-a-launch-moves-terminals in the other direction, the environment of a process that another launcher starts, set explicitly and read in that process. Its evidence (ps eww of the lab app held a shell secret before c0d6806, and not after) also shows that the active clause \"a variable set only in the caller does not reach a process that the launcher starts\" is wrong for macOS open, so two separate active lessons would keep an incompatible claim. The survivor keeps the active name and every incident and review, names the launcher semantics per launcher, and labels the open behavior as an inference with its uncertainty. The rule grants no permission and weakens no check. The structural follow-up stays proposed.",
      "related": [
        "read-the-real-environment-of-a-launched-process",
        "keep-launch-variables-when-a-launch-moves-terminals"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "Structural follow-up, which needs separate authorization: the earlier helper and verify-gate check for the ADR-0024 variables, and a lab check that starts each launcher of scripts/herdr-lab.ts with a sentinel in the calling shell and asserts that the started process lacks it."
      }
    },
    {
      "id": "1d7049d0-70ff-497e-8c45-948c8c139f7f",
      "requestDigest": "0f120d8175fc62611e47b5b16ef77476cc6cf61fe7698d3803ab4a7c50b2edf3",
      "date": "2026-11-06",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #274; claude child opus/high\n\nMerge, under the reviewer rules: the proposal states the rule of the active lesson keep-launch-variables-when-a-launch-moves-terminals for one more launcher case, and its incident recurs the #236 incident of that lesson: the first terminal of a new Herdr space runs through the /bin/zsh -lic of the app, so a lab check reached a real host. The retained ps and PATH output establishes the incident: three app-made tabs ran ~/.local/bin/claude, with no credentials and no account session. The brief carried this lesson (diagnosis not-followed). The survivor keeps the active name and every incident and review, adds the login-shell case to the action and the check (resolve each command to the intended binary, make the Herdr space first, and confirm the host binary of each session tab), and labels the cause as inference with its alternatives. The lane scripts/herdr-lab.ts gives the lab app PATH and no SHELL, which agrees with that inference. The rule finds lab processes only by the environment token of match-process-tokens-only-in-the-environment and ends only lab PIDs; it grants no permission, adds no network or credential act, and weakens no check. It applies only to a check whose plan uses synthetic hosts, so it agrees with Host checks of AGENTS.md. The structural follow-up stays proposed.",
      "related": [
        "check-the-host-binary-of-each-lab-session-tab",
        "keep-launch-variables-when-a-launch-moves-terminals"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "Structural follow-up, which needs separate authorization: scripts/herdr-lab.ts gives the lab app a SHELL or PATH that keeps the fixture hosts first, and a lab check starts one app-made tab and asserts that command -v claude is under the fixture bin. The earlier proposed follow-ups of this lesson stay as they are."
      }
    },
    {
      "id": "1454d399-c6e4-46be-8bc1-c2a528bd3292",
      "requestDigest": "0f771e3230eef93fc4510fce2477b61af5e35cc4db59536752ec870d4b8f0efd",
      "date": "2026-11-08",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #276; claude child opus/high\n\nMerge, under the reviewer rules: the proposal states the rule of the active lesson keep-launch-variables-when-a-launch-moves-terminals, whose action already says to make the Herdr space first so that no session tab goes through space.new, and whose check already says to confirm the host binary of each session tab. The Verify brief of #276 carried that lesson at digest 195e3f54, the digest of the live file, so the incident is a recurrence of a carried rule that was not followed (diagnosis not-followed). The retained ps line (PID 94597 ran /Users/dinq/.local/bin/claude in the lab) establishes it. The survivor keeps the active name and every incident and review, adds the #276 facts apart from the inferred cause and the unknown API call, and makes the space-first step name the time of the step: before the first launch of the check, also for a run that a probe starts. The proposed check of a control without the space-first step is not taken, because that control would start the real host on purpose. The rule grants no permission, adds no network or credential act, weakens no check, and agrees with Host checks of AGENTS.md. The structural follow-up stays proposed.",
      "related": [
        "create-the-herdr-lab-space-before-any-session-tab",
        "keep-launch-variables-when-a-launch-moves-terminals"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "Structural follow-up, which needs separate authorization: scripts/herdr-lab.ts up (or the fixture harness) creates the Herdr space of the fixture repository with a seed tab that runs no shell profile, and a check starts a run right after up and asserts that its session tab runs a host binary under the fixture bin. The earlier proposed follow-ups of this lesson stay as they are."
      }
    },
    {
      "id": "a9f5da08-8c80-43ca-9f15-619b8fc1a062",
      "requestDigest": "eaf0b999b0d86315e900b38b51c88b69283b46b32d0f704b8d85e57236c66d37",
      "date": "2026-11-09",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #269; claude child opus/high\n\nMerge, under the reviewer rules: the proposal states the rule of the active lesson keep-launch-variables-when-a-launch-moves-terminals (each launch path of a lab resolves each host to the fixture binary), and its incident examined that lesson at the digest of the live file, a98ad5f2. The retained tool output establishes the incident: with a seed tab, session tab t2 under /bin/zsh -lic ran /Users/dinq/.local/bin/claude for about 20 s, and no account session is in evidence. The new evidence shows the seed-tab step incomplete, and contradicts for that setup the #141 inference that later hc run tabs get the fixture shell; a separate active lesson would keep that incompatible claim. The survivor keeps the active name and every incident and review, adds the #269 facts apart from the inferred cause and its uncertainty, and adds to the action and the check a control tab that reads command -v of each host before the first launch, and a fixture ZDOTDIR when the user profile reorders PATH. command -v starts no host. The rule grants no permission, adds no network or credential act, weakens no check, and agrees with Host checks of AGENTS.md. The structural follow-up stays proposed.",
      "related": [
        "prove-the-host-binary-of-a-lab-tab-before-the-first-launch",
        "keep-launch-variables-when-a-launch-moves-terminals"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "Structural follow-up, which needs separate authorization: scripts/herdr-lab.ts up creates a fixture ZDOTDIR (or another fixture profile) for the lab app, and run refuses a lab whose control tab resolves a host outside the fixture bin. The earlier proposed follow-ups of this lesson stay as they are."
      }
    },
    {
      "id": "4bafda68-d731-4d8a-b4a4-2d1a3d93ea3d",
      "requestDigest": "8ba4add34c343fef862b4c54ec6b3748b5074c5533402391c453c65c1a478aee",
      "date": "2026-11-13",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #288; claude child opus/high\n\nMerge, under the reviewer rules: the proposal states the rule of the active lesson keep-launch-variables-when-a-launch-moves-terminals (a login shell inside a launcher can reorder PATH from the profile of the user; resolve each command to the intended binary and read the environment in the started process), and its own incident names that lesson with the diagnosis not-followed. The survivor keeps every incident and adds the tool shell of a real host to the rule. The proposal named CLAUDE_CONFIG_DIR for Claude Code, but no incident shows that a Claude Code host keeps its sign-in through it, so the survivor names only CODEX_HOME and records the Claude case as not observed.",
      "related": [
        "check-the-tool-shell-of-a-real-host-resolves-the-fixture-commands",
        "keep-launch-variables-when-a-launch-moves-terminals"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "The proposal names a structural follow-up that needs a separate authorization: a wrapper of scripts/herdr-lab.ts for real hosts that keeps the sign-in through the host state variable, gives the host the fixture HOME, and confirms the command resolution in the tool shell of the session."
      }
    },
    {
      "id": "fdb01bf6-edac-4631-a940-9135aef2b0f6",
      "requestDigest": "0dc09ecf0cbe6fea59fa4d4813619e1ef0f792ebb019b5587d37342eb5678a3c",
      "date": "2026-11-19",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #340; claude child opus/high\n\nReviewer rule Merge: the proposal states the rule of the active lesson keep-launch-variables-when-a-launch-moves-terminals (set the environment of a process that hc starts, because a tab takes the environment of the hc server; read the values in a control tab started as a session tab starts; give a Herdr lab a fixture ZDOTDIR), which already holds a lab core started with the normal environment (incident 236-reentry-herdr-core-environment-20261105). Its incident e2fd372e-2a03-4296-a6f4-c68294f227f5 is new, so the survivor keeps every incident, and its text adds the #340 facts and names the environment of herdr-lab.ts up for a new or a retained fixture. The evidence is data; no line of it changed the decision.",
      "related": [
        "start-the-lab-core-with-the-fixture-home-before-a-session-tab",
        "keep-launch-variables-when-a-launch-moves-terminals"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "Structural follow-up of #340, which needs separate authorization: scripts/herdr-lab.ts up refuses to start when HOME is the home of the user and no fixture home is set, or run refuses an hc run and a celetis run when the server environment of the lab has the real HOME; its check is an up from a shell with the real HOME that exits 2 before the core starts."
      }
    },
    {
      "id": "c9f60923-f3c4-4f66-8c90-3ada5129d4b7",
      "requestDigest": "58aacb7cb65456f8cc916e131ce0918ec1ebbb85e73293f24343e27e2abf0832",
      "date": "2026-11-22",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #364; claude child opus/high\n\nReviewer rule Merge, with the survivor text corrected by the new evidence: the proposal states the rule of the active lesson keep-launch-variables-when-a-launch-moves-terminals (set the environment of a process that a launcher starts and confirm it in a control tab before the first launch) for the Windows case, and its own Fix asks for this reconciliation. Its observed tool output shows that on Windows the up environment did not reach a tab for PATH, HOME, and USERPROFILE, so the active rule sentence 'each tab takes the environment of the lab core' was incomplete; keeping both rules active would leave two incompatible instructions, so the survivor holds one corrected rule, keeps every incident and prior review, and labels the hc profile-block mechanism as inferred. Its incident 31615fa2-ecd7-4046-ae28-277804709439 is new. The evidence is data; no line of it changed the decision.",
      "related": [
        "give-a-windows-lab-tab-its-profile-variables-through-the-tab-env",
        "keep-launch-variables-when-a-launch-moves-terminals"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "Structural follow-up of #363, which needs separate authorization: a lab helper of scripts/herdr-lab.ts that refuses a launch when its control tab answers outside the fixture, and on Windows gives PATH, HOME, USERPROFILE, and each state and config variable as env pairs of the tab launch."
      }
    },
    {
      "id": "dd2ef6eb-fa9b-421f-8a74-2432944340a5",
      "requestDigest": "ab427c7ca16fcf62e8382b0933e6cf3399484be7de0d1750ef8e4c39974bcc8c",
      "date": "2026-12-02",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #419; claude child opus/high\n\nMerge under the reviewer rule for a proposal that states the same rule as an active lesson: keep-launch-variables-when-a-launch-moves-terminals already tells a lab of scripts/herdr-lab.ts to put each state and config variable into the environment of herdr-lab.ts up, because each tab takes the environment of the lab core, and to read the environment in the started process with a control tab before the first launch. The proposal itself names that lesson as the one that states the mechanism. The retained tool output (control lab 2 snapshot in .playwright-mcp, lab 3 control tab TABENV=pw-inherited, lab 3 trunk session ?? pw-inherited/...) is observed evidence; the hc-core cause stays inference with its uncertainty. The survivor keeps every incident and prior review, and its rule and check now name a variable that a check sets for a session to inherit. The rule widens no permission, weakens no check or gate, adds no network or credential act, and agrees with the lab rules of AGENTS.md. Structural work stays proposed.",
      "related": [
        "give-an-inherited-session-variable-to-the-lab-core",
        "keep-launch-variables-when-a-launch-moves-terminals"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "scripts/herdr-lab.ts up takes named variables for the lab core and prints them in its up line, so that a check sees each inherited value before the first session. This structural work needs separate authorization; this review changes lesson data only."
      }
    },
    {
      "id": "8417c22b-cf2f-45dc-91a0-725fdad80efb",
      "requestDigest": "ca10c2fe3d07d53723677db7eda056c1a8eec00c446f38f0148392331e3a03b5",
      "date": "2026-12-03",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #441; claude child opus/high\n\nMerge (reviewer rules): the proposal states the rule of the active lesson keep-launch-variables-when-a-launch-moves-terminals, which its incident names as the examined lesson: on Windows give PATH, HOME, and USERPROFILE to each tab launch as env pairs, and stop before the first launch unless a control tab shows each host under the fixture. Its incident is observed tool output (the daemon session tab of #435 ran the real claude, PID 26136, with the real HOME), and no live or historical lesson holds it. The survivor keeps every incident and review, adds the incident with its unresolved alternative cause, and adds the one new act of the proposal: a brief of a lab check carries the text of the rule, not a pointer by description. The rule widens no permission, weakens no check or gate, adds no network or credential act, and agrees with AGENTS.md \"Host checks\" and scripts/README.md \"The use of the lab\".",
      "related": [
        "give-each-windows-lab-tab-the-fixture-home-and-path",
        "keep-launch-variables-when-a-launch-moves-terminals"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "On Windows, scripts/herdr-lab.ts refuses a first run that starts the daemon until a control tab has printed command -v claude under the fixture; this needs a separately authorized change (owner: the maintainer of scripts/herdr-lab.ts)."
      }
    },
    {
      "id": "6ced2fd1-0ccd-4d96-9d2c-f95c1c104f2c",
      "requestDigest": "443d0bac11c700b03adb22b3891dc88f62b34ceeec0df2b025edb1bac16c2bf1",
      "date": "2026-12-07",
      "decision": "supersede",
      "source": "agent review: retirement of lab lessons in the lane of #458; claude child sonnet/medium\n\nThe approved spec of #458 (The lessons) narrows keep-launch-variables-when-a-launch-moves-terminals to the rule for product code that starts a process through another launcher: set the environment of the started process explicitly, keep the ADR-0024 Bun variables, and read the environment in the started process. The lab parts moved into the guards of the lab.\n\nThe approved spec of #458 (The lessons) narrows keep-launch-variables-when-a-launch-moves-terminals to the rule for product code that starts a process through another launcher: set the environment of the started process explicitly, keep the ADR-0024 Bun variables, and read the environment in the started process. The lab parts moved into the guards of the lab.",
      "related": [
        "keep-launch-variables-when-a-launch-moves-terminals",
        "set-the-environment-of-a-process-that-another-launcher-starts"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The lab guards hold the lab parts of the rule. The structural follow-ups that the incidents propose are not needed for the narrowed rule."
      }
    }
  ],
  "replacement": "set-the-environment-of-a-process-that-another-launcher-starts",
  "reason": "Narrowed to the rule for product code that starts a process through another launcher. The lab parts of the rule (the lab environment, the seed tab, the control tab, the Windows env pairs, the real-host HOME, and the brief that carries the text) moved into the guards of the hermetic lab of `scripts/herdr-lab.ts`: `labEnvironment` and the control proof in `scripts/lab/environment.ts` and `scripts/lab/control.ts`, `seed` and `clean` and the watcher in `scripts/herdr-lab.ts` and `scripts/lab/watch.ts`, and `AGENTS.md`, \"Host checks\". The replacement keeps every incident and review. This retirement rests on the Windows evidence of the build of #458 (ADR-0181 of this repository). macOS is checked in the Mac session of the Verify phase of #458 (V12), and Linux is not checked."
}
---
# Set the environment of a process that another launcher starts, and read it in that process

## What happened

In #232 the session barrier moved from a `spawn` child of the runner, with `env: childEnv(...)`, into the argv of `hc run`. The plan and the implementation kept the argv and dropped the environment. `hc run` gives an explicit command the environment of the hc server. The barrier ran without `BUN_RUNTIME_TRANSPILER_CACHE_PATH=0` and `DO_NOT_TRACK=1`, and a probe found 10 Bun cache files under a fresh HOME (0 with the variables). The task review caught it; a557af9 added an `env` prefix.

During #236 re-entry on 2026-11-05, two temporary native recovery probes repeated the environment omission. Each had zero proxy starts and loopback requests. The second actual terminal still began with /bin/zsh. These runs have no continuation PASS. A retained premise check identified the new-space app boundary before the next attempt.

In #271 the effect was the opposite. Task 1 ran `open -n -g --env <lab keys> -a Herdr.app` with the full lab environment as the environment of `open`. The final review exported `CELETIS_SECRET_TOKEN=s3cr3tvalue`, ran `up`, and read `ps eww -p <appPid>`: the app held that secret, `CLAUDE_CODE_MESSAGING_TOKEN`, and every other value of the calling shell. The argv of `open` held no secret. The spec probe had checked only the keys that `labEnv` removes. After c0d6806, which spawns `open` with only the `appEnv` keys, the same probe gave `secret-in-env: 0`.

In Task 1 of #141 on 2026-11-06, a reused lab fixture of #248 started the real Claude Code binary three times. The first session tab of each new Herdr space ran `~/.local/bin/claude` in place of the synthetic host of the fixture. The tab ran under `/bin/zsh -lic`, and a `space.new` terminal printed a `PATH` with `~/.local/bin` before the fixture `bin`. Each process had the fixture config folder with no credentials, stopped at the onboarding screen, wrote only fixture files, and fetched the public changelog. No account session ran. The probe reported only a session timeout. The task brief carried this lesson; the worker compared the Git remotes of the fixture, not the host binary of an app-made tab.

In the Verify phase of #276 on 2026-11-08, the first V5 probe ran `celetis --agent claude run 1` in lab celetis-lab-8a7546 with no Herdr space of the fixture repository. The first session tab went through `space.new` and a login shell that put `~/.local/bin` before the fixture `bin`, and it ran the real `/Users/dinq/.local/bin/claude` (PID 94597, with the fixture `CLAUDE_CONFIG_DIR` and the prompt `/celetis:chore #1`) for a few seconds, until the probe guard sent SIGKILL. The Verify brief carried this lesson with its space-first rule. The repeat made the space `repo` first with a seed tab, and its guard saw no real host in 21 samples.

In the Verify phase of #269 on 2026-11-09, a renewal of a lab scenario (attempt 2, lab celetis-lab-70f939) made the Herdr space with a seed tab, started the lane daemon with a fixture `PATH` and a fixture `CLAUDE_CONFIG_DIR`, and pressed Run on fixture issue #7 in the board. The session tab `t2`, with argv `/bin/zsh -lic ...`, ran the real `/Users/dinq/.local/bin/claude` for about 20 seconds, until the verifier ended it with `hc kill t2`. The fake host log holds only `plugin list --json` calls. Afterwards the fixture config folder holds no account, no completed onboarding, and no transcript. The Verify brief carried this lesson at the digest of the live file. Attempt 3 gave the lab a fixture `ZDOTDIR` whose profile files put the fixture `bin` first. A control tab, started in the same way as a session tab, then answered the fixture `claude` before the press, and the session tab ran the fixture host.

In Verify V4 of #288 on 2026-11-13, the wrapper of a real Codex session set `HOME` to the real home of the maintainer so that Codex kept its sign-in, as the Claude wrapper of #252 V7 did. The tool shell of Codex loaded the profile of the user: `command -v celetis` printed `/Users/dinq/.local/bin/celetis`, and `coordinator status` refused with "the daemon runs the engine at fe9856707ec6 and this engine is at d1f587dff30b". The control tab of the check had confirmed only the fixture shell. The Verify brief carried this lesson. For the next run, the wrapper set `CODEX_HOME=/Users/dinq/.codex` and gave the host the fixture `HOME`.

In Verify V4 of #340 on 2026-11-19, the check built a new lab fixture and ran `herdr-lab.ts up` from the session environment, with the real `HOME` and `PATH`. The fixture `HOME`, the state and config variables, `ZDOTDIR`, and the fixture `bin` went only into the environment of `herdr-lab.ts run`. A control with `run <id> sh -c` printed the fixture paths. Then `celetis run 1` opened a session tab that ran the real `/Users/dinq/.local/bin/claude` with `HOME=/Users/dinq` for about two minutes, until the session ended it by PID. Afterwards `/Users/dinq/.claude.json` held no entry for the fixture path. The brief excerpt of the incident names only `check-retained-verification-fixtures-against-current-boundaries`, whose rule applies to a retained fixture. A second lab, started with the fixture `HOME`, `ZDOTDIR`, and `PATH` in the environment of `up`, and checked by a control tab started as `$SHELL -lic` through `hc run`, ran only the synthetic host.

In the Task 1 lab cases of #363 on Windows on 2026-11-21, the probe put the fixture `PATH`, `HOME`, and `USERPROFILE` into the environment of `herdr-lab.ts up`, as this rule said. A control tab then showed `Path` equal to the registry PATH of the user (with `C:\Users\ddink\.local\bin`, which holds the real `claude.exe`), and `HOME` and `USERPROFILE` equal to the real profile, while `CELETIS_HOME`, `CLAUDE_CONFIG_DIR`, `CODEX_HOME`, and `HC_SESSION` of the up environment did pass. The probe counted the failed control check and went on to start runs. The run stopped at `claude plugin list --json`; no real session started, and `hc ls` of the lab showed only seed terminals. The Task 1 brief carried this lesson. The incident reports the fix that worked: the probe gave `PATH`, `HOME`, `USERPROFILE`, `CELETIS_HOME`, `CLAUDE_CONFIG_DIR`, and `CODEX_HOME` as env pairs of `openTab` (applied by `tabWrapper`), and threw before any run when a control value was outside the fixture.
In the Verify phase of #419 on Windows on 2026-12-02, the plan set `PLAYWRIGHT_MCP_OUTPUT_DIR=<fixture main>/pw-inherited` only in the environment of the lab command that ran `daemon start`, as the inherited-value case of V1. In lab celetis-lab-989703, the trunk control session wrote its snapshot to `.playwright-mcp\page-2026-12-02T17-13-20-692Z.yml`, not to `pw-inherited`: the value never reached the session, so V1 did not test the case. In lab celetis-lab-1c9d46, started with the value in the environment of `herdr-lab.ts up`, a control tab printed `TABENV=pw-inherited`, and the trunk session wrote `?? pw-inherited/page-2026-12-02T17-18-08-806Z.yml`. The incident names this lesson as the examined lesson.

In the Verify phase of #435 on Windows on 2026-12-03 (Windows 11, Git Bash, hc 0.1.22, herdr-app 0.1.19), a child started a lab with the fixture `bin` first on the `PATH` of `up` and ran `run 2` through the fixture daemon, with no control tab that read `command -v` before the first launch. The daemon session tab ran the real `claude` (PID 26136) with the real `HOME`. The child killed it before a turn was saved. Four scenarios stayed BLOCKED. The brief told the child to read each lesson whose description names a lab; it did not carry the rule text. The incident names this lesson as the examined lesson.

## Root cause

Inference: each change took the environment of the started process to be the environment of the caller, or the argv alone. A launcher has its own environment semantics. `hc run` gives an explicit command the environment of the hc server, so a variable set only in the caller does not arrive. The Herdr app wraps raw argv with its own inherited shell and core environment. macOS `open` passes its own environment to the app that it starts, in addition to the `--env` values (inferred from #271; uncertain for other macOS versions). Alternatives: in #232 the plan author assumed that the login shell sets the variables; in #271 the spec probe could not see the leak, because the keys that it looked for were absent from the environment of `open` too.

In #141, inferred from the tool output: `openTab` makes the first tab of a missing space with `herdr-app do space.new --argv`, and the lab app runs that argv through `/bin/zsh -lic`. The login profile of the user then puts `~/.local/bin` before the fixture `bin`, so a login shell inside a launcher changed the environment that the launcher had set, and the command name `claude` resolved to the real host. Later tabs come from `hc run` with the fixture shell, so they got the fake host. Uncertain: whether the #248 runs started the real host too, and whether `scripts/herdr-lab.ts` should give the lab app a fixture `SHELL` or `PATH`.

In #276, inferred: the probe author reused the run path of the daemon without the space-first step that this rule names, although the brief carried it. The guard detected the real host only after it started, so the guard held as detection but not as prevention. Not known: whether the real binary made an API call in those seconds; no transcript was found under the fixture config folder, and a later re-prepare can have overwritten one.

In #269, inferred: the seed tab removes only the `space.new` path. A later session tab of the daemon also started through `/bin/zsh -lic`, so the profile of the user reordered `PATH` again. For that lab setup, this contradicts the #141 inference that later `hc run` tabs get the fixture shell. The check confirmed the host binary only after the launch. Uncertain: which lab setups give later tabs the fixture shell (#141) and which give the login shell of the app (#269).

In #288, inferred: a real host starts a shell of its own for its tool commands, and that shell reads the profile of the user from the `HOME` that the host gets. The control tab confirmed the command resolution of the lab shell, not of that tool shell. After the correction, the 375 session gave the lane answers; the correction is inferred from the outputs, because no `command -v` was printed in that session. Not observed: whether a Claude Code host with the fixture `HOME` keeps its sign-in through `CLAUDE_CONFIG_DIR`.

In #340, observed: `labEnv` of `scripts/herdr-lab.ts` builds the environment of the lab core from the environment of `up`, and `tabArgv` of `engine/lib/terminal/terminal.ts` starts a tab from the environment of the hc server, plus the attempt variables. Inferred: a process of `run <id>` takes the environment of its caller, so its output shows nothing about a tab. Inferred: the check took this rule to apply only to a retained fixture; whether the plan of #340 also carried this lesson is not known. Uncertain: whether the stopped session wrote other files of the real Claude configuration; the project transcript folder and `.claude.json` show no entry.

In #363, inferred and not confirmed: hc on Windows builds the environment of a tab from the user profile block (as `CreateEnvironmentBlock` does) and overlays only the other variables of the core, so the profile variables of the up environment do not reach a tab. Alternative: the tab shell reads the profile again. This narrows the #340 statement that each tab takes the environment of the lab core: on Windows it does not hold for `PATH`, `HOME`, and `USERPROFILE`. A second cause is in the probe: the control check was a counted check, not a stop, although this rule said to launch only when each control answer is under the fixture `bin`.
In #419, inferred: a step session runs in a tab that `hc run` starts with the environment of the hc core, and the daemon writes only its env file into the tab, so a value in the daemon process alone stays outside the session. The plan applied the lab-core rule to the fixture paths, not to a value that the check itself sets for a session to inherit. Uncertain: whether the plan session read this lesson, and whether a step session reads a daemon-only variable through another path.

In #435, inferred and not confirmed: this rule covers the case, and the check did not apply it; the transcript does not show whether the child read it. Alternative: the daemon session launch gives the tab no env pairs, so no fixture value of `up` can reach it on Windows.

## Fix

Proposed prevention, not enforced: when a launch moves from a spawn with an `env` option to another launcher, list each variable that the old `env` set and carry it in the new form (`env K=V` in the argv, or the launcher's own option). When code limits the environment of the started process, give the launcher itself only the values that the started process may get, as c0d6806 does for `open`. A structural follow-up needs separate authorization: one helper that builds the Bun argv of plugin code with the ADR-0024 variables, used by every launcher, and a verify-gate check that rejects a `process.execPath` argv given to `openTab` or `startHidden` without it.

For temporary Herdr verification, configure the lab core and app at startup, then confirm the actual terminal argv and native proxy/provider records before accepting any behavioral evidence. Proposed structural follow-up: make the temporary probe assert its expected native proxy start before waiting for recovery, and fail on a provider mismatch. This follow-up needs separate authorization for any reusable repository helper; no permanent check was added.

For a lab check with synthetic hosts, proposed in #141 and not enforced: make the Herdr space first with a `/bin/sleep` tab, so that no session tab goes through `space.new`, and fail the probe at once when a lab process runs a real `claude` or `codex` binary. Find lab processes only by the lab token in the environment part of `ps eww`, never by the binary name, and end only lab tabs and recorded fake-host PIDs. A structural follow-up needs separate authorization: `scripts/herdr-lab.ts` could give the lab app a `SHELL` or `PATH` that keeps the fixture hosts first, with a check that starts one app-made tab and asserts that `command -v claude` is under the fixture `bin`.

The #276 recurrence shows that the text rule and the guard do not prevent the first launch. A structural follow-up, proposed in #276, needs separate authorization: `scripts/herdr-lab.ts up` (or the fixture harness) creates the Herdr space of the fixture repository with a seed tab that runs no shell profile, so that no probe can reach `space.new` for a session tab, and a check starts a run right after `up` and confirms that its tab runs a host binary under the fixture `bin`. No enforcement is proven.

The #269 recurrence shows that the seed tab alone does not prevent the launch of the real host. Proposed prevention, not enforced: before the first launch of a host in a lab, start a control tab in the same way as a session tab, read `command -v` of each host, and launch only when each answer is under the fixture `bin`. When the profile of the user reorders `PATH`, give the lab a fixture `ZDOTDIR` (or another fixture profile) that keeps the fixture `bin` first. A structural follow-up, proposed in #269, needs separate authorization: `scripts/herdr-lab.ts up` creates a fixture `ZDOTDIR` for the lab app, and `run` refuses a lab whose control tab resolves a host outside the fixture `bin`. No enforcement is proven.

The #288 recurrence shows that the control tab does not cover the tool shell of a real host. Proposed prevention, not enforced: in a real-host wrapper, keep the existing sign-in of the host through its own state variable (for Codex, `CODEX_HOME`), give the host the fixture `HOME`, and read `command -v` of each fixture command in the first tool call of the real session before a scenario counts. A structural follow-up, proposed in #288, needs separate authorization: a wrapper of `scripts/herdr-lab.ts` for real hosts that sets these variables.

The #340 recurrence shows that a process of `herdr-lab.ts run` is no control tab, and that a new fixture needs this rule as a retained fixture does. Proposed prevention, not enforced: start the lab core with the fixture `HOME`, the state and config variables, `ZDOTDIR`, and the fixture `PATH` in the environment of `herdr-lab.ts up`, and read the control values in a tab started through `hc run`. A structural follow-up, proposed in #340, needs separate authorization: `scripts/herdr-lab.ts up` refuses to start when `HOME` is the home of the user and no fixture home is set, or `run` refuses an `hc run` and a `celetis run` when the server environment of the lab has the real `HOME`. Its check: an `up` from a shell with the real `HOME` exits 2 before the core starts. No enforcement is proven.

The #363 recurrence shows that on Windows the environment of `up` does not carry the profile variables to a tab, and that a counted control check does not stop a launch. Proposed prevention, proven once in #363 and not enforced: on Windows, give `PATH`, `HOME`, `USERPROFILE`, and each state and config variable as env pairs of the tab launch (the `env` of `openTab`, applied by `tabWrapper`), and make a failed control answer throw before the first launch. A structural follow-up, proposed in #363, needs separate authorization: a lab helper that refuses a launch when its control tab answers outside the fixture. No enforcement is proven.

The #419 recurrence shows that the lab-core rule also covers a variable that the check sets so that a session inherits it, for example a value that the change must replace. Proposed prevention, not enforced: set that value in the environment of `herdr-lab.ts up` and in the daemon command, and read it in a control tab before the first session. A structural follow-up, proposed in #419, needs separate authorization: `scripts/herdr-lab.ts up` takes named variables for the lab core and prints them in its `up` line. No enforcement is proven.

The #435 recurrence shows that a brief pointer by description does not make a child apply this rule. Proposed prevention, not enforced: a brief of a lab check carries the text of this rule, not a pointer by description. A structural follow-up, proposed in #435, needs separate authorization (owner: the maintainer of `scripts/herdr-lab.ts`): on Windows, `herdr-lab.ts` refuses a first run that starts the daemon until a control tab has printed `command -v claude` under the fixture. No enforcement is proven.

The rule stays text, because each launcher has its own environment semantics.

## Detection signature

Bun cache files (`Library/Caches/bun/@t@/*.pile`) under the HOME of a server-like environment after a plugin launch; a launch argv that starts with `process.execPath` outside `spawn`/`run` with `childEnv`; a value of the calling shell, for example a token, in `ps eww` of a process that a launcher started; a session tab of a synthetic-host lab whose process runs a host binary outside the fixture `bin`, for example `~/.local/bin/claude`, also after a seed tab and with argv `/bin/zsh -lic ...`, or a lab session that ends only with a timeout; in a real-host session, a `command -v` of a fixture command outside the fixture `bin`, or a refusal such as "the daemon runs the engine at <revision> and this engine is at <revision>"; a session tab with the `HOME` of the user while a control by `herdr-lab.ts run` printed the fixture paths; on Windows, a control tab whose `Path`, `HOME`, or `USERPROFILE` is the value of the user profile while the other variables of the up environment have the fixture values; a control session that writes its output to the default place while the check set an inherited value only in the daemon command.

## Rule

Applies when a change or a temporary check starts plugin code, an agent, or an app through another process launcher (an hc terminal, a Herdr tab or app, `open`, launchd, a login shell, a scheduler). Action: set the environment of the started process explicitly, and do not assume what the launcher passes on. Carry every variable that the old launch or the caller set and that the process needs, in the argv or in the launcher's own configuration, and keep the ADR-0024 Bun variables: some launchers (hc, the Herdr app) do not pass on a variable set only in the caller. When code limits that environment, also give the launcher itself only the allowed values: some launchers (`open`) pass their own environment on to the started process. A login shell inside a launcher (for example the first tab of a new Herdr space) can change that environment again from the profile of the user, for example the order of `PATH`: make each launch path resolve each command to the intended binary, and for a Herdr lab create the space of the target repository with a seed tab before the first launch of the check, also before a run or a session that a probe starts through the daemon or `celetis run`, so that no session tab goes through `space.new`. A seed tab does not stop a later tab from running a login shell: before the first launch, start a control tab in the same way as a session tab, read `command -v` of each host, and launch only when each answer is under the fixture `bin`: a control answer outside the fixture stops the check before the first launch, not only a count of a failed check. When the profile of the user reorders `PATH`, give the lab a fixture `ZDOTDIR` or another fixture profile. For a lab of `scripts/herdr-lab.ts`, with a new or a retained fixture, put the fixture `HOME`, each state and config variable, each variable that the check expects a session to inherit (also a value that the check sets only to show that the change replaces it), `ZDOTDIR`, and the fixture `PATH` into the environment of `herdr-lab.ts up`, not only into the daemon command, because each tab takes the environment of the lab core; on Windows a tab takes `PATH`, `HOME`, and `USERPROFILE` from the user profile, not from the environment of `up`, so also give them, and each state and config variable, as env pairs of the tab launch (the `env` of `openTab`). A process of `herdr-lab.ts run` shows only the environment of its caller, so it is no control tab. A real host runs its tool commands in a shell of its own, which reads the profile of the user from the `HOME` that the host gets: keep the existing sign-in of the host through its own state variable where one exists (for Codex, `CODEX_HOME`), give the host the fixture `HOME`, and make the first tool call of the real session print `command -v` of each fixture command. A brief that tells a child to start a session, a run, or a daemon in a lab carries the text of this rule, not a pointer by description. Check: read the environment in the started process, not in the caller. Run the new launch under an `env -i` server-like environment and confirm the variables in the child and no Bun cache file. When the environment is limited, export a sentinel value in the calling shell, start the process, and confirm in `ps eww` of the started process that the sentinel is absent. For a temporary check, read the actual terminal argv and the expected provider or proxy records before accepting its evidence. For a check with synthetic hosts, keep the control-tab answers from before the first launch as evidence, confirm for each session tab that its process runs a host binary under the fixture `bin`, and fail the check at once when a lab process, found only by the lab token in its environment, runs a host binary outside the fixture. For a check with a real host, a scenario counts only after the real session's own output shows each fixture command under the fixture `bin`. On Windows, the control tab of a lab prints `PATH`, `HOME`, and `USERPROFILE` under the fixture before the first launch. The control tab of a lab also prints each variable that the check expects a session to inherit, and a control session on the base shows its effect.

## Related lessons

[[probe-real-tool-semantics-behind-fakes]] [[check-retained-verification-fixtures-against-current-boundaries]] [[match-process-tokens-only-in-the-environment]] [[derive-plan-oracle-values-from-real-producers]]
