---
{
  "schema": 1,
  "name": "keep-the-children-of-a-procedure-out-of-a-no-subagent-brief",
  "description": "Implementer briefs forbade every subagent, so a design review that requires two isolated critique assessments ran degraded, three times: a standard template in #360, a shared prompt helper in #347 while the brief carried this lesson, and a shared prompt in #374 whose brief did not carry it",
  "tags": [
    "process",
    "recurring"
  ],
  "date": "2026-11-22",
  "status": "active",
  "source": "The implement session of #374 on Claude Code, Task 4 (design review) and its task review, 2026-12-06\n\nIssue #347, implement session, Task 7 of the subagent flow\n\nThe implement session of issue #360, the dispatch and the task review of Task 8",
  "incidents": [
    {
      "id": "deb971a8-e619-419e-aed3-dbf14b78dd75",
      "date": "2026-12-06",
      "action": "The controller dispatched the Task 4 design review with the shared implementer prompt, which says \"Never spawn a subagent\", and named no child of the design-review procedure as an exception.",
      "expected": "The dispatch names each child agent that the design-review procedure requires as the one exception to the no-subagent rule, so the critique runs as the procedure says.",
      "observed": "The child reported: \"The review is degraded (single-context, no sub-agents allowed).\"",
      "source": {
        "kind": "tool-output",
        "excerpt": "Task 4 report status line: \"Round 1 of 2 ran, and round 2 was not needed. The review is degraded (single-context, no sub-agents allowed).\"",
        "reference": "task 4 child report of the #374 build, commit 204e2b2"
      },
      "inference": "Observed: the brief forbade subagents with no exception. Inferred: the active lesson did not reach the brief because the controller selected Task 4 lessons from the plan list and a narrow scan. Recurrence of the incident class of #360 and #347.",
      "diagnosis": [
        "not-retrieved"
      ],
      "revision": "204e2b2"
    },
    {
      "id": "7a8838b1-4e19-4655-a456-2d555afef5ad",
      "date": "2026-11-23",
      "action": "The coordinator dispatched Task 7 (the design review) with its reusable implementer prompt, which says \"You do not dispatch subagents\", and named no exception.",
      "expected": "The dispatch names the two isolated critique assessments that the design procedure requires as the one exception to the no-subagent rule.",
      "observed": "The child ran critique in one context and marked the result degraded. The task review then required a repeat with two isolated assessments, which cost a fix round of about one hour.",
      "source": {
        "kind": "tool-output",
        "excerpt": "DEGRADED: single-context (the brief forbids subagents, so Assessment A and Assessment B ran in this session, not as two isolated sub-agents).",
        "reference": "https://github.com/ddinkov10/celetis/issues/347"
      },
      "inference": "The rule was in the task brief, and the coordinator generated the prompt from a shared helper for each task, so the prompt did not vary with the procedure of the task. The cause is inferred from the session; no other cause was ruled out.",
      "diagnosis": [
        "not-followed"
      ],
      "revision": "4f10c67",
      "brief": "Task 7 brief of #347 carried the rule; the dispatch prompt said: You do not dispatch subagents.",
      "lesson": {
        "name": "keep-the-children-of-a-procedure-out-of-a-no-subagent-brief",
        "revision": "31bc92e",
        "digest": "43ec3ce250e51716eb2d8546865806efa90ce74926eec3d3abb2a1b4f407a1d7"
      }
    },
    {
      "id": "dispatch-30956770-b59b-43d5-9968-5364986c9ae7",
      "date": "2026-11-22",
      "action": "Dispatched the Task 8 design review with the standard implementer text \"Do the work yourself. Do not spawn a subagent or a reviewer.\"",
      "expected": "The brief lets the child start the two isolated critique assessments that design.md, \"The design review\", step 1 requires",
      "observed": "The child ran the critique as one context and reported it as degraded because the task forbade a sub-agent",
      "source": {
        "kind": "tool-output",
        "excerpt": "The critique ran as one context (degraded), because the task forbids a sub-agent."
      },
      "inference": "The coordinator reused one implementer template for each task and did not compare its no-subagent line with the procedure that the brief names. An alternative is that the upstream template rule and the project procedure conflict for any task that names a procedure with its own children. The evidence does not separate these causes.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "f0f2b4b621e035b6229d80034b7f0b4091249c92",
      "brief": "design.md, \"The design review\": \"They stay two isolated sub-agents\""
    }
  ],
  "recurrences": 2,
  "reviews": [
    {
      "id": "bfe601e2-c289-43cb-8b78-61f596f738d2",
      "requestDigest": "6d8ecf848b901c6da9b318dba5af3799a33e09d08a360b781ae6b662dec3d4f1",
      "date": "2026-11-23",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #359; claude child opus/high\n\nApprove under the reviewer rules. The incident holds observed tool output: the child reported the critique as one degraded context because its brief forbade a sub-agent. The installed design.md, \"The design review\", step 1 requires two isolated sub-agents, so the rule follows that procedure. It names only children that the procedure already requires, so it widens no permission and weakens no check. scope-shared-prohibitions-against-required-callers covers a prohibition added to a shared instruction, and give-each-agent-rule-a-check-where-its-actor-reads covers the reach of a constraint; neither states this check of a dispatch brief, so no merge applies.",
      "related": [
        "keep-the-children-of-a-procedure-out-of-a-no-subagent-brief"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "The step design.md or the implement skill can state this exception for a design-review task. This needs separate authorization."
      }
    },
    {
      "id": "f5948e54-2d80-4cf7-983f-47ee7f46f03a",
      "requestDigest": "a9b3bf254c2d476cb74ebafbdf4876e9aa8b80349c66a80f13f4b2cfbd6a9b39",
      "date": "2026-11-24",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #347; claude child opus/high\n\nMerge (reviewer rules: merge a proposal into an active lesson that states the same rule, and keep every incident). The proposal has observed tool output (the child reported DEGRADED single-context because the brief forbade subagents). Its incident names keep-the-children-of-a-procedure-out-of-a-no-subagent-brief as the lesson that the brief of the task carried, with the diagnosis not-followed, and its rule states the same act: read the procedure of the task and name its required children as the exception. The active lesson already inferred the reuse of one template as a cause. The merge keeps both incidents and the prior review, and extends the survivor to a prompt that a reused template or a shared helper builds. The rule names only children that the procedure already requires, so it widens no permission, weakens no check, and adds no network or credential act. The installed dispatch.md, \"One child\", step 5, requires the brief to carry the required skills and constraints, which agrees with the rule.",
      "related": [
        "check-a-reused-dispatch-template-against-the-procedure-of-the-task",
        "keep-the-children-of-a-procedure-out-of-a-no-subagent-brief"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "The step design.md or the implement skill can state this exception for a design-review task, or a check can compare the procedures that a brief cites with the procedures that require children. This structural work needs separate authorization; this review changes lesson data only."
      }
    },
    {
      "id": "222ed6e2-4aaf-429c-84ef-6f65b9335c19",
      "requestDigest": "172ad0ed34b90cc16f7707034fef5a63c9ed495b5e50651d0edbbf31d9af6152",
      "date": "2026-12-06",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #374; claude child opus/high\n\nMerge (reviewer rules: merge a proposal into an active lesson that states the same rule, and keep every incident). The proposal has observed tool output (the Task 4 report of #374: \"The review is degraded (single-context, no sub-agents allowed).\"). Its rule (read the procedure for its required children and name them in a no-subagent dispatch prompt as the one exception, or say that it requires none; check the prompt and the report) is the rule of keep-the-children-of-a-procedure-out-of-a-no-subagent-brief, which the proposal itself names. The survivor keeps the new incident, the two earlier incidents, and both earlier reviews; its body adds the #374 facts and keeps the inferred cause (not-retrieved under the lesson scan before afe035d) apart from them. The rule names only children that the procedure requires, so it widens no permission, weakens no check, and adds no network or credential act.",
      "related": [
        "name-the-required-children-of-a-design-review-in-its-brief",
        "keep-the-children-of-a-procedure-out-of-a-no-subagent-brief"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "The shared implementer-prompt helper of the controller, the step design.md, or the implement skill can name the required children of a design-review task as the exception, or a check can refuse a dispatch of a procedure task whose prompt forbids subagents with no exception line. This structural work needs separate authorization; this review changes lesson data only."
      }
    },
    {
      "id": "33cdf719-ac35-47aa-abd1-74218d4955d3",
      "requestDigest": "2d7dbf23282f4b86f58d3130aaee4389ff1e26c345117db12f7ecc1b76a5b698",
      "date": "2026-12-28",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #650; claude child opus/high\n\nRecord of the check issue #650 (\"The record of a check issue\"). The claim of the lane is true: the check rejects the recorded mistake, a design-review task whose dispatch names none of its required children. Correction of the Fix section only: it now says which part is enforced. The Rule section stays as it is, because the evidence needs no correction of it and the spec of #650 excludes a change of the rule. The incidents and the prior reviews are unchanged. The check does not cover the whole rule, so the lesson stays active.",
      "related": [
        "keep-the-children-of-a-procedure-out-of-a-no-subagent-brief"
      ],
      "followUp": {
        "state": "verified",
        "detail": "Check: childGap in engine/lib/handoff/plan.ts finds the gap, and checkChildren in engine/lib/handoff/handoff.ts refuses it. planNext of engine/dispatch.ts calls checkChildren for the implementer role before it changes the dispatch record. dispatch next of a plan task exits 3 when a line of the task outside a code block holds the path <plugin>/references/procedures/design/review.md or <plugin>/references/procedures/design/motion-pass.md, and the first line \"Child agents:\" of the task does not name each required child (Assessment A and Assessment B, or impeccable-motion-reviewer) and does not say \"none, because <reason>\". The check reads the task, not the prompt: the text of build-briefs.md makes that line the exception to the ban of the prompt on subagents. Parts that stay text: a procedure that is not in the table childProcedures; a task that names the file in another form, for example by an absolute path; a \"none\" line with a wrong reason; whether the child obeys the line, and whether each named child ran; an inline build; a prompt that a session writes itself (final, verify-<k>, land-<k>); and a prompt that the controller changed.",
        "reference": "#650",
        "evidence": "The curation child ran the check at d42f8b98. (1) bun test ./engine/lib/handoff/plan.test.ts ./engine/lib/handoff/handoff.test.ts: 35 pass, 0 fail; the case \"a design-review task with no line, as in #640\" holds the recorded mistake, a design-review task that names no child. (2) parseBrief and checkChildren on two real tasks of the plan of #577, which has no \"Child agents:\" line. Task 13, the design review: \"Task 13 does not name the child agents of <plugin>/references/procedures/design/review.md: Assessment A, Assessment B.\" Task 12, the motion pass: the same refusal for impeccable-motion-reviewer. Task 13 with the line \"**Child agents:** Assessment A, Assessment B\": no refusal. (3) Limits seen in the same run: Task 13 with absolute paths, and with \"none, because x\": no refusal. Not run by the child: the real dispatch next. The Verify report of #650 gives it at d42f8b98 in a light lab with the design-review task of #640 and no line: exit 3, the reason \"Task 2 does not name the child agents of <plugin>/references/procedures/design/review.md: Assessment A, Assessment B.\", and an unchanged dispatch record; with the line: ready. The plans of the incidents (#360, #347, #374) were not run."
      }
    }
  ]
}
---
# Keep the children of a procedure out of a no-subagent brief

