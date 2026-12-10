---
{
  "schema": 1,
  "name": "ask-the-act-of-a-deleted-sentence-and-of-its-neighbours",
  "description": "A writing pass removed or shortened sentences as a copy, a policy restatement, exposition, or a size trim, and an act or a condition of the text changed",
  "tags": [
    "process",
    "regression",
    "recurring"
  ],
  "date": "2026-11-11",
  "status": "active",
  "source": "The verify session of ddinkov10/celetis#474 on Claude Code, fix task land-1, 2026-12-10\n\nThe implement session of ddinkov10/celetis#298 on Claude Code, Task 3 (lesson-review), 2026-11-11",
  "incidents": [
    {
      "id": "2f220523-8db4-4ff7-b839-66c84dc9a21d",
      "date": "2026-12-10",
      "action": "The land-1 fix task of #474 (a merge of origin/main 39ed1e1c into the lane) trimmed ui/ui.md to its 3100-word limit. It changed \"On the web, with neither a UI command nor page files in AGENTS.md, stop\" to \"With neither ..., stop\", and joined two conditional hand-over sentences of step 7 into one sentence with no condition.",
      "expected": "A size trim keeps each act and each condition of the shortened sentences: the stop of step 1 applies only on the web, and each hand-over line appears only when its check printed it.",
      "observed": "The task review of b4e9a80e found both dropped conditions (ui.md lines 38-40 and 134-136); the fix commit 98a66bd9 restored \"On the web,\" and \"when it printed one\". The implementer ran no reading case for the trims and listed none.",
      "source": {
        "kind": "tool-output",
        "excerpt": "Review: \"The edit changes 'On the web, with neither a UI command nor page files' to 'With neither ...'. The web scope now comes only from the sentence before it. A reader on a non-web kind could apply the stop.\"",
        "reference": "https://github.com/ddinkov10/celetis/issues/474"
      },
      "inference": "Inferred: the implementer treated the trims as size work outside the writing rules, although the brief carried the lesson. Alternative: the brief said \"Run no reading case\", which the implementer read as a ban on the questions that the lesson asks for.",
      "diagnosis": [
        "not-followed"
      ],
      "revision": "b4e9a80e",
      "brief": "land-1 brief of #474: \"Lesson rules ... ask-the-act-of-a-deleted-sentence-and-of-its-neighbours\" and \"Not in scope: Run no reading case and no Verify scenario: the session renews them after this task.\"",
      "lesson": {
        "name": "ask-the-act-of-a-deleted-sentence-and-of-its-neighbours",
        "revision": "8b729b13",
        "digest": "49410c2e5debea05eb838f9325d05018987fcc72a2a551708af869dc1f322cb5"
      }
    },
    {
      "id": "92343440-3dda-4dae-a9eb-209a533baa68",
      "date": "2026-11-11",
      "action": "Task 3 of #298 deleted the clause \"`apply` refuses a dirty tree or a detached HEAD with exit 2\" of lesson-review step 3 as a restated engine policy, and earlier deleted the step-3 clause on unrelated edits as a scattered copy of the step-4 rule.",
      "expected": "Each reading case gives the same act on the base text and on the new text, also for the unchanged sentences next to an edit.",
      "observed": "The blind differential reading check changed acts twice: with the step-3 clause gone, readers on both hosts no longer reported the commit conflict before apply (lesson-review-C06 Q1, Q3); with the exit 2 clause gone, Codex readers changed the act after the unchanged sentence \"Exit 2 requires correction of the named input or of the checkout state\" (2 of 3 runs add a new preview and approval; 0 of 3 base runs).",
      "source": {
        "kind": "tool-output",
        "excerpt": "lesson-review-C07 Q2 codex: different majority act: mvyg majority (runs 1 and 2): correct the named request field, then make a new preview, display it and get approval again. aabd (all three runs): correct the named request field, with no new preview, display or approval step.",
        "reference": "/Users/dinq/.cache/celetis-298-proof/report/tally-lesson-review.txt (second new tree mvyg)"
      },
      "inference": "Inferred: a clause that restates engine behavior also tells the reader which case a nearby exit or rule sentence covers; without it, the reader fills the case from other steps. Alternative: run-to-run variance on Codex; the 3-run majorities differ, so variance alone is less likely.",
      "diagnosis": [
        "wrong-or-incomplete-rule"
      ],
      "revision": "9a3a81a",
      "brief": "The plan of #298, Task 3, carried keep-each-act-of-a-step-when-a-dedup-leaves-only-a-pointer, which covers a copy that becomes a pointer, not a deleted policy clause or a clause next to an unchanged exit sentence.",
      "lesson": {
        "name": "keep-each-act-of-a-step-when-a-dedup-leaves-only-a-pointer",
        "revision": "9a3a81a",
        "digest": "874cbde10f3442380bb25ad5fdb5f7d82ffdeff81c1fe99ada94bb902723f3c3"
      }
    },
    {
      "id": "5d3b5b1c-00d3-4042-97e3-406ceeb66c56",
      "date": "2026-11-11",
      "action": "Task 4 of #298 deleted the last sentence of the capture states table (\"When `triage` later routes the issue to `chore` or `hotfix`, the record stays on the issue as a source comment, and those lanes do not read it.\") as a relevance fault with no act of the capture.",
      "expected": "Each reading case gives the same act on the base text and on the new text.",
      "observed": "capture-C15 Q1 (both hosts) and Q2 (Codex) changed from settled to unsettled after 3 runs on each tree: 3 of 3 base runs settle that the record stays and chore does not read it; 3 of 3 new runs do not.",
      "source": {
        "kind": "tool-output",
        "excerpt": "capture-C15 Q1 codex: different majority act: sm6z (3/3): unsettled, since no rule says to keep, delete, or mark the posted record after triage routes to chore. aabd (3/3): the record stays on the issue as a source comment.",
        "reference": "/Users/dinq/.cache/celetis-298-proof/report/capture.md"
      },
      "inference": "Inferred: a sentence about what later lanes do still settles a question that a reader of this skill asks; the no-act verdict was a judgment of the editor, not a reading result.",
      "diagnosis": [
        "wrong-or-incomplete-rule"
      ],
      "revision": "897d9d0"
    },
    {
      "id": "80d89015-1314-4972-9412-844e9a8807f7",
      "date": "2026-11-11",
      "action": "Task 6 of #298 deleted \"Re-read state before retrying; retain valid evidence and never replay an uncertain write blindly.\" after the exit list of accept-epic step 4, as a duplicate of epic.md \"A partial write\".",
      "expected": "Each reading case gives the same act on the base text and on the new text.",
      "observed": "accept-epic-C05 Q3 on Claude: after exit 2, 3 of 3 base runs re-read the state and resubmit; 1 of 3 new runs do. epic.md \"A partial write\" covers only exit 6, so the sentence was wider than the module.",
      "source": {
        "kind": "tool-output",
        "excerpt": "accept-epic-C05 Q3 claude: different majority act: 2x6s majority (runs 1 and 2) is unsettled ... aabd majority (all 3 runs): correct the envelope, re-read epic-state and re-check coverage and evidence lifetime, keep valid evidence, then run complete-epic again.",
        "reference": "/Users/dinq/.cache/celetis-298-proof/report/accept-epic.md"
      },
      "inference": "Inferred: the sentence covered each retry after each exit, not only the exit that the cited module covers; the duplicate test compared words, not the cases that each text covers.",
      "diagnosis": [
        "wrong-or-incomplete-rule"
      ],
      "revision": "5eedc7a"
    }
  ],
  "recurrences": 3,
  "reviews": [
    {
      "id": "ccbf486a-e9bf-40fe-9ee6-4fba68ea64b9",
      "requestDigest": "44f8d01b8012f543ee4ee2c1113a2b4c218627d140b261a17b21a7bfefeae6bc",
      "date": "2026-11-11",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #298; claude child opus/high\n\nEdit, then approve, under the reviewer rules. The three incidents are observed: the blind differential reading check of #298 changed an act or its settledness in lesson-review-C06 and C07, capture-C15, and accept-epic-C05, and the fix commits 557f325, 9a3a81a, 897d9d0, and 5eedc7a restored each sentence; the restored sentences match the trunk text. The rule states applicability, action, and check; it adds reading cases, widens no permission, and weakens no check. It agrees with the skill writing-for-agents, Pruning, which settles a no-op by running the document. It does not state the same rule as keep-each-act-of-a-step-when-a-dedup-leaves-only-a-pointer (a pointer) or keep-a-copy-of-a-deduplicated-rule-on-each-path-that-reaches-its-act (the paths into a step), so no merge applies. The edit replaces the tags agent-text and reading-check, which are not in the tag vocabulary, with process, regression, and recurring (three incidents); renames the lesson to match its rule, because the old name named one incident; states the restoration as a fact of the fix commits; and links the path lesson.",
      "related": [
        "a-removed-policy-clause-can-carry-the-meaning-of-its-neighbour",
        "ask-the-act-of-a-deleted-sentence-and-of-its-neighbours"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text: the act of a sentence depends on a reading, and no structural check exists."
      }
    },
    {
      "id": "bbca0f83-c1fe-4209-9d69-f09a7001ff8a",
      "requestDigest": "71c7c3192552967137d607fe797c1a7574a894811534752b4028a9bf13b6da99",
      "date": "2026-12-07",
      "decision": "edit",
      "source": "the approved spec of #461 (https://github.com/ddinkov10/celetis/issues/461), The design 3; agent review in the lane of #461\n\nThe approved spec of #461 (The design 3) keeps each Action and each writing part of the Check of this lesson, and changes only the parts that asked for a run on the base, a run on each host beyond the used hosts, a rerun, or the whole table on each rewording into a question of a case under the principle scale-reading-checks-to-the-change; for a restructure, the expected act is the act of the base text.",
      "related": [
        "ask-the-act-of-a-deleted-sentence-and-of-its-neighbours"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The writing rule stays; its reading runs follow the principle scale-reading-checks-to-the-change."
      }
    },
    {
      "id": "b162aa53-1fc6-4b93-a81e-372126f1dbf0",
      "requestDigest": "d76b5d7a7eee35902d97d3b483f4d4432041b0ed90390b0f70f867af48200328",
      "date": "2026-12-10",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #474; claude child opus/high\n\nMerge (reviewer rules): the proposal states the same rule as the active lesson ask-the-act-of-a-deleted-sentence-and-of-its-neighbours, which its incident names as the lesson that the brief carried and that was not followed: a writing pass that deletes a clause of agent text asks the act of that clause before the edit. A size trim that drops \"On the web,\" and joins two conditional sentences into one deletes clauses. The incident is observed: the task review of b4e9a80e found both dropped conditions in ui/ui.md, and 98a66bd9 on the lane restored \"On the web,\" and \"when the check printed one\"; no live or historical lesson holds the incident. The survivor keeps every incident and both prior reviews, names a trim for a size limit during a merge or a repair in the applicability, asks for the condition and the scope of each shortened sentence before and after, and keeps the questions when a brief defers the reading runs; the runs still follow the principle scale-reading-checks-to-the-change. It widens no permission, weakens no check or gate, adds no network or credential act, and agrees with audit-each-written-document-with-a-fresh-reader, which covers cuts by an independent reader. The inferred cause and its alternative stay apart from the observed facts.",
      "related": [
        "a-size-trim-keeps-the-condition-of-each-sentence-that-it-shortens",
        "ask-the-act-of-a-deleted-sentence-and-of-its-neighbours"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text: the act and the condition of a sentence depend on a reading, and no structural check exists."
      }
    }
  ]
}
---
# Ask the act of each removed sentence and of its neighbours before a writing pass deletes it

