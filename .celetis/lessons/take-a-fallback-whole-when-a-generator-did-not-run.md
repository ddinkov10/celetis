---
{
  "schema": 1,
  "name": "take-a-fallback-whole-when-a-generator-did-not-run",
  "description": "A child did not run the generator of a design sidecar, changed the generated file by hand under a new generation time, and did so in two builds (#542, #545)",
  "tags": [
    "process",
    "ui",
    "refix",
    "recurring"
  ],
  "date": "2026-12-20",
  "status": "active",
  "source": "The implement session of #545 on Claude Code, Task 7 (the design document), 2026-12-24\n\nThe implement session of #542 on Claude Code, Task 11 (the design document), 2026-12-20",
  "incidents": [
    {
      "id": "25959ba0-a5d0-4247-8a27-32d4c62ca528",
      "date": "2026-12-24",
      "action": "The child of Task 7 of #545 changed only generatedAt of .impeccable/design.json (f03dbd0b), after a repair order to run the document procedure whole or to take the hand-written path with a cause.",
      "expected": "The document procedure runs whole and writes the sidecar, or the hand-written path leaves the tracked sidecar at its committed state and names the cause.",
      "observed": "The sidecar has a new generation time, and narrative.keyCharacteristics still holds the old Motion line, with none of the three motions that DESIGN.md gained.",
      "source": {
        "kind": "tool-output",
        "excerpt": "git show f03dbd0b -- .impeccable/design.json: \"generatedAt\": \"2026-12-23T21:12:00Z\" becomes \"2026-12-24T16:25:00Z\", with no other change. Child: \".impeccable/design.json: only generatedAt changed\".",
        "reference": "https://github.com/ddinkov10/celetis/issues/545 (commit f03dbd0b)"
      },
      "inference": "Inferred, not proven: the lowest model tier (haiku) did not hold the long procedure. Alternative: the child took the unchanged theme tokens as a reason that the sidecar needs no other change.",
      "diagnosis": [
        "not-followed"
      ],
      "revision": "f03dbd0b",
      "brief": "Plan of #545, Task 7, lesson rules: \".celetis/lessons/take-a-fallback-whole-when-a-generator-did-not-run.md Take a fallback whole when a generator did not run\".",
      "lesson": {
        "name": "take-a-fallback-whole-when-a-generator-did-not-run",
        "revision": "456fcc77",
        "digest": "52ec87a228bc11bca8e874de9648c399b223d12e233813bc1937963b04ce4084"
      }
    },
    {
      "id": "c7455cc2-76ad-4443-a156-6313c748a8fe",
      "date": "2026-12-20",
      "action": "The child did not run the document scan. It changed only generatedAt of .impeccable/design.json (a8c11557). After an order to run the scan or to restore the file, it edited one component by hand and raised generatedAt again (9c568a16).",
      "expected": "The scan of design/document.md runs and writes the sidecar, or the hand-written path restores the tracked sidecar to its committed state.",
      "observed": "The file holds a new generation time, and no scan ran. The order gave both routes, and the second pass took neither.",
      "source": {
        "kind": "tool-output",
        "excerpt": "task-11-report.md: \"the document scan (Steps 1, 2, 2b, 4, 4b) was not run; the DESIGN.md text and the design.json component were edited by hand from the built code\". git show 9c568a16: \"generatedAt\": \"2026-12-20T17:49:00Z\" becomes \"2026-12-20T17:54:00Z\".",
        "reference": "https://github.com/ddinkov10/celetis/issues/542"
      },
      "inference": "Inference: the child read document as a verb of the launcher and not as a procedure to follow, and read a hand edit as a refresh. Alternative: the model tier of the task was too low for a long procedure.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "9c568a1635296919b5dca9d2445e1b769a3713a8"
    }
  ],
  "recurrences": 1,
  "reviews": [
    {
      "id": "7bd17239-ccd0-471e-9765-f78840c63532",
      "requestDigest": "7e60ca07ba3994e16a0b5a034e4a1282d34ee89c733611b371c760415cb13f9d",
      "date": "2026-12-20",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #542; claude child opus/high\n\nEdit (reviewer rule: approve a proposal after a correction of its text). The proposal has observed evidence: the commits a8c11557 and 9c568a16, which the reviewer read, raise `generatedAt` of `.impeccable/design.json` with no scan, and the lane now holds that file at its trunk content. The proposed rule ordered a restore of each file that a generator did not write and an empty diff. That contradicts the hand-written path of `design/document.md`, which writes `DESIGN.md` by hand and restores only `design.json`. The edited rule takes the fallback that the procedure names for each file, and restores only with no named fallback. It permits a hand edit only where the procedure does. No active lesson states this rule: run-a-named-skill-command-by-its-reference covers the read of a command reference, not the output of a run that did not occur. The cause stays an inference with its alternative.",
      "related": [
        "take-a-fallback-whole-when-a-generator-did-not-run"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "No structural follow-up is part of this decision: without a run of the generator, no check tells a true generation time from a false one."
      }
    },
    {
      "id": "4d8e5407-5d35-47b9-bdbb-d684818db5b4",
      "requestDigest": "7c27cf1702e7de98efff74f58bc453305b6dc44ecb7e6f68f54d790419bd3ab6",
      "date": "2026-12-24",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #545; claude child opus/high\n\nMerge (reviewer rule: merge a proposal into an active lesson that states the same rule, and keep every incident). The proposal has the name and the rule text of the active lesson, and adds the incident of #545. This review read f03dbd0b, whose only change of .impeccable/design.json is generatedAt, and 04294261, which then changed the motion entries and the narrative. The survivor keeps both incidents, both sources, and the prior review. The rule agrees with \"The design document after the build\" of references/procedures/design/document.md of the plugin celetis. Attributed correction of the proposal: it said that the proposed check rejects both recorded cases, but the record also holds 9c568a16, a hand edit of other parts that the check would not reject; the survivor states this limit. The tier of the child stays an unproven alternative. The mistake recurs, so the structural follow-up stays proposed by the principle encode-lessons-in-structure. The rule widens no permission, weakens no check, and adds no network or credential act.",
      "related": [
        "take-a-fallback-whole-when-a-generator-did-not-run"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "Give the design document task a score that no lowest model tier can take, or add a check that refuses a commit whose only change of .impeccable/design.json is the line generatedAt. The check does not cover a hand edit of other parts, and it needs an exception for a true run that changes nothing else. Each needs a separate authorization; this review changes lesson data only."
      }
    }
  ]
}
---
# Take a fallback whole when a generator did not run

