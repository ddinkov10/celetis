---
{
  "schema": 1,
  "name": "plan-condition-must-not-narrow-a-spec-rule",
  "description": "A plan, a repair ruling, a fix brief, a findings file, a design-review refine fix, a build sentence, a text fix after a failed reading case, an exception in a design document, an exclusion of a kind in code, or a text fix offered to the maintainer changed a spec rule or its scope with no maintainer decision on the named conflict, and the build dropped a required case or broke a spec rule",
  "tags": [
    "process",
    "ui",
    "recurring",
    "false-negative",
    "refix"
  ],
  "date": "2026-12-20",
  "status": "active",
  "source": "The implement session of #557 on Claude Code, task review of Task 7, 2026-12-30\n\nThe implement session of #676 on Claude Code, re-review of Task 4, 2026-12-29\n\nThe implement session of #672 on Claude Code, re-review of Task 4 round 1, 2026-12-29\n\nThe implement session of #537 on Claude Code, Task 4 and its task review, 2026-12-20\n\nThe implement session of #472 on Claude Code, Task 2 and its task review, 2026-12-09\n\nThe implement session of #374 on Claude Code, Task 4 (design review) and its task review, 2026-12-06\n\nThe verify session of #444 on Claude Code, verify-2 fix, 2026-12-05\n\nThe implement session of #427 on Claude Code, task review of Task 4, 2026-11-30\n\nThe implement session of #404 on Claude Code, final whole-branch review, 2026-11-29\n\nimplement session of #381 (coordinator), claude\n\nThe implement session of #311 on Claude Code, task review of Task 11 (the design review), 2026-11-14\n\nTask 4 of ddinkov10/celetis#269 (implement step, subagent flow), controller Ruling 6 and its correction Ruling 7\n\nFinal fix wave of ddinkov10/celetis#263\n\nFinal review of ddinkov10/celetis#250, implement step session (coordinator incident)\n\nTask 3 review of #182 (ddinkov10/celetis), controller-confirmed reproduction",
  "incidents": [
    {
      "id": "557-task-7-finding-1.1",
      "date": "2026-12-30",
      "action": "Commit ba549e59 made waitOfRun of engine/lib/channel/desk.ts return null for each unwatched run (resume, assist, accept), so a dialog of such a run was no item that opens a chief. The report listed the exclusion as an addition to the plan, with the reason that a person sits at them.",
      "expected": "A dialog of such a session is an item. The spec of #557 says of a quick step, an assist session, and an accept-epic session: \"When such a session shows a dialog, the second row applies.\"",
      "observed": "A probe of the reviewer gave the item 412 for the kind number and no item for assist, accept, and resume. Commit 3e1de59c fixed it, and its three new tests failed before the fix.",
      "source": {
        "kind": "tool-output",
        "excerpt": "Task review, Important 1: \"a dialog of an unwatched run never opens a chief.\" Kind number gives [\"412\"]. Kinds assist, accept, and resume give [].",
        "reference": "https://github.com/ddinkov10/celetis/issues/557"
      },
      "inference": "Not certain: the implementer possibly applied the reason for an ended turn of such a session to its dialog too. Alternative: the brief gave the rule in its general form only, and the sentence that names these sessions stands in another section of the spec.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "ba549e59"
    },
    {
      "id": "5d634a6f-6b19-46cf-b234-33659ce9a382",
      "date": "2026-12-29",
      "action": "The fix round of Task 4 added a text exception to DESIGN.md:447-448 for a color that the page already had, the Ink Muted title of an issue that waits for a slot",
      "expected": "A Decision: line that quotes the affected rule and names the conflict",
      "observed": "The report says \"No written rule gave this color\", while DESIGN.md:288 gives titles Ink",
      "source": {
        "kind": "tool-output",
        "excerpt": "Re-review of Task 4 at caaa6d22: \"One new Important item is open: the `Decision:` line for `DESIGN.md:447-448`.\" The report of the implementer said \"No written rule gave this color\".",
        "reference": "https://github.com/ddinkov10/celetis/issues/676"
      },
      "inference": "The implementer read line 288 as a summary of colors and not as a rule. Not certain.",
      "diagnosis": [
        "not-followed"
      ],
      "revision": "caaa6d22",
      "brief": "task-4-implementer.md of #676 carried .celetis/lessons/plan-condition-must-not-narrow-a-spec-rule.md with the digest 69bacc2f4936dcff5378872b5ab477597d0e4a778f8977e9a8dbd1b39f210812",
      "lesson": {
        "name": "plan-condition-must-not-narrow-a-spec-rule",
        "revision": "87e228633668ec00e2b4bb6000e3d39aa73af976",
        "digest": "69bacc2f4936dcff5378872b5ab477597d0e4a778f8977e9a8dbd1b39f210812"
      }
    },
    {
      "id": "672-task-4-finding-1.2",
      "date": "2026-12-29",
      "action": "The coordinator wrote in Finding 1.2 of task-4-findings-1.md that \"an answer that the chief gives while no turn waits (a text for a running session)\" must keep working. It did not compare that exception with the replay block of the scenario in the same brief.",
      "expected": "Each exception of a finding agrees with the brief. Step 4 of the replay block of \"You are first\" gives \"refused: nothing waits\" for an act of the chief after the act of the maintainer, in each order of the save and the typed text.",
      "observed": "At b45fdf60 the run held TYPED 1 and then ANSWER 1: chief answer and coordinator deliver both exited 0 when the run already worked at the save.",
      "source": {
        "kind": "tool-output",
        "excerpt": "Re-review of Task 4: \"[1.2] NOT ADDRESSED for one order of the acts\"; probe: \"hasTyped\":true,\"hasAnswer\":true; \"The direction and the brief cannot both hold for this order.\"",
        "reference": "#672, Task 4, re-review of round 1"
      },
      "inference": "Probable cause: the coordinator added kept cases from its own model of the command and not from the brief. Alternative: the brief states the refusal only in the values of a replay block, which is easy to miss.",
      "diagnosis": [
        "not-retrieved"
      ],
      "revision": "b45fdf60",
      "brief": "The lesson lines of Task 4 name three lessons, and plan-condition-must-not-narrow-a-spec-rule is not one of them.",
      "lesson": {
        "name": "plan-condition-must-not-narrow-a-spec-rule",
        "revision": "5a770a8e",
        "digest": "69bacc2f4936dcff5378872b5ab477597d0e4a778f8977e9a8dbd1b39f210812"
      }
    },
    {
      "id": "b60dc4e6-4fc3-4d5f-8862-2d2eca996dd8",
      "date": "2026-12-20",
      "action": "Commit cf1074d7 wrote in stop/unattended.md, item 3 of \"What still blocks\": \"A repair limit of \"The repair limits\" of that file is this item: where its table says to ask, block.\"",
      "expected": "The scope of the spec sentence \"A repair limit is this block.\" stays, and the task report pairs each restating sentence with its spec sentence.",
      "observed": "The sentence left out each repair limit that the table does not send to a question, for example exit 8 of dispatch. The report had 3 pairs for a file with more restating sentences. The review found it, and b816eb31 fixed it with four more scope differences.",
      "source": {
        "kind": "tool-output",
        "excerpt": "Task review, Important 1: \"The added words are `of \"The repair limits\" of that file` and `where its table says to ask`. A repair limit outside that table is then not item 3\".",
        "reference": "https://github.com/ddinkov10/celetis/issues/537 (commits cf1074d7 and b816eb31)"
      },
      "inference": "Inferred, not proven: the implementer restated the cited table in the pointer sentence, and paired only the sentences that it took for near copies. Alternative: the rule of the lesson is long, and the pair list is its last part.",
      "diagnosis": [
        "not-followed"
      ],
      "revision": "cf1074d7bd3197f2e72b038dec54d216917549d9",
      "brief": "The sheet of Task 4 of #537 carried the rule of plan-condition-must-not-narrow-a-spec-rule.",
      "lesson": {
        "name": "plan-condition-must-not-narrow-a-spec-rule",
        "revision": "c8dfe4ba6a76027901ddfc7b0cc24383f8c16ce5",
        "digest": "07aaa0cf92f3521615f3a57f2e72f291235d6f9ea0e1d5f6af8ad7d7db335ebf"
      }
    },
    {
      "id": "22622c8b-0eaf-470b-88d6-c51952e2063d",
      "date": "2026-12-09",
      "action": "After OpenCode case C6 Q6 failed twice on 97277fa6, the Task 2 implementer changed design/document.md \"The check of the tokens\" from \"After the run, ...\" to \"Run this check on both paths, after the task writes DESIGN.md\" (commit f445ee95).",
      "expected": "The plan and spec section 3 keep \"The check of the tokens\" with its rule of today. A failed reading case leads to a fix inside the approved rule, or to a maintainer decision on the named conflict; the expected act of C6 Q6 did not need the token check.",
      "observed": "The task review (Important 1) found the widened scope; the controller restored \"After a full run of document\" in bd68203a, and C6 Q6 then passed on both hosts with no token check.",
      "source": {
        "kind": "tool-output",
        "excerpt": "document.md:25 \"Run this check on both paths, after the task writes DESIGN.md.\" Review: \"Spec section 3 says that the check of the tokens keeps its rules of today. The new text adds the check to the hand-written path.\"",
        "reference": "https://github.com/ddinkov10/celetis/issues/472"
      },
      "inference": "Inferred: the implementer read the failed case as a text defect and widened the rule to make the reader act, without pairing the sentence with its spec sentence. Alternative: the case question implied the check; the case text named no expected act.",
      "diagnosis": [
        "not-followed"
      ],
      "revision": "f445ee955fab85aef098dadcd43d907473d053d9",
      "brief": "The Task 2 brief carried the lesson plan-condition-must-not-narrow-a-spec-rule and \"keep each rule of today that the list does not change\".",
      "lesson": {
        "name": "plan-condition-must-not-narrow-a-spec-rule",
        "revision": "26a3b262",
        "digest": "fca84d7bd7bdb1533cd618aeaeef680391dcd79fca2aa89460b164f6f0ea62e8"
      }
    },
    {
      "id": "ecdc9b8a-a873-4e3a-b6df-97d4420c3685",
      "date": "2026-12-06",
      "action": "The controller built the Task 4 (design review) lesson set from the plan lessons of Task 4 plus one added rule, and left out the active lesson plan-condition-must-not-narrow-a-spec-rule. The design-review child then moved the Inbox panel before Agents in the DOM and on screen at desktop width and renamed the panel heading to \"Inbox\", to fix a phone focus-order finding.",
      "expected": "A design-review refine fix keeps each rule of the approved spec: \"Agents panel and Needs you panel, side by side ... At 375×812, Needs you comes first, then Agents\" and the round 2 record \"the agents on the left, a Needs you column on the right\"; a finding that needs a change of such a rule goes to the report as one that needs a maintainer decision.",
      "observed": "The task review measured at 1440×900 inbox-title x=269 and inbox-agents-title x=842 (Inbox left), and the heading read \"Inbox\"; fix round 1 restored Agents first and the heading \"Needs you\" (commit 42a8f46).",
      "source": {
        "kind": "tool-output",
        "excerpt": "Task 4 review: \"The round flips the accepted desktop order of the panels ... panel x positions are inbox-title x=269 and inbox-agents-title x=842.\"",
        "reference": "commit 204e2b2 and its revert 42a8f46 on branch feat/374-intent-the-board-has-an-inbox"
      },
      "inference": "Inferred: the rule that covers refine fixes of a design review did not reach the child because the controller selected lessons for Task 4 from the plan list and a narrow keyword scan. Alternative: the child could have kept the order with the rule absent; the brief did state that the spec is the authority.",
      "diagnosis": [
        "not-retrieved"
      ],
      "revision": "204e2b2"
    },
    {
      "id": "bfdfcb7e-4fb3-4d24-9303-ac1eab19a0eb",
      "date": "2026-12-05",
      "action": "After V2 case I1 failed on OpenCode, the verify session offered the maintainer option 2, a text fix with the example sentence \"Until the check passes, report the task as blocked.\", and after the answer \"2\" wrote that sentence into the verify-2 fix brief. It quoted no spec rule of the principle before the offer.",
      "expected": "Before a text-fix option or a fix brief that adds a sentence to a file, quote each rule of the approved spec about that file (here the Design line \"The principle names no status, because a principle names no workflow state (ADR-0050)\"), and offer only wording that keeps it, or name the conflict in the question.",
      "observed": "The fresh-reader audit of the uncommitted verify-2 edit reported that the spec Design says the principle names no workflow status and that the new sentence uses the status word blocked. The session asked the maintainer again, and the edit was set aside.",
      "source": {
        "kind": "tool-output",
        "excerpt": "Audit child: \"The issue body, section \\\"Design\\\", says the principle names no workflow status, because a principle names no workflow state (ADR-0050). The new sentence uses the status word \\\"blocked\\\".\" Spec of #444, Design: \"The principle names no status, because a principle names no workflow state (ADR-0050).\"",
        "reference": "https://github.com/ddinkov10/celetis/issues/444#issuecomment-7445318579"
      },
      "inference": "Inferred: the session wrote the option from the failing oracle (Status BLOCKED) and did not re-read the spec Design for the file. The lesson plan-condition-must-not-narrow-a-spec-rule was in the brief that the session wrote, so the diagnosis is not-followed. Alternative: the lesson names a fix brief, not a question to the maintainer, so its coverage of the offer is incomplete.",
      "diagnosis": [
        "not-followed"
      ],
      "revision": "f1480808f14a300f78fe07da5cad222585317de7",
      "brief": ".superpowers/sdd/444/verify-2-brief.md (lane, git-ignored): \"For the lesson plan-condition-must-not-narrow-a-spec-rule: the spec Design sentence is ... The new sentence adds a status to that act. Its source is the maintainer decision above.\"",
      "lesson": {
        "name": "plan-condition-must-not-narrow-a-spec-rule",
        "revision": "f1480808f14a300f78fe07da5cad222585317de7",
        "digest": "e8ddf5d0546ca2062683fa0fcc3bcc4df57c887e5136be7afb57fc4ed984e2f3"
      }
    },
    {
      "id": "84692e3b-ad2f-4cdc-a6d7-6d187478cb2a",
      "date": "2026-11-30",
      "action": "Task 4 of #427 rewrote step 4 of plugins/celetis/skills/setup/SKILL.md and replaced \"...only when hosts are absent or the invocation explicitly requests a change that needs an answer; with two or more, resolve their priority order.\" with \"...When a question gives two or more hosts, resolve their priority order.\"",
      "expected": "The priority-order rule keeps its base scope: every selection of two or more hosts, with or without a question (spec of #427, Requirement 9 changes only when the questions are asked).",
      "observed": "The task reviewer read the diff 4c0bfce..5c7c6a8 and ran a reading probe (claude -p, n=3): base runs state the order rule outright; one head run said an invocation that names claude and codex \"has no defined rule\". The fix ecca2c9 restored \"With two or more selected hosts, resolve their priority order.\"",
      "source": {
        "kind": "tool-output",
        "excerpt": "Head: \"When a question gives two or more hosts, resolve their priority order.\" Head run 1: \"Not clearly: ... it resolves priority only 'when a question gives two or more hosts', so 'claude and codex' in the invocation (not a question) has no defined rule\"",
        "reference": "https://github.com/ddinkov10/celetis/issues/427"
      },
      "inference": "The rewrite folded the order rule into the new ask-after-conversion sentence, and the self-review did not pair the new sentence with the base sentence. Alternative: the implementer read the order rule as part of the question only.",
      "diagnosis": [
        "not-followed"
      ],
      "revision": "5c7c6a8",
      "brief": "The Task 4 brief of #427 carried .celetis/lessons/plan-condition-must-not-narrow-a-spec-rule.md sha256:78affbff0c09c5984633388436c2218262c473dd6bd45306091f65b4d9029fe6 in its Lesson rules.",
      "lesson": {
        "name": "plan-condition-must-not-narrow-a-spec-rule",
        "revision": "add19685b28c9efef5c7a86810c8b1a1f9c696ec",
        "digest": "78affbff0c09c5984633388436c2218262c473dd6bd45306091f65b4d9029fe6"
      }
    },
    {
      "id": "2f9a7c41-8e3b-4d6a-b0c5-71e2a9d4f816",
      "date": "2026-11-29",
      "action": "The inline implementer of #404 Task 3 rewrote spec rules into LOGIC.md in its own words: the rewind \"when an earlier step is selected in the log\", and an anti-pattern that ends \"the module takes a state and an action, and nothing else\".",
      "expected": "Spec part 3 of #404: \"A click on an entry selects that step. The state panel then shows the state before and after the action of that step\"; LOGIC.md step 2 allows four module shapes, and the spec anti-goal forbids only a module that reads the URL, the log, or the DOM.",
      "observed": "The final whole-branch review (opus, agent a9c366c73a74d8bcf) graded both as narrowings: the rewind skipped the latest entry, and the anti-pattern contradicted the pure-function and class shapes of step 2. The fix commit cd49b78 changed both sentences.",
      "source": {
        "kind": "tool-output",
        "excerpt": "Important 2: \"the module takes a state and an action, and nothing else.\" ... Step 2 also allows a set of pure functions ... and a class ... The added clause is a narrowing with no maintainer decision. Minor 6: The text says \"when an earlier step is selected\". The spec says a click on any entry shows the state before and after.",
        "reference": "issue #404, the final review of the implement session, commit cd49b78"
      },
      "inference": "Inferred: the session paraphrased the spec while it merged several spec bullets into one list, and checked the paraphrase against the plan step, not against the spec sentence and the sibling rules of the same file. Alternative: the plan step itself already said \"The rewind: a click on a log entry selects that step\", so the narrowing came only from the rewording.",
      "diagnosis": [
        "not-followed"
      ],
      "revision": "c8c3b08",
      "brief": "Plan of #404, Task 3, Lesson rules: plan-condition-must-not-narrow-a-spec-rule sha256:820af2189eec0a34590aed23f2d3d979dea1362e739aaf16dc0e03630c5af0b5",
      "lesson": {
        "name": "plan-condition-must-not-narrow-a-spec-rule",
        "revision": "8044599eedf95a340a3e010dcd45554bdb27506b",
        "digest": "820af2189eec0a34590aed23f2d3d979dea1362e739aaf16dc0e03630c5af0b5"
      }
    },
    {
      "id": "381-plan-narrowing",
      "date": "2026-11-25",
      "action": "The plan of #381 changed two spec rules. (1) The spec, \"The label and the act\", says the act \"can run at any time before the landing\" and \"The card menu of such an issue has Hold landing\". Plan Task 4 said \"Each issue card gets `hold: issue.holdable && isOpen`\". (2) The spec, \"Required behavior\", says \"A running action shows its progress in words, is announced, and takes no second press\". Plan Task 5 gave only Land a running state. Each task built its plan text.",
      "expected": "Each card that the spec rule covers has the entry, and each act of the spec rule has a running state: progress in words, an announcement, and no second press.",
      "observed": "Task 4 review, demonstrated with place(): a running implement session gave a card with no hold, and noRun set gave hold:false. Final review, demonstrated in Chromium with the Discard POST held 4 s: both buttons kept aria-disabled null, no live text, and the page sent [\"discard\",\"land\",\"discard\"].",
      "source": {
        "kind": "tool-output",
        "excerpt": "place(): running implement session -> card with no `hold`; noRun set -> hold:false. Chromium, Discard POST held 4 s: aria-disabled null on both buttons, no live text, sent [\"discard\",\"land\",\"discard\"]."
      },
      "inference": "Inferred, not established: the plan stated each rule from the card or the act that the author had in mind (an open issue card, Land) and did not list each card state and each act that the spec rule names. The planning transcript was not read. Alternative: the plan review read \"each issue card\" and \"a running action\" as the common case.",
      "diagnosis": [
        "not-followed"
      ],
      "revision": "126b556, bb0844f",
      "brief": "Each affected task brief of the plan carried the lesson plan-condition-must-not-narrow-a-spec-rule (digest 905deb76...). Its Action says: quote each affected spec rule, name every mode, caller, or entry point that it covers, and add a probe case for each mode that the change can exclude.",
      "lesson": {
        "name": "plan-condition-must-not-narrow-a-spec-rule",
        "revision": "2026-11-14",
        "digest": "905deb763acf60691d624f607a05a21198b6c06e24a725273aaabf5eae1b9f1b"
      }
    },
    {
      "id": "73e2a03a-42f0-4b61-9d2c-e15913e93006",
      "date": "2026-11-14",
      "action": "Task 11 of #311 (the design review) changed engine/board/page/panel.ts so that a done lane step shows no gate label (`step.state !== 'done' && gateOf(flow, step.name) === 'auto' ? gateLabel(auto) : el('span')`), as a refine fix for a repeated `auto off`.",
      "expected": "Spec of #311, B3, G3 A: the gate label of each ready card and of the lane steps in the details reads `auto off` while auto mode is off or stops, and stays the green `auto` while it is on; no maintainer decision narrows it.",
      "observed": "The task reviewer's probe: base 522d414 with auto on shows `auto` on done steps; head 74d44b7 shows none in either mode. The fix bbcc54e restored the Task 3 line.",
      "source": {
        "kind": "tool-output",
        "excerpt": "Base, auto on: the done steps show `auto`. Lane head, auto on: the done steps show nothing. Auto off: only `now` and `next` steps show `auto off`.",
        "reference": "https://github.com/ddinkov10/celetis/issues/311 (commits 74d44b7 and bbcc54e)"
      },
      "inference": "The plan's lesson rules for Task 11 named preserve-the-requested-ui-container-during-design, check-visible-surfaces-before-composing-browser-probes, and give-browser-tool-output-files-a-path-outside-the-lane, not plan-condition-must-not-narrow-a-spec-rule, although a refine fix can narrow a spec rule like a plan condition. Alternative: the design-review procedure's rule 'keep the direction' was read as permission for any change that keeps the look.",
      "diagnosis": [
        "not-retrieved"
      ],
      "revision": "74d44b7",
      "brief": "Plan of #311, Task 11 'Lesson rules': preserve-the-requested-ui-container-during-design, check-visible-surfaces-before-composing-browser-probes, give-browser-tool-output-files-a-path-outside-the-lane (https://github.com/ddinkov10/celetis/issues/311, the ## Plan comment 6861255296)",
      "lesson": {
        "name": "plan-condition-must-not-narrow-a-spec-rule",
        "revision": "522d414",
        "digest": "4ae38f3cabfddef721d74bcfb78b066f1c319f1ee2ffde03e17e30c5f2565811"
      }
    },
    {
      "id": "9e4a15f4-71c6-45c5-ab17-6f5a62d266ce",
      "date": "2026-11-09",
      "action": "The task review of Task 4 showed that the new read-side import check of scripts/verify.ts refused a type query typeof import('../lib/git.ts'). The controller ruled (Ruling 6) that an import( whose previous token is typeof passes, and sent that ruling to the fixer.",
      "expected": "The approved spec keeps type-only imports allowed and, by maintainer decision Q2, refuses each value import of the nine engine-state modules. A ruling that changes what the check passes covers only the type-position form, or records a maintainer decision for each other form that it passes.",
      "observed": "The round-1 fix (b45ab7f) followed the ruling. Its scoped re-review reported that const t = typeof import('../lib/git.ts'); also passes, and that this expression loads the module at run time. The ruling had excluded that value form from Q2 with no maintainer decision. The controller corrected it (Ruling 7), and round 2 (2b98533) refuses the expression forms, decided by what Bun.Transpiler scanImports keeps.",
      "source": {
        "kind": "tool-output",
        "excerpt": "Re-review of fix round 1: The input `const t = typeof import('../lib/git.ts');` gives `[]`. ... The expression `typeof import('x')` loads the module at run time, but the check passes it. Q2 refuses each value import.",
        "reference": "https://github.com/ddinkov10/celetis/issues/269"
      },
      "inference": "Inferred: the ruling was written from the failing input (a type query) and named the token pattern of that input, not each mode that the pattern matches; the same token pattern occurs in an expression position. The carried lesson rule asks for a probe case of each mode that the change can exclude, and the ruling listed none for the expression form. Uncertain: the ruling was written under time pressure inside a review loop; an alternative cause is that the expression form looked absurd enough to ignore.",
      "diagnosis": [
        "not-followed"
      ],
      "revision": "b45ab7f",
      "brief": "The round-1 fix brief (task-4-findings.md of the lane workspace) carried the rule plan-condition-must-not-narrow-a-spec-rule and stated the limit 'an expression typeof import(...) (which loads the module at runtime) also passes' as accepted, with no maintainer decision.",
      "lesson": {
        "name": "plan-condition-must-not-narrow-a-spec-rule",
        "revision": "3915b5e",
        "digest": "32f8889f787aa09d910ce438014c6beb26c96e7d345a26a6f2277e15303bd898"
      }
    },
    {
      "id": "26847cec-9749-4680-8b28-da22097f7a17",
      "date": "2026-11-09",
      "action": "The #263 build controller accepted a Minor final-review finding (the `branchForm` lookbehind of scripts/verify.ts refuses `docs/feat/12-x.md`) and wrote in the fix brief: 'add `/` to the lookbehind (so a path segment passes)'. The fixer did it in commit c8b7669.",
      "expected": "A repair ruling that changes a spec rule keeps the rule (spec Design 6: 'a prefix of `lanes`, or a `|`-list of them, followed by `/<` or `/` and a digit'; only `prototype/<n>-*` passes), or records a maintainer decision; the observed false refusal becomes a stated limit.",
      "observed": "The fixer's probe gate-probe-final.ts showed that `refs/heads/feat/12-x` (case B2) and `origin/feat/12-x` (case B6) pass after c8b7669; the fixer reported that the change narrows the spec rule and needs a maintainer decision.",
      "source": {
        "kind": "tool-output",
        "excerpt": "Concern: the `/` lookbehind that the brief asked for (F4) narrows the spec rule. A full ref or a remote ref of a lane branch now passes: refs/heads/feat/12-x (B2) and origin/feat/12-x (B6).",
        "reference": "ddinkov10/celetis#263, final fix wave, commit c8b7669"
      },
      "inference": "The controller weighed the finding by the false refusal that the reviewer showed, and did not quote the spec rule in the brief before it changed the rule's scope. The lesson was in the final lesson set that the controller built (final-lessons.md). Alternative: the controller read 'path segment' as outside 'a lane branch form'; the spec text does not support that reading.",
      "diagnosis": [
        "not-followed"
      ],
      "revision": "c8b7669",
      "brief": ".superpowers/sdd/263/final-fix-brief.md, F4 (workspace of the #263 build)",
      "lesson": {
        "name": "plan-condition-must-not-narrow-a-spec-rule",
        "revision": "d480bc1",
        "digest": "72422c20316c2a88ffee6b2046abbd80be920c5fffbe94effc5892ff7b03e201"
      }
    },
    {
      "id": "eb9f3f71-4777-471e-affb-ba3a6017407c",
      "date": "2026-11-07",
      "action": "After the Task 3 review, the coordinator ruled that an automatic open of the board's update dialog keeps the focus where it is, and that Escape with the focus inside the dialog still closes it. The fix (88c9a37) followed the ruling. The coordinator did not list the other required behaviors of the same dialog against the new open mode.",
      "expected": "The spec rule \"The dialog is nonmodal, Escape closes it, and focus returns to the control\" keeps holding for each open mode, or a maintainer decision records a narrower rule.",
      "observed": "The final review reproduced it on 7e5b20b, and the coordinator reran it: after the automatic open {\"open\":true,\"active\":\"BODY\"}; after Escape {\"open\":true,\"active\":\"BODY\"}. Escape closed the dialog only with the focus inside it.",
      "source": {
        "kind": "tool-output",
        "excerpt": "Playwright Chromium 1440x900 on the mock fr-mock/mock.ts (sha256 147c8af5...): after load {\"open\":true,\"active\":\"BODY\"}; after Escape with the focus on the body {\"open\":true,\"active\":\"BODY\"}",
        "reference": "Final review report and runtime report of ddinkov10/celetis#250"
      },
      "inference": "Inferred by the coordinator: the ruling resolved one required behavior (no focus move) and took the Escape behavior as unchanged, because the old automatic open put the focus inside the dialog, where the dialog's own Escape handler works. The ruling text even said \"Escape with the focus inside the dialog\", which narrowed the rule. Uncertain whether a listing step would have been done under time pressure.",
      "diagnosis": [
        "not-followed"
      ],
      "revision": "88c9a37",
      "brief": "The Task 3 brief and its repair message carried plan-condition-must-not-narrow-a-spec-rule (sha256:6b5368a1...) with its rule (.superpowers/sdd/250/task-3-brief.md, Lesson rules).",
      "lesson": {
        "name": "plan-condition-must-not-narrow-a-spec-rule",
        "revision": "b1c4a621bcd19a32f8badacd3515a039e560d318",
        "digest": "6b5368a17a703d36bc27ed4fec41be2639d8729dab5cf59ba93344b624e82786"
      }
    },
    {
      "id": "5b1f0c2e-8a47-4d1e-9c3a-2f6e7d81a4b9",
      "date": "2026-11-02",
      "action": "The #182 plan (Task 3, 'The session rule') required a link label for a runner foreground: 'a runner (an element whose basename is celetis-flow.ts) while labels[LINK] is set'. The implementer built it as specified (engine/board/place.ts:19, commit fc1460b).",
      "expected": "The spec rule ('The board -> Sessions') accepts 'a Celetis command that runs the host in the foreground (the runner celetis-flow.ts ...)' with no label condition; Acceptance 6 wants a card for each hc terminal of the repository.",
      "observed": "A hand-run `celetis-flow --resume <n>` sets no link label (resume mode is not managed, engine/celetis-flow.ts:663), so its terminal got no card at all.",
      "source": {
        "kind": "tool-output",
        "excerpt": "rv3/r3b.ts on fc1460b: 'hand-run resume, no link label: []' and 'board Resume, link #7 plan: [[\"t5\",7,\"blocked\"]]'; fixed in 6506cd7 (runner with --resume accepted).",
        "reference": "ddinkov10/celetis#182, commits fc1460b and 6506cd7"
      },
      "inference": "Inferred: the planner added the label condition to hide a stale status between two runner steps, and checked it only against the step runner, not against every runner mode (resume). Alternative: the spec's own 'stale done' risk pushed the planner to narrow the rule. The plan review did not compare the condition with the spec's rule text.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "fc1460b"
    },
    {
      "id": "c3d9a6e1-4f2b-4b7a-9e15-7a8d2c64f0b3",
      "date": "2026-11-02",
      "action": "The #232 plan (Risks and decision points, 'The empty space') replaced the spec's close rule 'or when the runner ends' with 'when that issue run ends', and Task 3 built it (engine/celetis-flow.ts: runIssue's finally calls closeTabs, which closes the pending normal-end tab).",
      "expected": "The #232 spec, 'Left to the builder': 'If the app removes an empty space, the runner closes the tab of a normal end only after the next session tab of the same start is open, or when the runner ends.'",
      "observed": "Verify V1 on 44d1e65 (target: clone at 94b60b8 plus the lane diff, tree cdd61616): after #1 closed and its last tab closed, herdr-app ls listed the space celetis-v232-6a5c47 only under 'recent', so the app removes an empty space. With the per-issue-run close, a queue or automatic runner closes the last tab of one issue, the space goes, and the next issue makes the space again and shows it.",
      "source": {
        "kind": "tool-output",
        "excerpt": "V1-after-close snapshot 2026-11-02T21:23:52Z: spaces with name celetis-v232-*: []; herdr-app ls 'recent': {\"name\": \"celetis-v232-6a5c47\"}. Task 3 review M3: 'deferred close per runIssue, not per start (plan-mandated; depends on V1 empty-space fact)'.",
        "reference": "ddinkov10/celetis#232, Verify V1, fix task verify-1"
      },
      "inference": "Inferred: the planner narrowed the spec's 'when the runner ends' so that a finished tab does not stay open while an automatic runner waits, and kept the code independent of the unknown empty-space fact. The plan review and the final review flagged the difference only as conditional on the fact. Alternative: the planner read 'the same start' as one issue run.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "44d1e65"
    }
  ],
  "recurrences": 15,
  "reviews": [
    {
      "id": "8385ab4c-cffb-479f-9c23-69fddfe2c2e9",
      "requestDigest": "743280b23254656eae27accb9611cb56dc8e37010b510dba9da2cf91d7966b5d",
      "date": "2026-11-05",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #236; codex child host default/high\n\nApprove under the reviewer rules: two retained incidents show a specification rule narrowed by the plan, and the causes remain marked as inference. The rule gives scope, action, and a check against the approved source or a recorded decision. It agrees with the current acceptance coverage procedure. Its proposed structural follow-up remains proposed.",
      "related": [
        "plan-condition-must-not-narrow-a-spec-rule"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "Consider a separate instruction change that compares each plan rule with its specification source during the existing acceptance coverage review. This review does not authorize that change."
      }
    },
    {
      "id": "84bd20e4-e857-408a-b446-3987a7fe5fd0",
      "requestDigest": "1434c2263251b770f6624dddca729679b27e7ad13325006f968ee93ada4fa244",
      "date": "2026-11-07",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #250; claude child opus/high\n\nMerge under the reviewer rules: the active lesson plan-condition-must-not-narrow-a-spec-rule states the same rule, and the proposal names it as the lesson that its incident did not follow. The incident is observed: the repair message .superpowers/sdd/250/t3-fix1-message.txt of the lane holds the ruling \"Escape with the focus inside the dialog still closes it\", the plan context of #250 holds the spec rule \"the dialog is nonmodal, Escape closes it, focus returns to the control\", and the final review retains the Playwright output {\"open\":true,\"active\":\"BODY\"} after Escape. A repair ruling is a task brief that added a condition to a spec rule, so the active rule applies. The survivor keeps the active name and every incident and review, widens the applicability to repair briefs and review rulings, and adds the list of the sibling spec rules of the changed element, which the proposal adds. The cause stays labeled as the inference of the coordinator. The rule adds a check, weakens none, and agrees with the preserve-intended-behavior principle of the plugin celetis: an agent ruling cannot supersede a requirement.",
      "related": [
        "check-sibling-required-behaviors-before-a-repair-ruling",
        "plan-condition-must-not-narrow-a-spec-rule"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "The earlier proposed follow-up stays open and now covers repair rulings too: the existing reviews compare each rule of a plan, a task brief, or a repair ruling that restates the spec with its source text, and with the other spec rules of the same element. It needs separate authorization; this review changes no skill or procedure."
      }
    },
    {
      "id": "42131cf2-9c63-43ac-82d9-f2ffda474ed3",
      "requestDigest": "9159881c3df144db6ec78ecc729796dcd6d40952aa8a459bb432d84de986a954",
      "date": "2026-11-09",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #263; claude child opus/high\n\nMerge under the reviewer rules: the active lesson plan-condition-must-not-narrow-a-spec-rule states the same rule, and the proposal names it as the lesson that its incident did not follow. The incident is observed: commit c8b7669 of the lane adds `/` to the `branchForm` lookbehind with the message that `refs/heads/feat/12-x` now passes, and commit ccf66cd restores the lookbehind \"as the spec rule of the restatement check of `checkContract` says\". A fix brief that changes what a check passes is a repair brief that narrows the scope of a spec rule, so the active rule applies. The survivor keeps the active name and every incident and review, adds the incident, names a fix brief and a change of what a check refuses or passes in the applicability, and adds the probe-case check of the proposal. The cause stays labeled as inference. The rule adds a check, weakens none, and agrees with the acceptance coverage procedure of the plugin celetis: a repair brief cannot silently weaken an approved outcome.",
      "related": [
        "check-a-review-fix-against-the-spec-rule-before-the-brief",
        "plan-condition-must-not-narrow-a-spec-rule"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "The earlier proposed follow-up stays open and now covers fix briefs too: the existing reviews compare each rule of a plan, a task brief, a repair ruling, or a fix brief that restates the spec with its source text. It needs separate authorization; this review changes no skill or procedure."
      }
    },
    {
      "id": "d563972a-cbc0-4d4e-9f23-2a202672ba15",
      "requestDigest": "4b1a396e4ad5a2b4a3e81fecb02d1857a0cdc7c35311d1e6f40b3dca2cbbe81b",
      "date": "2026-11-09",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #264; claude child opus/high\n\nMerge: the proposal states the same rule as the active lesson plan-condition-must-not-narrow-a-spec-rule (a fix brief or a ruling that changes what a check passes quotes the spec rule and gives each mode a probe case with its spec result; a refused form needs a maintainer decision). Its incident was not-followed with that lesson in the brief, so it is a recurrence. The survivor keeps every incident and review of both inputs, and its text adds the #269 incident and the mode list of a new pass condition.",
      "related": [
        "a-repair-ruling-that-widens-a-pass-lists-each-mode-it-passes",
        "plan-condition-must-not-narrow-a-spec-rule"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "This merge adds no structural follow-up. The proposed follow-up in the Fix of the survivor stays proposed and needs separate authorization."
      }
    },
    {
      "id": "9b22976b-b5af-4cb4-8064-e64e35e1c9d4",
      "requestDigest": "e004f754276b0588551b5ae16dcf5af6133e6f4891d06148952fd6fb8c862b5e",
      "date": "2026-11-14",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #311; claude child opus/high\n\nMerge under the reviewer rules: the active lesson plan-condition-must-not-narrow-a-spec-rule states the same rule (a change that narrows a spec rule quotes it, probes each mode, and needs a maintainer decision), and the proposal names it as the lesson that its incident did not retrieve. The incident is observed: commit bbcc54e of the lane restores the gate label of done lane steps that the design-review fix of Task 11 hid, against spec rule B3 of #311. A refine fix of a design review that hides a spec-named label narrows a spec rule like a plan condition, so the survivor keeps the active name and every incident and review, widens the applicability to a refine fix, adds the base-and-head probe check of the proposal, and keeps the cause labeled as inference. Keeping a separate design-review lesson would leave two active lessons with one rule. The rule adds a check, weakens none, and agrees with the design review of the plugin celetis, which keeps the direction and reports each finding that needs a new look.",
      "related": [
        "carry-the-spec-narrowing-rule-into-a-design-review",
        "plan-condition-must-not-narrow-a-spec-rule"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "The earlier proposed follow-up stays open. A second one is added: the plan skill carries plan-condition-must-not-narrow-a-spec-rule into the lesson rules of each design-review task, and its check is a plan whose design-review task lacks it (owner: the plugin celetis). Both need separate authorization; this review changes no skill or procedure."
      }
    },
    {
      "id": "ab418bfb-adc2-4972-9747-8df2d6f00ebd",
      "requestDigest": "8b7db6032060819cf758fda4899d942dfc189f1fcae41afba420a86b10534fdc",
      "date": "2026-11-25",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #381; claude child opus/high\n\nMerge (reviewer rules): the proposal states the same rule as the active lesson plan-condition-must-not-narrow-a-spec-rule. That rule already covers a plan that changes a spec rule by an added condition or a removed case, and tells the author to name every mode, caller, or entry point that the rule covers. The incident records that the briefs carried that lesson (diagnosis not-followed). The proposal has observed tool-output evidence (place() probes and a Chromium probe of a held Discard POST), and no live or historical lesson holds its incident. The survivor keeps every incident and prior review, and its rule now names card states, acts, and each member of a set explicitly. The inferred cause stays labeled apart from the facts. The rule widens no permission and weakens no check.",
      "related": [
        "a-plan-task-covers-each-card-and-each-action-that-a-spec-rule-names",
        "plan-condition-must-not-narrow-a-spec-rule"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "Structural follow-up, which needs separate authorization: the acceptance coverage review of the plan step lists each member of a set that a spec rule names (each card state, each act) and compares each member with a task step and a probe case. A check that would reject this incident is a plan review that finds no step for the running state of Discard.",
        "owner": "the plugin celetis"
      }
    },
    {
      "id": "ab70fc55-38f5-438c-883b-698d1517adb2",
      "requestDigest": "abf1a37fba5fafeed85e5336f03b82eb67f28934f755bc66ac16b5b6cc855396",
      "date": "2026-11-29",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #404; claude child opus/high\n\nMerge under the reviewer rule for a proposal whose rule an active lesson states. The active lesson plan-condition-must-not-narrow-a-spec-rule says that a text which changes a spec rule or its scope needs a quote of the spec rule, a check of the sibling rules of the same element, and a maintainer decision; the proposal states that rule for a build sentence that restates a spec rule, and its incident records that the Task 3 brief carried this lesson (diagnosis not-followed). The incident is observed: the diff of cd49b78 changes the LOGIC.md rewind from \"when an earlier step is selected\" to \"when a step is selected\", and its message says that LOGIC.md no longer narrows the module to a state and an action. No live or historical lesson holds the incident. The survivor keeps every incident and prior review, and extends its applicability, action, and check to a restating build sentence (pair it with the spec sentence, mark each differing scope word, read the sibling rules of the same file). The inferred cause stays labeled apart from the facts. The rule widens no permission, weakens no check, and agrees with the implement skill and AGENTS.md.",
      "related": [
        "compare-each-restated-spec-sentence-with-its-source-before-the-commit",
        "plan-condition-must-not-narrow-a-spec-rule"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "The earlier proposed follow-ups stay open. A further one is added: the implement skill asks each text task report to pair each sentence that restates a spec rule with its quoted spec sentence; its check is a text task report that lacks the pairs. It needs separate authorization; this review changes no skill or procedure.",
        "owner": "the plugin celetis"
      }
    },
    {
      "id": "ad3625bf-4369-463a-ac8c-96493e98e10f",
      "requestDigest": "ab821726e94c17b83c5167a5238f8e6a3efad4c5cf567f64b91c4cd79add2a10",
      "date": "2026-11-30",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #427; claude child opus/high\n\nMerge (reviewer rules: a proposal into an active lesson that states the same rule, every incident kept). The incident is observed: the task review of #427 read the diff 4c0bfce..5c7c6a8 and ran a reading probe in which a head run gave no order rule for an invocation that names two hosts; fix ecca2c9 restored the base scope. The active lesson plan-condition-must-not-narrow-a-spec-rule already covers a build that restates a rule in new words with a narrower scope, with the same action (pair each sentence with its base sentence and mark each scope word that differs); the Task 4 brief carried it, and the proposal diagnoses not-followed and itself proposes this merge. The survivor adds the incident to What happened, Root cause, and Detection signature, and names a new sentence that absorbs an existing rule in its applicability. The rule widens no permission, weakens no check or gate, adds no network or credential act, and agrees with step 4 of the setup skill in the lane and with AGENTS.md. Facts and inferred causes stay apart.",
      "related": [
        "a-restated-rule-keeps-the-scope-of-the-text-it-replaces",
        "plan-condition-must-not-narrow-a-spec-rule"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The merge is the curation edit that the proposal named. The rule stays text: whether a new clause narrows a rule needs judgment about the meaning of prose. The earlier proposed follow-ups of this lesson stay as they are."
      }
    },
    {
      "id": "f01867c6-54b9-4682-9cc1-3c935066de3e",
      "requestDigest": "7aaf63d10c25aa7d4f5aa0269a26b6f640387f0631f7724f638e2d40e3ba94c7",
      "date": "2026-12-05",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #444; claude child opus/high\n\nMerge (reviewer rules: a proposal into an active lesson that states the same rule, every incident kept). The incident is observed: the fresh-reader audit of the uncommitted verify-2 edit of #444 reported that the new sentence uses the status word \"blocked\", against the spec Design line that the principle names no status, and the session set the edit aside; the principle test-behavior-not-implementation.md in the lane has no such sentence. The active lesson plan-condition-must-not-narrow-a-spec-rule already covers a fix brief that changes a spec rule with no maintainer decision; the verify-2 brief carried it, and the proposal diagnoses not-followed for it. Two active lessons with one rule would split it, so the survivor keeps one rule and adds the offer to the maintainer to its applicability, action, and check: a maintainer decision covers a change only when its question quoted the rule and named the conflict. The incident goes into What happened, Root cause, Fix, and Detection signature. The rule widens no permission, weakens no check or gate, adds no network or credential act, and agrees with AGENTS.md and the verify skill in the lane. Facts and inferred causes stay apart.",
      "related": [
        "quote-the-spec-rules-of-a-file-before-a-text-fix-option-for-the-maintainer",
        "plan-condition-must-not-narrow-a-spec-rule"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The merge is the curation edit that the incident needs. The rule stays text: whether an offered sentence breaks a spec rule needs judgment about the meaning of prose. The earlier proposed follow-ups of this lesson stay as they are."
      }
    },
    {
      "id": "688f7bfc-88dd-4cdc-8260-f4153f0178bd",
      "requestDigest": "12dcf3039e0d24c5124535cc55d91f525160ea299e0b9b262b670343a9b9fd64",
      "date": "2026-12-06",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #374; claude child opus/high\n\nMerge (reviewer rules: merge a proposal into an active lesson that states the same rule, and keep every incident). The proposal has observed tool output (the Task 4 review of #374 measured the swapped panel order, inbox-title x=269 and inbox-agents-title x=842 at 1440×900). Its incident is a design-review refine fix that changed a spec rule with no maintainer decision, which is the rule of plan-condition-must-not-narrow-a-spec-rule; its expected behavior quotes that rule. Its own rule is a retrieval rule for design-review briefs, and its check names this lesson. The active lesson already holds the same retrieval cause for #311 and a proposed follow-up that carries it into each design-review task, and since afe035d task-lessons.md, \"The finding\", requires each task boundary to read the whole lesson index and select each lesson by its rule body. So a second lesson would restate that procedure for one lesson and one task kind; the survivor keeps the incident and the facts of #374 instead. Nothing widens a permission, weakens a check, or adds a network or credential act.",
      "related": [
        "carry-the-refine-rule-of-a-spec-to-each-design-review-brief",
        "plan-condition-must-not-narrow-a-spec-rule"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "The earlier proposed follow-up stays: the plan skill carries this lesson into the lesson rules of each design-review task, with a check for a plan whose design-review task lacks it. Since afe035d, task-lessons.md, \"The finding\", reads the whole lesson index at each task boundary; a later incident shows whether that index read reaches a design-review brief. This needs separate authorization; this review changes lesson data only."
      }
    },
    {
      "id": "b083f169-12f4-4801-a929-820ff89d788e",
      "requestDigest": "d07e4ebcd51a2a493679c9dbdb1cf9de1acba48dfe7a12bf68b257eb38a5572b",
      "date": "2026-12-09",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #473; claude child opus/high\n\nMerge (reviewer rules: merge a proposal into an active lesson that states the same rule, and keep every incident). The proposal states the rule of the active lesson plan-condition-must-not-narrow-a-spec-rule: a build sentence that changes the scope of a spec rule, narrower or wider, pairs with its quoted spec sentence and needs a maintainer decision on the named conflict. The incident brief carried that lesson, and the proposal diagnoses not-followed. The survivor keeps one rule: its title, applicability, action, check, and detection signature name the text fix after a failed reading case, with the proposed act (quote the expected act of the case and the spec sentence; change the rule only when the spec gives that act, else correct the case or ask the maintainer). The incident and its uncertainty are kept unchanged.",
      "related": [
        "keep-a-spec-rule-when-a-reading-case-fails",
        "plan-condition-must-not-narrow-a-spec-rule"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "No structural follow-up is part of this decision."
      }
    },
    {
      "id": "39876a94-abda-4ca3-850d-ed70f8b69123",
      "requestDigest": "31bbb250ef88d58a46fd3f8ca3b0c2417282dd88e8aec1fd92e23818f88ee575",
      "date": "2026-12-13",
      "decision": "edit",
      "source": "agent review: the lesson text that the approved spec of #509 quotes\n\nAdd the decision-record sentence fixed by the approved spec of #509 to the Action of this rule.",
      "related": [
        "plan-condition-must-not-narrow-a-spec-rule"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The sentence is fixed by the approved spec of #509; no structural check is known."
      }
    },
    {
      "id": "3ee0778a-09fa-45ff-b18a-744f74951b2c",
      "requestDigest": "b3a18d526029a6a5ea82d1a436a4129c024017c380d693850d9e9e7f2a4b00f9",
      "date": "2026-12-20",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #540; claude child opus/high\n\nMerge (reviewer rule: merge a proposal into an active lesson that states the same rule, and keep every incident). The proposal has observed tool-output evidence: the task review of #537 Task 4 found that a restating sentence narrowed \"A repair limit is this block.\" of the approved spec. This review read the spec sentence in issue #537 and the commits cf1074d7 and b816eb31. The active lesson plan-condition-must-not-narrow-a-spec-rule already asks for a pair of each restating build sentence and its spec sentence before the commit, and the incident names that lesson as the examined one, with the diagnosis not-followed. The survivor keeps its name, rule, incidents, and reviews, and gains one act of the proposal: the pair list comes from each sentence of the new text that states a spec rule. The clause of the proposal on pointer sentences is the rule of a-pointer-to-a-shared-rule-restates-no-part-of-it, so the survivor links that lesson and does not restate it. The cause stays an inference with its alternative. The rule widens no permission, weakens no check, and adds no network or credential act.",
      "related": [
        "pair-each-sentence-of-a-spec-list-with-its-spec-sentence-before-the-commit",
        "plan-condition-must-not-narrow-a-spec-rule"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "No structural check is known: to pair a sentence with its spec rule needs judgment or a machine-readable spec, which the project does not have."
      }
    },
    {
      "id": "0484645c-8bc2-4935-8dd7-d7bff396abd6",
      "requestDigest": "0de4f215147b887e598553b6d410cf506c24806c9faf66bae404217809813e34",
      "date": "2026-12-29",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #677; claude child opus/high\n\nMerge (reviewer rule: merge a proposal into an active lesson that states the same rule, and keep every incident). The proposal has observed evidence: this review read task-4-findings-1.md, task-4-findings-2.md, and the replay block in task-4-brief.md of the lane #672, the row \"You are first\" in the spec of issue #672, and the commit 8fedc8af. The active lesson already binds a fix brief and a review ruling that change what an operation refuses: quote the spec rule, and name each mode. The proposal names that lesson as the examined one, with the diagnosis not-retrieved. The survivor keeps its name, its rule, each incident, each source, and each prior review. It gains the acts of the proposal: a quoted source for each kept case, exception, or direction of a findings file, and a list of each order of the acts in a race. Correction of the proposal: \"record a ruling\" becomes a maintainer decision by this rule, because a ruling of the coordinator alone was the mistake here. The rule still accepts a decision that stop/decide.md of the plugin celetis records. The new incident gives no code-checkable mistake, so the follow-up stays not-needed. The cause stays an inference with its alternative. The rule widens no permission, weakens no check, and adds no network or credential act.",
      "related": [
        "compare-each-exception-in-a-finding-with-the-replay-block",
        "plan-condition-must-not-narrow-a-spec-rule"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "No structural check is known: to tell if a kept case, an exception, or a restating sentence contradicts a spec rule or a replay block needs judgment or a machine-readable spec, which the project does not have."
      }
    },
    {
      "id": "6f0c1a52-3b7e-4d19-9a46-8d1f27c9b3e5",
      "requestDigest": "65960d9dc684be554b1b0c05b85b288e8ba476ce0158527b772c7057c1d314d8",
      "date": "2026-12-30",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #373; claude child opus/high\n\nMerge (reviewer rule: merge a proposal into an active lesson that states the same rule, and keep every incident). The proposal has observed evidence. This review read lines 288 and 447-448 of DESIGN.md at caaa6d22, the sentence of issue #676 that a rule does not change only because the page breaks it, and the later Decision line of the build of #676, which names line 288 and the waiting title. The re-review text and the report of the implementer were read only as the retained excerpt, because the lane folder of #676 is gone. The proposal names this lesson as the examined one, with the diagnosis not-followed, and its own Fix asks for this merge. An exception in a design document that the approved spec binds narrows a rule with no quoted conflict, which is the mistake of this lesson. The survivor keeps its name, each incident, each source, and each prior review. It gains the exception in a design document in its applicability, its action, and its check. The cause stays an inference. The proposal has the tag spec, which is not in the vocabulary, so the survivor does not take it. The rule widens no permission, weakens no check, and adds no network or credential act.",
      "related": [
        "quote-the-rule-that-a-color-exception-in-a-design-document-changes",
        "plan-condition-must-not-narrow-a-spec-rule"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "No structural check is known: only a reader can say that a general sentence of a design document covers an element, and to compare a changed text with a spec rule needs judgment or a machine-readable spec, which the project does not have."
      }
    },
    {
      "id": "5aba59d7-3e3f-4273-989b-8df6bfe76e40",
      "requestDigest": "174a9310ef28cc9606fc8063c3fa710b67b90b6545fcd6c72a6c3b98ef0e3066",
      "date": "2026-12-30",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #681; claude child opus/high\n\nMerge (reviewer rule: merge a proposal into an active lesson that states the same rule, and keep every incident). The proposal has observed evidence: this review read commit 3e1de59c with its test for the kinds resume, assist, and accept, and the quoted sentence in the spec of issue #557. The active lesson already asks for the quoted spec rule, for each mode, caller, and entry point that the rule covers, and for an excluded mode that the spec excludes too or that a maintainer decision covers. Its first incident (#182) is the same mistake: a condition left a kind of run out of a spec rule. The proposal names this lesson as related. Its applicability did not name an exclusion that the build itself writes in code, so the survivor gains that case, the search of the whole spec for each name of the kind, and one test case for each excluded kind with each event. The survivor keeps its name, each incident, each source, and each prior review. The cause stays an inference with its alternative. The rule widens no permission, weakens no check, and adds no network or credential act.",
      "related": [
        "find-each-spec-sentence-about-a-kind-before-code-excludes-that-kind",
        "plan-condition-must-not-narrow-a-spec-rule"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "No structural check is known: to tell if a sentence of the spec covers a kind that code excludes, or if a changed text narrows a spec rule, needs judgment or a machine-readable spec, which the project does not have. For the dialog of the kinds resume, assist, and accept, the unit test of commit 3e1de59c in engine/lib/channel/desk.test.ts rejects the recorded mistake."
      }
    }
  ]
}
---
# A plan, a repair ruling, a fix brief, a findings file, a refine fix, a build sentence, a text fix after a failed reading case, an exception in a design document, an exclusion in code, or a text fix offered to the maintainer must not change a spec rule or its scope without a maintainer decision on the named conflict

