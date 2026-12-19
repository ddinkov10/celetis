---
{
  "schema": 1,
  "name": "test-each-key-of-a-sort-with-all-earlier-keys-equal",
  "description": "the pick of auto mode gave each hotfix one rank, so the priority did not order two hotfixes, and the tests and the first review passed",
  "tags": [
    "false-negative",
    "test",
    "process"
  ],
  "date": "2026-12-19",
  "status": "active",
  "source": "The implement session of #538 on Claude Code, review of Task 3, 2026-12-19",
  "incidents": [
    {
      "id": "20d4cb65-97e9-441d-bc92-b361f328a6a4",
      "date": "2026-12-19",
      "action": "rankOf of engine/lib/run/pick.ts merged the first two keys of the sort into one number and gave each hotfix the rank -1. The tests compared a hotfix only with an issue of another lane, and the task review approved the change.",
      "expected": "The spec of #538, \"The pick\", step 2, sorts by three keys in order: the lane hotfix, the priority, and compareIssues. So the priority also orders two hotfixes.",
      "observed": "pickOrder on the hotfix 10 with low and the hotfix 20 with urgent gave 10 before 20.",
      "source": {
        "kind": "tool-output",
        "excerpt": "[ \"10\", \"20\" ]",
        "reference": "commit 161f5a30, fixed in 061f0555 (#538)"
      },
      "inference": "Inferred: the tests of the plan named no pair with an equal first key, and the implementer and the reviewer checked only the listed pairs. The wording \"each hotfix first, then the priority\" also permits a wrong reading.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "161f5a30"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "2919995b-f815-4825-8ad8-ffe5b275b31e",
      "requestDigest": "bf07c06ebf208f6e2288dd6289eb699fec33ec0ad52889d86bfafc554dc3e766",
      "date": "2026-12-20",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #538; claude child opus/high\n\nEdit, then activate: the proposal has observed tool-output evidence, and its rule states applicability, action, and check. A run of pickOrder of 161f5a30 in this review gave the recorded order [\"10\",\"20\"], and its 22 unit tests passed. The Check needed a correction: with the priority key removed from 161f5a30, two of its tests failed, so the Check as proposed accepted the recorded mistake. The Check now also names a key that is ignored for only one special value of an earlier key. This review did not verify that the first task review approved the change; that statement stays as the proposal recorded it. No active or historical lesson holds the incident or states the same rule. The rule agrees with the principle test-behavior-not-implementation, and contradicts no skill, principle, or project instruction.",
      "related": [
        "test-each-key-of-a-sort-with-all-earlier-keys-equal"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "A general check cannot know the keys of a spec or the special values of a key, so the rule stays text, as its Fix says. The unit tests of pickOrder hold the recorded case since 061f0555."
      }
    }
  ]
}
---
# Test each key of a sort with all earlier keys equal

## What happened

The pick of auto mode sorts by the lane, the priority, and the key of the issue. The first build gave each hotfix the rank -1, so two hotfixes went by number only. The unit tests and the first task review passed. The session then ran `pickOrder` on a low and an urgent hotfix and saw the wrong order.

## Root cause

Inferred: no test held two issues with an equal first key and a different second key. The merged rank hid the second key for one value of the first key.

## Fix

The sort compares each key by itself, and a test holds two hotfixes with different priorities. The rule stays text, because a general check cannot know the keys of a spec.

## Rule

Applies when a change adds or reviews a sort with two or more keys. For each key, test one pair that differs in that key with all earlier keys equal, for each special value of the earlier keys. Check: the tests fail when one key is removed from the comparison, and also when one key is ignored for only one special value of an earlier key.
