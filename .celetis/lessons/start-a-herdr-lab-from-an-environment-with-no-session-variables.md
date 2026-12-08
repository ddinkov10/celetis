---
{
  "schema": 1,
  "name": "start-a-herdr-lab-from-an-environment-with-no-session-variables",
  "description": "herdr-lab.ts up from an agent shell passed CELETIS_ATTEMPT, CELETIS_SESSION_AGENT, and CELETIS_TRACKER of the calling session into every lab tab",
  "tags": [
    "test",
    "config",
    "process"
  ],
  "date": "2026-11-29",
  "status": "superseded",
  "source": "The implement session of #317 on Claude Code, Verify V2 child, 2026-11-29",
  "incidents": [
    {
      "id": "06a0cc47-b2c2-4468-bf19-8602b84a1c75",
      "date": "2026-11-29",
      "action": "The V2 child ran herdr-lab.ts up from the agent shell with its CELETIS_* variables (lab celetis-lab-8e64bb).",
      "expected": "Lab tabs with no variable of the calling session.",
      "observed": "The control tab showed CELETIS_ATTEMPT=848d8ecb-6721-48b3-ae34-3b0833142872, CELETIS_SESSION_AGENT=claude, CELETIS_TRACKER=github. The child took the lab down before any case and ran up again from a clean shell.",
      "source": {
        "kind": "tool-output",
        "excerpt": "control tab: CELETIS_ATTEMPT=848d8ecb-6721-48b3-ae34-3b0833142872 CELETIS_SESSION_AGENT=claude CELETIS_TRACKER=github"
      },
      "inference": "labEnv of scripts/herdr-lab.ts appears to strip only HC_* and CLAUDE_CODE_CHILD_SESSION (inferred from the source, lines 51-70, not checked by a run). The lesson keep-launch-variables-when-a-launch-moves-terminals names what to put into the up environment, not what to remove.",
      "diagnosis": [
        "wrong-or-incomplete-rule"
      ],
      "revision": "09ab900",
      "lesson": {
        "name": "keep-launch-variables-when-a-launch-moves-terminals",
        "revision": "09ab900",
        "digest": "c7722ffe3e14863aed9c0f5460e67ed15ecee03eca76443cc141573b9ca736b4"
      }
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "5ceb818c-6774-49dd-818e-d7e6fec45c79",
      "requestDigest": "7cbeecb385cb43d15b1dfffcb8b8cf9c0de586650f85e43c2f94b2554e2a7a66",
      "date": "2026-11-29",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #317; claude child opus/high\n\nEdit, then approve, under the reviewer rules. The proposal has observed tool-output evidence (a control tab that printed CELETIS_ATTEMPT, CELETIS_SESSION_AGENT, and CELETIS_TRACKER of the calling session), and its rule states applicability, action, and check. It widens no permission, weakens no check, and adds no network or credential act. No live or historical lesson holds its incident, and keep-launch-variables-when-a-launch-moves-terminals states what to give a launch, not what to remove from the environment of up, so this is no merge. The edit keeps the rule compatible with two active lessons: give-a-probe-a-private-home-before-a-case-unsets-a-home-variable records in #309 a wrapper that unset every CELETIS_* variable and so dropped a deliberate CELETIS_HOME, and keep-launch-variables-when-a-launch-moves-terminals and AGENTS.md, \"Host checks\", keep the existing sign-in of a real host. So the action now sets each needed value after the removal, and the check confirms those values in the control tab. The edit also records as observed the labEnv source that this review read at 09ab900 (the incident had it as not checked), and replaces the tag platform-quirk with process, because the cause is the lab script and the check procedure, not a platform.",
      "related": [
        "start-a-herdr-lab-from-an-environment-with-no-session-variables"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "labEnv of scripts/herdr-lab.ts removes each CELETIS_*, CLAUDE*, CODEX_*, and OPENCODE_* variable of the caller, and a check confirms it in a control tab. This structural work needs separate authorization; this review changes lesson data only."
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
  "reason": "Replaced by the allowlist environment of the lab: `labEnvironment` in `scripts/lab/environment.ts` copies only the variables of its allowlist from the caller, so no CELETIS_*, CLAUDE*, CODEX_*, OPENCODE_*, or HC_* variable of the calling session reaches a lab process, and `parseUp` refuses an `--env` pair of a fixed key. The control proof of `up` (`judgeControl` in `scripts/lab/control.ts`) reads `HOME` and the resolution of each host name before the first launch. This retirement rests on the Windows evidence of the build of #458 (ADR-0181 of this repository). macOS is checked in the Mac session of the Verify phase of #458 (V12), and Linux is not checked."
}
---
# Start a Herdr lab from an environment with no session variables

## What happened

A Verify child of #317 ran `herdr-lab.ts up` from the agent shell. The control tab of the lab showed `CELETIS_ATTEMPT`, `CELETIS_SESSION_AGENT`, and `CELETIS_TRACKER` of the calling session. The child took that lab down before any case and ran `up` again from a clean shell.

## Root cause

Observed in the source at 09ab900 (read in the curation review of the landing of #317): `labEnv` of `scripts/herdr-lab.ts` removes only `HC_TERMINAL_ID`, `HC_TERMINAL_SOCKET`, `HC_SCOPE`, `HC_SOCKET`, `HC_SESSION`, `HERDR_APP_HOME`, and `CLAUDE_CODE_CHILD_SESSION` from the environment of `up`. Inferred: each other variable of the caller reaches each tab through the lab core, as the control tab showed for three `CELETIS_*` variables. The lesson keep-launch-variables-when-a-launch-moves-terminals says what to give the lab, not what to remove.

## Fix

Proposed structural follow-up (needs its own authorization): `labEnv` removes each `CELETIS_*`, `CLAUDE*`, `CODEX_*`, and `OPENCODE_*` variable of the caller, and a check confirms it in a control tab. Until then, the rule is text.

## Rule

Applies when a check runs `scripts/herdr-lab.ts up` from an agent session. Action: run `up` under an environment that holds no `CELETIS_*`, `CLAUDE*`, `HC_*`, `CODEX_*`, or `OPENCODE_*` variable of the calling session (for example `env -u` for each, or a clean start script). After that removal, set each value that the check needs: the fixture values (for example `CELETIS_HOME`, `CLAUDE_CONFIG_DIR`, and `CODEX_HOME` of the fixture), and for a check of a real host the state variable that keeps the existing sign-in of that host. Check: before the first case, a control tab prints its environment; no variable of the calling session is in it, and each value that the check set is there with its fixture value.

## Related lessons

[[keep-launch-variables-when-a-launch-moves-terminals]]
[[give-a-probe-a-private-home-before-a-case-unsets-a-home-variable]]
