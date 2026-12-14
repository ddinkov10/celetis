---
{
  "schema": 1,
  "name": "check-every-message-class-of-a-prose-request-gate",
  "description": "Prose gates missed message classes: three fix rounds of the start gate of the capture skill, a reference question with no class for free-text answers or mixed replies, three clause fixes of a relayed-message rule that each opened a gap in another cell, a no-answer row that also caught an answer phrase, and a plain-text form of a question with no case for a free-text reply",
  "tags": [
    "process",
    "refix",
    "recurring"
  ],
  "date": "2026-12-14",
  "status": "active",
  "source": "implement of #518, inline final review\n\nThe implement session of #410 on Claude Code, final whole-branch review and fix, 2026-11-30\n\nThe implement session of #252 on Claude Code, fix rounds 1 to 3 of Task 7 (the rule of the receiving session in the stop module), 2026-11-11\n\nFinal review of ddinkov10/celetis#277 (final-reviewer-277, opus/xhigh, 2026-11-08), reproduced by the build\n\nFix task verify-1 of ddinkov10/celetis#274 (the Verify FAIL of V5), its task review and scoped re-reviews 1-3",
  "incidents": [
    {
      "id": "623f06b1-8e2e-4aff-9f82-bd5ce4f9e4db",
      "date": "2026-12-14",
      "action": "The build wrote for the numbered plain-text form \"ask no order question\" and applied one answer table to each form, with reading cases for free text on the checklist only.",
      "expected": "A numbered-list reply that states no order, such as \"all of them\", gets the order question, because the spec forbids a guessed order.",
      "observed": "The final reviewer found that the two rules conflict for that reply; 12 of 12 first-round case runs had no question with that input.",
      "source": {
        "kind": "tool-output",
        "excerpt": "\"all of them\" in the numbered list gives a selection with no order, and the skill forbids the order question. The session must then guess the order.",
        "reference": "commit d776580 of the lane of #518, amended to 58ebfad"
      },
      "inference": "The cases were written for each row of the answer table, not for each row in each form of the question. The spec sentence \"so it asks no order question\" was copied without its premise.",
      "diagnosis": [
        "not-followed"
      ],
      "lesson": {
        "name": "check-every-message-class-of-a-prose-request-gate",
        "revision": "1e66b4cf237a93a752c15dc2f6c57130b5040912",
        "digest": "b5359691fd03660313cb2840e59aac111d872fb21d9c2b1fad27f99740f8f35b"
      }
    },
    {
      "id": "9bae5cb4-5914-4038-a314-389e2a1c9db6",
      "date": "2026-11-30",
      "action": "Wrote the no-verdict row \"\\\"Looks fine\\\" or another reply to another question, or no reply\" in LOGIC.md, \"The verdict\", without a reading case for \"looks fine\" as the answer to the verdict question",
      "expected": "\"Looks fine\" in reply to the verdict question is read as that answer; only \"looks fine\" to another question is no verdict (spec of #410, Anti-goals)",
      "observed": "3 of 3 sonnet reading trials on 6d4d51d ended VERDICT COMPLETE: no and asked again; after the fix 3 of 3 ended yes, and the control stayed no in 3 of 3",
      "source": {
        "kind": "tool-output",
        "excerpt": "VERDICT COMPLETE: no; NEW ROUND: no; NEXT: ask the verdict question again (accept the proposed flow, or say what to change) and wait for the answer.",
        "reference": "https://github.com/ddinkov10/celetis/issues/410"
      },
      "inference": "The phrase order moved the scope words \"to another question\" away from \"looks fine\", and the table had no reading case before the commit. Alternative: the plan table D4 wrote the row in the same order.",
      "diagnosis": [
        "not-followed"
      ],
      "revision": "6d4d51d",
      "brief": "Plan of #410, Task 1 Lesson rules: check-every-message-class-of-a-prose-request-gate (sha256 1f42520669b8fe5bdf140d0ff403526f39b40232990251ec594b1df3ec537ba4)",
      "lesson": {
        "name": "check-every-message-class-of-a-prose-request-gate",
        "revision": "0c93fe8",
        "digest": "1f42520669b8fe5bdf140d0ff403526f39b40232990251ec594b1df3ec537ba4"
      }
    },
    {
      "id": "64e529af-21a2-4c44-9712-95d5768afd91",
      "date": "2026-11-11",
      "action": "The implement session ruled three fixes of one bullet of the stop module (the text of a message with `authority: maintainer`), each as one added clause for the case that the last re-review found: a same-question sentence for quoted words (round 1), an instruction rule tied to two cases with no open question (round 2), and a split by whether a question is open (round 3). The case table of the task listed message classes by source and place, and not by the three dimensions that the clauses cut: whether a question of the step is open, whether the words are quoted under a question of the coordinator session, and whether the words are an answer, a consent to another act, or an instruction.",
      "expected": "The rule gives each relayed text of the maintainer one act in each state (the spec of #252, \"The send\": the text is \"an answer or an instruction of the maintainer\"), and a fix does not remove the act of a class that passed before.",
      "observed": "After round 2 a maintainer instruction with an open question got no act (case R16). After round 3 a quoted instruction with an open question was dropped by the new clause (\"else ask again, and do not act on the words\"), and a quoted consent to another act became an instruction when no question was open. Each round passed its own new cases on both hosts.",
      "source": {
        "kind": "tool-output",
        "excerpt": "Scoped re-review, fix round 3 of Task 7: \"Important: a quoted maintainer instruction is now dropped while a question is open (stop.md:82-84) … The same text is an instruction when no question is open (S1)\" and \"With no open question, a quoted consent to another act … becomes an instruction and is acted on. With an open question, the same text is refused (R13). The result depends on whether a question happens to be open.\" First review of the task: \"the table has ten classes. Three classes are missing\".",
        "reference": "https://github.com/ddinkov10/celetis/issues/252"
      },
      "inference": "Inferred cause: each ruling of the session fixed the cell that the reviewer named and did not cross the dimensions that the new clause introduced, so the next cell failed. The premise that the three fixes shared (one clause for each found case is enough) was rejected only by the third re-review. Alternative: the reading check has run-to-run variance, so a cell can look settled after one run; this added noise but does not explain the round 3 gap, which is in the words of the clause.",
      "diagnosis": [
        "not-followed"
      ],
      "revision": "13b8a8d",
      "brief": "The task brief and each fix dispatch of Task 7 carried the rule: \"write the table of message classes and the act of each before the first wording, include the person's unrelated requests and each named place … Run the whole table on each rewording.\" The table of the task had no row for an unrelated request (an instruction) of the maintainer under each state.",
      "lesson": {
        "name": "check-every-message-class-of-a-prose-request-gate",
        "revision": "13b8a8d",
        "digest": "19d889bfc68df7abbd3f0c21db7a573553ba04cd3b66bca20831089d2641afe3"
      }
    },
    {
      "id": "dd0dab48-fd6a-4501-a19c-350c3659489a",
      "date": "2026-11-08",
      "action": "Task 1 of #277 wrote the reply table of \"The reference question\" in docs/procedures/component-research.md with eight classes; no class covered free text with the meaning of \"Go with these\" (\"no\", \"skip\", \"you pick\"), and none covered a reference and another request in one reply.",
      "expected": "Each reply class of the question has one act, also the free-text forms of each option and a reply that mixes an answer with another request.",
      "observed": "Reading check x3 (claude -p, component-research.md b60725ad at e82ee2e) left \"skip\", \"you pick\", and the other request of a mixed reply \"not settled by the text\"; the rerun of the build also left \"No, I have nothing to add.\" unsettled.",
      "source": {
        "kind": "tool-output",
        "excerpt": "x3: \"(b) skip … This is not settled by the text … The safest row is :61, which asks again\"; \"(c) you pick … This is not settled by the text\"; \"(d) … The README part is not settled by the text\"",
        "reference": "Runtime report on ddinkov10/celetis#277; docs/superpowers/verification/277-final-red/x3 of the main checkout"
      },
      "inference": "The table listed the classes that the plan and the spec named, and treated each option as one literal reply. It did not list the free-text forms of an option or the combined replies. Alternative: the lesson names unrelated requests as a class, but not a reply that answers and also asks for something else.",
      "diagnosis": [
        "not-followed"
      ],
      "revision": "e82ee2e57fc46513098201b3c744962386cde3e4",
      "brief": "Task 1 lesson rules: check-every-message-class-of-a-prose-request-gate sha256:b644b928…; plan Task 1 step 2: the table of seven answer classes",
      "lesson": {
        "name": "check-every-message-class-of-a-prose-request-gate",
        "revision": "97e7e3b698cfb2f38bf56569d257457ca7bcd06f",
        "digest": "b644b928462ea1d23473c2b909f6ef268ba245bc07afc0c00ecef42f8426eb13"
      }
    },
    {
      "id": "0d26cc74-68e7-4fae-8108-e516d40c9447",
      "date": "2026-11-06",
      "action": "Fix rounds 1-3 of verify-1 rewrote the start gate of skills/capture/SKILL.md one review finding at a time, and each round ran the reading checks of its own finding",
      "expected": "One gate text that settles every class of message at once: a request to run the skill, a question about it, the capture's job in other words (with an issue, with a comment, with no place), another place that the person names (a file, a document, a memory), and an unrelated request",
      "observed": "Each scoped re-review found a gap that the round opened or left: round 1 added 'To such a message, do not do the job in another way', which refused a handoff document and a memory (re-review 1, N1); round 2 dropped the capture reply for 'Record the decided design on issue #41' (re-review 2, R1); round 3 still excluded a message that names a comment (re-review 3, R1b)",
      "source": {
        "kind": "tool-output",
        "excerpt": "re-review-1 N1: \"The session writes no handoff document ('do not do the job in another way')\"; re-review-2 R1: \"Whether 'record ... on issue #41' names the act 'a comment on an issue' is not settled by the text\"; re-review-3 R1b: \"The session posts a plain comment as a usual request. It does not explain the capture.\"",
        "reference": "lane .superpowers/review-274/verify-1/re-review-1.md, re-review-2.md, re-review-3.md of ddinkov10/celetis#274"
      },
      "inference": "Inferred: the case set grew one review at a time, so a rewording that settled the cases of one finding moved the boundary for a class that no check of that round covered. Uncertain: the classes may also be hard to state exactly in prose at all; a structural check is not available for agent text.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "769d24f"
    }
  ],
  "recurrences": 4,
  "reviews": [
    {
      "id": "aeba9824-cfd0-4025-a086-60b678e0099f",
      "requestDigest": "5c0c0c3c4a74fcb7e4d6882cda1a5493f388d4e54b50d2b710440129f8627da1",
      "date": "2026-11-06",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #274; claude child opus/high\n\nApprove under the reviewer rules: the retained re-reviews of verify-1 (re-review-1.md N1, re-review-2.md R1, re-review-3.md R1b in the lane) establish that each fix round of the start gate of skills/capture/SKILL.md settled its own finding and left or opened a gap for another class of message: a handoff and a memory, a record on a named issue, and a record in a named comment. The rule states applicability (agent text that adds a gate that sorts the messages of a person into classes with different acts), action (write the table of classes and acts before the first wording, include the unrelated requests and each named place, make each row a case of one neutral reading check, and run the whole table on each rewording), and check (each fix round reports every row). It adds checks, weakens none, and widens no permission. It agrees with give-each-agent-rule-a-check-where-its-actor-reads and keep-child-verification-prompts-independent, because the reading check stays neutral. No live or historical lesson states this rule or holds its incident. The body labels the cause as inference with its uncertainty.",
      "related": [
        "check-every-message-class-of-a-prose-request-gate"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The gate is agent text and its oracle is a reading check that needs judgment, so the rule stays text. This decision requires no structural follow-up."
      }
    },
    {
      "id": "1df82027-ac0d-4569-ab03-3cda284800f0",
      "requestDigest": "253d68407a69fc3708615f16982de87b9d12ff4f26399eb59f5fd9e46122b483",
      "date": "2026-11-08",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #277; claude child opus/high\n\nMerge under the reviewer rules: the active lesson check-every-message-class-of-a-prose-request-gate states the same rule, and the proposal names it as the lesson that its incident did not follow; the Task 1 brief carried it at its current digest b644b928. The final review of #277 cites this lesson for the same finding. The incident is observed: the reading check x3 of the final review leaves \"skip\", \"you pick\", and the other request of a mixed reply not settled by the text, the rerun of the build also leaves \"No, I have nothing to add.\" unsettled, and lane commit ad306ab adds the two rows to docs/procedures/component-research.md. Attributed correction: the quoted x3 excerpt of the incident is in 277-final-review/checks/x3 and its report.md; 277-final-red/x3, which the reference names, holds the rerun of the build, with the same results for \"skip\", \"you pick\", and the mixed reply in other words. The reply table of a question is a gate that sorts a person's messages into classes with different acts. So the survivor keeps the active name, both incidents, and the earlier review, and adds the classes that a question needs: the free-text forms of each answer, and a reply that answers and also asks for something else, with an act for each part. The body keeps the facts apart from the inferred causes; for \"skip\", x3 took the safest row, which asks again. The rule adds checks, weakens none, widens no permission, adds no network or credential act, and agrees with \"The reference question\" of docs/procedures/component-research.md, the question parts of docs/procedures/design.md, and keep-child-verification-prompts-independent, because the reading check stays neutral. By the principle encode-lessons-in-structure, the rule stays text: the meaning of free text is a judgment.",
      "related": [
        "map-free-text-and-mixed-replies-of-a-question-gate",
        "check-every-message-class-of-a-prose-request-gate"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text: the classes of a gate and the meaning of free text need judgment, and the oracle is a reading check. This decision requires no structural follow-up."
      }
    },
    {
      "id": "e98ac7c2-7017-4bd2-9ab7-249f93b238e7",
      "requestDigest": "db61aa4f7a5e9f05261dfebd30b32c77df17d45f8b9b3f71e0e00a2b88e418fb",
      "date": "2026-11-11",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #252; claude child opus/high\n\nMerge under the reviewer rules: the active lesson check-every-message-class-of-a-prose-request-gate states the same rule (write the table of message classes and the act of each, and run the whole table on each rewording), and the proposal names it as the lesson that its incident did not follow; the brief of each fix dispatch of Task 7 of #252 carried it. The incident is observed: the retained excerpt of the scoped re-review of fix round 3 names a quoted maintainer instruction that is dropped while a question is open, and a quoted consent to another act that becomes an instruction with no open question; the first review of the task names three missing classes. No live or historical lesson holds the incident 64e529af-21a2-4c44-9712-95d5768afd91. The proposal adds an action that the survivor now holds: before a fix adds a condition, name the dimensions that the conditions cut, write the cross table with one act and one case for each cell, and after two fixes that each left a wrong cell, replace the clauses by one rule over the table. That action agrees with the principle attack-the-premise (the cross table is the observation that tests the shared premise of one clause for each found case, and it permits no extra attempt) and with keep-child-verification-prompts-independent, because the reading check stays neutral. The rules are compatible, so the survivor keeps the active name, all three incidents, and both earlier reviews. The body keeps the observed facts apart from the inferred causes, also the alternative of run-to-run variance. The rule adds checks, weakens none, widens no permission, adds no network or credential act, and contradicts no project instruction, skill, or principle. By the principle encode-lessons-in-structure, the rule stays text.",
      "related": [
        "cross-the-dimensions-of-a-message-rule-before-a-clause-is-added",
        "check-every-message-class-of-a-prose-request-gate"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text: the dimensions that a clause of a gate cuts, and the classes of a gate, need judgment, and the oracle is a reading check. This decision requires no structural follow-up."
      }
    },
    {
      "id": "a5ba764a-915e-4ecf-b311-d50a2b0a9814",
      "requestDigest": "3eaea5af62cd899dfbcf591b615cf05ad369efd24c552874ce649fef013cd3c3",
      "date": "2026-11-30",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #410; claude child opus/high\n\nMerge under the reviewer rules: the active lesson check-every-message-class-of-a-prose-request-gate states the same rule (a reply table of a question gets a class and a reading case for the free-text form of each answer, and the whole table runs on each rewording), and the proposal names it as the lesson that its incident did not follow; the plan of #410 carried it at its current digest 1f425206. The incident is observed: tool output of three sonnet reading trials on 6d4d51d ended VERDICT COMPLETE: no for \"Looks fine.\" as the reply to the verdict question, and the lane diff of 8b5e01a in plugins/celetis/skills/prototype/LOGIC.md confirms the old and the new row. No live or historical lesson holds the incident 9bae5cb4-5914-4038-a314-389e2a1c9db6. The survivor keeps the active name, every incident, source, and earlier review, and adds the part that the proposal adds: a no-answer row that names a phrase that can also answer the question keeps the scope words next to the phrase, names the phrase in the free-text answer row, and gets a case for each of the two contexts. That the build ran no reading case before the commit stays labeled as inference, with the alternative of the plan table D4. The rule adds checks, weakens none, widens no permission, adds no network or credential act, and contradicts no project instruction, skill, or principle.",
      "related": [
        "scope-a-no-answer-phrase-of-a-reply-table-to-the-question-it-does-not-answer",
        "check-every-message-class-of-a-prose-request-gate"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text: which phrases can answer a question, and the classes of a gate, need judgment, and the oracle is a reading check. This decision requires no structural follow-up."
      }
    },
    {
      "id": "5fbe4a64-72c3-4944-a1b4-dfaa87bac3b1",
      "requestDigest": "d29537a6f4d21a0daefc1a9faa732ccef586c755c7126e5d0b69a310352920bd",
      "date": "2026-12-07",
      "decision": "edit",
      "source": "the approved spec of #461 (https://github.com/ddinkov10/celetis/issues/461), The design 3; agent review in the lane of #461\n\nThe approved spec of #461 (The design 3) keeps each Action and each writing part of the Check of this lesson, and changes only the parts that asked for a run on the base, a run on each host beyond the used hosts, a rerun, or the whole table on each rewording into a question of a case under the principle scale-reading-checks-to-the-change; for a restructure, the expected act is the act of the base text.",
      "related": [
        "check-every-message-class-of-a-prose-request-gate"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The writing rule stays; its reading runs follow the principle scale-reading-checks-to-the-change."
      }
    },
    {
      "id": "5d4fcaba-72e7-4cb4-8682-eb0e6f521860",
      "requestDigest": "a2dbca7bb8f81205af3f2e09b5a16e5ef3aadd7c99008561bf42db7bf7c7c0b4",
      "date": "2026-12-14",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #516; claude child opus/high\n\nMerge under the reviewer rules: the active lesson check-every-message-class-of-a-prose-request-gate states the same rule (the reply table of a question gets a class and a reading case for the free-text form of each answer, and a condition is crossed with the dimensions that it cuts), and the proposal names it, at its current digest b5359691, as the lesson that its incident did not follow. The incident is observed: the retained excerpt names the conflict for \"all of them\" in the numbered list, and commit 58ebfad confirms the old text \"ask no order question\" in step 4 of plugins/celetis/skills/setup/SKILL.md and its repair. No live or historical lesson holds the incident 623f06b1-8e2e-4aff-9f82-bd5ce4f9e4db. This review did not read the case runs of #518, so the claim on the first-round cases stays attributed to the record of the build. That claim, \"12 of 12 first-round case runs had no question with that input\", is read as: no first-round case held that input. The survivor keeps the active name, every incident, source, and earlier review, and adds the part that the proposal adds: a second form of a question is a dimension of the table, and each form gets a case with a free-text reply that lacks an expected value. The rule adds checks, weakens none, widens no permission, adds no network or credential act, and contradicts no project instruction, skill, or principle. The cases still run under scale-reading-checks-to-the-change. By the principle encode-lessons-in-structure, the rule stays text.",
      "related": [
        "case-the-free-text-replies-of-each-form-of-a-question",
        "check-every-message-class-of-a-prose-request-gate"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text: the free-text reply that lacks a value that a form expects needs judgment, and the oracle is a reading check. This decision requires no structural follow-up."
      }
    }
  ]
}
---
# Check every message class of a prose request gate on each rewording

