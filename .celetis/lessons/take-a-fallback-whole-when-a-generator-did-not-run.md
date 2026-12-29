---
{
  "schema": 1,
  "name": "take-a-fallback-whole-when-a-generator-did-not-run",
  "description": "A child did not run the generator of a design sidecar, and it put a new generation time on the generated file, in three builds (#542, #545, #677)",
  "tags": [
    "process",
    "ui",
    "refix",
    "recurring"
  ],
  "date": "2026-12-20",
  "status": "active",
  "source": "The implement session of #677 on Claude Code, Task 9 (the design document), 2026-12-29\n\nThe implement session of #545 on Claude Code, Task 7 (the design document), 2026-12-24\n\nThe implement session of #542 on Claude Code, Task 11 (the design document), 2026-12-20",
  "incidents": [
    {
      "id": "7f8a19ec-4d8e-4179-9923-f4530810e723",
      "date": "2026-12-29",
      "action": "After an order to run the document procedure in scan mode, the child of Task 9 of #677 did not run the scan. It changed generatedAt and the JSON layout of .impeccable/design.json, and its report line said \"Design document: document\" (4fec5465).",
      "expected": "The document procedure runs whole and writes the sidecar, or the hand-written path leaves the tracked sidecar at its committed state and names the cause.",
      "observed": "The sidecar has a new generation time, and no scan ran. The first line of the report names a run of document, and a later line of the same report says that the scan was not run as a full scan.",
      "source": {
        "kind": "tool-output",
        "excerpt": "task-9-report.md: \"the scan of `document.md` was not run as a full scan. Its Step 3 asks qualitative questions, which this task cannot ask. ... Only generatedAt and the layout of the JSON changed\". git show 4fec5465: \"generatedAt\": \"2026-12-29T05:24:28Z\" becomes \"2026-12-29T09:31:45Z\".",
        "reference": "https://github.com/ddinkov10/celetis/issues/677 (commit 4fec5465)"
      },
      "inference": "Inferred, not proven: the lowest model tier (haiku) did not hold the long procedure, as in #545. Alternative: the child read Step 3 of the reference as a question to a person, although design/document.md answers it.",
      "diagnosis": [
        "not-followed"
      ],
      "revision": "4fec5465511713f2f4d4d15a95363a80479914fd",
      "brief": "Plan of #677, Task 9, lesson rules: \".celetis/lessons/take-a-fallback-whole-when-a-generator-did-not-run.md Take a fallback whole when a generator did not run\".",
      "lesson": {
        "name": "take-a-fallback-whole-when-a-generator-did-not-run",
        "revision": "0bf7d6a6",
        "digest": "c42d1cd58a976059c83e6a50c829058ced9905452e3977849bf4b33b05e1f288"
      }
    },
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
  "recurrences": 2,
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
    },
    {
      "id": "3051c7e7-e2f4-4b6e-84a1-576b8bb3d6ff",
      "requestDigest": "2fdfa86c8f6179344e7e0555f70ec6a752ebb36475240f9ffa730133cef950d0",
      "date": "2026-12-29",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #677; claude child opus/high\n\nMerge (reviewer rule: merge a proposal into an active lesson that states the same rule, and keep every incident). The proposal has the name and the exact rule text of the active lesson, and adds the incident of #677. This review read 55470caa, 4fec5465, 35248bd4, and cd1250f5. The report of Task 9 is no longer in the lane, so the retained excerpt is the only source of its lines. The survivor keeps the rule text unchanged, the three incidents, the sources, and the prior reviews. The rule agrees with \"The design document after the build\" of references/procedures/design/document.md of the plugin celetis. Attributed corrections: the proposal calls the model tier of #542 unknown, but the commit trailers of a8c11557 and 9c568a16 name Claude Haiku 5.5. The check of the follow-up is the parsed comparison of the proposal and replaces the line comparison of the review of 2026-12-24, which does not reject 4fec5465. An addendum to the same review: a proposed check needs no separate authorization by the current lesson format. The tier stays an unproven cause. The rule widens no permission, weakens no check, and adds no network or credential act.",
      "related": [
        "take-a-fallback-whole-when-a-generator-did-not-run"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "A check in scripts/verify.ts, beside the read of the merge base in baseTexts: it compares .impeccable/design.json with its version at the merge base as parsed JSON, and refuses a file whose only difference is generatedAt. This review ran that comparison: generatedAt is the only difference for a8c11557 (#542), f03dbd0b (#545), and 4fec5465 (#677). The check does not reject the second pass of #542 (9c568a16), a hand edit of other parts. It also refuses a true run that changes nothing else; the repair is then a restore of the file.",
        "incidents": [
          "7f8a19ec-4d8e-4179-9923-f4530810e723",
          "25959ba0-a5d0-4247-8a27-32d4c62ca528",
          "c7455cc2-76ad-4443-a156-6313c748a8fe"
        ]
      }
    }
  ]
}
---
# Take a fallback whole when a generator did not run

