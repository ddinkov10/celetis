---
{
  "schema": 1,
  "name": "trace-each-end-of-the-first-run-before-a-second-run-gets-a-new-act",
  "description": "A second run of the landing pr did not close the issue after a merge commit, because an older refusal ran before the new act (#519)",
  "tags": [
    "false-negative",
    "process",
    "git"
  ],
  "date": "2026-12-14",
  "status": "active",
  "source": "The implement session of #519 on Claude Code, final whole-branch review, 2026-12-14",
  "incidents": [
    {
      "id": "91fc64f0-3896-47f0-912d-e72ea8cb1fd0",
      "date": "2026-12-14",
      "action": "The build put the close of the issue in the mechanism pr, behind the older refusal \"nothing to land\" of the landing frame",
      "expected": "A second run of land closes the issue and removes the lane when the PR of the lane is merged into its lane base, also by a merge commit",
      "observed": "land 7 exits 2 and the issue stays open after a person merged the PR into develop with a merge commit; the control with a squash merge passes",
      "source": {
        "kind": "tool-output",
        "excerpt": "land: usage: feat/7-a-change has no commit that develop lacks; nothing to land",
        "reference": "ddinkov10/celetis#519"
      },
      "inference": "The plan and the probes modelled only a squash merge. An alternative is that the plan fixed the place of the act and no task questioned it",
      "diagnosis": [
        "unknown"
      ],
      "revision": "c4d5b200adb0b00526b7e7d99b71a9bd2a5f9d42"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "fe456d3d-ba00-4936-981e-c7a6ad37fad6",
      "requestDigest": "c96e3889877d1a599a4443157440be786bc8ba33db5c1b190db27c809b3207df",
      "date": "2026-12-14",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #519; claude child opus/high\n\nApprove (reviewer rules: approve a proposal that no rule rejects, merges, replaces, or skips). The evidence is retained tool output. This review read the code and the fix f4efe774 on the lane: before the fix, runLanding stopped with \"nothing to land\" when the lane base held each lane commit, before the mechanism pr could find the merged PR, so the source agrees with the observation. This review did not run the probe again. The message of f4efe774 also says that holdGate stopped the same act with an active hold, also after a squash merge; that is a second earlier stop, and the action of the rule covers it. No live or historical lesson holds the incident. The rule states applicability (an act that a second run must do after the first run had its effect), action (list each way in which the effect can come to exist and each earlier check or refusal, and compare each pair), and check (a probe starts the second run from each listed way). It widens no permission, weakens no check, and agrees with the principle make-operations-idempotent. It is not a merge: find-every-caller-of-a-refusal-before-claiming-an-input-now-passes applies when a change removes or replaces a refusal, set-a-value-on-every-path-that-reaches-its-reader covers a value that a later call reads, and probe-a-cleanup-that-cannot-end-when-a-change-sends-it-a-new-leftover covers a new leftover of an existing cleanup. None lists the ways in which the effect of a first run can come to exist. The cause stays labeled as inference with an alternative.",
      "related": [
        "trace-each-end-of-the-first-run-before-a-second-run-gets-a-new-act"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text: the ways in which an effect can come to exist need a judgment of each operation, so no gate can list them. This review changes lesson data only."
      }
    }
  ]
}
---
# Trace each way that the first run can end when a change adds an act to a second run

## What happened

In the build of #519, the landing `pr` got an act that closes the issue on a second run that finds the PR merged. The act was in the mechanism `pr` (`engine/lib/landing/pr.ts`). An older refusal in the landing frame (`engine/lib/landing/landing.ts`, "nothing to land") runs before it. When a person merged the PR with a merge commit, the lane base held each lane commit, so the refusal ended the run with exit 2, and the issue stayed open. The final review found it, and the session confirmed it with a rerun of the probe at c4d5b200.

## Root cause

Inference: the plan and the probes of the task modelled a merged PR only as a squash merge, which leaves the lane commits outside the base. No task listed the other ways in which the PR can be merged, or the refusals that run before the new act. An alternative is that the plan named the place of the act ("the mechanism pr") and the tasks did not question it.

## Fix

Proposed prevention: the rule below, at the task that adds the act. The rule stays text, because a list of the ends of a first run needs a judgment of each operation.

## Detection signature

A second run exits with a refusal such as "nothing to land" while its first run had its effect.

## Rule

Applies when a change adds or moves an act that a second run of an operation must do after the first run had its effect. Action: list each way in which the effect can come to exist (by the operation, by an interrupted run, and by a person with each form that the tool permits, for example a squash merge, a merge commit, and a rebase), and list each check and refusal that runs before the act. For each pair, name whether the run reaches the act. Check: a probe starts the second run from each listed way, and each run does the act or gives a refusal that the spec names.

## Related lessons

[[find-every-caller-of-a-refusal-before-claiming-an-input-now-passes]], [[set-a-value-on-every-path-that-reaches-its-reader]], [[derive-fixture-state-from-real-producers]]