## What happened

The build of #298 deleted sentences of agent text as restated policy, scattered copies, module duplicates, or exposition. The reading check found four changed acts: in lesson-review, the report of a commit conflict before apply (both hosts) and the act after an unchanged exit 2 sentence (Codex); in capture, the fate of a posted record after a route to chore (both hosts); in accept-epic, the re-read and resubmission after exit 2 (Claude). The fix commits restored each sentence with the bytes of the base text.

In #474, the land-1 fix task merged the trunk into the lane and trimmed `ui/ui.md` under its word limit. Two trims dropped a condition: "On the web, with neither a UI command nor page files" became "With neither ...", and two conditional hand-over sentences of step 7 became one sentence with no condition. The brief carried this lesson, and it also said "Run no reading case and no Verify scenario". The implementer ran no reading case for the trims and listed none. The task review found both dropped conditions, and 98a66bd9 restored them.

## Root cause

Inferred: a deleted sentence can hold an act of its own step that the other copy does not have at that time, cover more cases than the module it seems to copy, settle a question that the editor judged to be no act, or tell the reader which case a neighbour sentence covers. The active lesson on dedup covers only a copy that becomes a pointer. Uncertain: run-to-run variance can add to single results.

For #474, inferred: a trim for a size limit reads as mechanical work, so the implementer did not apply this rule to it, although the brief carried it. Alternative: the brief said to run no reading case, and the implementer read that as no question for the trims either.