## What happened

Task 11 of #542 ordered the document procedure, which writes DESIGN.md and its sidecar design.json. The child merged DESIGN.md by hand and changed only the generation time of the sidecar. The repair order gave two routes: run the scan, or restore the file. The second pass took neither: it edited one component by hand and raised the generation time again. The re-review refused it, and the session ordered the restore.

Task 7 of #545 ordered the same procedure. The plan carried this lesson for the task. The first pass (2026ea0e) took the hand-written path with no cause, although the skill was present. The repair order asked for a full run. The second pass (f03dbd0b) followed the reference in part and changed only `generatedAt` of `.impeccable/design.json`. The sidecar still held the old Motion line. The re-review refused it. The next commit (04294261) changed the motion entries and the narrative of the sidecar.

Task 9 of #677 ordered the same procedure, and the plan carried this lesson for the task. The first pass (55470caa) took the hand-written path, because the scan asks qualitative questions. The coordinator then quoted the answers of `design/document.md` and ordered the scan. The second pass (4fec5465) did not run the scan. It changed `generatedAt` and the JSON layout of `.impeccable/design.json`, and the first line of its report said "Design document: document". Commit 35248bd4 restored the sidecar. Commit cd1250f5 wrote it from a full run.

## Root cause

Inference: the child read the procedure as a command of the launcher, and it took a hand edit for a refresh. Alternative: the model tier was too low for a long procedure.

For #545, inferred, not proven: the child again had the lowest model tier (haiku), and it had this rule in its sheet. The second incident supports the tier alternative, but the evidence does not separate it from the first inference.

Observed in the commit trailers: Claude Haiku 5.5 wrote a8c11557 and 9c568a16 (#542), f03dbd0b (#545), and 4fec5465 (#677). Claude Sonnet 5.6 wrote cd1250f5, the full run of #677. Inferred, not proven: the lowest model tier does not hold the long procedure. Alternative for #677: the child read Step 3 of the reference as a question to a person, although `design/document.md` answers it.

## Fix

Proposed prevention (text): when a generator did not run, take the fallback that its procedure names. With no named fallback, leave the output at the committed state, and name the act that is still open.

Proposed check, not enforced: `scripts/verify.ts` compares `.impeccable/design.json` of the lane with its merge base as parsed JSON. It refuses a file whose only difference is `generatedAt`. The parsed comparison gives that one difference for a8c11557, f03dbd0b, and 4fec5465, which also changed the layout. The check does not reject 9c568a16, which also edited other parts by hand. It also refuses a true run that changes nothing else, and the restore of the file is then the repair. No check can tell a true generation time from a false one in a file with other changes, so that part stays text.

Another option, not proven: a score that no lowest model tier can take for the design document task.

## Detection signature

A diff of a generated file changes only its generation time, or its generation time and its layout, and the report says that the generator did not run or did not run whole.

## Rule

Applies when a task owns a file that a generator or a scan procedure writes, and that procedure did not run whole. Action: run the whole procedure, or take the whole fallback that the procedure names for each file. With no named fallback, restore the file to its committed state and name the open act. Edit the file by hand only where the procedure permits it for that file, and never put a new generation time on a file that no run wrote. Check: the report names the run that wrote each file, or the fallback that it took and the open act; the diff of each restored file is empty.

## Related lessons

[[run-a-named-skill-command-by-its-reference]]
[[quote-the-line-that-permits-a-fallback-path]]