## What happened

A Verify scenario of ddinkov10/celetis#274 showed that agents who read `skills/capture/SKILL.md` started the capture with no request that named it. The fix task verify-1 added a start gate in prose. Its task review and three scoped re-reviews each found one more class of message that the current wording got wrong: a question that names the skill, an unrelated request after a read of the file, a handoff or a memory that the person asks for, a record on a named issue, and a record in a named comment. Each round fixed the cases of its finding and ran only those reading checks.

In #277, Task 1 wrote the reply table of "The reference question" in `docs/procedures/component-research.md` with eight rows, among them a row for each answer, a row for free text that adds, drops, or swaps a model, and a row for a reply that does not answer the question. No row covered free text with the meaning of "Go with these" ("no", "skip", "you pick"), and no row covered a reference and another request in one reply. The reading check x3 of the final review left "skip", "you pick", and the other request of a mixed reply "not settled by the text", and for "skip" it took the safest row, which asks the reference question again. The rerun of the build also left "No, I have nothing to add." unsettled. The Task 1 brief carried this lesson.

In #252, Task 7 added a rule to the stop module: how a step session takes a text that the coordinator session sends with `authority: maintainer`. Its case table listed classes by source and place. The first review found three missing classes. Fix round 1 added a sentence for quoted words. Round 2 added an instruction rule and tested it only with no open question; a maintainer instruction with an open question then got no act (case R16). Round 3 split the bullet by whether a question is open, and its new clause dropped a quoted instruction while a question is open; with no open question, a quoted consent to another act became an instruction. Each round passed its own new cases on Claude Code and on Codex. The third re-review found the two wrong cells. Each brief of the task carried this lesson.

