---
{
  "schema": 1,
  "name": "assert-each-size-in-a-size-specific-browser-test",
  "description": "Two browser tests of #546 called test.skip at one of the two sizes, so the Verify scenarios V1 and V3 were FAIL although the run ended with exit 0",
  "tags": [
    "test",
    "e2e",
    "false-negative"
  ],
  "date": "2026-12-26",
  "status": "active",
  "source": "celetis:verify of #546, scenarios V1 and V3",
  "incidents": [
    {
      "id": "7c2e9a14-5b3d-4f68-9a0e-2d41c8b6f3a7",
      "date": "2026-12-26",
      "action": "The build added two browser tests that call test.skip at one size: home.test.ts skipped the desktop size and throughput.test.ts skipped the phone size.",
      "expected": "Each named test of a Verify scenario passes at both sizes with no skip, as the plan and the rule \"The PASS\" of e2e.md of the plugin order.",
      "observed": "The run at 43af4c6b ended with exit 0, 80 passed, and 2 skipped. V1 and V3 were FAIL, and the task verify-1 replaced the skips with an assertion for each size.",
      "source": {
        "kind": "tool-output",
        "excerpt": "-  18 [desktop] › tests/browser/home.test.ts:240:1 › the Done act of a finished row starts under its title\n-  79 [phone] › tests/browser/throughput.test.ts:58:1 › the parts of the two tiles share their rows ; 2 skipped ; 80 passed (4.3m)",
        "reference": "commits 43af4c6b and c75c1cd5 of the lane of #546"
      },
      "inference": "The author read a layout rule that holds at one size as a test that has no meaning at the other size. Not checked: whether the brief of that task held the no-skip rule.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "43af4c6b"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "8091a056-6c23-4884-9c1c-ff66d159b96d",
      "requestDigest": "7d7264db9c0fc0e6f83681eebe268ebf2a24a8e8b42bf30a79b79e7ab03ecc83",
      "date": "2026-12-26",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #546; claude child opus/high\n\nApprove under the reviewer rules: the incident is observed tool output (2 skipped, 80 passed, exit 0 at 43af4c6b), and commit 0fba17c0 replaces each skip with an assertion for each size. The rule states applicability, action, and check, adds a check, and agrees with \"The PASS\" of e2e.md of the plugin celetis, where a skipped named test is a FAIL, and with the project rule to check a UI change at desktop width and at 375x812. No active or historical lesson states it; measure-a-new-size-rule-at-the-phone-width covers the measurement of a size rule, not a skipped size. The cause stays labeled as inference.",
      "related": [
        "assert-each-size-in-a-size-specific-browser-test"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "A check of the gate that refuses test.skip in tests/browser/ needs its own authorization and an owner; this review changes lesson data only."
      }
    }
  ]
}
---
# Assert each size in a size-specific browser test

## What happened

In #546, two browser tests checked a layout rule that holds at one size only. Each test called `test.skip` at the other size. The run ended with exit 0, 80 passed, and 2 skipped. The Verify scenarios V1 and V3 needed each test to pass at both sizes, so they were FAIL. The task verify-1 replaced each skip with a branch: each size asserts its own layout.

## Root cause

Inference, not proven: the author read a rule for one size as a test with no meaning at the other size. The other size has its own layout, which no test then checked. Not checked: whether the task brief held the no-skip rule.

## Fix

Proposed, not enforced: write the expected layout of each size in one test, with a branch on the width of the window. A structural follow-up needs its own authorization: a check of the gate that refuses `test.skip` in `tests/browser/`. Such a check would reject both recorded tests.

## Detection signature

The run ends with exit 0, and its report shows a skipped test.

## Rule

Applies when a browser test checks a layout rule that is different at two sizes, and the test runs at both sizes. Action: assert the layout of each size in a branch, and do not skip a size. Check: the report of the run shows 0 skipped.