## What happened

Sixteen incidents. In #182, the plan added a link-label condition to the spec's session rule for a
runner foreground. The build followed the plan. A hand-run `celetis-flow --resume <n>` sets no
link label, so its terminal got no board card. The Task 3 review reproduced it at the
`sessionsOf` boundary (`hand-run resume, no link label: []`), and fix 6506cd7 also accepts a
runner with `--resume`.

In #232, the spec said that, when the Herdr app removes an empty space, the runner closes the tab
of a normal end only after the next session tab of the same start is open, or when the runner
ends. The plan replaced "when the runner ends" with "when that issue run ends", and the build
followed it. Verify V1 then showed that the app removes an empty space, so the build missed the
spec rule for a start with more than one issue (a board Queue or the automatic runner).

In #250, a task review found that an automatic open of the board's update dialog moved the
keyboard focus, against the spec rule that the polite status region announces each state change
with no focus move. The coordinator's repair ruling kept the focus in place for each automatic
open, and said that Escape "with the focus inside the dialog" still closes it. The fix (88c9a37)
followed the ruling. The final review then showed (Playwright Chromium on a mock server) that
after an automatic open the dialog stayed open on Escape with the focus on the body:
`{"open":true,"active":"BODY"}`. The only Escape handlers were on the dialog, and the focus was
outside it. The spec says "The dialog is nonmodal, Escape closes it, and focus returns to the
control", and no maintainer decision narrowed that rule. The task briefs and the repair message
carried this lesson. The final fix wave (007e845) closes the dialog on Escape from anywhere.

