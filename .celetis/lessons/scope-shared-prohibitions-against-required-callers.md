---
{
  "schema": 1,
  "name": "scope-shared-prohibitions-against-required-callers",
  "description": "Shared instruction changes blocked preserved callers: a global entry prohibition, a new completion test of a step, a step pointer to a web-only rule, and a #457 fix that wrote a no-whole-read sentence for one case of a step with no condition, while another case of the step orders a whole read; and a #471 repair that gated a shared row on the asked hand-built path and dropped the default hand-built paths; and a #672 stop rule of the chief skill that also forbade the acceptance that another part of the same file orders",
  "tags": [
    "process",
    "regression",
    "test",
    "recurring",
    "refix"
  ],
  "date": "2026-12-09",
  "status": "active",
  "source": "The implement session of #672 on Claude Code, review of Task 7, 2026-12-29\n\nimplement session of #471, Task 2 review (2026-12-09)\n\nThe verify session of #457 (ddinkov10/celetis), fix task verify-1, task review of commit 35cd947\n\nFinal review of ddinkov10/celetis#277 (final-reviewer-277, opus/xhigh, 2026-11-08), reproduced by the build\n\nFinal review of ddinkov10/celetis#197",
  "incidents": [
    {
      "id": "672-task-7-finding-1.1",
      "date": "2026-12-29",
      "action": "The implementer wrote in part 10 of the skill chief: \"Else leave auto mode off. Order no start and no acceptance until the maintainer decides.\"",
      "expected": "Section 7 of the spec: \"The chief orders its acceptance, with auto mode on or off\". Section 6, step 2: \"Else it leaves auto mode off and tells the maintainer.\"",
      "observed": "At 57a620e9, part 10 forbade each acceptance after a failed run with no resume, and part 7 of the same file ordered it with auto mode on or off. No reading case had a finished epic in that state.",
      "source": {
        "kind": "tool-output",
        "excerpt": "Review of Task 7: \"The Else branch stops all acceptances, against the spec and against part 7.\"",
        "reference": "#672, Task 7, review of round 0"
      },
      "inference": "Probable cause: the plan row R1 expects \"then no start\", and the text widened it to each act that starts work. Alternative: the implementer read an acceptance as a start.",
      "diagnosis": [
        "not-followed"
      ],
      "revision": "57a620e9",
      "brief": "The implementer sheet of Task 7 holds the rule: \"Word a prohibition in one case of a step with the condition of that case, so that no other case loses its required act.\"",
      "lesson": {
        "name": "scope-shared-prohibitions-against-required-callers",
        "revision": "57a620e9",
        "digest": "c7f28a80428237fb94a697c2b523e8a0441f10d5aff71ce8d74432edb33005d1"
      }
    },
    {
      "id": "a2bc699e-5ed3-4d35-b3e1-5196b4318205",
      "date": "2026-12-09",
      "action": "In the Task 2 repair of #471 (commit f5196f83), the implementer limited the load of impeccable at the row \"A hand-built variant\" of design/design.md to \"the hand-built path that the maintainer asked for\".",
      "expected": "With impeccable installed and working, each hand-built path keeps the acts of the base 26a3b262 (Done when 5), also the default hand-built paths of mobile, desktop, and terminal.",
      "observed": "A reading run (claude -p, claude-opus-5-5) of an iOS filter chip with impeccable installed and no ask: at f5196f83 the session did not invoke impeccable and read quality-bar.md; at the base 4f55c50c it invoked impeccable, read craft-floor.md, and ran the hook check once.",
      "source": {
        "kind": "tool-output",
        "excerpt": "Head: \"Q2. No, you do not invoke `impeccable`.\" \"Q3. You read <plugin>/references/procedures/ui/quality-bar.md.\" Base: \"Q2. Yes. Invoke `impeccable` in step 3.\" \"Q3. Read ~/.agents/skills/impeccable/reference/craft-floor.md.\"",
        "reference": "issue #471, Task 2 review; fixed in b5a25036"
      },
      "inference": "The repair answered one reading case (C4) and keyed the gate on the ask, the one hand-built path that the case named. The callers of the row that reach it by default were not listed before the edit. Alternative: the implementer listed them and judged them out of scope.",
      "diagnosis": [
        "not-followed"
      ],
      "revision": "f5196f8393c5111f7afdc7e8a7c68ce885d5aace",
      "brief": "The Task 2 brief and the repair message carried the lesson scope-shared-prohibitions-against-required-callers (rules-task-2.json).",
      "lesson": {
        "name": "scope-shared-prohibitions-against-required-callers",
        "revision": "26a3b262f7cacfe2795a905f451589f22e65058e",
        "digest": "faadf5073d405b28a95418900dc1bd995acdce0f983f7b151b099202f18d8a5e"
      }
    },
    {
      "id": "4e8b2c71-0d6a-4f3e-b9a2-7c15e8d0f6a3",
      "date": "2026-12-07",
      "action": "The coordinator wrote the verify-1 fix brief: 'make the task-start and re-entry case state that this boundary makes no whole read: no lesson-store index read without --since, also not to learn the command or its output.' The implementer added that sentence, with no condition, to the task-start bullet of Refresh step 3 of task-lessons.md (commit 35cd947).",
      "expected": "The new prohibition holds only for the cases that it means: a task start or a re-entry with a usable plan revision. The case of the same step for no usable revision (no 'Lessons read at:' line, the value none, or an exit 2 of --since) keeps its whole read at a task start.",
      "observed": "The task review found the sentence 'This boundary makes no whole read: run no lesson-store index without --since' unconditional, while the bullet above it orders 'The finding' (a whole read) at the same task start when the plan has no usable revision; a reader that applies the later absolute sentence can skip the required whole read.",
      "source": {
        "kind": "tool-output",
        "excerpt": "Important, task-lessons.md:62: the new sentence is unconditional and can contradict the first bullet. The bullet above (lines 56-57) orders a whole read at that same boundary when the plan has no Lessons read at: line, the value is none, or --since exits 2.",
        "reference": "https://github.com/ddinkov10/celetis/issues/457"
      },
      "inference": "Inferred: the coordinator wrote the fix from the observed failure (an exploratory whole read with a valid plan revision) and named the boundary, not the case of the step, as the scope of the prohibition. The rule set of the brief held scope-shared-prohibitions-against-required-callers, and its action (list every preserved caller of the operation) was not applied to the whole-read case of the same step. Alternative: a reader takes the case bullets as exclusive, so the sentence is harmless; the reading cases R7 and R8 would show it.",
      "diagnosis": [
        "not-followed"
      ],
      "revision": "35cd947",
      "brief": "verify-1 fix brief of #457, 'The lesson rules of this repair': .celetis/lessons/scope-shared-prohibitions-against-required-callers.md Scope each shared prohibition, step gate, and pointer against every preserved caller",
      "lesson": {
        "name": "scope-shared-prohibitions-against-required-callers",
        "revision": "e16b3e3d6f9b205185f5df6ebc918fe6fb42ca2d",
        "digest": "e6676436893dd32ffceccdc3e6eacb520ed01bf05dda9cc9562dc1e3ba171918"
      }
    },
    {
      "id": "07bc92be-a7a7-4842-bad0-7ebc7e6fe193",
      "date": "2026-11-08",
      "action": "Task 2 of #277 made step 2 of docs/procedures/ui.md complete only \"when its findings are in `## Prior art`\" and took the first prompt of `generate` from `## Prior art`; a direct run of /celetis:prototype writes no `## Prior art`.",
      "expected": "Each preserved caller of the changed step keeps a test that it can meet, also the direct run.",
      "observed": "Reading check x5 (claude -p, ui.md 58b7ca08 at e82ee2e): \"The test for 'complete' is not settled by the text for this case … a direct run has no such section\"; the source of the prompt was not settled either.",
      "source": {
        "kind": "tool-output",
        "excerpt": "x5 Q1: \"No, not yet. The text does not settle when step 2 is complete in a direct run.\"",
        "reference": "Runtime report on ddinkov10/celetis#277; docs/superpowers/verification/277-final-red/x5 of the main checkout"
      },
      "inference": "The lesson scope-shared-prohibitions-against-required-callers was not in the Task 2 brief, and the boundary scan did not add it for a new completion test. The build checked the callers of the bypass, not the callers of the new step-2 gate.",
      "diagnosis": [
        "not-retrieved"
      ],
      "revision": "e82ee2e57fc46513098201b3c744962386cde3e4",
      "brief": "Task 2 lesson rules: check-every-consumer-of-a-skipped-upstream-step, give-each-agent-rule-a-check-where-its-actor-reads, keep-child-verification-prompts-independent (no scope-shared-prohibitions)",
      "lesson": {
        "name": "scope-shared-prohibitions-against-required-callers",
        "revision": "40a31cb92ecce73591fc4c75321489240c5392fa",
        "digest": "c5d83fa406da65eea249ed9cfd8e53c8bb40192df233427de4a6fe8eee555b3e"
      }
    },
    {
      "id": "4eb9da81-ce51-4c3e-a96d-3fa7896070a4",
      "date": "2026-11-08",
      "action": "Task 3 of #277 changed step 7 of docs/procedures/ui.md to hide the bar \"as 'Captures' says\" and wrote a hide in \"Captures\" that uses the `style` property and the page CSP, for every kind.",
      "expected": "The captures of mobile, desktop, and terminal keep a hide rule that they can apply.",
      "observed": "Reading check x8 (claude -p, ui.md 58b7ca08 at e82ee2e): \"The text does not settle this … each method in the rule exists only in a web page … A SwiftUI or UIKit overlay in the iOS simulator has none of these.\"",
      "source": {
        "kind": "tool-output",
        "excerpt": "x8 Q1: \"Not settled by the text.\"; Q2: \"Desktop: not settled by the text.\"",
        "reference": "Runtime report on ddinkov10/celetis#277; docs/superpowers/verification/277-final-red/x8 of the main checkout"
      },
      "inference": "The lesson was in the Task 3 brief, and the build listed the callers of the bypass, but it did not list the callers of the changed step-7 pointer, which every kind reads.",
      "diagnosis": [
        "not-followed"
      ],
      "revision": "e82ee2e57fc46513098201b3c744962386cde3e4",
      "brief": "Task 3 lesson rules: scope-shared-prohibitions-against-required-callers sha256:c5d83fa4…; ledger \"callers of the changed operations\" line (bypass callers only)",
      "lesson": {
        "name": "scope-shared-prohibitions-against-required-callers",
        "revision": "40a31cb92ecce73591fc4c75321489240c5392fa",
        "digest": "c5d83fa406da65eea249ed9cfd8e53c8bb40192df233427de4a6fe8eee555b3e"
      }
    },
    {
      "id": "celetis-197-final-review-setup-scope-20261102",
      "date": "2026-11-02",
      "action": "The implementation made update check conditional on an explicit status or troubleshooting request without bounding the rule to entry maintenance. The reviewer initially treated unchanged setup source as preservation.",
      "expected": "The plan removes optional automatic entry maintenance while preserving setup step 4, which explicitly requires the same command for chosen-host discovery.",
      "observed": "The shared entry permits the command only for status/troubleshooting, while setup step 4 requires it for a separate setup task. The coordinator identified the caller; the reviewer then reported the instruction conflict as Important.",
      "source": {
        "kind": "tool-output",
        "excerpt": "Final review: setup:30 says \"Run celetis --agent <host> update check once\"; entry:86 says \"only when the person explicitly requests update status or update troubleshooting.\" Category: non-behavioral instruction-contract finding; no executed setup failure claimed.",
        "reference": "#197 review at 77d210c8293585b10c86e2b00c32f04898aef42a; /root/final_review_197"
      },
      "inference": "Inferred: the shared rule was reviewed mainly against ordinary-work scenarios, and byte-preservation of setup was mistaken for preservation of its dependent instructions. The reviewer reported this uncertainty.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "77d210c8293585b10c86e2b00c32f04898aef42a"
    }
  ],
  "recurrences": 5,
  "reviews": [
    {
      "id": "2d4be774-427c-4db0-8376-fb0ff50d66b8",
      "requestDigest": "c5427757514ce8c5932f213827b17ab1c6add6b7eeb77aa50670ca00ae95531b",
      "date": "2026-11-05",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #236; codex child host default/high\n\nApprove under the reviewer rules: the retained instruction-conflict evidence is observed, the cause is marked as inferred, and the rule states its scope, caller check, and required verification. It preserves the current entry exception for task-required commands and the existing gate.",
      "related": [
        "scope-shared-prohibitions-against-required-callers"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule needs judgment about instruction callers. No structural follow-up is required by this decision."
      }
    },
    {
      "id": "b63b854f-9c11-4403-b8a2-0ba957aaa021",
      "requestDigest": "16810741e440f0720d395ad3b3ac3c3bbed3f9294528dfdd98e26ecfe12d72e5",
      "date": "2026-11-08",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #277; claude child opus/high\n\nMerge under the reviewer rules: the active lesson scope-shared-prohibitions-against-required-callers states the same rule, and both incidents of the proposal name it at its current digest c5d83fa4: the boundary scan did not carry it into the Task 2 brief (not-retrieved), and the Task 3 brief carried it (not-followed). The final review of #277 cites this lesson for the narrowed hide. The incidents are observed: the reading checks x5 and x8 (277-final-red, and 277-final-review/checks) answer that the text does not settle the completion of step 2 in a direct run or the hide of a mobile or a desktop capture, and lane commit ad306ab adds the fixes that the proposal names to docs/procedures/ui.md. A new completion test of a shared step and a pointer to a rule for only some callers are exclusive conditions of a shared instruction. So the survivor keeps the active name, the three incidents, and the earlier review, and widens the applicability to them, with the list of each path, kind, and direct run, and a test or a rule that each caller can meet. The body keeps the observed briefs and reading-check answers apart from the inferred causes. The rule adds checks, weakens none, widens no permission, adds no network or credential act, and agrees with the principle preserve-intended-behavior, with docs/procedures/task-lessons.md (the boundary scan selects each rule that constrains the scope, and the wider applicability names these changes), with \"A direct run\" of docs/procedures/ui.md, and with skills/prototype/SKILL.md. By the principle encode-lessons-in-structure, the rule stays text: the repository has no machine-readable model of the callers of a shared step.",
      "related": [
        "check-every-caller-of-a-new-step-gate-or-pointer",
        "scope-shared-prohibitions-against-required-callers"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text: the repository has no machine-readable model of the callers of a shared step, and finding them needs judgment. This decision requires no structural follow-up."
      }
    },
    {
      "id": "9667e688-9836-4c23-80a9-364150191b92",
      "requestDigest": "30320d52ff9aa7552d572189f33fcf9f9b070dc7ad34c26beb60efe66e81be7b",
      "date": "2026-12-07",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #457; claude child opus/high\n\nMerge (reviewer rules: merge a proposal into an active lesson that states the same rule, and keep every incident). The active lesson scope-shared-prohibitions-against-required-callers already applies when a shared instruction adds a prohibition, and its action lists every preserved caller and path of the affected step; the incident names that lesson as carried in the brief and not followed. The incident is observed tool output of the task review of commit 35cd947, and the lane agrees: commit 0f7767d scoped the sentence, and \"Refresh\" step 3 of task-lessons.md now reads \"With a usable revision, this boundary makes no whole read\". No live or historical lesson holds the incident. The survivor keeps the active name and every incident, source, and review, and names another case of the same step as a caller to list, the condition of the case in the wording of the prohibition, and a reading case under scale-reading-checks-to-the-change for each such case. The inferred cause stays labeled with its alternative. The tag agent-text of the proposal is not in the tag vocabulary and is not kept. The rule adds a check, weakens none, widens no permission, and adds no network or credential act.",
      "related": [
        "scope-a-new-prohibition-to-the-cases-of-its-step-that-it-means",
        "scope-shared-prohibitions-against-required-callers"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text: the cases of a step are prose, and a reading case for each listed case is the check. This review changes lesson data only."
      }
    },
    {
      "id": "0a354577-73f0-421f-a1ac-0a2d08ed97ba",
      "requestDigest": "009e1173433f3e066ecc58cd62605f64fd16013b61a692e7bae794d5c5e4b48e",
      "date": "2026-12-09",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #473; claude child opus/high\n\nMerge (reviewer rules: merge a proposal into an active lesson that states the same rule, and keep every incident). The proposal states the rule of the active lesson scope-shared-prohibitions-against-required-callers: before a shared instruction gets an exclusive trigger or a narrower condition, list every preserved caller, path, and kind, and give each a reading check. A condition that limits a shared row to \"the hand-built path that the maintainer asked for\" is such an exclusive trigger, the incident brief carried that lesson, and the proposal diagnoses not-followed. The survivor keeps one rule: its applicability names a narrowed condition on a shared row, step, or sentence (also in a repair), and its check adds the reading case on a default path that the condition excludes. The incident, its observed head and base runs, and its uncertainty are kept unchanged.",
      "related": [
        "a-repair-that-narrows-a-condition-lists-every-path-that-reaches-it",
        "scope-shared-prohibitions-against-required-callers"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "No structural follow-up is part of this decision."
      }
    },
    {
      "id": "bf9aca5f-f45e-4ccf-8210-3ab4bcd0f37c",
      "requestDigest": "146689bf7614a8a3c7d4140e8ad443f7c4e25521c395c090fa2cbdaca78e678b",
      "date": "2026-12-29",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #672; claude child opus/high\n\nMerge (reviewer rules: merge a proposal into an active lesson that states the same rule, and keep every incident). The incident names this lesson as carried in the brief and not followed, and its digest matches the lesson. The proposed rule is the same rule for one more scope: a prohibition of one part of a file against an act that another part of the file orders. The facts hold in the repository: part 10 at 57a620e9 forbids each acceptance, part 7 of the same file orders it with auto mode on or off, and e212b20c corrects it. No live or historical lesson holds the incident. The survivor keeps every incident and prior review, adds the search for a sentence that orders the forbidden act and a permitted act in the reading case, and labels the cause as inference. It widens no permission, weakens no check or gate, and adds no network or credential act.",
      "related": [
        "read-each-new-prohibition-against-the-acts-that-the-same-file-orders",
        "scope-shared-prohibitions-against-required-callers"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text: which callers, paths, cases, or parts of a file require an act comes from reading prose, and no check in code can tell if a prohibition conflicts with a sentence that orders the act. This holds for the mistake of each of the six incidents."
      }
    }
  ]
}
---
# Scope each shared prohibition, step gate, and pointer against every preserved caller