## What happened

The implement session of #360 dispatched Task 8, a design review, with the standard implementer text that forbids each subagent. The procedure of that task, `design.md`, "The design review", requires `critique` to run as two isolated assessments. The child obeyed the brief, ran one context, and marked the critique degraded. The coordinator found the conflict after the task review, and authorized the two children for round 2.

In the subagent flow of #347, the coordinator built each implementer prompt with one shared helper, which says "You do not dispatch subagents". Task 7 was the design review, and its task brief carried this lesson. The dispatch named no exception. The child ran critique in one context and marked the result degraded. The task review required a repeat with two isolated assessments, which cost a fix round of about one hour.

In the build of #374, the controller sent the Task 4 design review the shared implementer prompt with "Never spawn a subagent" and named no exception. The child ran the critique in one context and reported "The review is degraded (single-context, no sub-agents allowed)." This lesson was not in the Task 4 brief.

## Root cause

Inferred: the coordinator reused one implementer template for each task, and did not compare its no-subagent line with the procedure that the task names. An alternative cause is the conflict between the upstream template and a project procedure with its own children. The evidence does not separate these two causes.

Inferred for #347: a shared prompt helper does not vary with the procedure of the task, so the fixed sentence hid the rule that the brief carried. No other cause was ruled out.

Inferred for #374: the controller selected the lessons of Task 4 from the plan list and a narrow keyword scan, so this lesson did not reach the brief (diagnosis not-retrieved). That session ran before afe035d, which makes each task boundary read the whole lesson index by `task-lessons.md`, "The finding". Uncertain: whether the index read would have selected this lesson.

