---
{
  "schema": 1,
  "name": "say-in-a-decision-line-that-its-item-comes-in-addition-to-the-procedure",
  "description": "The implementer of an extract pass did the one small item of a ledger decision line and left out the pass itself",
  "tags": [
    "process"
  ],
  "date": "2026-12-29",
  "status": "active",
  "source": "agent capture: build of #675, Task 5; coordinator session",
  "incidents": [
    {
      "id": "675-task5-extract-pass-not-run",
      "date": "2026-12-29",
      "action": "The implementer of Task 5 of #675 (the extract pass) folded two equal label expressions, which a For Task 5 line of the ledger named, committed 6364352b, and reported DONE_WITH_CONCERNS with no run of the extract pass.",
      "expected": "Step 1 of the task orders items 1 to 10 of \"The extract pass\": invoke impeccable, run context once, read its extract reference, and decide for each changed token and component.",
      "observed": "The report said that items 1, 2, 5, 9, and 10 were not done and that the Extract line was a manual result. A second dispatch was necessary to run the pass.",
      "source": {
        "kind": "tool-output",
        "excerpt": "Not done: the impeccable extract run (extract.md items 1, 2, 5, 9, 10). Only the fold ran. The skill's extract reference was not read and no extract command was run. Extract line above is therefore a manual result, not an extract run."
      },
      "inference": "Uncertain. The ledger line of the coordinator named one code item and did not say that it comes in addition to Step 1, so the child can have read it as the whole task. Alternative: the child, on the smallest pair (haiku/medium), stopped early.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "6364352b"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "f10f167c-58cc-4854-baa8-176055677781",
      "requestDigest": "cd8b9d3461f467b627041711d7b68bdf8b7e9d2e650345a4c4faccdf84f39080",
      "date": "2026-12-29",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #675; claude child opus/high\n\nEdit (reviewer rules): the proposal has observed tool-output evidence. The curation child read the transcript of the build session: the ledger line for Task 5 names only the fold, and the first report holds the retained excerpt. The rule states applicability, action, and check, widens no permission, weakens no check or gate, adds no network or credential act, and agrees with procedures/dispatch/task-loop.md, \"A plan task\", item 1. No live or historical lesson holds the incident. No merge applies: name-each-fixed-text-of-the-spec-in-a-repair-brief covers a text that a repair must keep. The edit gives the lesson the name of its rule, which binds the coordinator and not the implementer. It also corrects the Fix section: a check of the form of the Extract line would not reject the recorded report. The inferred cause stays apart from the facts, and the incident is unchanged. The pair haiku/medium in the inference was not checked.",
      "related": [
        "run-the-main-act-of-a-procedure-task-before-the-item-of-a-decision-line",
        "say-in-a-decision-line-that-its-item-comes-in-addition-to-the-procedure"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text. No check in code can tell from a decision line or a report that a named procedure ran. The check that the proposal considered, a valid form of the Extract line at the gate, would accept the recorded report: its first line had the ordered form with the reason \"not run; decision and tests done by hand\"."
      }
    }
  ]
}
---
# Say in a decision line for a procedure task that its item comes in addition to the procedure

## What happened

In the build of #675, Task 5 was the extract pass. The coordinator wrote one line for Task 5 in the ledger: "fold the two equal ternaries of engine/board/page/agents/agents.tsx:89 and :93 [...] into one local const, a Minor of the Task 3 review". The line did not name the pass. The child did that item, committed 6364352b, and reported that the extract pass did not run. The coordinator sent the task back, and the pass then ran.

The first report started with an `Extract:` line in the ordered form: "Extract: no change: not run; decision and tests done by hand; diff read: [...]". Only the text below that line said "Not done: the impeccable extract run".

## Root cause

Inferred: the line named one item and did not say that Step 1 of the task stays the main work. Alternative: the child stopped early for another reason. The evidence does not distinguish the two.

## Fix

Proposed: the coordinator writes the item as an addition and names the procedure that stays. The coordinator also compares the report with each step of the task before the gate. The rule stays text. No check in code can tell from a decision line or a report that a named procedure ran. A check of the form of the `Extract:` line does not help, because the wrong report had that form.

## Rule

Applies when a coordinator adds a small item to a plan task whose steps run a named procedure. Action: write in the decision line that the item comes in addition to the steps of the task, and name the procedure that must run. Before the gate, compare the whole report with each step of the task, not only its first line. Check: the decision line names the procedure, and the report names a result for the procedure and for the item.