## What happened

In #197, a new global entry rule permitted update check only for explicit status or troubleshooting requests. The approved plan also preserved setup step 4, which requires that command for chosen-host discovery. Setup source was unchanged, but the shared instruction made its operation ambiguous. The coordinator identified the caller and the final reviewer reported an Important instruction conflict. No runtime setup failure was claimed.

In #277, Task 2 made step 2 of `docs/procedures/ui.md` complete only "when its findings are in `## Prior art`", and the first prompt of `generate` came from `## Prior art`. A direct run of `/celetis:prototype` writes no such section. The reading check x5 answered that the text does not settle when step 2 is complete in a direct run, nor the source of the prompt. Task 3 changed step 7 of the same file to hide the bar or the overlay "as 'Captures' says", and the one hide of "Captures" used the `style` property and the page CSP. The reading check x8 answered that the text does not settle the hide for a mobile or a desktop capture. The Task 2 brief did not carry this lesson. The Task 3 brief carried it, and the ledger line of the callers of the changed operations named only the callers of the bypass.

In #457 (2026-12-07), the Verify fix verify-1 had to stop an exploratory whole lesson-index read at a task start. Its brief asked for a sentence that the task-start boundary makes no whole read, with no condition, and the implementer added it to the task-start bullet of "Refresh" step 3 of `task-lessons.md` (commit 35cd947). Another bullet of the same step orders a whole read at a task start when the plan has no usable revision. The task review found the conflict, and commit 0f7767d scoped the sentence to a task start with a usable revision.

