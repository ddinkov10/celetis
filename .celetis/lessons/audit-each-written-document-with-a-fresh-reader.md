---
{
  "schema": 1,
  "name": "audit-each-written-document-with-a-fresh-reader",
  "description": "Document changes passed writer-side checks and reviews, and a later fresh reader or review found faults: about 40 unsourced statements in six written documents (#354), lost facts in four cut documents (#415), and no audit in twelve tasks whose prompt forbade subagents, two with no reader form in the rule (#472) and ten with no decision line that names a reader (#486, #12, #533, #534, #537, #548, #549, #544, #543, #546), and one report that settled only one part of an audit item (#650)",
  "tags": [
    "process",
    "false-negative",
    "recurring"
  ],
  "date": "2026-12-28",
  "status": "active",
  "source": "Issue #650, implement session, Task 2 of the subagent flow\n\nThe build of #546, task 10: the report of the implementer and its review.\n\nThe implement session of #544 on Claude Code, Task 7, 2026-12-23\n\nThe implement session of #549 on Claude Code, Task 1 and its review, 2026-12-23\n\nThe implement session of #548 on Claude Code, Task 3, 2026-12-23\n\nThe implement session of #537 on Claude Code, Task 7 and its review, 2026-12-20\n\nThe implement session of #533 on Claude Code, Task 1 and its review, 2026-12-16\n\nThe implement session of #12 on Claude Code, Task 10 and its review, 2026-12-14\n\nThe implement session of #486 on Claude Code, Task 5 and its review, 2026-12-13\n\nThe implement session of #472 on Claude Code, Tasks 1 and 2 and the review of Task 2, 2026-12-09\n\nThe implement session of #415 on Claude Code, Verify phase V6, 2026-11-30\n\nimplement #354, Verify V7 (claim audit) of the documents of Task 3",
  "incidents": [
    {
      "id": "86d3fbaa-d0ae-4ee5-a552-e2f135fc8575",
      "date": "2026-12-28",
      "action": "The report of Task 2 settled the list of its document audit, but it gave no act on one part that an audit item named: the motion pass with the same conflict.",
      "expected": "The report gives an act on each item of the audit list, and on each part of an item.",
      "observed": "The audit output said \"The motion pass has the same conflict through 'start none'\". The report had no act on it, and the task review raised it as finding 1.2 (Important).",
      "source": {
        "kind": "tool-output",
        "excerpt": "audit result, contradiction A: \"The motion pass has the same conflict through 'start none'\". Task review finding 2: \"task-2-report.md gives no act on it.\"",
        "reference": "https://github.com/ddinkov10/celetis/issues/650"
      },
      "inference": "The part stood inside an item about another procedure, not on a line of its own. No other cause was examined.",
      "diagnosis": [
        "not-followed"
      ],
      "revision": "781915b1",
      "brief": "The sheet of Task 2 carried the rule of audit-each-written-document-with-a-fresh-reader, which says to settle each item in the same task.",
      "lesson": {
        "name": "audit-each-written-document-with-a-fresh-reader",
        "revision": "4791885b",
        "digest": "1ab30433305c1d0758329d09e2822e1fda017da2a24dc4a9196c2f8ec28dd9db"
      }
    },
    {
      "id": "7892b9c9-d59f-4db6-b039-51ec2fb11cf5",
      "date": "2026-12-26",
      "action": "The coordinator sent the first dispatch of the document task with no line that names the reader of the audit.",
      "expected": "A line For Task 10 in progress.md names the reader and its form before the first dispatch.",
      "observed": "The implementer reported that no reader was named and that the audit did not run. The review then found wrong colors, sizes, and a wrong tile structure in DESIGN.md.",
      "source": {
        "kind": "tool-output",
        "excerpt": "The dispatch names none, so the reader audit was not run. This is a missing audit.",
        "reference": "issue #546, task 10, report of the implementer"
      },
      "inference": "Inferred: the coordinator did not read the lesson lines of the task in the local plan before the dispatch.",
      "diagnosis": [
        "not-followed"
      ],
      "revision": "5c71b287",
      "lesson": {
        "name": "audit-each-written-document-with-a-fresh-reader",
        "revision": "d96ed6f6a42a50a530224543904e75ff0479aea8",
        "digest": "6d303492f35b98ac3ef0c90b301e2a048a154bb12394076230089d386d6da094"
      }
    },
    {
      "id": "473fe86e-9f5e-4334-a04b-2acced759224",
      "date": "2026-12-23",
      "action": "The coordinator of #544 ran the first dispatch next of Task 7 (a new decision record and edits of two records) with no line \"For Task 7:\" in progress.md that names a fresh reader, although the plan listed this lesson for Task 7.",
      "expected": "A line \"For Task 7: <the reader and its form>\" is in progress.md before the first dispatch next of the task, so the audit runs in the task before its commit.",
      "observed": "The child committed b946418d with no audit and reported it. The audit that the coordinator then ran, before the gate and the task review, found that decision 8 of ADR-0136 had lost its line break, and that decision 3 of ADR-0216 left out one way that the dialog closes.",
      "source": {
        "kind": "tool-output",
        "excerpt": "Task 7 report: \"No fresh reader audited the records, because I start no child. The task reviewer must do the audit.\" Audit: \"ADR-0136 ... ends decision 7 with `keeps it.8. **The Tab order of the Update dialog.** ...`. Decision 8 lost its line break\". Audit: \"leaving Control also closes the dialog\".",
        "reference": "https://github.com/ddinkov10/celetis/issues/544 (commit b946418d)"
      },
      "inference": "The coordinator noticed the omission directly after the dispatch, when it read the lesson text in the merged diff. Inferred, not proven: it wrote decision lines from the results of Task 6 and did not read the lesson lines of Task 7 as rules for itself, as in #548 and #549. The plan text \"the task reviewer does this audit\" can also have hidden the need.",
      "diagnosis": [
        "not-followed"
      ],
      "revision": "b946418d",
      "brief": "Plan of #544, Task 7, lesson rules: \".celetis/lessons/audit-each-written-document-with-a-fresh-reader.md Audit each written or cut document with a fresh reader inside its task\".",
      "lesson": {
        "name": "audit-each-written-document-with-a-fresh-reader",
        "revision": "f53190e1",
        "digest": "b01af29f4ee75ff22409ca639a7ffef43fc152cbd7cf3b09bdfa5e1c24d65a0a"
      }
    },
    {
      "id": "7a7aa901-39a7-40bf-aa0d-2308b848f426",
      "date": "2026-12-23",
      "action": "The coordinator of #543 ran the first dispatch next of Task 12 (the edit of DESIGN.md) with no line \"For Task 12:\" in progress.md that names a fresh reader, although the plan listed this lesson for Task 12.",
      "expected": "A line \"For Task 12: <the reader and its form>\" is in progress.md before the first dispatch next of the task, so the audit runs in the task before its commit.",
      "observed": "The child committed a7cf4d96 with no audit and reported the gap. The task review then found that DESIGN.md gave the waiting card an orange border and tint, which the spec and card.tsx do not have, and stale text on the columns, Pipeline, the epic row, and the card rows.",
      "source": {
        "kind": "tool-output",
        "excerpt": "Task 12 child: \"No independent reader audit. The sheet forbids spawning subagents in this child task, so I did not run one.\" Review 1: \"The waiting card is described backwards. DESIGN.md:488-489 says the card has a 55% orange border and a 6% orange tint.\"",
        "reference": "https://github.com/ddinkov10/celetis/issues/543 (commit a7cf4d96, repair 8a3f198d)"
      },
      "inference": "Inferred, not proven: the coordinator wrote the decision lines of Task 12 from the results of Task 11 and did not read the lesson lines of Task 12 as rules for itself. The faults themselves can also come from the low score of the first child, which did not compare its sentences with the components.",
      "diagnosis": [
        "not-followed"
      ],
      "revision": "a7cf4d96",
      "brief": "Plan of #543, Task 12, lesson rules: \".celetis/lessons/audit-each-written-document-with-a-fresh-reader.md Audit each written or cut document with a fresh reader inside its task\".",
      "lesson": {
        "name": "audit-each-written-document-with-a-fresh-reader",
        "revision": "7a26195c",
        "digest": "385b59b7182d6589d8b010a0b318b9a2284c4890c3a46ee3f2b39f22bee5a23e"
      }
    },
    {
      "id": "91e722f1-ab6b-45fe-82ce-bd3e1fbce61e",
      "date": "2026-12-23",
      "action": "The coordinator of #549 ran the first dispatch next of Task 1 (scripts/verify.ts, an integration test, and three edits of scripts/README.md) with no line \"For Task 1:\" in progress.md, although the plan listed this lesson for Task 1.",
      "expected": "A line \"For Task 1: <the reader and its form>\" is in progress.md before the first dispatch next of the task, so the audit runs in the task before its commit.",
      "observed": "The child committed c4fb2966 with no audit and reported it. The task review found no false statement. The audit in the fix round found that scripts/README.md cited ADR-0029 for the integration test place, which the record did not permit yet; aec7d0a2 corrected it.",
      "source": {
        "kind": "tool-output",
        "excerpt": "Task 1 report: \"Lesson audit-each-written-document-with-a-fresh-reader: missing. The dispatch names no reader, and the template forbids subagents.\" Fix report: \"It found one new statement with no source. scripts/README.md cited ADR-0029 for the integration test place, and ADR-0029 does not permit it.\"",
        "reference": "https://github.com/ddinkov10/celetis/issues/549 (commits c4fb2966 and aec7d0a2)"
      },
      "inference": "Inferred, not proven: the coordinator wrote lines only for conflicts of the pre-flight scan and did not read the lesson lines of Task 1 as rules for itself, as in #533 and #548.",
      "diagnosis": [
        "not-followed"
      ],
      "revision": "c4fb2966",
      "brief": "Plan of #549, Task 1, lesson rules: \".celetis/lessons/audit-each-written-document-with-a-fresh-reader.md Audit each written or cut document with a fresh reader inside its task\".",
      "lesson": {
        "name": "audit-each-written-document-with-a-fresh-reader",
        "revision": "7a26195c2641d218c331d655583100e02d1e95e3",
        "digest": "385b59b7182d6589d8b010a0b318b9a2284c4890c3a46ee3f2b39f22bee5a23e"
      }
    },
    {
      "id": "83132c73-21e2-4e72-afb3-a9fc7f37e274",
      "date": "2026-12-23",
      "action": "The coordinator of #548 dispatched Task 3 (a queue test and an edit of ADR-0029) with no line \"For Task 3:\" in progress.md that names a fresh reader, although the plan listed this lesson for Task 3.",
      "expected": "A line \"For Task 3: <the reader and its form>\" is in progress.md before the first dispatch next of the task, so the audit runs in the task before its commit.",
      "observed": "The child committed 5d1b9f48 with no audit and reported it. The audit that the coordinator then ran, before the gate and the task review, found that the ordered sentence claims more than the unit tests cover.",
      "source": {
        "kind": "tool-output",
        "excerpt": "Task 3 report: \"The sheet names none, and progress.md has no \\\"For Task 3\\\" line. I ran no reader: the audit of the ADR edit is MISSING.\" Audit: \"\\\"The pure logic of a module with a unit test file has an automatic check\\\" is not literally true.\"",
        "reference": "https://github.com/ddinkov10/celetis/issues/548 (commit 5d1b9f48)"
      },
      "inference": "Inferred, not proven: the coordinator read the lesson lines of the plan as rules for the child. No step of the plan named the audit, and the engine does not check for the line.",
      "diagnosis": [
        "not-followed"
      ],
      "revision": "5d1b9f48",
      "brief": "Plan of #548, Task 3, lesson rules: \".celetis/lessons/audit-each-written-document-with-a-fresh-reader.md Audit each written or cut document with a fresh reader inside its task\".",
      "lesson": {
        "name": "audit-each-written-document-with-a-fresh-reader",
        "revision": "2a678407e9cefebbbfb8bb221edf67c750d55e8d",
        "digest": "5ba11652a92126cbaec25b7beb1c6bb92a5ea86aac1a2d48589e27269e2f0565"
      }
    },
    {
      "id": "c21d9a84-3b6f-4e17-8d2a-90e7b4f1a6c5",
      "date": "2026-12-20",
      "action": "The coordinator of #537 wrote six \"For Task 7:\" lines in progress.md before the first dispatch next of Task 7 (a decision record and 20 changed records). No line named the fresh reader, although the plan listed the lesson audit-each-written-document-with-a-fresh-reader for the task and its Step 5 asked for a fresh reader.",
      "expected": "A line \"For Task 7: <the reader and its form>\" is in progress.md before the first dispatch next of the task, so the audit runs in the task before its commit.",
      "observed": "The child committed fdcfb8dc with no audit and reported it. The task review passed decisions 9 and 10 of ADR-0212 and ADR-0077. The audit that the coordinator then ran found a false clause in each of them.",
      "source": {
        "kind": "tool-output",
        "excerpt": "Task 7 report: \"The fresh-reader audit is missing. The dispatch names no reader, so I ran none and did a self-read only.\" Audit: \"ADR-0212 decision 9: it says only Claude Code gets the header line. engine/lib/run/activities.ts:1955-1980 builds `- unattended: yes` for each host\".",
        "reference": "https://github.com/ddinkov10/celetis/issues/537 (commit fdcfb8dc)"
      },
      "inference": "Inferred, not proven: the coordinator wrote the lines from the findings of earlier tasks and did not read the lesson lines of Task 7 before the dispatch. Alternative: the coordinator read them as rules for the child.",
      "diagnosis": [
        "not-followed"
      ],
      "revision": "fdcfb8dc72c9dd7a5dbdd934f6b4456190c372df",
      "brief": "Plan of #537, Task 7, lesson rules: \".celetis/lessons/audit-each-written-document-with-a-fresh-reader.md Audit each written or cut document with a fresh reader inside its task\"; Step 5: \"Give a fresh reader the new record, configuration.md, and the code.\"",
      "lesson": {
        "name": "audit-each-written-document-with-a-fresh-reader",
        "revision": "2be6c9ee434a142d225e50859256305181238475",
        "digest": "ef27ccd2ee92f19b5185f675d3e2e597a3492e66f0988a64d75a3233fefa7548"
      }
    },
    {
      "id": "86aa1fbc-b9dc-4ca4-9f87-c8d0cf68d0e6",
      "date": "2026-12-16",
      "action": "The coordinator of #533 wrote the pre-flight table and one decision line for Task 1 in progress.md before the first dispatch next. No line named the fresh reader that the lesson audit-each-written-document-with-a-fresh-reader asks for, although the plan listed that lesson for Task 1 and Task 1 changed configuration.md and workflow.md.",
      "expected": "A line `For Task 1: <the reader and its form>` is in progress.md before the first `dispatch next` of the task, so the audit runs in the task before its commit.",
      "observed": "The child committed a186fee8 with no audit and reported it. The task review gave Important 1 for the missing audit, and the fix round started.",
      "source": {
        "kind": "tool-output",
        "excerpt": "Task 1 report: \"Not done: the fresh-reader audit, because subagents are forbidden in this task.\" Review: \"Important 1. No fresh-reader audit of the document edits ... The decisions of the sheet name no reader for Task 1.\"",
        "reference": "https://github.com/ddinkov10/celetis/issues/533"
      },
      "inference": "Inferred: the coordinator read the lesson lines of the plan as rules for the child, and wrote decision lines only for conflicts that the pre-flight scan found. Alternative: the coordinator read the rule and forgot it under the load of the pre-flight scan. The evidence does not separate the two.",
      "diagnosis": [
        "not-followed"
      ],
      "revision": "a186fee8",
      "brief": "Plan of #533, Task 1, lesson rules: \".celetis/lessons/audit-each-written-document-with-a-fresh-reader.md Audit each written or cut document with a fresh reader inside its task\".",
      "lesson": {
        "name": "audit-each-written-document-with-a-fresh-reader",
        "revision": "cb41d0f2",
        "digest": "a60a2a81259119f803c781e752d99f4e659a613330f98cd9a193eaeb1e60d194"
      }
    },
    {
      "id": "bca37810-b104-451a-a109-7e47693c26f0",
      "date": "2026-12-16",
      "action": "The coordinator of #534 wrote \"For Task 7:\" in progress.md before the first dispatch next of Task 7 (ADR and documents). The line named the interfaces of Tasks 1 to 5 and the ledger decisions, and no reader for the fresh-reader audit, although the plan listed audit-each-written-document-with-a-fresh-reader for Task 7 and its Step 4 orders the audit.",
      "expected": "A line \"For Task 7: <the reader and its form>\" before the first dispatch, so the sheet names the reader and the audit runs inside the task.",
      "observed": "The child committed 0db09108 and reported \"The fresh-reader audit did not run. I may not spawn subagents.\" The task review found two false claims in the documents (issue-tracker.md \"Worktree:\" bullet; ADR-0209 decision 3) that the review said an audit catches. The coordinator ran the audit after the fix round, with a read-only child.",
      "source": {
        "kind": "tool-output",
        "excerpt": "Task 7 report concern 1: \"The fresh-reader audit did not run. I may not spawn subagents. You need to run it on the four questions of Step 4\". Re-review: \"the missing fresh-reader audit stays open for the coordinator.\"",
        "reference": "issue #534, build of 2026-12-16, commits 0db09108 and b5f3c936"
      },
      "inference": "Inferred: the coordinator read the plan lesson line as a rule for the child and wrote the For-line only for interfaces; the pending proposal of #533 was not in the context of the session. Alternative: the coordinator knew the rule and forgot it. The evidence does not separate the two.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "b5f3c93665494e24035f52a35ef3876d1dd82fc4",
      "brief": ".celetis/scratch/build/534/task-7-implementer.md, \"The decisions\" (no reader line)",
      "lesson": {
        "name": "audit-each-written-document-with-a-fresh-reader",
        "revision": "b5f3c93665494e24035f52a35ef3876d1dd82fc4",
        "digest": "a60a2a81259119f803c781e752d99f4e659a613330f98cd9a193eaeb1e60d194"
      }
    },
    {
      "id": "df8b23ce-e189-46d1-abd4-87ce2ad86d4d",
      "date": "2026-12-14",
      "action": "The coordinator of #12 wrote five decision lines for Task 10 (documents and a decision record) in progress.md before its dispatch. No line named the fresh reader that Step 7 of the plan and the lesson ask for.",
      "expected": "A line `For Task 10: <the reader and its form>` is in progress.md before the first `dispatch next` of the task, so the audit runs in the task before its commit.",
      "observed": "The child committed aac2643 with no audit and reported it. The task review gave an Important finding. The audit that the coordinator then ran gave 9 items, and 4 of them were wrong statements in two documents that the gate had passed.",
      "source": {
        "kind": "tool-output",
        "excerpt": "Task 10 report: \"The fresh-reader audit did not run. The sheet names no reader, and the build template forbids subagents.\" Audit item 1: the text said that the block holds \"a title, a body, and a comment\", and `createIssue` sends the title as plain text.",
        "reference": "https://github.com/ddinkov10/celetis/issues/12"
      },
      "inference": "Inferred: the session wrote the lines for Task 10 from the deferred findings of earlier tasks, and did not read the lesson rules of Task 10 in the plan before the dispatch. Alternative: the session took Step 7 of the plan as sufficient, as in #486.",
      "diagnosis": [
        "not-followed"
      ],
      "revision": "aac2643",
      "brief": "Plan of #12, Task 10, lesson rules: \"audit-each-written-document-with-a-fresh-reader.md Audit each written or cut document with a fresh reader inside its task\"; Step 7: \"one fresh-reader audit of the changed sections against the code\".",
      "lesson": {
        "name": "audit-each-written-document-with-a-fresh-reader",
        "revision": "606f184",
        "digest": "42c2f64d2c4a44b7cfdc8d387cd1279ed3df44b6667d3c7d477d5e8fdec3988f"
      }
    },
    {
      "id": "4f20bc7f-e083-461b-b132-4b11664d2efa",
      "date": "2026-12-13",
      "action": "The coordinator started Task 5 (a decision record and three documents) and wrote decision lines for it in progress.md, but no line named the fresh reader that plan Step 7 and the lesson audit-each-written-document-with-a-fresh-reader ask for.",
      "expected": "The coordinator names the reader and its form in the dispatch as the one exception to the no-subagent rule, so the audit runs inside the task before its commit and its review.",
      "observed": "The Task 5 child committed with no audit and reported it. The task review gave an Important finding. An audit that the coordinator then ran listed 12 items, and one was a rule opposite to the spec in two documents that the task review had passed.",
      "source": {
        "kind": "tool-output",
        "excerpt": "Task 5 report: \"I ran no fresh-reader audit of the documents. The template forbids subagents and the dispatch names no reader.\" Audit item 1: \"The way out is to add the part again with its mark and to release the old major.\" Spec: \"the script makes no release of an older major.\"",
        "reference": "https://github.com/ddinkov10/celetis/issues/486"
      },
      "inference": "Inferred: the engine writes the sheet and the prompt of a plan task, and the session adds no text to a prompt, so the lesson rule \"names that reader in the dispatch\" has no obvious place; the decision lines of progress.md are that place. Alternative: the coordinator read Step 7 of the plan as sufficient and did not compare it with the no-subagent rule.",
      "diagnosis": [
        "not-followed"
      ],
      "revision": "d92d3d8a",
      "brief": "Plan of #486, Task 5, Step 7: \"The audit. One fresh reader gets the task diff, by the lesson rule. Settle each item.\" The lesson rule: \"When the dispatch of the task forbids subagents, the coordinator names that reader and its form in the dispatch as the one exception\".",
      "lesson": {
        "name": "audit-each-written-document-with-a-fresh-reader",
        "revision": "4ecadea8",
        "digest": "a61fef991e68172df2d73e60c8af95f0e58df113a38ba1732f1aa042b206e1c8"
      }
    },
    {
      "id": "f0f26051-2211-421d-9dd7-e1f52775da0c",
      "date": "2026-12-09",
      "action": "The Task 1 and Task 2 implementers committed agent-text changes with no independent fresh-reader audit; Task 1 reported \"A fresh-reader audit by a separate agent was not run (no subagents allowed)\".",
      "expected": "Each task that writes or cuts a document runs one independent reader before the commit and records its list and the act on each item (lesson audit-each-written-document-with-a-fresh-reader).",
      "observed": "The Task 2 review (Important 2) found no audit; the fix ran a fresh claude -p session as the reader, which listed 39 new and 6 deleted statements, and the implementer settled each item.",
      "source": {
        "kind": "tool-output",
        "excerpt": "Task 1 report: \"A fresh-reader audit by a separate agent was not run (no subagents allowed); the two host reading sessions served as fresh readers\". Task 2 review: \"The report has no fresh-reader audit, but brief Step 10 asks for one.\"",
        "reference": "https://github.com/ddinkov10/celetis/issues/472"
      },
      "inference": "Inferred: the implementer prompt of superpowers:subagent-driven-development forbids subagents, and the lesson names no reader form that a child may use, so the children read the two rules as a conflict. Alternative: the children took the reading cases as the audit.",
      "diagnosis": [
        "wrong-or-incomplete-rule"
      ],
      "revision": "90a2d1c64b894e74ad9daa70b5b1d1b732b8c3f0",
      "brief": "The briefs of Tasks 1 and 2 carried the lesson and said \"Never spawn a subagent ... (the reading cases run fresh host sessions with claude -p and opencode run: those are checks, not subagents)\".",
      "lesson": {
        "name": "audit-each-written-document-with-a-fresh-reader",
        "revision": "26a3b262",
        "digest": "ef4e94a8d3a8bba57cc31f74c30ad451e0452543d7146a32a8bd0362df486c1c"
      }
    },
    {
      "id": "fc3572d1-ac51-44df-99c9-8447f4ebcc05",
      "date": "2026-11-30",
      "action": "The plan of #415 put the fresh-reader audit of the four cut documents in the Verify phase (V6), after the task reviews and the final review, and its Tasks 2-5 carried no lesson audit-each-written-document-with-a-fresh-reader.",
      "expected": "Each cut task of a document runs the independent fresh-reader audit before its commit, so a lost fact goes back to the writer of that task.",
      "observed": "After the task reviews, their fix rounds, and an opus final review approved the cuts, V6 listed lost facts with no other owner: AGENTS.md lost the reason of the lane rule; engine/board/README.md lost a Windows caveat (the foreground stays the program argv until the tab closes), the queue order surviving a reload and a restart, and the rule that the update status reads do no remote discovery; engine/README.md lost the 60-second wait of auto mode, the lane-test order, the broken-session refusal, and the auto-on-while-ending rule. Two fix tasks after the final review (verify-1 at 7754034, verify-2 at 648c81f..2a7abdb) restored them.",
      "source": {
        "kind": "tool-output",
        "excerpt": "V6 engine/board/README.md: \"Count of lost items: 7\" ... \"2. On Windows, the foreground stays the program argv until the tab closes.\" V6 AGENTS.md: \"The new text keeps the rule but drops changes the behavior of each product project\".",
        "reference": "https://github.com/ddinkov10/celetis/issues/415"
      },
      "inference": "Inferred: the lesson did not reach the plan tasks, because the plan selected lessons for the cut by other terms (pointers, removed terms, sites); the reviewers then read each section with the writer ledger. Alternative: the reviewers had the means and missed the facts anyway; the evidence does not separate the two.",
      "diagnosis": [
        "not-retrieved"
      ],
      "revision": "919edf6",
      "brief": "Plan of #415, Task 3 lesson rules: read-the-diff-of-each-edit-before-the-commit-and-the-report, check-removed-terms-in-owned-document-sections, a-pointer-to-a-shared-rule-restates-no-part-of-it, keep-the-whole-class-of-a-condition-when-a-pass-co-locates-it, list-the-sites-before-a-document-claims-every-site (no fresh-reader audit).",
      "lesson": {
        "name": "audit-each-written-document-with-a-fresh-reader",
        "revision": "b210112",
        "digest": "f2a238a5cd66fdbbaf1c98257d3402b12df7a4fbcf5539a06260e68a0b13c259"
      }
    },
    {
      "id": "67e325b3-65c3-49be-a7ea-2b06c18f57d0",
      "date": "2026-11-20",
      "action": "The parent session of the skill document accepted six child-written explanation documents after its step 5 check that each claim names a source",
      "expected": "Each statement of each document comes from a file of the checkout (the anti-goal of the spec of #354: no claim without a source)",
      "observed": "The V7 audit of the six documents at dc9d2c7 listed about 40 statements with no source or a conflicting source; after two fix tasks the third audit still listed accepted items in board.md and records.md",
      "source": {
        "kind": "tool-output",
        "excerpt": "change-lifecycle.md: 'The feature lane has the most steps.' This is wrong. workflow.ts gives feature and bug four steps each. board.md: 'four homes' ... The records give five homes.",
        "reference": "https://github.com/ddinkov10/celetis/issues/354"
      },
      "inference": "The writer and the checker share the context of the sources, so a synthesis past a source looks sourced to both; or the writers did not follow the rule. Not distinguished.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "dc9d2c7"
    }
  ],
  "recurrences": 13,
  "reviews": [
    {
      "id": "3300c70b-3e1e-4082-8761-befb381bc4a1",
      "requestDigest": "421f560cc908a3d43fec80c9ad7d56c8a78366dd2e2156fb2ac6596607199c54",
      "date": "2026-11-20",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #333; claude child opus/high\n\nApprove by the reviewer rules: the proposal has observed tool-output evidence of the #354 claim audit, states applicability, action, and check, labels its cause as an unproven inference with the alternative, and uses tags of the vocabulary. The rule adds an independent check before a commit and widens no permission. It does not contradict step 5 of the skill document on the branch of #354, which the reviewer read: that step keeps its parent check, and the rule adds a reader that did not write the document. No active lesson states the same rule; keep-child-verification-prompts-independent covers the prompt of a verification child, not an audit of written claims.",
      "related": [
        "audit-each-written-document-with-a-fresh-reader"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "Step 5 of the skill document (branch of #354) runs one fresh audit child for each written document and sends each listed statement back to the writer once; this needs a separately authorized change of the skill."
      }
    },
    {
      "id": "09a07820-912a-4953-89d7-849156253146",
      "requestDigest": "3797cf9ef9284dc8d4988567d9da8c95f27d265a0796b1b010b45b324ac11d0b",
      "date": "2026-11-30",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #415; claude child opus/high\n\nMerge (reviewer rule: a proposal into an active lesson that states the same rule). The proposal has observed tool-output evidence (the V6 audit of #415 listed lost facts after the task and final reviews approved the cuts) and states applicability, action, and check. Its rule is the rule of audit-each-written-document-with-a-fresh-reader, an independent fresh reader before the commit of the writing task, applied to a cut; its own incident names that lesson. Two active lessons, one of which only says to carry the other, would split one rule, so the survivor keeps the name, every incident, and the prior review, and its applicability now names a cut and a lost fact. Inference kept apart from facts: that the old applicability did not name a cut is a possible cause of the not-retrieved diagnosis, not a proven one. The rule adds a check, widens no permission, weakens no gate, adds no network or credential act, and agrees with plan step \"Carry matched lesson rules\" and task-lessons.md, which the reviewer read; ask-the-act-of-a-deleted-sentence-and-of-its-neighbours and check-removed-terms-in-owned-document-sections cover other checks of a cut (reading cases, term searches), not a fresh-reader audit.",
      "related": [
        "audit-each-cut-of-a-document-with-a-fresh-reader-inside-its-task",
        "audit-each-written-document-with-a-fresh-reader"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "The plan skill selects this rule for each task that writes, rewrites, or cuts a document, and step 5 of the skill document runs one fresh audit child for each written document. This structural work needs separate authorization; this review changes lesson data only."
      }
    },
    {
      "id": "1f6604c5-a59c-4bf9-a053-b795fe3ae08f",
      "requestDigest": "07fc53d4e6800e44c832b86b03e13f5c37f9b440e79a01fd3af6883ef1e3d8e2",
      "date": "2026-12-09",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #473; claude child opus/high\n\nMerge (reviewer rules: merge a proposal into an active lesson that states the same rule, and edit its text when it needs a correction). The proposal states the rule of the active lesson audit-each-written-document-with-a-fresh-reader (an independent reader audits the task diff before the commit), and its incident is a recurrence of that lesson with the lesson in the brief. Its own Fix asks that this lesson name the reader form. The proposed action, that a child runs the audit as a host session on its own when its prompt forbids subagents, would contradict the implementer prompt of superpowers:subagent-driven-development (\"never spawn a reviewer to check your work\") and the active lesson keep-the-children-of-a-procedure-out-of-a-no-subagent-brief, which puts the exception in the dispatch. So the survivor keeps one rule: the coordinator names the reader and its form (for example a fresh claude -p session with the task diff) as the exception in the dispatch, and the child runs no unnamed reader. The incident and its uncertainty are kept unchanged.",
      "related": [
        "run-the-fresh-reader-audit-as-a-host-session",
        "audit-each-written-document-with-a-fresh-reader"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "No structural follow-up is part of this decision."
      }
    },
    {
      "id": "52d32b27-8a7e-4204-8944-2aa010eccb23",
      "requestDigest": "bee2d601a5dc92d734ca56fbcf65c5163f54f78a6e73a95a41a04ac986dca327",
      "date": "2026-12-13",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #486; claude child opus/high\n\nMerge (reviewer rule: a proposal into an active lesson that states the same rule, and keep every incident). The proposal has observed tool-output evidence, and the reviewer confirmed that commit d92d3d8a holds the quoted wrong way out and that af039ded corrects it. Its incident is a recurrence of audit-each-written-document-with-a-fresh-reader, which the task carried, and its own Fix asks for this merge. It adds only the place where the coordinator of a plan task names the reader: a \"For Task <N>:\" line of progress.md, which task-loop.md (\"A plan task\", items 1 and 2) and engine/lib/handoff/sheet.ts confirm as the text that reaches the sheet. The text was corrected in the merge: the option that the coordinator runs the audit after the task and before the review is left out, because it contradicts the rule of the survivor that the audit runs before the commit. The cause stays an inference with its alternative. The rule widens no permission beyond the exception that the survivor already states, weakens no check, and adds no network or credential act.",
      "related": [
        "name-the-audit-reader-in-a-decision-line-of-the-document-task",
        "audit-each-written-document-with-a-fresh-reader"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "The skill plan writes the reader and its form into the audit step of each task that writes, rewrites, or cuts a document. This structural work needs separate authorization; this review changes lesson data only."
      }
    },
    {
      "id": "e7fc5e24-4187-474d-8c10-00e5d4b1b7fd",
      "requestDigest": "4cccf197c45ea751b16d34116204a6f8e98eeef0d79edf3177d90f7f09fec7f3",
      "date": "2026-12-14",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #12; claude child opus/high\n\nMerge (reviewer rule: a proposal into an active lesson that states the same rule, and keep every incident). The proposal has observed tool-output evidence: a document task started with no named audit reader, and the later audit found 4 wrong statements. The active lesson audit-each-written-document-with-a-fresh-reader already asks for the line \"For Task <N>: <the reader and its form>\" in progress.md before the first dispatch next, and the incident names that lesson as the examined one, with the diagnosis not-followed. A second active lesson for the same act would split one rule. The proposal adds one act, which the survivor now holds: the coordinator reads the lesson lines and the steps of the task in the local plan before it writes the decision lines. Its wider form, each decision that a lesson rule asks of the coordinator, is left out of the rule, because both incidents (#486, #12) show only the audit reader. The act agrees with task-loop.md, \"A plan task\", item 1, and with task-lessons.md, \"Authoring\", which the reviewer read. The reviewer confirmed in the local plan of #12 that the lesson rules of Task 10 hold this lesson and that Step 7 asks for one fresh-reader audit. The lane holds no task report and no decision line of Task 10 now, so the excerpts of the incident are the evidence for them. The cause stays an inference with its alternative. The rule widens no permission, weakens no check, and adds no network or credential act.",
      "related": [
        "read-the-lesson-rules-of-a-task-before-its-dispatch",
        "audit-each-written-document-with-a-fresh-reader"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "The skill plan writes the reader and its form into the audit step of each task that writes, rewrites, or cuts a document, or dispatch next refuses such a task when no decision line names the reader. This is the second recurrence with this cause (#486, #12). The structural work needs separate authorization; this review changes lesson data only.",
        "owner": "the maintainer of the plugin celetis"
      }
    },
    {
      "id": "f1b6a3e2-7c4d-4e8a-9b51-2d6c0e8f4a17",
      "requestDigest": "39201111475c3b417410f2869efe6b3a950c5f8f7acd6a57fcfab0bd489614f2",
      "date": "2026-12-16",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #534; claude child opus/high\n\nMerge (reviewer rule: merge a proposal into an active lesson that states the same rule, and keep every incident). The proposal has observed tool-output evidence: in #533 Task 1 and in #534 Task 7, the child committed with no fresh-reader audit and reported it, and the task review gave a finding. Its rule, a line For Task <N>: <the reader and its form> in progress.md before the first dispatch next, also when the pre-flight scan finds no conflict, is already the rule of the active lesson audit-each-written-document-with-a-fresh-reader, and both incidents name that lesson as the examined one. No live or historical lesson holds either incident. A second active lesson for the same act would split one rule, so the survivor keeps its name and rule, takes both incidents in front of its own, keeps every prior review, and adds the two cases to What happened, Root cause, and Fix. The reviewer confirmed in the lane that task-loop.md, \"A plan task\", item 1, and engine/lib/handoff/sheet.ts still take For Task <N>: lines into the decisions of the sheet. The causes stay inferences with their alternative. Correction kept in this record, not in the evidence: the body of the proposal called #533 the fifth recurrence and its description the sixth; with #534 the survivor holds seven incidents and six recurrences. The rule widens no permission beyond the exception that the survivor already states, weakens no check, and adds no network or credential act.",
      "related": [
        "name-the-fresh-reader-before-the-first-dispatch-of-a-document-task",
        "audit-each-written-document-with-a-fresh-reader"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "dispatch next refuses the first implementer dispatch of a plan task whose lesson lines hold audit-each-written-document-with-a-fresh-reader while no line For Task <N>: of progress.md names a reader; or the skill plan writes the reader and its form into the audit step of each document task. This is the fourth recurrence with this cause (#486, #12, #533, #534). The structural work needs separate authorization; this review changes lesson data only.",
        "owner": "the maintainer of the plugin celetis"
      }
    },
    {
      "id": "b023f1d6-6cbd-4528-8719-48a6b6a428b8",
      "requestDigest": "99547e57160550b4bbddfa7d8dbc093ee45383d5c16c72c87c8561c4903d8cce",
      "date": "2026-12-20",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #540; claude child opus/high\n\nMerge (reviewer rule: merge a proposal into an active lesson that states the same rule, and keep every incident). The proposal has observed tool-output evidence: in #537 Task 7 the child committed fdcfb8dc with no fresh-reader audit and reported it, and the later audit found false clauses that the task review had passed. This review read the commit fdcfb8dc and its correction commits e78b3639 and e116ba1e; it did not read the local ledger of #537, so the retained excerpt is the evidence for the ledger lines. The proposed rule, a line For Task <N>: <the reader and its form> in progress.md before the first dispatch next, is already in the rule of the active lesson audit-each-written-document-with-a-fresh-reader, and the incident names that lesson as the examined one, with the diagnosis not-followed. The survivor keeps its name and rule unchanged, takes the incident, keeps every prior review, and adds the case to What happened, Root cause, and Fix. The rule agrees with task-loop.md, \"A plan task\", item 1. The cause stays an inference with its alternative. The decision widens no permission, weakens no check, and adds no network or credential act.",
      "related": [
        "name-the-fresh-reader-of-a-record-task-in-a-ledger-line",
        "audit-each-written-document-with-a-fresh-reader"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "dispatch next refuses the first implementer dispatch of a plan task whose lesson lines hold audit-each-written-document-with-a-fresh-reader while no line For Task <N>: of progress.md names a reader; or the skill plan writes the reader and its form into the audit step of each document task. This is the fifth build with this cause (#486, #12, #533, #534, #537). The structural work needs separate authorization; this review changes lesson data only.",
        "owner": "the maintainer of the plugin celetis"
      }
    },
    {
      "id": "dc6e8f4d-740e-4ccd-8861-71fa268653ea",
      "requestDigest": "11f97d81dcbf967d3f2a96c1e4fb88de1ff4bcf1751fd4987acc5971f5bb480d",
      "date": "2026-12-23",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #548; claude child opus/high\n\nMerge (reviewer rule: merge a proposal into an active lesson that states the same rule, and keep every incident). The proposal has observed tool-output evidence: in #548 Task 3 the child committed 5d1b9f48 with no fresh-reader audit and reported it, and the later audit found an overstated claim. This review read the commit 5d1b9f48 and its correction commit 29e37db6; it did not read the local plan or ledger of #548, so the retained excerpt is the evidence for them. The proposed rule, a line For Task <N>: <the reader and its form> in progress.md before the first dispatch next, is already in the rule of the active lesson of the same name, and the incident names that lesson as the examined one, with the diagnosis not-followed. No live or historical lesson holds the incident. The survivor keeps its name and rule unchanged, takes the incident, keeps every prior review, and adds the case to What happened, Root cause, and Fix. The rule agrees with task-loop.md, \"A plan task\", item 1. The cause stays an inference. The decision widens no permission, weakens no check, and adds no network or credential act.",
      "related": [
        "audit-each-written-document-with-a-fresh-reader"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "dispatch next refuses the first implementer dispatch of a plan task whose lesson lines hold audit-each-written-document-with-a-fresh-reader while no line For Task <N>: of progress.md names a reader; or the skill plan writes the reader and its form into the audit step of each document task. This is the sixth build with this cause (#486, #12, #533, #534, #537, #548). The structural work needs separate authorization; this review changes lesson data only.",
        "owner": "the maintainer of the plugin celetis"
      }
    },
    {
      "id": "09f09444-4279-4193-87e2-b768bcc0d489",
      "requestDigest": "b7472b8bc551428508e39983473a55d07044d56e62611121b511fd24ffe5d92e",
      "date": "2026-12-23",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #549; claude child opus/high\n\nMerge (reviewer rule: merge a proposal into an active lesson that states the same rule, and keep every incident). The proposal has observed tool-output evidence: in #549 Task 1 the child committed c4fb2966 with no fresh-reader audit and reported it, and the later audit found a wrong citation that the task review had not found. This review read the commit c4fb2966 and its correction commit aec7d0a2; it did not read the local plan, ledger, or reports of #549, so the retained excerpt is the evidence for them. The proposed rule, a line For Task <N>: <the reader and its form> in progress.md before the first dispatch next, is already in the rule of the active lesson of the same name, and the incident names that lesson as the examined one, with the diagnosis not-followed. No live or historical lesson holds the incident. The survivor keeps its name and rule unchanged, takes the incident, keeps every prior review, and adds the case to What happened, Root cause, and Fix. The rule agrees with task-loop.md, \"A plan task\", item 1. The cause stays an inference with its alternative. The decision widens no permission, weakens no check, and adds no network or credential act.",
      "related": [
        "audit-each-written-document-with-a-fresh-reader"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "dispatch next refuses the first implementer dispatch of a plan task whose lesson lines hold audit-each-written-document-with-a-fresh-reader while no line For Task <N>: of progress.md names a reader; or the skill plan writes the reader and its form into the audit step of each document task. This is the seventh build with this cause (#486, #12, #533, #534, #537, #548, #549). The structural work needs separate authorization; this review changes lesson data only.",
        "owner": "the maintainer of the plugin celetis"
      }
    },
    {
      "id": "e50e9c48-72cd-443e-8c39-780a5503ac96",
      "requestDigest": "73ad60b548d693af50daf7e269ea5174faa59c6ccf7c129298e4150be12cd233",
      "date": "2026-12-24",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #550; claude child opus/high\n\nMerge (reviewer rule: merge a proposal into an active lesson that states the same rule, and keep every incident). The proposal has observed tool-output evidence for two builds: in #544 Task 7 and #543 Task 12 the child committed with no fresh-reader audit and reported it, and a later audit or review found faults. This review read the commits: b946418d joins decision 8 of ADR-0136 to the end of decision 7, and a7cf4d96 gives the waits card of DESIGN.md an orange border and tint. It did not read the local plans, ledgers, or reports, so the retained excerpts are the evidence for them. The proposed rule, a line For Task <N>: <the reader and its form> in progress.md before the first dispatch next, is already in the rule of the active lesson of the same name, and both incidents name that lesson with the diagnosis not-followed. No live or historical lesson holds the incidents. The survivor keeps its name and rule unchanged, takes both incidents, keeps every prior review, and adds the cases to What happened, Root cause, and Fix. The rule agrees with task-loop.md, \"A plan task\", item 1. The cause stays an inference with its alternatives. The decision widens no permission, weakens no check, and adds no network or credential act.",
      "related": [
        "audit-each-written-document-with-a-fresh-reader"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "dispatch next refuses the first implementer dispatch of a plan task whose lesson lines hold audit-each-written-document-with-a-fresh-reader while no line For Task <N>: of progress.md names a reader; or the skill plan writes the reader and its form into the audit step of each document task. These are the eighth and the ninth build with this cause (#486, #12, #533, #534, #537, #548, #549, #544, #543). The structural work needs separate authorization; this review changes lesson data only.",
        "owner": "the maintainer of the plugin celetis"
      }
    },
    {
      "id": "bfb7b16c-5b85-4d7c-8dc4-fc73ff621815",
      "requestDigest": "74ab08c48d1c1ff21ea058a32c8278da8e8c3e5cb0bb946234116206e009f310",
      "date": "2026-12-26",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #615; claude child opus/high\n\nMerge (reviewer rule: merge a proposal into an active lesson that states the same rule, and keep every incident). The proposed rule, a line For Task <N>: in progress.md that names the reader before the first dispatch next, is already in the rule of the active lesson. The incident names that lesson with the diagnosis not-followed. This review read progress.md and task-10-findings-1.md in the build folder of #546. They record the missing reader and the audit that did not run, and progress.md itself calls the omission a recurrence of this lesson. The survivor keeps its name and rule unchanged, takes the incident, keeps every prior incident and review, and adds the case to What happened, Root cause, and Fix. The cause stays an inference. The decision widens no permission, weakens no check, and adds no network or credential act.",
      "related": [
        "name-the-reader-of-a-document-task-before-its-first-dispatch",
        "audit-each-written-document-with-a-fresh-reader"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "dispatch next refuses the first implementer dispatch of a plan task whose lesson lines hold audit-each-written-document-with-a-fresh-reader while no line For Task <N>: of progress.md names a reader; or the skill plan writes the reader and its form into the audit step of each document task. This is the tenth build with this cause (#486, #12, #533, #534, #537, #548, #549, #544, #543, #546). The structural work needs separate authorization; this review changes lesson data only.",
        "owner": "the maintainer of the plugin celetis"
      }
    },
    {
      "id": "ead18366-4c32-4156-a20f-c69bdf2c07d1",
      "requestDigest": "d74ef74a101e15931b71c137ce79c85df69da79a26f8260573d9d9b03d7d52d3",
      "date": "2026-12-27",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #644; claude child opus/high\n\nRecord of the check issue #644 (\"The record of a check issue\"). The claim of the lane is true: the check rejects the recorded mistake of the builds with no reader line, and the base accepted it. Correction of the Fix section only: it now says which part is enforced. The Rule section stays as it is, because the spec of #644 excludes a change of the rule and accepts one refusal for a line in the old form. The incidents and the prior reviews are unchanged. The enforced part does not cover the whole rule, so the lesson stays active.",
      "related": [
        "audit-each-written-document-with-a-fresh-reader"
      ],
      "followUp": {
        "state": "verified",
        "detail": "Check: checkAnswers in engine/lib/handoff/handoff.ts. requireAnswers calls it as the first statement of planNext in engine/dispatch.ts for the implementer role. It refuses dispatch next of a plan task with exit 3 when an active lesson that the plan names for the task holds the text \"For Task <N>: \" in its rule and progress.md has no line \"For Task <N>: <lesson name>: <text>\". Parts that stay text: a document task whose plan does not name this lesson by its path (#415); a document outside a build (#354); an inline build, a task final, verify-<k>, or land-<k>; a changed or replacing lesson that the plan does not name; and whether the line names a real reader, whether the audit ran, and whether its items were settled. The rule still shows the old line form \"For Task <N>: <the reader and its form>\", with no lesson name. A line in that form gets one refusal, which names the needed start of the line.",
        "reference": "#644",
        "evidence": "The curation child ran both checks at 5b219132. (1) bun test ./engine/lib/handoff/handoff.test.ts: 11 pass, 0 fail; the case \"refuses lines of the task that name no lesson, as in #537\" holds the recorded mistake. (2) The real \"dispatch next 537 7 implementer\" in a light lab, with this lesson file, a plan task that names it, and a ledger whose two \"For Task 7:\" lines name no reader (a reconstruction of #537, because its ledger is not retained): exit 3, \"dispatch: refused: Task 7 has no answer for a lesson that asks for one: .celetis/lessons/audit-each-written-document-with-a-fresh-reader.md needs a line that starts `For Task 7: audit-each-written-document-with-a-fresh-reader: `\", and the dispatch record stayed null. With the answer line: exit 0, status ready. The engine of the base 75ae4d70 with the same ledger: exit 0, status ready."
      }
    },
    {
      "id": "cab82777-7666-4505-92ea-c60ea9200f10",
      "requestDigest": "fb8c94bd7b5a67ceac5d35e8c378d86971c4371caa6604ac29c8663ec669c164",
      "date": "2026-12-28",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #650; claude child opus/high\n\nMerge (reviewer rules: merge a proposal into an active lesson that states the same rule, and keep every incident). The active rule already orders an act on each item of the audit list in the same task, and the incident names this lesson, with the diagnosis not-followed. The proposal has observed tool output: the audit named the motion pass in contradiction A, and the task review found no act on it in the report. It adds only the split of an item that names more than one file or procedure, so the survivor takes that split into its action and its check. The rule widens no permission, weakens no check, and contradicts no skill or principle. The inferred cause stays apart from the facts.",
      "related": [
        "settle-each-part-of-an-audit-item",
        "audit-each-written-document-with-a-fresh-reader"
      ],
      "followUp": {
        "state": "verified",
        "detail": "The check of #644 stays: checkAnswers in engine/lib/handoff/handoff.ts, which requireAnswers calls in planNext of engine/dispatch.ts for the implementer role. It refuses dispatch next of a plan task with exit 3 when an active lesson that the plan names for the task holds the text \"For Task <N>: \" in its rule and progress.md has no line \"For Task <N>: <lesson name>: <text>\". The mistake of #650 came after that act, in the task report, which the check does not read, so the check did not accept it. That mistake stays text: no code can tell that a sentence of an audit item names a second file or procedure. The other parts that stay text are those of the review of #644: a document task whose plan does not name this lesson; a document outside a build; an inline build; the tasks final, verify-<k>, and land-<k>; a changed or replacing lesson that the plan does not name; and whether the line names a real reader, whether the audit ran, and whether its items were settled.",
        "reference": "#644",
        "evidence": "The curation child ran bun test ./engine/lib/handoff/plan.test.ts ./engine/lib/handoff/handoff.test.ts at d42f8b98: 35 pass, 0 fail, with the case \"refuses lines of the task that name no lesson, as in #537\". It did not run the real dispatch next again for this lesson; the review of #644 holds that run."
      }
    }
  ]
}
---