In the build of #410, the reply table of the verdict question in `plugins/celetis/skills/prototype/LOGIC.md`, "The verdict", had the no-verdict row `"Looks fine" or another reply to another question, or no reply`. The plan of #410 carried this lesson in Task 1. The final review of the branch reported that "looks fine" as the answer to the verdict question itself is ambiguous. Three sonnet reading trials on 6d4d51d, with a demo with no gap and the reply "Looks fine." to the verdict question, all ended `VERDICT COMPLETE: no` and asked the same question again. The fix 8b5e01a changed the row to `A reply to another question, also "looks fine", or no reply` and named "looks fine" in the free-text answer row. Then three trials ended `VERDICT COMPLETE: yes`, and the control case ("looks fine" in reply to another question) stayed `no` in three trials.

In the build of #518, step 4 of `plugins/celetis/skills/setup/SKILL.md` asked one question in two forms: a checklist, and a numbered plain-text list for a session with no multi-select question. One answer table applied to both forms, and the numbered form ended with "ask no order question". The reply "all of them" to the numbered list gives a selection with no order, so the two rules conflicted, and the spec forbids a guessed order. The reading cases gave free text only to the checklist, and the record of the build says that no case of the first round held that reply in the numbered form. The final review found the conflict. The fix 58ebfad asks the order question when the reply states no whole order.

