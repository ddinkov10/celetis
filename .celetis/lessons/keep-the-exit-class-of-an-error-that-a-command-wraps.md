---
{
  "schema": 1,
  "name": "keep-the-exit-class-of-an-error-that-a-command-wraps",
  "description": "land mapped the outside-root stop of locateCheckouts to blocked (exit 6) where the other commands exit 3",
  "tags": [
    "regression",
    "process"
  ],
  "date": "2026-12-16",
  "status": "active",
  "source": "The verify session of #533 on Claude Code, scenario V2 in a light lab, 2026-12-16",
  "incidents": [
    {
      "id": "51c75273-f05b-41af-b9e9-a691a778fffa",
      "date": "2026-12-16",
      "action": "engine/land.ts execute caught each HostError of locateCheckouts that was not usage and printed it as land: blocked with exit 6; engine/lesson-store.ts did the same.",
      "expected": "land started outside the project root exits 3 with the stop line, as setup status, daemon start, and issue list do (plan V1 and V2 of #533).",
      "observed": "land 1 from the Git top exited 6 with land: blocked: celetis: this folder is outside the project root <repo>/android; start there.",
      "source": {
        "kind": "tool-output",
        "excerpt": "[exit 6] land: blocked: celetis: this folder is outside the project root <repo>/android; start there",
        "reference": "issue #533, Runtime verification comment; fix commit 288eb811"
      },
      "inference": "Inferred: the build added a new error class (prerequisite) to a shared function, and the existing catch blocks of its callers mapped every non-usage error to one class. No caller list was checked when the new error was added.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "8566f818016851a2dd2fa993cb3224ef445f47b1"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "61b3bccc-5bae-4981-8673-e21386c6d664",
      "requestDigest": "c541c920e7026027cfcdc697a7f26c462c60c186ed84fd2703955c9b8cca8948",
      "date": "2026-12-16",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #533; claude child opus/high\n\nEdit, then approve, under the reviewer rules. The incident is observed tool output of scenario V2 of #533 (land 1 outside the project root gave exit 6 with land: blocked, where setup status, daemon start, and issue list give exit 3), and fix commit 288eb811 shows the catch of land.ts and lesson-store.ts that mapped each non-usage HostError to blocked. The rule states applicability, action, and check; it widens no permission, weakens no check or gate, adds no network or credential act, and agrees with test-behavior-not-implementation, type-system-discipline, and preserve-intended-behavior. No live or historical lesson holds its incident or states its rule: check-each-caller-of-a-shared-function-against-its-no-change-constraint covers a fix that changes the behavior of a shared function for each caller, not a caller catch that changes the class of a new error. The edit only rewrites the Rule as applicability, action, and check, and replaces \"each changed caller\" with each caller, also one that the change does not edit, because the defective catch of land.ts was in a caller that the build did not edit. It adds the related lesson link. The root cause stays labeled as inferred.",
      "related": [
        "keep-the-exit-class-of-an-error-that-a-command-wraps"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text: a caller can have a real reason to map an error to its own class, so a structural check cannot decide each catch."
      }
    }
  ]
}
---
# Keep the exit class of an error that a command wraps

## What happened

The build of #533 made `locateCheckouts` stop with exit 3 (prerequisite) outside the project root. `land` caught each non-usage error of that call and printed `land: blocked: <message>` with exit 6, and `lesson-store` did the same. `setup status`, `daemon start`, and `issue list` exited 3 as the spec said. The Verify scenario V2 found it. The fix (288eb811) prints the class of the caught error and returns its code.

## Root cause

Inferred: the change added a new error class to a shared function. The catch blocks of the callers were older and mapped each error to one class. Nobody listed the callers when the new class was added.

## Fix

Each catch now keeps the code of the error. Proposed prevention: when a shared function gets a new error class, list each caller with a search and check its catch. This stays text, because a caller can have a real reason to map an error to its own class.

## Detection signature

A command prints the message of a shared stop with a prefix such as `blocked:` and an exit code that differs from the other commands for the same stop.

## Rule

Applies when a change adds an error class or an exit code to a shared function, or makes it throw an error of a class that its callers did not get before. Action: search for each caller of the function, also each caller that the change does not edit, and check that its catch keeps the class of the error, or that the spec gives that caller its own class. Check: run one command through each caller to the new stop, and compare its exit code with the code that the spec gives for that stop.

## Related lessons

[[check-each-caller-of-a-shared-function-against-its-no-change-constraint]]
