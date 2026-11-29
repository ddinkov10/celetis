---
{
  "schema": 1,
  "name": "hold-a-herdr-lab-in-one-long-lived-probe-process",
  "description": "a Herdr lab started by up in one shell call died when that call ended, so the next run found no lab job and down kept the root",
  "tags": [
    "test",
    "platform-quirk",
    "process"
  ],
  "date": "2026-11-29",
  "status": "active",
  "source": "The implement session of #372 on Claude Code, Verify runner report (child incident), 2026-11-29",
  "incidents": [
    {
      "id": "884f88d7-48c2-4b0d-8490-a3704821bb8f",
      "date": "2026-11-29",
      "action": "The Verify runner of #372 started the Herdr lab with scripts/herdr-lab.ts up as a separate shell call of its tool, and drove the lab with later shell calls.",
      "expected": "The lab lives until down, and each run <id> reaches it.",
      "observed": "The next run printed \"herdr-lab: no lab job Local\\celetis-lab-15cea3\"; the app PID was gone; down refused: \"the lab job Local\\celetis-lab-15cea3 cannot be opened, and no down saw it empty\", and kept the empty root C:\\Users\\ddink\\AppData\\Local\\Temp\\celetis-lab-15cea3.",
      "source": {
        "kind": "tool-output",
        "excerpt": "herdr-lab: no lab job Local\\celetis-lab-15cea3"
      },
      "inference": "Inferred by the runner: the shell tool of the agent ends the process tree of each call on Windows, so the holder of the lab job died with the up call. Not proven: the job object rule of the lab on Windows was not read. Later labs of the same run worked inside one long-lived probe process.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "488342a"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "3a07984f-70d4-4a00-b1d3-228d0c8c507b",
      "requestDigest": "9431e7f451e8f105791084de51a18a90fb974c40219089515f47b0588bd63322",
      "date": "2026-11-29",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #317; claude child opus/high\n\nEdit, then approve, under the reviewer rules. The proposal has observed tool-output evidence: the line herdr-lab: no lab job Local\\celetis-lab-15cea3 and the refusal of down, which match the messages of run and down in scripts/herdr-lab.ts. Its rule states applicability, action, and check, widens no permission, weakens no check, and adds no network or credential act. It agrees with AGENTS.md, \"Host checks\" (up once, each scenario through run <id>, down at the end), and with keep-the-seed-terminal-of-a-lab-space-until-the-lab-ends. No live or historical lesson holds its incident or states its rule. The edit keeps inference apart from the facts: it records the job keeper of the Windows path that this review read at 09ab900 as support for the inferred cause, not as proof, and limits the rule to Windows, because the job name and the keeper exist only there and no other platform was observed. The edit also corrects the check, which named the end of the call that ran up; with one long-lived process that call does not end before the check does.",
      "related": [
        "hold-a-herdr-lab-in-one-long-lived-probe-process"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "A message of run of scripts/herdr-lab.ts that names the lost job keeper as a cause of no lab job. This structural work needs separate authorization; this review changes lesson data only."
      }
    }
  ]
}
---
# Hold a Herdr lab in one long-lived probe process

## What happened

In the Verify phase of #372 on Windows, the runner started a lab with `scripts/herdr-lab.ts up` in one shell call of its tool and sent `run <id>` in later calls. The next `run` printed `herdr-lab: no lab job Local\celetis-lab-15cea3`, the app process was gone, and `down` refused and kept an empty lab root. Later labs that one long-lived probe process held from `up` to `down` worked.

## Root cause

Inferred, not proven: the shell tool ends the process tree of each call, so the holder of the lab job ended with the `up` call. The Windows job rule of `scripts/herdr-lab.ts` was not read in the run. The curation review of the landing of #317 read it at 09ab900: on Windows, `up` starts a detached keeper process that holds one handle of the job name `Local\<id>` until `down`, a code comment says that a job name ends with its last handle, and `run` prints `no lab job` when it cannot open that name. This supports the inference that the keeper ended with the call, but does not show what ended it. macOS and Linux were not observed.

## Fix

Proposed: a check that uses a lab starts `up`, each `run`, and `down` from one probe process that lives for the whole check (gate its steps with files), or starts `up` as a background command of the host that outlives the call. A structural follow-up (a message of `run` that names this cause) needs separate authorization.

## Rule

Applies when an agent check on Windows uses a lab of `scripts/herdr-lab.ts` through the shell tool of a host. Action: hold the lab in one long-lived process from `up` to `down` (one probe script, or a background command of the host that outlives the tool call), not in separate short shell calls; record the lab id and confirm with one `run <id>` read right after `up` that the lab job answers. Check: the evidence shows a `run <id>` answer right after `up`, a `run <id>` answer at the last step of the check, and a `down` that prints that it removed the lab.
