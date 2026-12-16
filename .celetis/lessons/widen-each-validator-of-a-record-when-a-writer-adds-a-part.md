---
{
  "schema": 1,
  "name": "widen-each-validator-of-a-record-when-a-writer-adds-a-part",
  "description": "In #534, setup write added the owned key trunk to its record while the record validator kept a closed key list without it, so every write with a trunk field refused its own record; unit tests and the final review passed, and a Verify lab run found it",
  "tags": [
    "config",
    "test",
    "false-negative"
  ],
  "date": "2026-12-16",
  "status": "active",
  "source": "The verify session of #534 on Claude Code, Verify phase V1 lab run and fix task verify-1, 2026-12-16",
  "incidents": [
    {
      "id": "6d1f0c2e-5b7a-4e3d-9c1a-534000000001",
      "date": "2026-12-16",
      "action": "Task 2 of #534 made engine/setup.ts add the owned entry ['trunk', <branch>] to the wanted entries of .celetis.yaml (writeTrunk), without adding ['trunk'] to scopes['.celetis.yaml'].keys of engine/lib/setup/record.ts, the closed key list that validates the setup record .celetis-lock.yaml.",
      "expected": "setup write --trunk celetis-trial on a fresh clone writes .celetis.yaml with trunk, and its record validates on the write and on each later read.",
      "observed": "In a light lab on lane commit 80243a51, setup write --tracker local --hosts claude --landing merge --suite suite.ts --trunk celetis-trial exited 2 and wrote no file. A copy of the engine with ['trunk'] added gave the planned results of V1 to V9 and V11 to V14. The fix db8e925d added the key and a unit round trip test.",
      "source": {
        "kind": "tool-output",
        "excerpt": "setup: .celetis-lock.yaml: owns..celetis.yaml.keys.5: unsupported part {\"path\":[\"trunk\"]}; restore the file from Git or remove it first [exit 2]",
        "reference": "https://github.com/ddinkov10/celetis/issues/534"
      },
      "inference": "Inferred: the Task 2 brief carried list-every-producer-before-a-consumer-requires-a-new-part, whose Applies when covers a consumer that requires a new part; here a writer added a new part and a validating reader with a closed allowlist had to accept it, so the rule did not point at record.ts. The unit tests of Task 2 tested setupTrunk and planConfig apart from the record parser, so no test drove the written record through its validator. Alternative: the implementer read the rule and missed the record as a consumer. The evidence does not settle which.",
      "diagnosis": [
        "wrong-or-incomplete-rule"
      ],
      "revision": "80243a5103500b2259aa01c9687d179f09b64de3",
      "brief": "Plan of #534, Task 2 Lesson rules: `.celetis/lessons/list-every-producer-before-a-consumer-requires-a-new-part.md` List every producer of a shared input before a consumer requires a new part of it",
      "lesson": {
        "name": "list-every-producer-before-a-consumer-requires-a-new-part",
        "revision": "80243a5103500b2259aa01c9687d179f09b64de3",
        "digest": "d598628ac02ba2bafe4dcf5d5d8156765f63d37b6f939a5ee110737cc83e2c24"
      }
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "c5d27e94-1a3f-4b68-8e0c-7f92b4a61d38",
      "requestDigest": "da97fbb5689fed0e4cddbe4b707428168953da124d205b9c16f0ad9a6b347e6c",
      "date": "2026-12-16",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #534; claude child opus/high\n\nApprove (reviewer rules: approve a proposal that no rule rejects, merges, replaces, or skips). The proposal has observed tool-output evidence: in a lab run of the lane engine at 80243a51, setup write with --trunk exited 2 with \"owns..celetis.yaml.keys.5: unsupported part {\"path\":[\"trunk\"]}\" and wrote no file. The reviewer confirmed in the lane that fix commit db8e925d is on the branch and that engine/lib/setup/record.ts now lists ['trunk'] in the keys of .celetis.yaml. Its rule states applicability, action, and check, and the body keeps the cause as an inference with its alternative. No active lesson states the same rule: list-every-producer-before-a-consumer-requires-a-new-part covers each producer when a consumer starts to require a part, and this rule covers each validating reader when a writer starts to emit a part, the converse direction; find-every-caller-of-a-refusal-before-claiming-an-input-now-passes covers a removed refusal. The rules are compatible, so the new lesson links the producer lesson and replaces none. No live or historical lesson holds its incident. The test that the rule asks for can pass the written output to the validator in memory, so it agrees with the unit test rules of AGENTS.md. The rule widens no permission, weakens no check, and adds no network or credential act.",
      "related": [
        "widen-each-validator-of-a-record-when-a-writer-adds-a-part"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The proposal proposes no structural check: which reader validates which output is a judgment of the code path."
      }
    }
  ]
}
---
# Widen each validator of a record when a writer adds a part

## What happened

Task 2 of #534 made `setup write` add the owned key `trunk` of `.celetis.yaml` to the entries that setup records in `.celetis-lock.yaml`. The record validator in `engine/lib/setup/record.ts` accepts only the keys of a closed list per file, and that list had no `trunk`. Each `setup write` with a trunk field refused its own record: `owns..celetis.yaml.keys.5: unsupported part {"path":["trunk"]}`, exit 2, no file written. The unit tests and the final review of the build passed. The Verify phase found it in a lab run of the lane engine (V1, step 2). Fix task verify-1 (db8e925d) added the key and a unit test that writes and reads back a record with that key.

## Root cause

Inferred: the Task 2 brief carried `list-every-producer-before-a-consumer-requires-a-new-part`. Its rule covers a consumer that starts to require a new part. Here a writer added a part, and a reader with a closed allowlist had to accept it, so the rule did not name the record validator. The tests of Task 2 checked the trunk decision and the planned entries, but no test drove the written record through its validator. Alternative: the implementer applied the rule and missed the record as a reader. The evidence does not settle which.

## Fix

Proposed, text only: when a change makes a writer emit a new key, field, or entry kind into a record, file, or message, list each reader that validates it against a closed list (an allowlist, a strict schema, a scope table), widen each one in the same change, and add a test that drives the written output through each such reader. A structural check is not proposed: which reader validates which output is a judgment of the code path.

## Detection signature

A write that refuses its own output with a line such as `unsupported part`, `unrecognized key`, or `not an option` that names the new part.

## Rule

Applies when a change makes a writer emit a new part (a key, a field, an entry kind, an argument) into a record, a file, or a message that a reader validates against a closed list. Action: search for each reader of that output that validates it (an allowlist, a strict schema, a scope table), widen each one in the same change, and add one test that passes the real written output through each such reader. Check: a test or a probe writes the new part with the real writer and reads it back with each listed validator, and it passes; a search for the validators of that output names none that the list leaves out.

## Related lessons

[[list-every-producer-before-a-consumer-requires-a-new-part]]