## Fix

Proposed prevention, not enforced: before each dispatch, also one from a reused template or a shared helper, search the procedures that the task names for required child agents, and name exactly those children as the exception in that dispatch. A structural follow-up that needs separate authorization: the step `design.md` or the `implement` skill states this exception for a design-review task, or a check compares the procedures that a brief cites with a list of procedures that require children. Until then, this rule stays text, because the choice depends on reading the procedure. Check: a brief for a design review names the two assessments, and its report carries no degraded mark when the host can start them.

Enforced since #650 for one part: `dispatch next` for the implementer of a plan task exits 3 when a line of the task holds `<plugin>/references/procedures/design/review.md` or `<plugin>/references/procedures/design/motion-pass.md`, and the line `**Child agents:**` of the task neither names each required child nor says `none, because <reason>`. This check replaces the structural follow-up that the paragraph above proposes. These parts stay text: each other procedure, a task that names the file in another form, whether the reason of a `none` line is true, whether each named child ran, and a prompt that a session writes or changes itself.

## Detection signature

`degraded` in a design-review report, with a brief or a dispatch prompt that holds `Do not spawn a subagent` or `You do not dispatch subagents`

## Rule

Applies when a coordinator writes an implementer brief or a dispatch prompt that forbids subagents, also one that a reused template or a shared helper builds, for a task that names a procedure. Action: before each dispatch, read that procedure for child agents that it requires, and name exactly those children in that dispatch as the one exception. Check: for each task that names a procedure, the dispatch prompt lists each child that the procedure requires, or says that it requires none, and the task report shows that each ran, or the exact limit that stopped it.

## Related lessons

[[give-each-agent-rule-a-check-where-its-actor-reads]]
[[scope-shared-prohibitions-against-required-callers]]