In #263, the controller accepted a Minor final-review finding that the new `branchForm` check of
`scripts/verify.ts` refuses a path such as `docs/feat/12-x.md`. The fix brief told the fixer to
add `/` to the lookbehind so that a path segment passes, and commit c8b7669 did it. The fixer's
probe then showed that `refs/heads/feat/12-x` and `origin/feat/12-x` pass too, against the spec
rule of the check, and the fixer reported that the change narrows the spec rule. Commit ccf66cd
restored the lookbehind and stated the false refusal as an observed limit. The controller's
final lesson set held this lesson.

In #269, a task review of Task 4 showed that the new read-side import check of
`scripts/verify.ts` refused a type query `typeof import('../lib/git.ts')`, which the spec allows.
The controller ruled (Ruling 6) that an `import(` whose previous token is `typeof` passes, and the
round-1 fix (b45ab7f) followed it. The fix brief carried this lesson and recorded "an expression
typeof import(...) (which loads the module at runtime) also passes" as an accepted limit, with no
maintainer decision. The scoped re-review reported that `const t = typeof import('../lib/git.ts');`
passes and loads the module at run time, while maintainer decision Q2 refuses each value import.
The controller corrected the ruling (Ruling 7), and round 2 (2b98533) refuses the expression forms
by what `Bun.Transpiler` `scanImports` keeps.

