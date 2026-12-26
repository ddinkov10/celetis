---
{
  "schema": 1,
  "name": "let-the-reader-pace-the-writer-in-a-test-of-limited-read-tries",
  "description": "Two repairs of a race test of #613 kept a wall-clock pause in the writer, and the test still failed on a loaded machine",
  "tags": [
    "test",
    "false-negative",
    "refix"
  ],
  "date": "2026-12-26",
  "status": "active",
  "source": "The implement session of #613 on Claude Code, final fix wave 1, 2026-12-26",
  "incidents": [
    {
      "id": "613-final-fix-1-writer-pause",
      "date": "2026-12-26",
      "action": "Two repairs of the \"beside a writer\" cases of tests/integration/record-reads.test.ts kept a fixed 100 ms pause of the writer. The second one also waited for 1000 reads.",
      "expected": "The file passes on each run, because the product reads again up to 3 times.",
      "observed": "The first repair failed 2 of 10 runs in sequence. The second failed 1 of 10 in sequence and 1 of 16 in parallel.",
      "source": {
        "kind": "tool-output",
        "excerpt": "Under load: \"Expected: >= 1000 Received: 680\", then \"the record changed during the read\". After the reader paced the writer (4779d03c): 10 of 10 in sequence and 16 of 16 in parallel.",
        "reference": "https://github.com/ddinkov10/celetis/issues/613"
      },
      "inference": "Inferred: a wall-clock pause does not limit the replaces during one read when the machine is slow.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "4779d03ce4379579e006ad2f5d90f399f27c2e1e"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "04aea30a-53b0-4d9a-ae02-d33e95289315",
      "requestDigest": "fee1c448298a341bd82a7139c5d0e3e56e615f882199df6d2d32b679cca01a1f",
      "date": "2026-12-26",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #546; claude child opus/high\n\nApprove under the reviewer rules: the incident is observed tool output (failed runs of two repairs with a wall-clock pause, then 10 of 10 and 16 of 16 after the reader paced the writer), and commit 4779d03c holds that repair. The rule states applicability, action, and check. It weakens no check: it sets a floor for the reads and for the replaces, and it requires that the test still fails on code with no new read, as test-behavior-not-implementation asks. No active or historical lesson states it; check-a-lock-free-read-against-a-live-writer covers the design of a read against a live write, not the pace of a test writer.",
      "related": [
        "let-the-reader-pace-the-writer-in-a-test-of-limited-read-tries"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "Commit 4779d03c of #613 paces the writer in tests/integration/record-reads.test.ts. No check can tell a paced writer from a timed one, so the rule stays text."
      }
    }
  ]
}
---
# Let the reader pace the writer in a test of limited read tries

## What happened

A test of #613 read a record beside a writer that replaced it each 5 ms, and required no error from a reader with 3 tries. It failed in 2 of 9 runs on a loaded machine. Two repairs with a 100 ms pause still failed.

## Root cause

Inferred: a pause in wall-clock time does not limit how many replaces fall in one read when the machine is slow, so a loaded machine can use up the tries.

## Fix

Proposed: the reader asks the writer for each replace, and at most one replace is open during a read. Commit 4779d03c does this. The rule remains text, because no check can tell a paced writer from a timed one.

## Rule

Applies when a test runs a reader with a limited number of tries beside a writer and requires no error. Let the reader ask for each replace, with at most one open during a read, and set a floor for the reads and for the replaces. Use no wall-clock pause as the limit. Check: the test passes 10 times in sequence and in parallel runs, and it fails on the code with no new read.
