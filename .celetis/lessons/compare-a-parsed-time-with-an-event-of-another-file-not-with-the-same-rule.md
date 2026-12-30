---
{
  "schema": 1,
  "name": "compare-a-parsed-time-with-an-event-of-another-file-not-with-the-same-rule",
  "description": "A separate oracle used the row rule of the plan for the start of a child agent, so it agreed with 42 of 42 records while the start was wrong in most child files",
  "tags": [
    "test",
    "false-positive",
    "data-store"
  ],
  "date": "2026-12-30",
  "status": "active",
  "source": "The verify session of #373 on Claude Code, scenarios V1 and V2, 2026-12-30",
  "incidents": [
    {
      "id": "c36f7d76-a963-4399-a1df-67bdbf910f4d",
      "date": "2026-12-30",
      "action": "The oracle of scenario V2 took the start of a child agent from the first row of its file, which is the rule of the plan and of the code under test",
      "expected": "The start of a child is at or after the call of the parent that launched it",
      "observed": "The oracle agreed with the code. In the real run of V1 the recorded start was 14 to 32 seconds before the launch call. With the corrected rule, 28 of 42 records differ from the old oracle",
      "source": {
        "kind": "tool-output",
        "excerpt": "V1 on 84b97128: launch call 00:22:05.031, first message 00:22:05.269, first row (an attachment of the parent) 00:21:50.719. Of 540 child files, 370 start with an attachment row",
        "reference": "https://github.com/ddinkov10/celetis/issues/373"
      },
      "inference": "The plan took the rule from the shape of the file and not from an event with a known time. The oracle copied the rule because the plan states it.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "624d646e"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "0e52a1a3-146b-49e0-b69c-40ff2e15df1c",
      "requestDigest": "7aa775d206874997cac8b6232c07f4fad3a4b1b006401ddadb96b6b4cf47f32f",
      "date": "2026-12-30",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #373; claude child opus/high\n\nApprove (reviewer rule: approve a proposal that has observed evidence, a general rule, and no active lesson with the same rule). The verification comment of issue #373 records 370 of 540 child files that start with older rows of the parent, and the later check of each start against the launch call of the parent. The commit 60df881e corrects the start. The times of the V1 run were read only as the retained excerpt. The near active lessons differ: derive-plan-oracle-values-from-real-producers computes a value with an existing producer, list-every-producer-of-an-oracle-record separates the producers of one record, and take-a-native-result-shape-from-a-recorded-real-call covers a shape. None of them asks for a second source of the value when the oracle and the code share the parse rule of the plan. The rule agrees with the principle test-behavior-not-implementation. The document separates the observed fact from the inference. The rule widens no permission, weakens no check, and adds no network or credential act.",
      "related": [
        "compare-a-parsed-time-with-an-event-of-another-file-not-with-the-same-rule"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "No structural check is known: the choice of the second source and of its relation to the value needs judgment for each value, and no check in code can say that two programs share one rule of the plan."
      }
    }
  ]
}
---
# Compare a parsed time with an event of another file, not with the same rule

## What happened

The plan said that the start of a child agent is the time of the first row of its file. The code did that. The oracle of the Verify scenario was a separate program, but it used the same rule, so it agreed with each record. A real run showed a child that started before the call that launched it. The host puts attachment rows of the parent, with an older time, first in the file of the child.

## Root cause

Observed: the oracle was independent in its code and not in its rule. Inference: a rule in the plan reads as a fact about the host, so the author of the oracle did not question it.

## Fix

Proposed: give the oracle a bound from another source, here the launch call in the file of the parent. The rule stays text, because the choice of the other source needs judgment for each value.

## Rule

Applies when a Verify oracle checks a value that the code parses from a file of a host or a tool, and the plan states the parse rule. Action: check the value also against an event from another source that has a known relation to it (for a start time, the call that launched the process; for a sum, the total that the host prints). Check: the evidence names the other source and the relation, and shows the count of records that satisfy it.

## Related lessons

- [[derive-plan-oracle-values-from-real-producers]]
- [[list-every-producer-of-an-oracle-record]]
