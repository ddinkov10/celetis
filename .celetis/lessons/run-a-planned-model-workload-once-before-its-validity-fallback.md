---
{
  "schema": 1,
  "name": "run-a-planned-model-workload-once-before-its-validity-fallback",
  "description": "A review trial planned a context precondition and a fixture-size fallback, but the real child read the diff and grep output, not whole files",
  "tags": [
    "test",
    "process"
  ],
  "date": "2026-12-01",
  "status": "active",
  "source": "The verify session of #426 on Claude Code, Verify phase V3, 2026-12-01",
  "incidents": [
    {
      "id": "5f152a78-50a8-4a36-a095-e3842a0a6c14",
      "date": "2026-12-01",
      "action": "The plan of #426 set the V3 validity precondition (largest context of each general-purpose run above 200,000 tokens) with the fallback \"add modules\", and a review prompt that named no read method.",
      "expected": "The planned prompt makes the child read each changed file whole, so the precondition can hold, and the fallback fixes the cause of a failed precondition.",
      "observed": "The first general-purpose run made 5 tool calls (git show of the whole change, a read of its saved output, two grep -n searches) and had a largest context of 60,954 tokens; more modules add only diff lines. With the read method named in the prompt, each run made 26 whole reads and the general-purpose runs reached about 481,700 tokens.",
      "source": {
        "kind": "tool-output",
        "excerpt": "GP run 0 child: Bash \"git show --stat HEAD && git show HEAD\"; Read tool-results/bv8oij6oo.txt; Bash \"grep -n ... *.ts\"; requests 5, largest 60954. Corrected prompt runs: reads 26, partial 0, diffs 26, largest 481767 / 481625 / 481729.",
        "reference": "https://github.com/ddinkov10/celetis/issues/426"
      },
      "inference": "Inferred: the plan derived the precondition from the fixture size and did not run the prompt once on a real child. Uncertain: whether an earlier model read whole files under the same prompt.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "0394750a542720a500c7798b8b6378fe3bf6e1b7",
      "brief": "Plan of #426, V3 Validity: \"the largest context of each general-purpose run is above 200,000 tokens, or the fixture is too small: add modules with correct edits before m26 and run all six again.\""
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "b4c72475-92d9-4882-aeb6-b775bcf079cf",
      "requestDigest": "ae62fa0e7887202ffb8046786331dd190bbc2b2421e500c750379cf3bfb10fce",
      "date": "2026-12-01",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #426; claude child opus/high\n\nApprove (reviewer rules): the proposal has observed tool-output evidence from the Verify phase V3 of #426 (the first general-purpose run made 5 tool calls with a largest context of 60,954 tokens; with the read method named, each run made 26 whole reads and reached about 481,700 tokens). Its rule states applicability, action, and check. It widens no permission, weakens no check or gate, and adds no network or credential act: it lets a plan label the precondition unverified in place of a run. It agrees with the plan skill, \"Carry unverified premises as risks\", with the principle explain-the-number of the plugin celetis, and with the lesson keep-child-verification-prompts-independent, because a named read method supplies no expected result. No live or historical lesson holds its incident or states its rule; the nearest lessons (derive-plan-oracle-values-from-real-producers, run-a-planned-base-control-of-a-host-reading-check-before-naming-its-failure) cover oracle values and base controls, not the workload of a model child. The body labels the cause as inferred and names the alternatives.",
      "related": [
        "run-a-planned-model-workload-once-before-its-validity-fallback"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule needs judgment on the workload and on its read method, so it stays text, as its Fix states. This review changes lesson data only."
      }
    }
  ]
}
---
# Run a planned model workload once before its validity fallback

## What happened

The plan of #426 set a validity precondition on a review trial (V3): the largest context of each `general-purpose` review child is above 200,000 tokens, "or the fixture is too small: add modules with correct edits before `m26` and run all six again". Its review prompt said "For each changed file, in the order of that list, read the whole file and its diff."

In the verify session of #426 on 2026-12-01 (Claude Code 2.1.333, sonnet/medium child), the first `general-purpose` run on the 26-module fixture made 5 tool calls: `git show --stat HEAD && git show HEAD`, a read of the saved output, and two `grep -n` searches over `src/*.ts`. Its largest context was 60,954 tokens, so the run was not valid. More modules would add only their diff lines, so the named fallback could not make the run valid. The Verify session kept the run as invalid evidence and added the read method to the prompt, the same for all six counted runs: "read the whole file with the Read tool, with no offset and no limit, and then its diff with `git show HEAD -- <file>`. Do not use grep or another search in place of a read." With that prompt, each of the six runs made 26 whole reads and 26 diff calls, and the largest context of each `general-purpose` run was about 481,700 tokens.

## Root cause

Inferred: the plan derived the precondition and its fallback from the size of the fixture, and did not run the review prompt once on a real child. A model child chooses its own read method, so the prompt, not only the fixture, decides the context. Uncertain: whether the plan session had a probe budget for one such run; no plan transcript was read. Alternative: an earlier model version read whole files under the same prompt.

## Fix

Proposed prevention (text): before a plan states a precondition on the workload of a model child (a context size, a tool count, a read pattern) and a fallback for it, run the planned prompt once on the planned fixture and record the result, or name the method in the prompt (the tool, its arguments, and no search in place of a read) and label the precondition unverified. Each fallback names the observed cause that it fixes. A structural check is not suitable: the choice of the workload and of its method needs judgment, so the rule stays text.

## Detection signature

A validity check of a model trial that fails with a small largest context and a child that used `grep` or one `git show` of the whole change in place of the planned reads.

## Rule

Applies when a plan or a brief sets a precondition on the workload of a model child under a fixed prompt (a context size, a tool count, or a read pattern), with a fallback for a failed precondition. Action: run the planned prompt once on the planned fixture before the plan states the precondition and its fallback, and record the tool calls and the largest context; or name the method in the prompt (the tool, its arguments, and no search in place of a read) and label the precondition unverified. Write each fallback for the observed cause. Check: the plan cites one observed run with its tool calls and largest context, or labels the precondition unverified, and each fallback names the cause that it fixes.

## Related lessons

[[derive-plan-oracle-values-from-real-producers]]
[[run-a-planned-base-control-of-a-host-reading-check-before-naming-its-failure]]
[[keep-child-verification-prompts-independent]]