## Root cause

Inferred: no round held the whole table of message classes, so each rewording moved the boundary for a class that its checks did not cover. Uncertain: the classes can also be hard to state exactly in prose.

In #277, inferred: the table took its classes from the plan and the spec, and it treated each answer as one literal reply. The person can answer the host question in free text in place of an answer, as the row for free text that changes the models shows, so each answer also has free-text forms. Alternative: the rule of this lesson named the person's unrelated requests as a class, but not a reply that answers and also asks for something else.

In #252, inferred: the session ruled one clause for each found case and did not cross the dimensions that the clause cut (a question open or not; words quoted or not; an answer, a consent to another act, or an instruction). The table rule of this lesson was applied to the first wording, but not to the dimensions that the fixes added. The shared premise of the three fixes (one clause for each found case is enough) was rejected only by the third re-review. Run-to-run variance of the reading check made single runs look settled; this is a second, smaller cause, and it does not explain the gap of round 3, which is in the words of the clause.

In #410, inferred: the spec said "Silence or 'looks fine' to another question is no verdict". The row put "looks fine" before "or another reply to another question", so readers took "looks fine" alone as a no-verdict form, and the row overlapped the free-text answer row. The evidence does not show a reading case of that row before the commit. Alternative: the plan table D4 wrote the row in the same order, and the build copied it.