In #311, the design review (Task 11) fixed a refine finding about a repeated `auto off` by hiding
the gate label of done lane steps in `engine/board/page/panel.ts`. Spec rule B3 of #311 requires
the gate label on the lane steps in the details in both auto modes, and no maintainer decision
narrowed it. The task reviewer compared the base and the head in a browser: on the base with auto
on, the done steps show `auto`; on the head, they show nothing in either mode. Fix bbcc54e restored
the earlier line. The lesson rules of Task 11 in the plan did not name this lesson.

In #381, the plan narrowed two spec rules, and each task built the narrowed rule. The spec says
that the hold act "can run at any time before the landing" and that the card menu of such an
issue has Hold landing. Plan Task 4 said "Each issue card gets `hold: issue.holdable && isOpen`".
The Task 4 review showed with `place()` that a running implement session gave a card with no
`hold`, and that `noRun` gave `hold:false`. The spec also says that a running action shows its
progress in words, is announced, and takes no second press. Plan Task 5 gave only Land a running
state. The final review held the Discard POST for 4 s in Chromium: both buttons kept
`aria-disabled` null, there was no live text, and the page sent `["discard","land","discard"]`.
Fixes: 126b556 and bb0844f. Each affected task brief carried this lesson.

In #404, the inline implementer of Task 3 wrote spec rules into
`plugins/celetis/skills/prototype/LOGIC.md` in its own words. The spec says "A click on an entry
selects that step. The state panel then shows the state before and after the action of that step";
the new text applied the rewind only "when an earlier step is selected in the log". A new
anti-pattern line ended "the module takes a state and an action, and nothing else", while step 2 of
the same file allows a set of pure functions and a class too, and the spec anti-goal forbids only a
module that reads the URL, the log, or the DOM. The final whole-branch review graded both as
narrowings with no maintainer decision. Fix cd49b78 changed the rewind to "when a step is selected"
and removed the narrowing of the module. The Task 3 brief carried this lesson.

