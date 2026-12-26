---
{
  "schema": 1,
  "name": "compare-a-platform-rule-with-the-old-rule-on-unchanged-inputs",
  "description": "Compare a platform rule with the rule that it replaces on inputs whose result must not change, not only on the failing inputs",
  "tags": [
    "regression",
    "process"
  ],
  "date": "2026-12-26",
  "status": "active",
  "source": "The build of issue #614, Task 6: the review of the planned change of holdReason",
  "incidents": [
    {
      "id": "a4779290-c94f-4f38-b156-214e8f2d407c",
      "date": "2026-12-26",
      "action": "The plan of #614 replaced the sentence pattern of holdReason with Intl.Segmenter. Its probes were the failing inputs (e.g. before a small letter, a list marker, Dr.), and its regression cases all started the second sentence with a capital letter.",
      "expected": "The reason of a hold comment that is prose with no list does not change (Review Focus of the plan).",
      "observed": "With the segmenter, \"The gate failed. `land` exits 5.\" and \"The check is red. celetis stopped the run.\" gave the whole text. The old pattern gave the first sentence. The task review found it, and the pattern came back with an exception for abbreviations.",
      "source": {
        "kind": "tool-output",
        "excerpt": "\"The gate failed. `land` exits 5.\" => \"The gate failed. `land` exits 5.\"",
        "reference": "commit b7bd1af5, repaired in e65d956a and a9558522"
      },
      "inference": "Inferred: the probes looked only at the inputs of the finding, so a different result for ordinary prose stayed out of view. The standard says that the default rule does not break before a small letter, and the plan did not compare that with the text that agents write.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "b7bd1af5"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "5a284275-1dc1-4f4d-80a2-fbf3154942be",
      "requestDigest": "127d2267843b472fe0d428efaaea1347a7170e89bf244e175a7590f895032b89",
      "date": "2026-12-26",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #615; claude child opus/high\n\nApprove (reviewer rule: approve a proposal that no other rule rejects, merges, replaces, or skips). The proposal has observed tool-output evidence. This review read the commits b7bd1af5, e65d956a, and a9558522, and ran Intl.Segmenter in Bun on the two recorded texts: it keeps each text whole, as the incident says. e65d956a brings back a pattern with an exception for abbreviations and pins both texts. The nearest active lessons have other triggers: a-moved-check-keeps-the-states-of-its-old-rule covers a moved liveness check, list-the-edge-values-of-each-field-before-a-schema-replaces-a-check covers a schema, and compare-the-inputs-when-a-read-changes-its-data-source covers a data source. The cause stays an inference. The rule widens no permission, weakens no check, and adds no network or credential act.",
      "related": [
        "compare-a-platform-rule-with-the-old-rule-on-unchanged-inputs"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "No structural follow-up is part of this decision: the choice of the real inputs needs judgment."
      }
    }
  ]
}
---
# Compare a platform rule with the old rule on unchanged inputs

## What happened

A plan replaced a sentence pattern with the sentence segmentation of the platform. The two failing inputs passed. Ordinary prose whose second sentence starts with a small letter or a code span then gave two sentences in place of one.

## Root cause

Inferred: the probes of the plan covered the inputs of the bug and one known limit. No probe ran the old rule and the new rule on the same ordinary inputs. The regression cases all used a capital letter at the start of the second sentence.

## Fix

Keep the old rule and add the exception that the bug needs, or run both rules on the same real inputs before the plan orders the new one. This rule stays text, because the choice of real inputs needs judgment.

## Rule

Applies when a change replaces a parser, a pattern, or a classification with a library or platform rule. Before the plan orders it, run the old rule and the new rule on real inputs whose result must not change. State each difference in the plan. Check: the plan names those inputs, and a test pins at least one input for each class where the two rules differ.

## Related lessons

- [[a-moved-check-keeps-the-states-of-its-old-rule]]