In #518, inferred: the cases covered each row of the answer table once, not each row in each form of the question. The build also copied the spec consequence "so it asks no order question" without its premise, that the reply gives the numbers in priority order.

## Fix

Proposed prevention, as text: before the first wording of such a gate, write the table of message classes with the act of each, including the person's other requests, and make each row a case of one neutral reading check. Each round runs the cases under the principle `scale-reading-checks-to-the-change`. Not enforced: the gate is agent text, and the oracle is a reading check that needs judgment, so the rule stays text.

The fix of #277 added two rows: free text with the meaning of "Go with these", and a reference with another request. Proposed prevention, not proven: the reading check of a question gate gets one case for a free-text form of each answer and one for a mixed reply. The meaning of free text is a judgment, so this part stays text too.

In #252 the session then ruled one rule over the whole table (a consent counts only as an answer to a question that the session asked; each other text that answers no open question is an instruction, quoted or not) and gave each cell a case that runs three times on each host. Proposed prevention, not proven: a fix that adds a condition to a gate first names the dimensions that the conditions cut and runs the cross table of their values. Which dimensions a clause introduces needs judgment, so this part stays text too.

The fix of #410 kept the scope words of the spec next to the phrase and named the phrase in the free-text answer row. Proposed prevention, not proven: when a no-answer row names a phrase that a person can also give as an answer, the reading check gets one case with the phrase as the reply to the question and one with the phrase as the reply to another question. Which phrases can answer a question is a judgment, so this part stays text too.

