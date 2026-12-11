---
{
  "schema": 1,
  "name": "run-again-each-probe-that-calls-an-interface-that-a-fix-changes",
  "description": "A final-review fix of #482 changed the signature of removeLocalOrder and ran again only the probes of the setup tasks, so the Task 2 probe that calls the function stayed stale until Verify",
  "tags": [
    "test",
    "refix",
    "process"
  ],
  "date": "2026-12-11",
  "status": "active",
  "source": "The verify session of #482 on OpenCode, renewal of the build probes on HEAD dd22bf15, 2026-12-11",
  "incidents": [
    {
      "id": "cfb78ba1-23c9-473b-b178-6634cca59de6",
      "date": "2026-12-11",
      "action": "The final-review fix of #482 (commit 206d1bfb) changed removeLocalOrder(checkout: {main, common}) of engine/lib/agent/order.ts to removeLocalOrder(main: string), and ran again the lock and setup probes (482-final-fix/t3-final.txt, t4-final.txt), but not the Task 2 probe order.ts, which calls the function.",
      "expected": "After a fix changes a function signature, each untracked probe that calls that function runs again on the new code, and the task report names its result.",
      "observed": "In Verify, on HEAD dd22bf15 in lab celetis-lab-551c3f, order.ts failed one case on the old call form. After the four calls passed checkout.main, all 29 cases passed, so the product behavior was correct and only the probe evidence was stale.",
      "source": {
        "kind": "tool-output",
        "excerpt": "FAIL removeLocalOrder: removes the file; with no file creates nothing: The \"paths[0]\" property must be of type string, got object",
        "reference": "https://github.com/ddinkov10/celetis/issues/482"
      },
      "inference": "Inferred: the fix session chose the probes to run again by the task that owned the changed caller (setup.ts, Tasks 3 and 4), not by a search for each call of the changed function. Not checked: the transcript of the fix session, which could show a reason to skip order.ts.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "206d1bfb"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "db7c4d4d-fedf-4b9a-9a34-fa6d004d6aeb",
      "requestDigest": "c86daa45c48d2b0e686a466d3ab7b828f8939da32fd3c98055620c0ff70aa870",
      "date": "2026-12-11",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #482; opencode child anthropic/claude-opus-5-5/high\n\nApprove (reviewer rules): the incident is observed tool output (in Verify of #482 on HEAD dd22bf15, the Task 2 probe order.ts failed one case with `The \"paths[0]\" property must be of type string, got object` after the final-review fix 206d1bfb changed the signature of removeLocalOrder, and all 29 cases passed after its four calls took the main path). The rule states applicability (a fix changes the signature of a function), action (search each untracked probe of the build for the name and run each match on the new code), and check (the report names each matched probe and its result on the fix commit). It widens no permission, weakens no check or gate, and adds no network or credential act. It agrees with review-evidence.md, \"Repairs and disposition\" (\"Renew evidence invalidated by changed code\"), with the implement skill, and with AGENTS.md (the probes stay untracked; ADR-0029). No live or historical lesson holds its incident or states its rule: confirm-a-check-can-still-fail-after-its-input-moves covers a check that can no longer refuse, and check-retained-verification-fixtures-against-current-boundaries covers fixture topology. The body keeps the inferred cause and its alternative (an unread fix transcript) apart from the facts.",
      "related": [
        "run-again-each-probe-that-calls-an-interface-that-a-fix-changes"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text: the probes are untracked files that no gate job or type check reads."
      }
    }
  ]
}
---
# Run again each probe that calls an interface that a fix changes

## What happened

The final-review fix of #482 (commit 206d1bfb) changed `removeLocalOrder` of `engine/lib/agent/order.ts` from a checkout object to the main path. The fix ran again the probes of the lock and setup tasks. It did not run again the Task 2 probe `order.ts`, which calls `removeLocalOrder`. In Verify, on HEAD dd22bf15, `order.ts` failed one case: `The "paths[0]" property must be of type string, got object`. After its four calls passed the main path, all 29 cases passed.

## Root cause

Inferred: the fix chose the probes to run again by the task of the changed caller, not by a search for each call of the changed function. Alternative: the fix session had a reason to skip `order.ts` that its transcript would show. The transcript was not read.

## Fix

Proposed prevention, not proven enforcement: before a fix reports, search the probe folder of the build for each name whose signature the fix changed, and run each probe that matches. The rule stays text, because the probes are untracked files outside the gate (ADR-0029), so no type check or gate job reads them.

## Rule

When a fix changes the signature of a function, search each untracked probe of the build for the function name before the report. Run each probe that calls it on the new code. Check: the task report names each matched probe and its result on the commit of the fix.

## Related lessons

[[confirm-a-check-can-still-fail-after-its-input-moves]]