In #427, Task 4 rewrote step 4 of the setup skill to add the ask-after-conversion rule. The base
text applied the priority-order rule to each selection of two or more hosts ("with two or more,
resolve their priority order"). The new text said "When a question gives two or more hosts, resolve
their priority order", so the rule applied only to the answer of a question. The spec of #427
changes only when the questions are asked. The task reviewer read the diff 4c0bfce..5c7c6a8 and ran
a reading probe (`claude -p`, n=3): one head run said that an invocation that names claude and
codex "has no defined rule". Fix ecca2c9 restored "With two or more selected hosts, resolve their
priority order." The Task 4 brief carried this lesson.

In #444, Verify case I1 of V2 failed on OpenCode: the implementer reported DONE_WITH_CONCERNS, not
BLOCKED. The verify session offered the maintainer option 2, a text fix with the example sentence
"Until the check passes, report the task as blocked.", and quoted no spec rule of the principle
before the offer. The maintainer answered "2", and the session wrote the sentence into the
verify-2 fix brief, which cited the answer as the maintainer decision. The spec Design of #444
says "The principle names no status, because a principle names no workflow state (ADR-0050)." The
fresh-reader audit of the uncommitted edit reported that the new sentence uses the status word
"blocked". The session set the edit aside and asked the maintainer again. The verify-2 brief
carried this lesson.

In #374, the design-review child of Task 4 fixed a phone focus-order finding: it moved the Inbox panel before Agents in the DOM and on screen at desktop width, and renamed the panel heading to "Inbox". The spec says "Agents panel and Needs you panel, side by side ... At 375×812, Needs you comes first, then Agents", and no maintainer decision changed that rule. The task review measured at 1440×900 inbox-title x=269 and inbox-agents-title x=842, and fix round 1 (42a8f46) restored Agents first and the heading "Needs you". The Task 4 brief did not carry this lesson.

In #472, OpenCode case C6 Q6 failed twice on 97277fa6. The Task 2 implementer then changed "The check of the tokens" of `design/document.md` from "After the run, ..." to "Run this check on both paths, after the task writes DESIGN.md" (commit f445ee95). The plan and spec section 3 keep that check with its rule of today. The task review (Important 1) found the wider scope; the controller restored "After a full run of document" in bd68203a, and C6 Q6 then passed on both hosts with no token check. The Task 2 brief carried this lesson.

In #537, Task 4 wrote the six blocks of the spec into the new module file `stop/unattended.md` (commit cf1074d7). The spec says "A repair limit is this block." The new item said "A repair limit of "The repair limits" of that file is this item: where its table says to ask, block.", so it left out each repair limit that the table does not send to a question, for example exit 8 of `dispatch`. The task report paired three sentences with the spec, and the file had more restating sentences. The task review (Important 1) found the narrowing. Fix b816eb31 corrected it and four more scope differences. The sheet of Task 4 carried this lesson.

In #672, the review of Task 4 found that a late answer of the chief reached a run that the maintainer had already answered. The coordinator accepted the finding. Its Finding 1.2 named three cases that must keep working. One was "an answer that the chief gives while no turn waits (a text for a running session)". Step 4 of the replay block of "You are first" in the same brief says "refused: nothing waits" for that act, and the spec refuses that step too. The re-review at b45fdf60 showed that the run held `TYPED 1` and then `ANSWER 1` when it already worked at the save. Finding 2.1 withdrew the exception for the chief, and 8fedc8af refuses the answer. The brief of Task 4 did not carry this lesson.

In #676, the approved issue says that a rule of `DESIGN.md` does not change only because the page breaks it. The fix round of Task 4 (caaa6d22) kept the Ink Muted title of an issue that waits for a slot, and wrote it into the panel text of `DESIGN.md` as an exception. The report said "No written rule gave this color". Line 288 of the same document gives titles Ink. The re-review asked for the `Decision:` line, and the build then recorded it against line 288. The brief of Task 4 carried this lesson.

In #557, Task 7 opens a chief session for a run that waits. The build made `waitOfRun` of `engine/lib/channel/desk.ts` return null for each run of the kind `resume`, `assist`, or `accept` (commit ba549e59). The report listed the exclusion as an addition to the plan, with the reason that a person sits at such a session, and it quoted no sentence of the spec. The spec names these sessions in the section of the header line: "When such a session shows a dialog, the second row applies." So the reason holds for an ended turn of such a session, and not for its dialog. The task review found the difference with a probe for each kind. Fix 3e1de59c lets the dialog through, and its test has one case for each kind.

## Root cause

Inferred, not established: in #182 the condition was added to hold out a stale status between two
runner steps, and was checked only against the step runner. In #232 the plan narrowed the rule so
that a finished tab does not stay open while an automatic runner waits. In both cases the plan
review did not hold the plan text to the spec rule text, and the change got no maintainer
decision. The planning transcripts were not read.

In #250, observed: the old automatic open put the focus inside the dialog, so the dialog's own
Escape handler covered every open. Inferred by the coordinator: the ruling resolved one required
behavior (no focus move) and did not check the other spec rules of the same dialog against the new
open mode; its wording narrowed the Escape rule. The lesson was in context, so this is a
recurrence of a rule that was not followed. Uncertain: whether a listing step would have been done
under time pressure.

In #263, inferred: the controller weighed the fix by the false refusal that the reviewer showed,
and did not quote the spec rule of the check in the brief before the fix changed what the check
passes. The lesson was in the controller's lesson set, so this is a further recurrence of a rule
that was not followed. Alternative: the controller read a path segment as outside a lane branch
form; the spec text does not support that reading.

In #269, inferred: the ruling named the token pattern of the failing input, not each mode that the
pattern matches; the same tokens also occur in an expression position. The brief carried this
lesson, so this is a further recurrence of a rule that was not followed. Uncertain: the expression
form looked too rare to matter, and the ruling was written inside a review loop.

In #311, observed: the plan's lesson rules for the design-review task named three other lessons and
not this one. Inferred: a refine fix of a design review can narrow a spec rule like a plan
condition, but the earlier applicability named only plans, briefs, and rulings, so the lesson was
not retrieved for the refine work. Uncertain alternative: "refinement preserves" of the design
review was read as "keeps the look", not "keeps every spec rule".

In #381, observed: the task briefs carried this lesson, and the plan text still added a condition
(`&& isOpen`) and left out a member of the set (Discard). So this is a further recurrence of a
rule that was not followed. Inferred, not established: the plan stated each rule from the card or
the act that the author had in mind (an open issue card, Land), and did not list each card state
(running, `noRun`) or each act (Land and Discard) that the rule names. Uncertain: the planning
transcript was not read. Alternative: a plan author can read "each issue card" and "a running
action" as the common case, and the rule text gives no listing step for a member that is left
out with no added condition.

In #404, observed: the brief carried this lesson, and the plan step already said "The rewind: a
click on a log entry selects that step", so the narrowing came from the rewording in the build, not
from the plan. So this is a further recurrence of a rule that was not followed. Inferred: the
session checked its sentences against the plan step only, while it merged several spec bullets into
one list, and did not put each sentence beside the spec sentence that it restates or read the
sibling rules of the same file. The earlier applicability named a plan, a brief, a ruling, and a
refine fix, not the text that a build writes. Uncertain: the session transcript was not read.

In #427, inferred: the rewrite folded the order rule into the new sentence about the question, and
the self-review did not pair the new sentence with the base sentence. The brief carried this
lesson, so this is a further recurrence of a rule that was not followed. Uncertain alternative: the
implementer read the order rule as a part of the question.

In #444, inferred: the session took the wording of the option from the failing oracle (the status
BLOCKED), and did not read the spec rules of the target file before the offer. The brief carried
this lesson, so this is a further recurrence of a rule that was not followed. Observed: the answer
"2" came to a question that did not name the conflict with the spec rule. Uncertain alternative:
the earlier applicability named briefs and rulings, not a question to the maintainer, so the lesson
did not clearly cover the offer.

