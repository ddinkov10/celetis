---
{
  "schema": 1,
  "name": "delay-each-mocked-answer-once-before-a-claim-that-no-read-is-in-flight",
  "description": "A fix of a browser test race judged the other polls of the file by reading and called a poll safe that fails each time when the mocked answer is 400 ms slower",
  "tags": [
    "test",
    "false-negative",
    "refix"
  ],
  "date": "2026-12-30",
  "status": "active",
  "source": "The verify session of #373 on Claude Code, fix task verify-2, 2026-12-30",
  "incidents": [
    {
      "id": "61DDE86D-8216-41AC-90E1-5495AC1EDF75",
      "date": "2026-12-30",
      "action": "The fix of one race in tests/browser/throughput-chart.test.ts judged each other nextPoll by reading. The report said that \"a read that failed\" of tests/browser/timeline-tab.test.ts has no race",
      "expected": "Each poll after which no assertion waits for its answer gets a wait that ends with that answer",
      "observed": "With each mocked read 400 ms slower, \"a read that failed\" failed 10 of 10 times and \"the range\" of throughput-chart.test.ts failed 5 of 5 times",
      "source": {
        "kind": "tool-output",
        "excerpt": "tab-slow.test.ts, --repeat-each=10: 10 failed at the first toHaveCount(1) after cause = null. Review of 60df881e..69523e6e: \"the range\" fails 5 of 5 with 400 ms on each read",
        "reference": "https://github.com/ddinkov10/celetis/issues/373"
      },
      "inference": "The implementer read an assertion after the poll as a wait. The assertion was true before the poll, so it waited for nothing. Not certain.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "69523e6e"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "0034b9b3-5c96-438a-962e-aec9226e9f2e",
      "requestDigest": "717b55987aa836772da1bdf0d89b4be584f0c8b488435b8633932cc412ab2f44",
      "date": "2026-12-30",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #373; claude child opus/high\n\nEdit (reviewer rule: correct a proposal that has evidence and a general rule, and keep its facts apart from its inference). The incident is observed. This review read the commits 69523e6e and 84b97128: the first corrects one test, and the second adds the waits to \"a read that failed\" and \"the range\" that the first report did not have. The verification comment of issue #373 records the same three tests and 10 of 10 passes with answers 400 ms slower after the repair. The failed runs of the delayed copy were read only as the retained excerpt. No active lesson states this rule: compare-each-red-failure-with-its-named-cause covers a test that must fail before a repair, and name-a-cause-only-from-two-probes-that-differ-in-that-one-factor covers the cause of a difference. The edit adds that the delayed copy is never staged and is deleted after the run, and that a new wait must not be true before the poll. The cause stays an inference. The rule widens no permission, weakens no check, and adds no network or credential act.",
      "related": [
        "delay-each-mocked-answer-once-before-a-claim-that-no-read-is-in-flight"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "Proposed, not built: a switch of the shared scene in tests/browser/scene.ts that delays each mocked answer for one run of the browser tests, so a test that checks before its answer fails. Limit: a test file with its own route or its own poll helper, such as tests/browser/queue.test.ts, needs the same switch.",
        "owner": "the maintainer of ddinkov10/celetis",
        "incidents": [
          "61DDE86D-8216-41AC-90E1-5495AC1EDF75"
        ]
      }
    }
  ]
}
---
# Delay each mocked answer once before a claim that no read is in flight

## What happened

A browser test failed once in 418 because a poll joined a read that was still in flight. The fix task corrected that test and judged each other poll of two files by reading. The report called one poll safe. A copy of that file with each mocked answer 400 ms slower failed 10 of 10 times. The review found one more poll in the other file that failed 5 of 5 times. A second round corrected both.

## Root cause

Inference: an assertion after a poll looks like a wait for its answer. When the assertion is true before the poll, it waits for nothing. This is not visible at the usual speed of a mocked answer.

## Fix

Proposed: run a copy of the whole file one time with a delay on each mocked read. Keep the copy untracked, and delete it after the run: a tracked copy beside the browser tests is a browser test of the project. An assertion that is already true before the poll is no wait. Wait for a sign that only the new answer gives, or for the answer itself. The rule stays text for now, because the delay is a probe and no part of the test. A check in code is possible: a switch of the shared scene that delays each mocked answer.

## Rule

Applies when a task corrects a race between a poll and a read in a browser test, or states that a poll of a test file has no such race. Action: copy the whole test file, delay each mocked answer of the polled route (for example by 400 ms), and run the copy one time. Stage no copy, and delete it after the run. Correct each test that fails there with a wait that the state before the poll does not satisfy. Check: the report names the delayed copy and its result for each test file that the claim covers, and no claim rests on reading only.

## Related lessons

- [[compare-each-red-failure-with-its-named-cause]]
- [[name-a-cause-only-from-two-probes-that-differ-in-that-one-factor]]
