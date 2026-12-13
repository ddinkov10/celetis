---
{
  "schema": 1,
  "name": "probe-each-file-type-when-the-presence-of-a-path-loosens-a-guard",
  "description": "A start check took any entry at the Codex rules path as the rules file, so a directory or a dangling link turned a refusal into a silent pass",
  "tags": [
    "false-negative",
    "config",
    "test"
  ],
  "date": "2026-12-13",
  "status": "active",
  "source": "Build of https://github.com/ddinkov10/celetis/issues/484, final whole-branch review and its fix (a7faf1e)",
  "incidents": [
    {
      "id": "dd400e1f-1e48-4c21-8be8-b247521dd83c",
      "date": "2026-12-13",
      "action": "Task 2, Step 5 of the plan of #484 ordered `lstat` to find out if `.codex/rules/celetis.rules` exists, and counted each success as \"the rules file exists\". The implementer built it, and the pre-flight scan and the task review accepted it.",
      "expected": "The spec row \"A missing or invalid item of the host part, when setup never wired that host | Stop\" holds for a directory and for a dangling link at that path. Only a rules file of the owner gives the exception.",
      "observed": "At bee3078, `requireWired` let a Codex session start with a directory or a dangling link at the path and no Codex entry in the setup record. The base c4ca9ee refused both.",
      "source": {
        "kind": "tool-output",
        "excerpt": "absent: REFUSED ... | regular file of the owner: PASSES | directory: PASSES | dangling link: PASSES (probe of requireWired at bee3078); after a7faf1e: directory: REFUSED ... is no regular file | dangling link: REFUSED ... is a symbolic link",
        "reference": "https://github.com/ddinkov10/celetis/issues/484"
      },
      "inference": "The unit tests take the presence as a boolean input (`rulesThere`), so no test reached the file read that computes it, and the plan named a call in place of the property \"regular file\". Not distinguished: the plan author can have chosen `lstat` to count a link of the owner.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "bee30788205b338c0ef51a1c83248a80864672e8"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "ef121572-1429-4037-b0e8-4de34aa79828",
      "requestDigest": "a77a8a3b315f3f197ea772721503fea366d83a5eaae244ab962a15c3c2706b24",
      "date": "2026-12-13",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #484; claude child opus/high\n\nApprove (reviewer rules: approve a proposal that no rule rejects, merges, replaces, or skips). The evidence is retained tool output, and commit a7faf1e agrees with it: the read of the Codex rules path changed from lstat to stat with isFile(), and each error counts as not there. This review did not run the probe again. No live or historical lesson holds the incident or states the rule. The rule states applicability (the presence of a file loosens a check), action (name the property and read it, with each error on the strict side), and check (a probe of the whole check with five path shapes). It makes a check stricter, widens no permission, and agrees with the principles boundary-discipline and test-behavior-not-implementation. The cause stays labeled as inference with its alternative.",
      "related": [
        "probe-each-file-type-when-the-presence-of-a-path-loosens-a-guard"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text, because it needs judgment to find which reads loosen a guard. This decision requires no structural follow-up."
      }
    }
  ]
}
---
# Probe each file type when the presence of a path loosens a guard

## What happened

The plan of #484 let a Codex rules file of the owner count as "setup wired Codex", and it ordered `lstat` for that read. `lstat` succeeds for a directory and for a dangling link. The finding about such a path then became a suggestion, and the start check passed with no message. The unit tests of the sort passed, because they take the presence as a boolean. The final review ran `requireWired` on five path shapes and found two wrong passes. The fix reads `stat` and counts only `isFile()`.

## Root cause

Inference, not proven: the plan named a call (`lstat`) in place of the property that the spec needs (a file exists), and the tests of the pure sort stopped at the boolean, so no check reached the read. Alternative: the author chose `lstat` on purpose to count a link of the owner, and did not think of a dangling one.

## Anti-pattern

```ts
const there = await lstat(path).then(() => true, () => false);
```

## Fix

Proposed, not enforced: the rule stays text, because which reads loosen a guard needs judgment. A plan that names such a read names the property (a regular file, readable) and one probe with each path shape.

## Rule

Applies when code or a plan lets the presence of a file loosen a check (a refusal becomes a pass, a warning, or a suggestion). Action: state the property that the rule needs, for example "a regular file", and read that property (`stat` and `isFile()`), with each error on the strict side. Check: a probe of the whole check, not of the pure function behind it, runs with the path absent, a regular file, a directory, a dangling link, and a link to a file, and only the shapes that the rule names pass.