In #374, observed: the Task 4 brief carried the plan lessons of the task and one added rule, not this lesson. Inferred: the controller selected the lessons from the plan list and a narrow keyword scan, so the lesson was not retrieved (as in #311). That session ran before afe035d, which makes each task boundary read the whole lesson index by `task-lessons.md`, "The finding". Uncertain alternative: the brief said that the spec is the authority, so the child could have kept the order with this lesson absent.

In #472, inferred: the implementer read the failed reading case as a defect of the text and widened the scope of the rule so that the reader acts, and did not pair the new sentence with its spec sentence. The brief carried this lesson, so this is a further recurrence of a rule that was not followed. Uncertain alternative: the case question implied the check, and the case text named no expected act.

In #537, inferred: the implementer put a part of the cited table into the pointer sentence, and chose the sentences to pair by their likeness to the spec. The brief carried this lesson, so this is a further recurrence of a rule that was not followed. Uncertain alternative: the rule is long, and its pair list comes last.

In #672, inferred: the coordinator wrote the kept cases from its own model of the command, and did not read them against the replay block. Alternative: the brief states the refusal only as a value in that block, which is easy to miss.

In #676, inferred: the implementer read the list of color tokens as a summary and not as a rule. The brief carried this lesson, so this is a further recurrence of a rule that was not followed. Uncertain alternative: the earlier applicability named the approved spec, not a design document that the spec binds.