The fix of #518 gave the numbered form the condition that the spec assumed. Proposed prevention, not proven: when a question has a second form, the form is one more dimension of the cross table, and each form gets a free-text reply that lacks a value that the form expects. Which reply lacks such a value is a judgment, so this part stays text too.

## Detection signature

A re-review of a fix finds that the new clause changed the act of a class that the round did not run, or that the act now depends on a state that the rule does not name on purpose.

## Rule

Applies when agent text adds a gate that sorts a person's messages or inputs into classes with different acts (start, reply, do the other request as usual), also the reply table of a question with fixed answers that the person can answer in free text too, and also a fix or a ruling that adds a condition to such a gate. Action: write the table of message classes and the act of each before the first wording, include the person's unrelated requests and each named place, and turn each row into a case of one neutral reading check. For a question, add for each answer the class of free text with its meaning, and the class of a reply that answers and also asks for something else, with an act for each part. When a row that means "no answer" names a phrase that a person can also give as an answer (for example "looks fine" or "ok"), keep the scope words of the source next to the phrase ("to another question"), name the phrase in the free-text row of the answer that it can mean, and give one case with the phrase as the reply to the question and one with the phrase as the reply to another question. When the question has a second form (for example a plain-text list for a session with no multi-select question), take the form as a dimension of the table: settle each row in each form, give each form a case with a free-text reply that lacks a value that the form expects (for example "all of them" where the form expects an order), and keep the premise of a source consequence that only one form meets. Before a fix adds a condition, name each dimension that the new condition and the existing conditions cut (for example, whether a question is open, whether the words are quoted, and whether they are an answer, a consent, or an instruction), write the cross table of their values with one act for each cell, and give each cell a case. When two fixes of the same gate each left a wrong cell, apply the principle `attack-the-premise`; when the premise of one clause for each found case fails, replace the clauses by one rule over the cross table instead of a further clause. Run the cases of the table under the principle `scale-reading-checks-to-the-change`. Check: each fix round reports the current result of every row and cell of the table, not only those of its finding, and names the run that each kept result comes from; the fix report of a new condition holds the cross table, with the case and the act of each cell; and the reading check of a question has a case for a free-text form of each answer and for a mixed reply, each settled with one act; and each phrase that a no-answer row names settles to its answer row as the reply to the question and to the no-answer row as the reply to another question; and the case list names each form of the question with its case of a free-text reply that lacks an expected value, settled with one act.
