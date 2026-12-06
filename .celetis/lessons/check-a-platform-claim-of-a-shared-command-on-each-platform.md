---
{
  "schema": 1,
  "name": "check-a-platform-claim-of-a-shared-command-on-each-platform",
  "description": "A plan stated that the launcher celetis applies CELETIS_HOME, a fact of the Windows shims only, and the build wrote it into a decision record as a fact of every platform",
  "tags": [
    "platform",
    "process",
    "false-positive"
  ],
  "date": "2026-12-06",
  "status": "active",
  "source": "Final whole-branch review of the build of #443, 2026-12-06",
  "incidents": [
    {
      "id": "61edd190-2aec-48f8-b87d-54b4e55a90a7",
      "date": "2026-12-06",
      "action": "The plan of #443 (Acceptance coverage, row \"Intended behavior\" 3) said \"the launcher applies `CELETIS_HOME`\"; Task 3 wrote \"The launcher `celetis` applies `CELETIS_HOME`\" into ADR-0160 decision 12.",
      "expected": "A claim about how a command behaves on the machines of users names the platforms it was checked on, and holds on each platform that the install supports (Windows shims, and the macOS and Linux symbolic link).",
      "observed": "The Task 3 reviewer and the final reviewer found that only the Windows shims read CELETIS_HOME (engine/lib/install/installation.ts:50,60); on macOS and Linux `celetis` is a symbolic link to engine/celetis (installation.ts:373), which ignores CELETIS_HOME (ADR-0177, Alternatives considered, C).",
      "source": {
        "kind": "tool-output",
        "excerpt": "Final reviewer (opus, 2026-12-06): \"`docs/adr/0160-…:65` says \\\"The launcher `celetis` applies `CELETIS_HOME`\\\". Only the Windows shims read `CELETIS_HOME` (`engine/lib/install/installation.ts:50,60`). On macOS and Linux, `celetis` is a symbolic link to `engine/celetis`.\"",
        "reference": "https://github.com/ddinkov10/celetis/issues/443 (fix commit 6537bb7)"
      },
      "inference": "Inferred: the plan session and Task 3 took the launcher behavior from the Windows install (the machine of the session) and from the shim code, and checked no other platform branch of the install. Alternative: the claim came from the root-cause text \"This includes CELETIS_HOME\", copied without a source read.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "5179582"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "03fb79d2-aa4a-4ac5-9847-2207afd5583a",
      "requestDigest": "abf1dca4e611ef6af6905b4105cecbf5e59efd67580735134882a9be1edffd88",
      "date": "2026-12-06",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #443; claude child opus/high\n\nEdit, then approve, under the reviewer rules. The proposal has observed tool-output evidence from the final review of #443: only the Windows shims read CELETIS_HOME (engine/lib/install/installation.ts:50,60, confirmed in the lane), and on macOS and Linux the launcher is a symbolic link (installation.ts:373) that ADR-0177 says ignores CELETIS_HOME. Its rule states applicability, action, and check, widens no permission, weakens no check, and adds no network or credential act. It is kept apart from list-the-sites-before-a-document-claims-every-site: that rule applies to a claim that states every site, and this rule applies to an unqualified behavior claim of an installed command, with a different trigger. The edit moves the source-line evidence from the sentence to the report of the task, because the skill record-architecture-decisions states what the code does only as far as the why needs it, and adds a link to the related lesson. The cause stays labeled as inference.",
      "related": [
        "check-a-platform-claim-of-a-shared-command-on-each-platform"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text: no static check can tell a platform claim in prose. This review changes lesson data only."
      }
    }
  ]
}
---
# Check a platform claim of a shared command on each platform

## What happened

The plan of #443 said that the launcher `celetis` applies `CELETIS_HOME`. Task 3 wrote that sentence into ADR-0160 decision 12. The Task 3 review and the final review found that only the Windows shims read `CELETIS_HOME` (`engine/lib/install/installation.ts:50,60`). On macOS and Linux, `celetis` is a symbolic link to `engine/celetis` (`installation.ts:373`), and ADR-0177 states that this link ignores `CELETIS_HOME`. The fix wave (commit 6537bb7) replaced the sentence.

## Root cause

Inferred: the session ran on Windows and read the shim code, and no step read the other install branch. The plan step and the record step had no rule that a platform claim names the platforms it was checked on. Uncertain: the claim can also come from the root-cause text, copied with no source read.

## Fix

Proposed, not enforced: before a plan, a record, or a document states how a shared command or launcher behaves on a user machine, read each platform branch of the code that makes it (for example each install form), and write the claim per platform or for the common part only. This stays text: no static check can tell a platform claim in prose.

## Rule

Applies when a plan, a decision record, or a document states how an installed command, a launcher, or a shim behaves on the machines of users. Action: list the platform branches of the code that installs or runs it, read each one, and write the claim only for the platforms where it holds, or name the exception. Check: the report of the task names, for each platform that the sentence covers, the source line that was read, and no platform branch of the code contradicts the sentence.

## Related lessons

[[list-the-sites-before-a-document-claims-every-site]]