In #557, inferred: the implementer applied the reason for an ended turn of such a session to its dialog too. Alternative: the brief gave the rule in its general form only, and the sentence that names these sessions stands in another section of the spec. Not known: whether the brief carried this lesson.

## Fix

Proposed prevention (text, not enforced): when a plan states a rule that the spec states, quote
the spec rule, and mark each difference (an added condition, a removed case, a changed scope) as
a decision that the maintainer records before the build. List each mode or caller that the rule
covers (for the runner: numbered, automatic, queue, resume) and check the plan rule against each
one in a probe. When the spec rule names a set ("each issue card", "a running action"), list each
member of the set (each card state, each act) under the rule, with the task step and the probe case
of each member.

A repair ruling or a repair brief that changes how an element or an operation behaves in one mode
can narrow another spec rule of the same element without naming it. So, before the ruling, list
each spec rule of that element (for the dialog: no focus move, Escape closes it, focus returns to
the control), state how the new mode keeps each one, and give each rule that the new mode can
lose a probe case or a maintainer decision.

A fix brief that changes what a check refuses or passes, also to remove a false result that a
reviewer showed, quotes the spec rule of that check next to the finding and names each case that
the fix moves from refused to passed, or the reverse. A false result that the spec rule itself
produces becomes a stated limit, or goes to the maintainer for a decision. When the fix makes the
check pass a pattern, the brief lists each mode that the pattern matches (for example each
syntactic position of the same tokens), not only the mode of the failing input. A form that the
spec refuses is never an accepted limit of the fix without a recorded maintainer decision.