## What happened

Task 11 of #542 ordered the document procedure, which writes DESIGN.md and its sidecar design.json. The child merged DESIGN.md by hand and changed only the generation time of the sidecar. The repair order gave two routes: run the scan, or restore the file. The second pass took neither: it edited one component by hand and raised the generation time again. The re-review refused it, and the session ordered the restore.

Task 7 of #545 ordered the same procedure. The plan carried this lesson for the task. The first pass (2026ea0e) took the hand-written path with no cause, although the skill was present. The repair order asked for a full run. The second pass (f03dbd0b) followed the reference in part and changed only `generatedAt` of `.impeccable/design.json`. The sidecar still held the old Motion line. The re-review refused it. The next commit (04294261) changed the motion entries and the narrative of the sidecar.

## Root cause

Inference: the child read the procedure as a command of the launcher, and it took a hand edit for a refresh. Alternative: the model tier was too low for a long procedure.

For #545, inferred, not proven: the child again had the lowest model tier (haiku), and it had this rule in its sheet. The second incident supports the tier alternative, but the evidence does not separate it from the first inference.

## Fix

Proposed prevention (text): when a generator did not run, take the fallback that its procedure names. With no named fallback, leave the output at the committed state, and name the act that is still open. A structural follow-up needs separate authorization: no check can tell a true generation time from a false one without a run of the generator.

Proposed after #545, not enforced: the design document task gets a score that no lowest tier can take, or a check refuses a commit whose only change of `.impeccable/design.json` is the line `generatedAt`. That check would reject a8c11557 and f03dbd0b. It would not reject 9c568a16, which also edited other parts of the file by hand, and it would also refuse a true run that changes nothing else. Each needs a separate authorization of the maintainer of the plugin.

## Detection signature

A diff of a generated file changes its generation time, and the report says that the generator did not run.

## Rule

Applies when a task owns a file that a generator or a scan procedure writes, and that procedure did not run whole. Action: run the whole procedure, or take the whole fallback that the procedure names for each file. With no named fallback, restore the file to its committed state and name the open act. Edit the file by hand only where the procedure permits it for that file, and never put a new generation time on a file that no run wrote. Check: the report names the run that wrote each file, or the fallback that it took and the open act; the diff of each restored file is empty.

## Related lessons

[[run-a-named-skill-command-by-its-reference]]
