---
{
  "schema": 1,
  "name": "hold-a-short-handover-window-with-a-fixture-delay-commit",
  "description": "A Verify lab check that must act inside a sub-second window of the engine timed a watcher to hit it and missed in each run, until a fixture lane commit widened the window",
  "tags": [
    "test",
    "process",
    "recurring"
  ],
  "date": "2026-12-03",
  "status": "active",
  "source": "The verify session of #435 on Claude Code, Verify runs 2, 3, and 3b of the lab scenarios V7, V10, and V16b (child reports of 2026-12-03)",
  "incidents": [
    {
      "id": "b0747f3d-01c8-48a0-9849-e41a6b6552c9",
      "date": "2026-12-03",
      "action": "The controller briefed lab children to fire land or daemon stop from a watcher of the daemon log inside the handover gap (restart line to successor serves) and the stopping window of a plain stop, with at most three tries, in run 2 (Windows), run 3 (Windows), and run 3 (Linux in WSL).",
      "expected": "The act reaches the daemon inside the window, so V7, V10, and V16b show their plan outcome.",
      "observed": "Every try missed: the windows were about 0.25-0.66 s and the start of a celetis client about 0.5-1.3 s. V10 and V16b stayed BLOCKED in run 2 and UNVERIFIED in run 3; in V10 the stop reached the successor after it claimed, which is a different documented path. Run 3b landed a fixture lane commit that makes the successor sleep 10 s with --after, and one that makes the plain stop sleep 10 s after it answers as stopping; V7, V10, and V16b then passed on try 1.",
      "source": {
        "kind": "tool-output",
        "excerpt": "V7 cause: the entry latency (about 1.1-1.26 s) is longer than the gap (about 0.66 s), in 3 of 3 tries. ... Successor gaps from the restart line to the \"serves\" line: 10.664 s, 10.687 s, 10.706 s, 10.652 s. ... V10: PASS (try 1 of 1).",
        "reference": ".superpowers/sdd/435/verify-lab-run3/report.md and verify-lab-run3b/report.md (lane worktree of #435, git-ignored)"
      },
      "inference": "Likely: a timed watcher cannot beat the start cost of a Bun client on this machine, and the plan Acts named a hold (POST /api/run for issue 99) that did not hold the handover. Alternative: a faster client start (a prestarted process) could hit the window, but it would still be timing-dependent.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "81e9892241a029e2a3244e86f78c3b8194eb9918"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "6c71711d-c3ed-4cb5-8d27-0f96a32227bf",
      "requestDigest": "5a1742d5d60e923cf2c50054a0b721ff529e4b7cbe722025d1222428faa4b8a3",
      "date": "2026-12-03",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #435; claude child opus/high\n\nEdit, then approve, under the reviewer rules. The incident has observed tool-output evidence: the run 3 report gives a client entry latency of about 1.1-1.26 s against a gap of about 0.66 s in 3 of 3 tries, and the run 3b report gives successor gaps of about 10.7 s after the delay commit and a PASS on try 1 for V7, V10, and V16b. The rule states applicability, action, and check; it widens no permission, adds no network or credential act, and contradicts no skill, principle, or AGENTS.md. No live or historical lesson holds its incident or states its rule. The edit changes only the Fix and the Rule: a delay commit changes the source under test, so the rule now names the commit in the target record and requires a diff that adds only the delay, in agreement with \"Confirming a target\" of the runtime-verification procedure of the plugin celetis. This keeps the check from accepting a PASS on an unrecorded or wider change of the engine.",
      "related": [
        "hold-a-short-handover-window-with-a-fixture-delay-commit"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "The plan names a widening act for each Verify scenario that acts inside a short window of the engine, and a review check refuses a window scenario with a timing-only act. This structural work needs separate authorization; this review changes lesson data only."
      }
    }
  ]
}
---
# Hold a short window of the engine with a fixture delay commit, not a timed watcher

## What happened

On 2026-12-03 the Verify runs of #435 had to send `land` or `daemon stop` inside the handover gap of a restart and the stopping window of a stop. Watchers of the daemon log missed every window in run 2 and run 3, on Windows and on Linux in WSL: the windows lasted about 0.25-0.66 s, and a client start took about 0.5-1.3 s. Run 3b landed a fixture lane commit that makes the successor sleep 10 s with `--after`, and one that makes the plain stop sleep 10 s; V7, V10, and V16b passed on the first try.

## Root cause

Inference: the client start cost is larger than the window, so no watcher timing can reach it reliably. The hold that the plan named (a run start that waits on a gate) did not hold the handover.

## Fix

Proposed: a Verify brief that needs an act inside a window shorter than a few seconds widens the window with a fixture lane commit that sleeps at the start of the window, as the plan Acts already do for `successor-failed`, and records the measured window. The delay commit changes the source under test, so the target record of the check names it, and its diff adds only the delay. Proposed structural follow-up (needs separate authorization; owner: the maintainer of the plan template for Verify Acts): the plan names a widening act for each scenario that acts inside a window; a review check rejects a window scenario with a timing-only act. Enforcement is not proven.

## Rule

Applies when a runtime check must act inside a window of the engine that lasts less than a few seconds. Action: before the first try, land a fixture commit that only delays the engine at the start of the window (for example a sleep of 10 s), name that commit in the target record of the check, confirm the window length from the log, and then act. Check: the evidence names the delay commit and shows that its diff adds only the delay, and it holds the measured window length and the act time inside it.

## Related lessons

None found in the store.