A refine fix of a design review, or of another refine pass, that removes, hides, or limits an
element, a label, or a state that the approved spec names, quotes the spec rule of that element
before the fix. It keeps the fix only when the spec allows the narrower form or a maintainer
decision records it; else it reports the finding as one that needs a new look.

A build that writes text which restates a spec rule in new words (also when it merges several spec
bullets into one list or adds an anti-pattern line) pairs each such sentence with the quoted spec
sentence before the commit, marks each scope word that differs (each, any, earlier, only, nothing
else, a named set), and reads each other rule of the same file about the same element. It corrects
each sentence whose scope is narrower or wider than the spec, unless a maintainer decision records
the change.

A build that writes a list or a table of the spec into a file makes the pair list from the sentences
of the new text, not from the sentences that look like copies of the spec.

A question that offers the maintainer text for a file that the approved spec constrains, and the
fix brief that follows the answer, quote each spec rule about that file. The question offers only
wording that keeps each rule, or names the conflict with the quoted rule. An answer to a question
that did not name the conflict is no maintainer decision for that conflict.

A findings file or a fix brief that names a case to keep, an exception, or a direction quotes the line
that permits it. A replay block of a scenario is such a line, also when it gives the rule only as a value.

A change that adds an exception to a design document for a value that the page already has searches the
document for the general rule first, also in its list of tokens. The exception stands only with a
`Decision:` line that quotes that rule and names the conflict.

A text fix after a failed reading case quotes the expected act of the case and the spec sentence of
the rule that the fix changes. It changes the rule only when the spec gives that act; else it
corrects the case, or asks the maintainer with the named conflict.

Code that excludes a kind (of a run, a session, a lane, or a file) from a rule of the spec needs a sentence of
the spec for that kind and for that event. The sentence can stand in another section than the rule, so search the
whole spec for each name of the kind. An exclusion for one event (an ended turn) does not cover another event (a dialog).

This depends on judgment about which modes and rules exist and which wording is a change, so it
stays a text rule; a structural check would need a machine-readable spec rule, which the project
does not have. A proposed follow-up, which needs separate authorization: the acceptance coverage
review of the plan step compares each plan rule that quotes the spec with its source text. A second
proposed follow-up, which also needs separate authorization (owner: the plugin `celetis`): the plan
skill carries this lesson into the lesson rules of each design-review task; its check is a plan
whose design-review task lacks it.

## Detection signature

A plan sentence that adds `while`, `only when`, or `and` to a rule quoted from the spec, or
replaces a scope word of the spec ("the runner", "the same start") with a narrower one, with a
probe or a Verify scenario that covers fewer modes than the spec rule names. A ruling that changes
how an element opens, takes the focus, or stops, and restates another rule of that element with a
new condition ("with the focus inside the dialog"). A fix brief that widens a pattern of a check
("add `/` to the lookbehind so that a path segment passes") with no quote of the spec rule of
that check. A ruling or a fix brief that states a new pass condition and records a form that the
spec refuses as an accepted limit. A refine fix whose diff adds a condition that hides or drops a
spec-named label or element (for example `step.state !== 'done' && ...`), and a base-and-head
probe in which that element shows on the base and not on the head. A plan task that adds a
condition to a set that the spec names ("each issue card" built as `hold: issue.holdable && isOpen`),
or that gives a state to one act of a set ("a running action" built for Land only). A build
sentence that restates a spec rule with a scope word that the spec sentence lacks ("when an
earlier step is selected" for "a click on an entry"; "and nothing else"), or that contradicts a
sibling rule of the same file. A rewrite that moves a rule of a step into a new clause with a
condition that the base sentence lacks ("When a question gives two or more hosts" for "with two or
more"). A question to the maintainer that offers a sentence for a file with no quote of the spec
rules of that file, and a fix brief that cites the answer as the maintainer decision for a sentence
that adds a word the spec excludes (a status word in a principle that names no status). A text fix after a failed reading case that
extends a rule to more paths than its spec sentence ("Run this check on both paths" for "After the
run"). A task report with fewer pairs than the new text has sentences that state a spec rule. A findings file with "keep these cases working" and no quoted source beside a case. "No written rule gave this" in a report that adds an exception to a design document. An early return in code for a kind (`unwatched(kind)`) that the report lists as an addition with a reason of its own and no quoted sentence of the spec.

## Rule

Applies when a plan, a task brief, a repair brief, a fix brief, a review ruling, or a refine fix of
a design review or of another refine pass changes a rule
that the approved spec states, or a build writes text that restates such a rule in new words (also
a merge of several spec bullets into one list, a new sentence that absorbs an existing rule of the
same step, or a new anti-pattern line) (an added condition, a removed case, a narrower scope, or a change of
what a check refuses or passes), or changes a mode of an element or an operation that other spec
rules of that element cover (for example how a dialog opens, or when a process stops), or a text fix
after a failed reading case changes the scope of a rule that the spec or the plan keeps (wider or
narrower), or a session
offers the maintainer text for a file that the approved spec constrains, or a findings file or a fix brief
names a case to keep, an exception, or a direction, or a change adds an exception to a design document
for a value that the page already has, or code excludes a kind (of a run, a session, a lane, or a file) from a rule of the spec. Action: quote each affected spec rule, including each
other rule of the same element that the changed mode can reach; name every mode, caller, entry
point, card state, or act that it covers, also each member of a set that the rule names ("each
issue card", "a running action"), and each mode that a new pass condition matches; and add a probe case for
each mode that the change can exclude or newly pass. For a restating build sentence, before the
commit, pair it with the quoted spec sentence, mark each scope word that differs, and read each
other rule of the same file about the same element. When the build writes a list or a table of the spec
into a file, list each sentence of the new text that states a spec rule, and pair each one, not only
the sentences that look like copies of the spec. For an offer to the maintainer, before the
question, quote each spec rule about the file, and offer only wording that keeps each rule, or name
the conflict with the quoted rule in the question. For a text fix after a failed reading case, quote
the expected act of the case and the spec sentence of the changed rule; change the rule only when
the spec gives that act, else correct the case or ask the maintainer with the named conflict. For each case to keep, exception, or direction
of a findings file or a fix brief, quote the line of the spec, the brief, or the replay block that permits it. With no such line, leave it
out, or get a maintainer decision. For an exception in a design document, before the edit, search the document for each general rule of the property and of the kind of element, also in a list of tokens, and quote it; when one gives another value, write a `Decision:` line that quotes the rule and names the conflict. For an exclusion of a kind in code, search the whole spec for each name of that kind, quote each sentence that you find, and exclude only the events that a quoted sentence excludes. For a race between two actors, list each order of their acts with its expected result. In `implement` or `verify`, a decision recorded by `<plugin>/references/procedures/stop/decide.md` counts as the maintainer decision for a repair ruling, a fix brief, or a text fix, when its `Decision:` line quotes the spec rule and names the conflict. Check: each
excluded mode is one that the spec excludes too, or the plan or the ruling records a maintainer
decision for it; a repair brief names each sibling rule with its case, and the repair's probe runs
each case; each probe case that a fix moves from refused to passed, or the reverse, gets the same
result from the quoted spec rule; no form that the spec refuses passes as an accepted limit
without a recorded maintainer decision; after a refine fix, a probe of the reviewed state shows
each spec-named element in each mode of its spec rule, on the base and on the head, or the finding
goes to the report as one that needs a new look; the task report lists each pair of a restating
build sentence and its spec sentence with the result, with one pair for each sentence of the new text
that states a spec rule, and no such sentence has a scope word that
its spec sentence lacks, or contradicts a sibling rule of the same file, without a recorded
maintainer decision; a maintainer decision covers a change of a spec rule only when its question
quoted that rule and named the conflict, and the fix brief that follows it quotes the same rule;
the task report pairs each rule that a text fix after a failed reading case changes with its spec
sentence and the expected act of the case, and the fix gives no scope that the spec sentence lacks; each kept case,
exception, and direction of a findings file or a fix brief has its quoted source or its decision, and the test of the fix covers each listed order; the report of an exception in a design document gives the `Decision:` line with the quoted general rule and the conflict, or names the searches that found no such rule; for an exclusion of a kind in code, the tests have one case for each excluded kind with each event of the rule, and the report gives the quoted sentence or the maintainer decision for each exclusion.

## Related lessons

[[a-pointer-to-a-shared-rule-restates-no-part-of-it]]
