---
{
  "schema": 1,
  "name": "reading-case-red-before-a-text-fix-of-a-live-host-failure",
  "description": "Two text fixes of #475 targeted an OpenCode failure of a live design-review scenario, while the reading case of the same rule passed 3 of 3 on OpenCode on the text before the second fix",
  "tags": [
    "process",
    "refix",
    "test"
  ],
  "date": "2026-12-10",
  "status": "active",
  "source": "celetis #475 verify step, Claude Code session",
  "incidents": [
    {
      "id": "b6f2a1d4-3c8e-4f7a-9d21-5e0c7a4b8f13",
      "date": "2026-12-10",
      "action": "Two text fixes (verify-1, verify-3) of design/review.md \"The other screens\" for the OpenCode failure of V1 oracle (d).",
      "expected": "A text fix only after a reading case of the rule fails on OpenCode on the base text.",
      "observed": "RC10 passed 3/3 on OpenCode on the base text; live V1 (d) on OpenCode stayed at about 1 in 3 after both fixes.",
      "source": {
        "kind": "tool-output",
        "excerpt": "verify-3 report: \"Base (HEAD 6787bbdc) ... OpenCode x3, PASS 3 of 3. GREEN ... OpenCode x3, PASS 3 of 3.\" V1 OpenCode at 58945faa: r9 (d) PASS, r10 (d) partial and (c) FAIL, r11 (d) FAIL.",
        "reference": "ddinkov10/celetis#475"
      },
      "inference": "Run variance of the OpenCode default flash model over a long live run. Alternative: the reading case is easier than the live context.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "58945faa7a33b05a9675dc6344b2aae607710a0b"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "2f11409e-359b-4b9a-9a18-476c4307302f",
      "requestDigest": "83ae244b787b7483439afa405f3077009ae3575c80131a7c21d840237e3d72fc",
      "date": "2026-12-10",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #476; claude child opus/high\n\nEdit, then approve (reviewer rules): the proposal has observed tool-output evidence (the verify-3 report of #475: the reading case RC10 passed 3 of 3 on OpenCode on the base text, and the live V1 oracle (d) stayed at about 1 in 3 after two text fixes); it widens no permission, adds no network or credential act, and keeps the live FAIL for a ruling, so it weakens no check or gate; no live or historical lesson holds its incident or states its rule. The edit keeps the inferred cause (run variance) apart from the facts: a base PASS no longer records the failure as run variance, and the report names both open causes. The edit also binds the reading-case run to rules 4, 5, 6, and 8 of the principle scale-reading-checks-to-the-change of the plugin celetis (a kept result, or a run by rules 4 and 5, or the red reproduction of rule 8), so the rule adds no base control that rule 6 forbids, and it agrees with the verify skill, where a FAIL starts a verify fix task. The tag false-negative was an inference and is replaced by test. The incident stays unchanged.",
      "related": [
        "reading-case-red-before-a-text-fix-of-a-live-host-failure"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "The fix-task brief of the verify step asks for the result of a reading case of the deciding rule on the failing host, on the text that the fix would change, before a text fix of a live host failure. This structural work needs separate authorization; this review changes lesson data only."
      }
    }
  ]
}
---
# Take the red of a reading case before a text fix of a live host failure

## What happened

On issue #475 the live scenario V1 (a full design review on a fixture product) failed oracle (d) on OpenCode with its config default model. Two text fixes of "The other screens" of `design/review.md` followed (verify-1 at 3222c0b6, verify-3 at 58945faa). Tool output: OpenCode passed (d) in 1 of 1 runs at 3222c0b6, 0 of 1 at 87911108, 1 of 3 at 6787bbdc, and 1 of 3 at 58945faa. The isolated reading case RC10 of the same rule passed 3 of 3 on OpenCode on the text before verify-3 (HEAD 6787bbdc), and 3 of 3 after it. The verify-3 report recorded that base PASS, and the text fix went on. Claude Code passed (d) at each version. The failing oracle moved between OpenCode runs: (d)(e), (d), (d), (b), (c)(d), (d).

## Root cause

Inferred, not established: the OpenCode failure is run variance of its default model over a long live run, not the wording, because the reader applied the rule when the case was isolated, and the failing oracle moved between runs. Alternative not excluded: a reading case is easier than the live context, so a wording effect in the live context remains possible and unmeasured. Observed: the text fix of verify-3 went on after a base PASS of its own reading case, and the live result did not change.

## Fix

Proposed prevention, as text: before a text fix of a live host failure, take the result of a reading case of the deciding rule on the failing host on the text that the fix would change. A passing result sends no text fix; the live failure stays a FAIL with its open causes for a ruling. It stays text, because the choice of the rule that decides an oracle, and of a case that isolates it, needs judgment. Structural follow-up, not authorized here: the fix-task brief of the verify step asks for that result before a text fix. Not a gate change: the live scenario keeps its FAIL until a ruling or a later pass.

## Rule

Applies when a live host scenario fails on one host and passes on another, and a fix would change the agent text of the rule that decides the failing oracle. Action: before the text fix, take the result of a reading case of that rule on the failing host, on the text that the fix would change. Use the kept result when the input files of the case did not change since its run; else run the case by rules 4 and 5 of the principle `scale-reading-checks-to-the-change` of the plugin `celetis`. With no such case, write one and run it as the red reproduction of rule 8 of that principle. A failing majority is the red of the text fix. A passing result shows no defect of the wording: send no text fix on that case, keep the live scenario a FAIL, and report both results and the open causes (run variance of the host model, or a live context that the case lacks) for a ruling. Check: the fix brief or the report names the case, its commit, the host, the model, and the result before the text fix, and no text fix follows a passing result.

## Related lessons

[[run-a-reading-check-on-the-host-session-that-reads-the-text]]
[[name-a-cause-only-from-two-probes-that-differ-in-that-one-factor]]