In #471 (2026-12-09), a repair of Task 2 (commit f5196f83) limited the load of `impeccable` at the row "A hand-built variant" of `design/design.md` to "the hand-built path that the maintainer asked for". The Task 2 brief and the repair message carried this lesson. A reading run of an iOS filter chip with `impeccable` installed and no ask did not invoke `impeccable` at f5196f83 and read `quality-bar.md`; at the base it invoked `impeccable`, read `craft-floor.md`, and ran the hook check once. The default hand-built paths of mobile, desktop, and terminal had lost the load. The task review found it, and b5a25036 fixed it.

In #672 (2026-12-29), Task 7 gave the skill `chief` a new part 10 for the time after a failed run. Its last branch said "Order no start and no acceptance until the maintainer decides" (commit 57a620e9). Part 7 of the same file, and the spec, order the acceptance of a finished epic with auto mode on or off. The implementer sheet carried this lesson. The ten reading cases passed, because none had a finished epic after a failed run. The task review found the conflict. Commit e212b20c removed the acceptance from the prohibition, named the limit in the list of limits of part 7, and says there that it does not stop an acceptance.

## Root cause

Inferred: review of the shared trigger focused on ordinary maintenance, while unchanged caller bytes were treated as sufficient preservation. The interaction between the global exclusive condition and the existing task-required command was missed.

