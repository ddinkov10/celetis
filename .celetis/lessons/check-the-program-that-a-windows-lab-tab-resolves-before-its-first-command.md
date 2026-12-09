---
{
  "schema": 1,
  "name": "check-the-program-that-a-windows-lab-tab-resolves-before-its-first-command",
  "description": "A Windows lab tab kept the user profile PATH, a Git Bash command -v check printed nothing in PowerShell, and the real celetis ran once in a fixture folder",
  "tags": [
    "test",
    "platform-quirk",
    "e2e"
  ],
  "date": "2026-12-09",
  "status": "active",
  "source": "The verify session of #465 on Claude Code, Verify run 2 lab runner (child incident), 2026-12-09",
  "incidents": [
    {
      "id": "34a24d1c-ac06-4f2d-8716-b53608d5ed42",
      "date": "2026-12-09",
      "action": "The Verify lab runner of #465 typed celetis --tty-probe into a seeded Windows lab tab after a command -v celetis gh check that printed nothing in the PowerShell tab.",
      "expected": "The tab resolves the lab shim of the --bin folder, and the check proves it before the first command.",
      "observed": "The real celetis ran: \"celetis: the engine has no command --tty-probe\". After a tab environment script, Get-Command named the lab fakes; down exited 0 with no lab text in the real hc and herdr-app.",
      "source": {
        "kind": "tool-output",
        "excerpt": "PS ...\\v465r2\\2\\src> command -v celetis gh\nPS ...\\v465r2\\2\\src> celetis --tty-probe\nceletis: the engine has no command --tty-probe\nceletis: celetis help lists the commands",
        "reference": "https://github.com/ddinkov10/celetis/issues/465"
      },
      "inference": "Inferred: a Windows lab tab keeps the user profile PATH (ADR-0184), and the Git Bash check of the brief does not run in PowerShell. Alternative: the runner did not read the Windows tab limit first.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "5d2675e0cf6f254178abf6dde574c062fbfd7e96"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "63bc2ed2-ce16-450e-9994-9bd2babc7fdd",
      "requestDigest": "cc6ea7baeff51358edf53865e73dd2a1bc127f70d32cd3b7d2ce2b6f2b92ebe6",
      "date": "2026-12-09",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #465; claude child opus/high\n\nApprove under the reviewer rules. The proposal has observed tool-output evidence: in a seeded Windows lab tab, the Git Bash check `command -v celetis gh` printed nothing in PowerShell, and the next command ran the real celetis (`celetis: the engine has no command --tty-probe`). The rule states applicability (a command typed into a lab tab on Windows), action (set the lab PATH and HOME in the tab and read the resolved path of each fake with the command of the tab shell; an empty or non-lab path is a failed check), and check (the evidence holds each resolved path inside a --bin folder before the first command). It widens no permission, weakens no check or gate, adds no network or credential act, and agrees with AGENTS.md \"Host checks\", scripts/README.md \"The platforms\", and ADR-0184 \"The limit on a Windows tab\". No live or historical lesson holds its incident. The active lesson check-retained-verification-fixtures-against-current-boundaries asks for a `command -v` read of each fake for a reused fixture start; it does not cover the shell of a Windows tab, so this is not the same rule, and the two are compatible. Reviewer note, a code read and not a run: in the lane at 5d2675e, `scripts/lab/tab.ts` opens a seed tab with `argv: null`, and `startTab` of `engine/lib/terminal/terminal.ts` calls `tabArgv` (which carries the PATH, HOME, and USERPROFILE of the caller on Windows) only for a non-null argv. This agrees with the inferred cause that a Windows seed tab keeps the profile PATH; the body keeps that cause labeled as inference.",
      "related": [
        "check-the-program-that-a-windows-lab-tab-resolves-before-its-first-command"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "A structural guard of scripts/herdr-lab.ts: on Windows, `seed` refuses to return a tab whose shell resolves a real host program before the fakes of the --bin folders, with a check that a seed with the real celetis first on the profile PATH exits nonzero. This structural work needs separate authorization; this review changes lesson data only."
      }
    }
  ]
}
---
# Check the program that a Windows lab tab resolves before its first command

## What happened

In the Verify run 2 of #465 on Windows, the lab runner seeded a tab with `herdr-lab.ts seed` and checked the fakes with `command -v celetis gh`. The tab ran PowerShell, so that line printed nothing, and the runner went on. The next line, `celetis --tty-probe`, ran the maintainer's real `celetis` (`celetis: the engine has no command --tty-probe`). The runner then set the tab environment with a script (`tabenv.ps1`) and checked `(Get-Command celetis, gh | ForEach-Object Source)`, which named the two fakes of the lab. `down` of that lab exited 0 and reported no lab text in the real `hc` and `herdr-app`.

## Root cause

Inference, not proven by a second run: on Windows a lab tab keeps the variables of the user profile (scripts/README.md, "The platforms"; ADR-0184), so its PATH resolves the real `celetis` before the fakes of `--bin`. The brief gave a Git Bash check (`command -v`), and its empty output in PowerShell was not read as a failed check. Alternative: the runner did not read the Windows tab limit before the first command.

## Fix

Proposed text rule, not enforced: before the first command in a Windows lab tab, set the lab PATH and HOME in that tab and read the resolved source of each fake with the shell of the tab. A structural follow-up needs separate authorization: `herdr-lab.ts seed` could refuse to return a Windows tab whose PATH resolves a real host program, with a check that a seed with the real `celetis` first on the profile PATH exits nonzero. Owner: the maintainer of scripts/herdr-lab.ts.

## Detection signature

A lab tab prints `celetis: the engine has no command ...` or another line of the real installed engine, or a `command -v` line prints nothing in a PowerShell tab.

## Rule

Applies when a check types a command into a lab tab on Windows. Action: before the first command, set the PATH and HOME of the lab in the tab, and read the resolved path of each fake with the command of the tab shell (`Get-Command <name> | ForEach-Object Source` in PowerShell); treat an empty or a non-lab path as a failed check. Check: the evidence of the check holds the resolved path of each fake inside the `--bin` folder before the first command of the scenario.

## Related lessons

[[check-retained-verification-fixtures-against-current-boundaries]]
[[set-the-environment-of-a-process-that-another-launcher-starts]]