# Audit each written or cut document with a fresh reader inside its task

## What happened

The first run of the skill `document` on this repository (issue #354, Task 3, commit fb6a0d2) wrote six explanation documents in six child agents. The parent read each file and checked that it "names a source for each claim" (SKILL.md step 5), and it passed all six. The plan's claim audit (V7: a fresh `claude -p` reader with Read, Grep, and Glob that lists each statement with no file that states it) then listed about 40 items across the six documents: wrong facts (the feature lane "has the most steps"; the board "had four homes"; a stop of the daemon "ends no session"), wrong citations, and reasons with no record. Three fix tasks (verify-1, verify-2, and their repairs) and three audits followed. At the third audit, board.md and records.md still had accepted items.

The plan of #415 cut four documents (AGENTS.md, engine/README.md, engine/board/README.md, plugins/celetis/README.md) in four tasks. Each task had a task review, and the branch had an opus final review. The plan ran the fresh-reader audit (V6) only in the Verify phase, and the lesson rules of the cut tasks did not include this lesson. V6 then listed facts with no other owner that the cuts lost and that every review approved: the reason of a lane rule in AGENTS.md, a Windows caveat and two invariants of the board, and four rules of auto mode and the resume refusal in engine/README.md. Two fix tasks after the final review restored them.

In the build of #472, the Task 1 and Task 2 implementers committed agent-text changes with no independent fresh-reader audit. Task 1 reported "A fresh-reader audit by a separate agent was not run (no subagents allowed)". The briefs carried this lesson, and the implementer prompt said "Never spawn a subagent". The Task 2 review found the gap. The fix ran a fresh `claude -p` session as the reader, which listed 39 new and 6 deleted statements, and the implementer settled each item.

In the build of #486, Task 5 wrote a decision record and changed three documents and five earlier records. The plan step asked for one fresh reader of the task diff, and the task carried this lesson. The coordinator wrote decision lines for the task in `progress.md`, and no line named the reader. The child ran no audit, committed at d92d3d8a, and reported the gap, as the rule says. The task review gave an Important finding for the missing audit and passed the way out of a missed mark. The audit that the coordinator then ran listed 12 items. Item 1 was a rule opposite to the spec, in the record and in `scripts/README.md`.

In the build of #12, Task 10 wrote a decision record and changed seven records and eleven documents. Its plan text carried this lesson, and Step 7 asked for one fresh-reader audit of the changed sections. The coordinator wrote five decision lines for the task in `progress.md`, and no line named the reader. The child ran no audit, committed at aac2643, and reported the gap. The task review gave an Important finding. The audit that the coordinator then ran listed 9 items, and 4 were wrong statements in two documents that the gate had passed.

In the build of #533, Task 1 changed engine code and two documents, and the plan listed this lesson for the task. The coordinator wrote the pre-flight table and one decision line for Task 1 in `progress.md`, and no line named the reader. The child committed at a186fee8 with no audit and reported the gap. The task review gave an Important finding, and a fix round started.

In the build of #534, Task 7 wrote a decision record and changed documents. The plan listed this lesson for the task, and its Step 4 asked for the audit. The line `For Task 7:` of `progress.md` named the interfaces of earlier tasks and ledger decisions, and no reader. The child committed at 0db09108 with no audit and reported the gap. The task review found two false claims about the engine in the documents, and the coordinator ran the audit after the fix round, with a read-only child.

In the build of #537, Task 7 wrote a decision record and changed 20 earlier records. The plan listed this lesson for the task, and its Step 5 asked for a fresh reader. The coordinator wrote six `For Task 7:` lines in `progress.md`, and no line named the reader. The child committed at fdcfb8dc with no audit and reported the gap. The task review passed decisions 9 and 10 of ADR-0212 and ADR-0077. The audit that the coordinator then ran found a false clause in each of them.

In the build of #548, Task 3 added a queue test and changed ADR-0029. The plan listed this lesson for the task. The coordinator dispatched the task with no line `For Task 3:` in `progress.md` that names a reader. The child committed at 5d1b9f48 with no audit and reported the gap. The coordinator ran the audit before the gate and the task review. It found that one sentence of the record claimed a check for more code than the unit tests cover, and 29e37db6 corrected the sentence.

In the build of #549, Task 1 added an integration test and changed `scripts/README.md`. The plan listed this lesson for the task. The coordinator dispatched the task with no line `For Task 1:` in `progress.md` that names a reader. The child committed at c4fb2966 with no audit and reported the gap. The task review found no false statement. The audit in the fix round found a citation of ADR-0029 for a test place that the record did not permit yet, and aec7d0a2 corrected it.

In the build of #544, Task 7 wrote ADR-0216 and changed ADR-0136 and ADR-0004. The plan listed this lesson for the task. The coordinator dispatched the task with no line `For Task 7:` in `progress.md` that names a reader. The child committed at b946418d with no audit and reported the gap. The coordinator ran the audit before the gate and the task review. It found that decision 8 of ADR-0136 had lost its line break, and that decision 3 of ADR-0216 left out one way that the dialog closes.

In the build of #543, Task 12 edited `DESIGN.md`. The plan listed this lesson for the task, and no line `For Task 12:` in `progress.md` named a reader. The child committed at a7cf4d96 with no audit and reported the gap. The task review then found that the document gave the waiting card an orange border and tint that the spec and the component do not have, and that it kept old text on the columns, Pipeline, the epic row, and the card rows. 8a3f198d corrected the document.

In the build of #546, Task 10 changed `DESIGN.md`. The plan listed this lesson for the task. The coordinator sent the first dispatch with no line `For Task 10:` in `progress.md` that names a reader. The child ran no audit and reported the gap. The task review then found wrong colors, wrong sizes, and a wrong tile structure in the document. The coordinator named the reader in a later line.

In the build of #650, the audit of Task 2 ran, and its report settled the list. One item (contradiction A) named a second procedure in the same item: "The motion pass has the same conflict through 'start none'". The report gave no act on that part, although the sheet of the task carried this lesson. The task review raised it as an Important finding.

## Root cause

Inference, not proven: the writer and each check that reads with the writer's context (the parent source check of #354, the task reviews with the writer's ledger in #415) share one view of the sources, so a synthesis past a source looks sourced, and a dropped fact with a plausible owner looks owned. An independent reader that must find a file for each statement, or an owner for each deleted statement, finds the gap. Alternatives: in #354 the writers did not follow the rule "Write each claim only from a source"; in #415 the reviews had the means and missed the facts anyway. The evidence does not separate these causes.

For #415, a further inference: the rule of this lesson named a document whose claims must each come from a source, and did not name a cut, so a plan that selects lessons by the task scope did not select it for the cut tasks.

For #472, inferred: the rule names no reader form that a child can use when its dispatch forbids subagents, so the children read the two rules as a conflict and skipped the audit. Alternative: the children took the reading cases as the audit. The upstream implementer prompt also says "never spawn a reviewer to check your work", so a child that starts a reader on its own goes against its dispatch; the exception belongs to the coordinator, as in [[keep-the-children-of-a-procedure-out-of-a-no-subagent-brief]].

For #486, inferred: for a plan task, the engine writes the sheet and the prompt, and the session sends the prompt unchanged, so "names that reader and its form in the dispatch" gave the coordinator no obvious place. The lines `For Task <N>: <decision>` of `progress.md` reach "The decisions" of the sheet, so they are that place. Alternative: the coordinator took the audit step of the plan as sufficient and did not compare it with the no-subagent rule.

For #12, inferred: this rule already named the place and the time of the line, and the coordinator did not follow it. The engine gives the rule text only to the child, in its sheet. The coordinator wrote the lines from the deferred findings of earlier tasks, and did not read the lesson lines of Task 10 in the plan before the dispatch. Alternative: the coordinator knew the rule and took Step 7 of the plan as sufficient, as in #486.

For #533 and #534, inferred: the coordinator read the lesson lines of the plan as rules for the child, and wrote decision lines only for the conflicts of the pre-flight scan (#533) or for interfaces (#534). For #534, also inferred: the pending proposal of #533 was not in the context of the session. Alternative: the coordinator knew the rule and forgot it. The evidence does not separate the two.

For #537, inferred: the coordinator wrote the lines from the findings of earlier tasks, and did not read the lesson lines of Task 7 before the dispatch, as in #12. Alternative: the coordinator read them as rules for the child. The evidence does not separate the two.

For #548, inferred: the coordinator read the lesson lines of the plan as rules for the child, as in #533. No step of the plan named the audit, and the engine does not check for the line. The evidence does not prove this cause.

For #549, inferred: the coordinator wrote decision lines only for the conflicts of the pre-flight scan, and did not read the lesson lines of Task 1 as rules for itself, as in #533 and #548. Alternative: the coordinator did not read the lesson lines before the dispatch. The evidence does not separate the two.

For #544 and #543, inferred, not proven: the coordinator wrote the decision lines from the results of the task before, and did not read the lesson lines of the document task as rules for itself, as in #12 and #537. Alternative for #544: the step text of the plan, "the task reviewer does this audit", hid the need. Alternative for the faults of #543: the first child did not compare its sentences with the components. The evidence does not separate these causes.

For #546, inferred: the coordinator did not read the lesson lines of the task in the local plan before the dispatch, as in #12 and #537. The evidence does not prove this cause.

For #650, inferred: the second part stood inside an item about another procedure, not on a line of its own, so the writer took the act on the first part as the act on the item. No other cause was examined.

## Fix

Proposed, not enforced: step 5 of the skill `document` runs one fresh audit child for each written document and sends each listed statement back to the writer once; and the plan carries this rule in each task that writes, rewrites, or cuts a document, so the audit runs inside that task and not only in a later Verify phase. Both need a separately authorized change of a skill. The rule stays text: whether a statement is a synthesis of its sources, and whether a deleted fact has another owner, need judgment, and which tasks change a document is a judgment of the plan.

Proposed after #472, not enforced: a dispatch that forbids subagents names the reader of this audit as its one exception and gives its form, for example a fresh headless host session (`claude -p`) with the task diff as input. The child runs no reader that its dispatch does not name; with no named reader, it reports the missing audit.

Proposed after #486, not enforced: the coordinator of a plan task names the reader in a decision line of `progress.md` before the first `dispatch next` of the task. A structural follow-up needs separate authorization: the skill `plan` writes the reader and its form into the audit step of each document task.

Proposed after #12, not enforced: the same change of the skill `plan`, or a `dispatch next` that refuses a task whose lesson rules hold this lesson while no decision line of `progress.md` names a reader. The text alone did not prevent the recurrence. Each change needs a separate authorization, and the owner is the maintainer of the plugin.

After #533 and #534, not enforced: the same refusal of `dispatch next`. The rule was in the lesson lines of each plan task, and the omission recurred two more times, so the text alone does not prevent it. The check rejects the recorded mistakes, because neither session had a reader line at its first dispatch. It needs a separate authorization, and the owner is the maintainer of the plugin.

After #537, not enforced: the same refusal of `dispatch next`. This is the fifth build with this omission (#486, #12, #533, #534, #537). The check rejects this case too, because none of the six lines named a reader. The authorization and the owner stay as above.

After #548, not enforced: the same refusal of `dispatch next`. This is the sixth build with this omission (#486, #12, #533, #534, #537, #548). The check rejects this case too, because the task had no line that named a reader. The authorization and the owner stay as above.

After #549, not enforced: the same refusal of `dispatch next`. This is the seventh build with this omission (#486, #12, #533, #534, #537, #548, #549). The check rejects this case too, because the task had no decision line. The authorization and the owner stay as above.

After #544 and #543, not enforced: the same refusal of `dispatch next`. These are the eighth and the ninth build with this omission (#486, #12, #533, #534, #537, #548, #549, #544, #543). The check rejects both cases too, because no line named a reader. The authorization and the owner stay as above.

After #546, not enforced: the same refusal of `dispatch next`. This is the tenth build with this omission (#486, #12, #533, #534, #537, #548, #549, #544, #543, #546). The check rejects this case too, because no line named a reader at the first dispatch. The authorization and the owner stay as above.

Enforced since #644 for one part: `dispatch next` for the implementer of a plan task exits 3 when the plan names this lesson for the task and `progress.md` has no line that starts `For Task <N>: audit-each-written-document-with-a-fresh-reader: `. This check replaces the refusal that the paragraphs above propose. These parts stay text: a document task whose plan does not name this lesson (#415), a document outside a plan task (#354), whether the line names a real reader, whether the audit ran, and whether its items were settled.

After #650, not enforced: one row for each file or procedure that an item names. This part stays text, because no code can tell that a sentence of an item names a second subject. The check of #644 runs before the child starts, so it does not read the audit list or the report.

## Rule

Applies when an agent writes, rewrites, or cuts a document (a task that adds, deletes, shortens, merges, or moves statements of a document), and the writer, its coordinator, or a reviewer that reads with the writer's context checks the result. Action: in that task, before the commit, have one independent reader that wrote no part of the change read the task diff and list each new statement with no file that states it and each deleted statement with no other owner; settle each item in the same task: cut, correct, or cite a new statement; restore, move, or name the owner of a deleted statement with a quote. When an item names more than one file or procedure, give each of them its own row and act. When the dispatch of the task forbids subagents, the coordinator names that reader and its form in the dispatch as the one exception: for a plan task of the subagent flow, in one line `For Task <N>: <the reader and its form>` of `progress.md` before the first `dispatch next` of the task, and for each other task, in the prompt that the session writes. Before the coordinator writes the decision lines of a plan task, it reads the lesson lines and the steps of that task in the local plan, so that it sees that the task needs this reader. The child runs no reader that the dispatch does not name, and reports a missing audit instead. Check: the task report names the audit, its reader form, its list, and the act on each item and on each file or procedure that an item names, before the task review; a dispatch that forbids subagents for such a task names the reader, for a plan task in "The decisions" of its sheet before the child starts.

## Related lessons

[[ask-the-act-of-a-deleted-sentence-and-of-its-neighbours]]
[[check-removed-terms-in-owned-document-sections]]
[[keep-the-children-of-a-procedure-out-of-a-no-subagent-brief]]