In #277, inferred: the boundary scan did not add this lesson for a new completion test, and the build checked the callers of the bypass, not the callers of the new gate of step 2. For the pointer of step 7, the lesson was in the brief, but the build listed the callers of the bypass, not the callers of the changed step, which every kind reads. Each change looked local to the path of the issue.

In #457, inferred: the brief scoped the prohibition by the boundary of the observed failure, not by the case of the step. This lesson was in the rule set of the brief, and its action was not applied to the other case of the same step. Alternative: a reader takes the case bullets as exclusive, so the sentence was harmless.

In #471, inferred: the repair answered one reading case (C4) and keyed the gate on the ask, the one hand-built path that the case named; the paths that reach the row by default were not listed before the edit (diagnosis not-followed). Alternative: the implementer listed them and judged them out of scope.

In #672, inferred: the plan row expected "then no start", and the text widened it to a second act. The other parts of the file that order that act were not compared with it. Alternative: the implementer read an acceptance as a start.

## Fix

Proposed prevention: before adding an exclusive shared trigger, find task-specific callers and compare their required operations with the new condition. Bound the condition to its intended role. Keep a focused caller scenario in the existing verification plan. This remains a judgment rule because the repository has no machine-readable instruction dependency model.

The fix of #277: a direct run gives its findings for the hand-over the place of `## Prior art` in steps 2 and 3 and in the prompt of `generate`, and the `style` hide applies "On the web", while step 7 keeps a hide for each kind. Proposed prevention, not proven: a plan task that adds a completion test to a shared step, or that points a shared step to a narrower rule, carries this lesson, and its reading check starts from each preserved caller (other paths, other kinds, direct runs).

