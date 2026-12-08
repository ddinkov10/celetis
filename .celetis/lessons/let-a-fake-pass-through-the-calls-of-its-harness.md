---
{
  "schema": 1,
  "name": "let-a-fake-pass-through-the-calls-of-its-harness",
  "description": "A plan fixture put a fake git first on the lab PATH that only printed text, so the git init of the lab control proof made no folder and up failed",
  "tags": [
    "test",
    "e2e",
    "false-positive"
  ],
  "date": "2026-12-08",
  "status": "active",
  "source": "The verify session of #463 on Claude Code, scenario V1, 2026-12-08",
  "incidents": [
    {
      "id": "1ed1dfd4-d959-45fb-b498-47b5dffc1e69",
      "date": "2026-12-08",
      "action": "The plan of #463 specified V1 with an executable fake git in a --bin folder that only prints \"fake git\"; the verify session ran it as written.",
      "expected": "up exits 0 with the fake in place, and run <id> git --version prints fake git.",
      "observed": "up exited 1: herdr-lab: up failed: control.ts: exit 1: ENOENT: no such file or directory, posix_spawn '/opt/homebrew/lib/node_modules/bun/bin/bun.exe'. prove() runs git init -q <root>/control through the lab PATH, so the fake ran and made no folder. With a pass-through fake, up exited 0 and git --version printed fake git.",
      "source": {
        "kind": "tool-output",
        "excerpt": "herdr-lab: up failed: control.ts: exit 1: ENOENT: no such file or directory, posix_spawn '/opt/homebrew/lib/node_modules/bun/bin/bun.exe'",
        "reference": "https://github.com/ddinkov10/celetis/issues/463"
      },
      "inference": "Inferred: the fixture was designed only for the call of the scenario, not for the calls that the lab itself makes through the same PATH. Alternative: the author did not know that prove() calls git.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "5063d226a2b07a95d40db7ad54d61dc117431329"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "8731bddd-894e-4dc6-accb-0226a9df7b8c",
      "requestDigest": "3b60065dcc03a1f06ddf8b8f4e84d9d65184a1a669a48cdcae1538250bf6ecec",
      "date": "2026-12-08",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #463; claude child opus/high\n\nEdit, then approve (reviewer rules). The proposal has observed tool-output evidence (up exited 1 with the posix_spawn ENOENT line while a print-only fake git was first on the lab PATH, and exited 0 with a pass-through fake). The lane agrees: prove of scripts/herdr-lab.ts runs git init -q <root>/control through the lab environment, and scripts/README.md, \"The Herdr lab\", says that a fake of a --bin folder wins. The rule states applicability, action, and check, keeps the inferred cause and its alternative apart from the facts, widens no permission, weakens no check or gate, adds no network or credential act, and contradicts no instruction, skill, or principle. No live or historical lesson holds its incident or states its rule: probe-real-tool-semantics-behind-fakes covers the inputs that choose the target of a faked call, and check-retained-verification-fixtures-against-current-boundaries covers a reused fixture. Edit: the tag false-negative becomes false-positive, because the store uses false-positive for a check that reports a failure that is not a defect of the change, and the failure of V1 came from the fixture.",
      "related": [
        "let-a-fake-pass-through-the-calls-of-its-harness"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text: which calls a harness makes through its PATH differs per harness."
      }
    }
  ]
}
---
# Let a fake of a program that the harness itself calls pass those calls through

## What happened

The Verify phase of #463 ran scenario V1 of its plan on 2026-12-08: a light Herdr lab with `--bin <fx1b>/bin`, where that folder held an executable fake `git` that only printed `fake git`. The plan wrote this fixture. `up` exited 1: `herdr-lab: up failed: control.ts: exit 1: ENOENT: no such file or directory, posix_spawn '/opt/homebrew/lib/node_modules/bun/bin/bun.exe'`. The control proof of `up` (`prove` in `scripts/herdr-lab.ts`) runs `git init -q <root>/control` through the lab `PATH`, where the `--bin` fake wins by design. The fake printed and exited 0, so the folder did not exist, and the spawn of the control script with that folder as its `cwd` failed. A corrected fake that answers `--version` itself and passes each other call to the real `git` (`exec /opt/homebrew/bin/git "$@"`) let `up` exit 0, and `run <id> git --version` printed `fake git`.

## Root cause

Inferred: the plan designed the fake only for the call of the scenario (`git --version`) and did not list the calls that the lab harness itself makes with the same name through the same `PATH`. Alternative: the plan author did not know that `prove` calls `git`. The evidence does not separate the two.

## Fix

Proposed prevention, not enforcement: before a fixture puts a fake of a program first on a `PATH` that a harness also uses, search the harness for its own calls of that name, and make the fake pass those calls to the real program. This stays text: which calls a harness makes differs per harness.

## Detection signature

A harness start that fails with ENOENT on a folder or file that a faked program should have made, or a harness step that reports success but leaves no output, while a `--bin` fake of that name is on `PATH`.

## Rule

Applies when a check puts a fake of a program first on a `PATH` that a harness, a lab, or a launcher of the check also uses. Action: search the harness source for each call of that program name, and make the fake pass every call other than the faked one to the real program, or choose a name that the harness does not call. Check: the harness start exits 0 with the fake in place, and the faked call still prints the fake output.

## Related lessons

[[probe-real-tool-semantics-behind-fakes]]
[[check-retained-verification-fixtures-against-current-boundaries]]