## Fix

Proposed prevention, as text: the reading cases of a writing pass ask the act of each sentence that it deletes and of each unchanged neighbour sentence about the same command, exit, or case, also when the deletion is classed as a duplicate or as exposition. A trim for a size limit, also during a merge or a repair, is such a pass: it lists each shortened sentence with its condition and scope before and after. When the brief of the task defers the reading runs, the task still writes the questions and the expected acts, and the session runs them. No structural check exists; the act depends on a reading, so the rule stays text.

## Rule

Applies when a writing pass deletes or shortens a sentence or a clause of agent text (a restated policy, a scattered copy, a module duplicate, exposition, or a trim for a size limit, also during a merge or a repair). Action: before the edit, write a reading case question for the act of the deleted or shortened sentence and of each unchanged neighbour sentence about the same command, exit, or case, with the act of the base text, read by the author, as the expected act, and run the case under the principle `scale-reading-checks-to-the-change`; keep the sentence when an act, its condition, or its settledness changes. For a shortened sentence, list its condition and scope before and after. When the brief of the task defers the reading runs, still write the questions and the expected acts for the session that runs them. Check: the case file names each deleted or shortened sentence and each such neighbour with its question, each shortened sentence keeps the condition of the base text, and the new text gives the act of the base text.

## Related lessons

[[keep-each-act-of-a-step-when-a-dedup-leaves-only-a-pointer]]
[[keep-a-copy-of-a-deduplicated-rule-on-each-path-that-reaches-its-act]]