Proposed after #457, not enforced: before a brief or an edit adds a prohibition to one case of a step with several cases, list each other case of the step that reaches the same boundary, and state the prohibition with the condition of its own case. The rule stays text, because the cases are prose; a reading case for each listed case is the check.

Proposed after #471, not enforced: before a repair adds or narrows a condition on a shared row or sentence, list each path that reaches it, and run one reading case for a default path that the condition excludes. The rule stays text, because the set of paths comes from reading the callers.

Proposed after #672, not enforced: for each act that a new prohibition names, search the same file and the spec for a sentence that orders that act. Give the reading case of the prohibition one input with an act that must stay permitted. The rule stays text, because no check can tell if two sentences of a skill conflict.

## Detection signature

A new "no", "never", or "makes no" sentence in one case bullet of a step names the boundary or the actor, while another case of the same step, or another part of the same file, requires that act at the same boundary.

## Rule

Applies when a shared instruction adds an exclusive trigger or a prohibition (also a prohibition in one case of a step that has several cases), adds a completion test to a shared step, points a shared step to a rule that serves only some of its callers, or adds or narrows a condition on a shared row, step, or sentence (also in a repair that answers one reading case). Action: list every preserved caller of the affected operation or step (each task-specific caller, path, kind, and direct run, and each other case of the same step that reaches the same boundary or act), not only the callers of the main operation of the change. Source bytes alone do not prove preservation. Confirm that the shared rule still permits each required caller, and give each caller a test or a rule that it can meet. Word a prohibition in one case of a step with the condition of that case, so that no other case loses its required act. For each act that a new prohibition names, search the same file and the spec for a sentence that orders that act, and state the scope of the prohibition where both can apply. Check: the task report pairs each forbidden act with the sentences that order it, or says that none exists; verify each listed caller through its normal interface; for agent text, a reading check from each listed caller settles its next act, and for each listed case of the step that requires the prohibited act, a reading case under the principle `scale-reading-checks-to-the-change` gives that act on the new text; the reading case of a prohibition holds one act that must stay permitted, and the reader does it; for a narrowed condition, one reading case on a default path that the condition excludes gives the act of the base.

## Related lessons

[[check-every-consumer-of-a-skipped-upstream-step]]
[[plan-condition-must-not-narrow-a-spec-rule]]
