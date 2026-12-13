---
{
  "schema": 1,
  "name": "list-each-server-value-that-a-printed-line-holds",
  "description": "The Plane client limited and escaped the answer body in its error line, but printed the upload address of the server raw",
  "tags": [
    "api",
    "networking"
  ],
  "date": "2026-12-13",
  "status": "active",
  "source": "The implement session of #12 on Claude Code, Task 2, review 1, 2026-12-13",
  "incidents": [
    {
      "id": "9a437087-e252-49cd-a644-2284aa5a80ad",
      "date": "2026-12-13",
      "action": "Commit e2f5b54 sent only the answer body through printable and the 300-character limit, not the upload address.",
      "expected": "A text of the server goes through printable and stops after 300 characters.",
      "observed": "A 403 answer on an upload whose server address held the escape character (code 27) gave an error message with that raw character.",
      "source": {
        "kind": "tool-output",
        "excerpt": "Plane: POST http://h/files/<raw character 27>[31mred: HTTP 403; nothing was written: denied"
      },
      "inference": "The implementer treated the address as an input of the caller, not as server text. Uncertain: the report of the child is the only source of this cause.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "e2f5b54359b687580251a1f6ad50dc15f5e11640"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "11ff720f-3c0b-43aa-bfb8-47291fcdf7c7",
      "requestDigest": "9979a62b564cc78b4482d44be72efe6820dd56bc464b3999566e7b1a8a5afc4b",
      "date": "2026-12-13",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #508; claude child opus/high\n\nApprove (reviewer rules: approve a proposal that no rule rejects, merges, replaces, or skips). The evidence is retained tool output. This review read the code of both commits on the lane branch of #12: failure() of engine/lib/plane/client.ts at e2f5b54 printed call.url with no filter and sent only the answer text through printable and the limit, and 7fba4eb sends both through the helper shown. This review did not run the probe or the test again. No live or historical lesson holds the incident. The rule states applicability (a printed value under a rule that limits external text), action (list each value and its first origin, and filter each external one), and check (one test for each value that fails without its filter). It widens no permission, weakens no check, adds no network or credential act, and agrees with the principles boundary-discipline and test-behavior-not-implementation. It is not a merge: check-forbidden-bytes-in-each-recorded-string-family covers the accepted strings of a record validator, search-reads-outside-the-port-before-a-port-claims-one-boundary covers reads outside a port, and bound-an-untrusted-value-at-the-caller-that-has-it-not-in-a-shared-function covers the place of a limit. None lists the values of one output line by origin. The cause stays labeled as inference with its uncertainty.",
      "related": [
        "list-each-server-value-that-a-printed-line-holds"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text: the first origin of a printed value needs judgment, so no gate can check it. This review changes lesson data only."
      }
    }
  ]
}
---
# List each server value that a printed line holds, with its addresses

## What happened

Task 2 of #12 added the HTTP client of Plane. Its brief said that a text of the server goes through `printable` and stops after 300 characters. The commit e2f5b54 did this for the answer body only. The address of an upload also comes from the server (`upload_data.url`), and the error line printed it raw.

## Root cause

Inference of the implementer: the address came as an argument of the function, so it looked like an input of the caller and not like server text. The tests had no upload case for the rule.

## Fix

Proven for this case: 7fba4eb sends the address and the answer body through one helper, and an upload test fails without it. The general rule stays text, because the origin of a value needs judgment.

## Rule

Applies when: a line, a log, or a record prints a value, and a rule limits the text of an external source. Action: list each value in that line and its first origin, also addresses, names, and IDs that arrive as arguments. Send each one with an external origin through the same filter. Check: one test for each such value has a control character and fails when the filter of that value is removed.
