---
{
  "schema": 1,
  "name": "bound-an-untrusted-value-at-the-caller-that-has-it-not-in-a-shared-function",
  "description": "A security fix put a limit for one untrusted caller into a shared function, so the trusted caller lost a line that the spec requires.",
  "tags": [
    "process",
    "regression"
  ],
  "date": "2026-12-13",
  "status": "active",
  "source": "Final whole-branch review of #487, implement session of 2026-12-13",
  "incidents": [
    {
      "id": "487-final-crossed-majors-cap",
      "date": "2026-12-13",
      "action": "Commit f23c025 limited crossedMajors to the first 100 majors, because majorNotice gets a major from the registry with no tag check. guideWarnings calls the same function with a release whose tag passed the check. The coordinator then deferred the lost guide as a Minor finding.",
      "expected": "Spec of #487: the prompt of celetis update --to names the upgrade guide of the new major, and it prints one line for each major that it crosses.",
      "observed": "For a move from v4.0.0 to v105.0.0, guideWarnings gave 100 lines and the last one named v104. No line named v105.",
      "source": {
        "kind": "tool-output",
        "excerpt": "warnings 100 v104 is a new major version. Read its upgrade guide first: .../upgrade-to-v104.md | Expected: true | Received: false (a probe of guideWarnings at d2a1df2, run by the final reviewer and again by the coordinator)",
        "reference": "https://github.com/ddinkov10/celetis/issues/487"
      },
      "inference": "Proposed cause: the fix was placed at the point of the crash, and the other caller was not listed. Uncertain: if a listed caller alone had stopped the fix, or if the comparison with the spec sentences was needed too.",
      "diagnosis": [
        "not-retrieved"
      ],
      "revision": "d2a1df2",
      "brief": "The sheets of Task 4 of the plan of #487, for the implementer and the reviewer, hold no line of this lesson.",
      "lesson": {
        "name": "compare-each-known-limit-with-the-spec-rule-that-it-narrows",
        "revision": "d2a1df2262b65a2db6376d0d26b1cd33cc2bcb6b",
        "digest": "bffc21713513664975a3706b60fe1ebe86ddeaaa7ec1360ca9161c057697a6e7"
      }
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "c841be2c-0273-44b9-9414-97fad48a890a",
      "requestDigest": "c03cfe311eaa3ba0da701d1c86fc86028a11d2c179df92c1d056e2d5d1fc3fa6",
      "date": "2026-12-13",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #484; claude child opus/high\n\nApprove (reviewer rules: approve a proposal that no rule rejects, merges, replaces, or skips). The evidence is retained tool output. This review read the code at d2a1df2: crossedMajors has the limit of 100, and guideWarnings and majorNotice both call it, so the source agrees with the retained probe. This review did not run the probe again. No live or historical lesson holds the incident. The rule states applicability (a limit, a filter, or a refusal that one unchecked caller needs, in a function with other callers), action (list the callers and the check of each value, and put the limit at the unchecked caller), and check (a test of each other caller above the limit). It is not a merge into compare-each-known-limit-with-the-spec-rule-that-it-narrows: that rule covers the grade of a finding, and this rule covers the place of the limit. The proposal links it. The untrusted value keeps its limit, so the rule weakens no check, and it agrees with the principle boundary-discipline. The cause stays labeled as inference with its uncertainty. The fix of #487 was not on its lane at this review, so the Fix stays proposed.",
      "related": [
        "bound-an-untrusted-value-at-the-caller-that-has-it-not-in-a-shared-function"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text, because a program cannot decide which caller of a function has a checked value. This decision requires no structural follow-up."
      }
    }
  ]
}
---
# Bound an untrusted value at the caller that has it, not in a shared function

## What happened

The security review of #487 found that a registry answer can name a very high major, so the list of the upgrade guides had no limit. The fix put a limit of 100 into the shared function `crossedMajors`. The function has a second caller, the question of `celetis update --to`, whose release passed the tag check. A probe from v4.0.0 to v105.0.0 gave 100 lines, and no line named v105. The spec requires the guide of the new major in that question. The coordinator deferred the loss as Minor. The final review graded it Important.

## Root cause

Inference: the fix went to the place of the crash, with no list of the callers of the function. The lesson `compare-each-known-limit-with-the-spec-rule-that-it-narrows` covers the wrong grade, and the sheets of the task did not hold it. It is uncertain which of the two steps alone would have prevented the result.

## Fix

Proposed: put the limit at the caller that has the untrusted value, and keep the shared function exact. The rule stays text: a program cannot decide which caller of a function has a checked value.

## Rule

Applies when a fix adds a limit, a filter, or a refusal because one caller gives an untrusted or unchecked value to a function that has other callers. Action: list each caller of the function and the check that its value passed. Put the limit at the caller with the unchecked value. Put it into the shared function only when each caller needs it. Compare the result of each other caller with the spec sentence of its output. Check: a test of each other caller, with an input above the limit, gives the full result that the spec names.

## Related lessons

[[compare-each-known-limit-with-the-spec-rule-that-it-narrows]]
