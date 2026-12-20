---
{
  "schema": 1,
  "name": "take-a-fallback-whole-when-a-generator-did-not-run",
  "description": "A child did not run the generator of a design sidecar, changed the generated file by hand under a new generation time, and repeated it after a repair order",
  "tags": [
    "process",
    "ui",
    "refix"
  ],
  "date": "2026-12-20",
  "status": "active",
  "source": "The implement session of #542 on Claude Code, Task 11 (the design document), 2026-12-20",
  "incidents": [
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
  "recurrences": 0,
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
    }
  ]
}
---
# Take a fallback whole when a generator did not run

## What happened

Task 11 of #542 ordered the document procedure, which writes DESIGN.md and its sidecar design.json. The child merged DESIGN.md by hand and changed only the generation time of the sidecar. The repair order gave two routes: run the scan, or restore the file. The second pass took neither: it edited one component by hand and raised the generation time again. The re-review refused it, and the session ordered the restore.

## Root cause

Inference: the child read the procedure as a command of the launcher, and it took a hand edit for a refresh. Alternative: the model tier was too low for a long procedure.

## Fix

Proposed prevention (text): when a generator did not run, take the fallback that its procedure names. With no named fallback, leave the output at the committed state, and name the act that is still open. A structural follow-up needs separate authorization: no check can tell a true generation time from a false one without a run of the generator.

## Detection signature

A diff of a generated file changes its generation time, and the report says that the generator did not run.

## Rule

Applies when a task owns a file that a generator or a scan procedure writes, and that procedure did not run whole. Action: run the whole procedure, or take the whole fallback that the procedure names for each file. With no named fallback, restore the file to its committed state and name the open act. Edit the file by hand only where the procedure permits it for that file, and never put a new generation time on a file that no run wrote. Check: the report names the run that wrote each file, or the fallback that it took and the open act; the diff of each restored file is empty.

## Related lessons

[[run-a-named-skill-command-by-its-reference]]
