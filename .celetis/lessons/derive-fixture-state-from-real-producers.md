---
{
  "schema": 1,
  "name": "derive-fixture-state-from-real-producers",
  "description": "Runtime and browser fixtures expected or held derived state without the real state producer: a shared test helper kept a default that the producer does not give for the state or for a no-run board, and a review finding with a shaped view that no producer gives was accepted after a rerun",
  "tags": [
    "e2e",
    "config",
    "process",
    "test",
    "recurring",
    "false-positive",
    "ui"
  ],
  "date": "2026-12-28",
  "status": "active",
  "source": "capture in implement of #659\n\nThe implement session of #577 on Claude Code, review of Task 8, 2026-12-27\n\nTask 2 of ddinkov10/celetis#631, implement step session\n\nVerify V4 of #325 (implement session, 2026-11-15): the capture script of the board diagnosis.\n\nThe implement session of ddinkov10/celetis#312 on Claude Code, Verify phase, 2026-11-14\n\nimplement session of #310 (Verify phase), 2026-11-13\n\nImplementation verification of ddinkov10/celetis#287\n\nTask 2 of ddinkov10/celetis#250, implement step session (child report to the coordinator)\n\nTask 3 of ddinkov10/celetis#141 (implement session, child t3-impl); recorded by the coordinator\n\nImplementation of ddinkov10/celetis#245, temporary verification correction",
  "incidents": [
    {
      "id": "final-review-659-finding-2",
      "date": "2026-12-28",
      "action": "In #659 Task 1 the fixture of \"a failed card with no run possible shows the disabled Run\" set noRun and run: false, and kept the new default aside: true of card().",
      "expected": "With noRun set, place.ts gives run: false and aside: false, so the fixture sets both.",
      "observed": "The final reviewer probed card(A,{state:'failed',run:false}) and got run false, aside true. The card type and the browser tests passed.",
      "source": {
        "kind": "tool-output",
        "excerpt": "card(A,{state:'failed',step:'implement',run:false}) printed false true for run aside"
      },
      "inference": "The session corrected only the fixtures that the compiler or a test refused, and did not search the noRun fixtures.",
      "diagnosis": [
        "not-followed"
      ],
      "revision": "c4f30d2a",
      "brief": ".celetis/scratch/plans/659.md Task 1 lesson rules name derive-fixture-state-from-real-producers",
      "lesson": {
        "name": "derive-fixture-state-from-real-producers",
        "revision": "4f764416",
        "digest": "07185f6e6594f172919f10d9fc6d8dc106061c34919e899eaae228cf5327e90e"
      }
    },
    {
      "id": "25e61e6a-84b2-4463-9040-14416c09deb1",
      "date": "2026-12-27",
      "action": "Task 8 wrote card fixtures in tests/browser/sheet.test.ts that kept run: true of the shared helper for blocked, session, and dirty cards.",
      "expected": "Each fixture has the fields that engine/board/place.ts gives for its state.",
      "observed": "For a blocked card, the producer gives assist and no run.",
      "source": {
        "kind": "tool-output",
        "excerpt": "tests/browser/sheet.test.ts:11-12: the blocked cards keep run: true; the producer (engine/board/place.ts:225-234) gives assist and no run.",
        "reference": "review of Task 8 at e4e2452f, fixed in 0fb06c71, #577"
      },
      "inference": "Inferred: the plan named the fixture lesson for another task only, so the brief of Task 8 did not hold it.",
      "diagnosis": [
        "not-retrieved"
      ],
      "revision": "e4e2452f",
      "lesson": {
        "name": "derive-fixture-state-from-real-producers",
        "revision": "8d286a769603b78fcdcf9452aa621a9c62ed751c",
        "digest": "5cf72bfcfc5d2212bb55d2e9d8b3a182ebe423112e1eebfafc5505d834c20839"
      }
    },
    {
      "id": "8038c774-41bf-4f14-95da-45bca6b10038",
      "date": "2026-12-26",
      "action": "The reviewer of Task 2 of #631 reported an Important header overflow from a coordinator view with the state dialog and the actions open, say, interrupt, end. The session reran the same view and accepted the finding.",
      "expected": "A fixture view takes its actions from the producer: permittedActions[state] of engine/lib/coordinator/types.ts.",
      "observed": "The producer gives key and go in the state dialog. With them the phone header has 0px overflow. The repair for the finding (phone:max-w-26) cut the state word in the real state, and a second commit removed it.",
      "source": {
        "kind": "tool-output",
        "excerpt": "engine/lib/coordinator/types.ts:20 at a6d6b953: dialog: ['key', 'go']; probe with open, say, interrupt, end at 375x812: over 46; real actions: over 0",
        "reference": "Task 2 of #631, commits dd94e73d and a6d6b953"
      },
      "inference": "Inferred: the rerun of a finding repeated its fixture and did not check it. The reviewer had the rule in the sheet. Uncertain: whether the reviewer read the rule as limited to runtime labs.",
      "diagnosis": [
        "not-followed"
      ],
      "revision": "c3410907",
      "lesson": {
        "name": "derive-fixture-state-from-real-producers",
        "revision": "a6d6b953",
        "digest": "6b5a3120b18883a52f50e20e8b0b0936d0dda4c502c1aec327a6f2539f133660"
      }
    },
    {
      "id": "a61eef13-ca66-4939-aa5f-991171aa3ed5",
      "date": "2026-11-15",
      "action": "The capture script reached each structural state of the board from a fresh page load and an opener act, and assumed that a fresh load shows the rest state of Now.",
      "expected": "Before each capture, the script reads the state that the case needs (the view, the open panels, the epic groups) and restores it through its producer, as the carried lesson derive-fixture-state-from-real-producers says.",
      "observed": "The view switch and the epic-group state persist in localStorage. After the first Pipeline state, each later 'now-*' capture loaded the Pipeline view (an evaluate read view: 'pipeline'), and a click on the open epic group #314 closed it. All captures were made again with a read of the view before each case.",
      "source": {
        "kind": "tool-output",
        "excerpt": "{\"items\":[...],\"sb\":{...,\"view\":\"pipeline\"}} and later 'row #314 ... expanded=false' after the earlier click; the fixed script logs '1440x900 fresh {\"view\":\"now\",\"panel\":false,\"coordinator\":false,\"queue\":false}' before each state.",
        "reference": "https://github.com/ddinkov10/celetis/issues/325"
      },
      "inference": "The carried rule was in the brief, and the script did not read the state before each case: not-followed. The page stores the view in localStorage (engine/board/page/ui.ts), which a fresh load does not reset.",
      "diagnosis": [
        "not-followed"
      ],
      "revision": "1ca3296",
      "brief": "Plan of #325, lesson rules of the Verify phase: 'When several cases share one fixture, read the state that each case needs from the target before its first measurement, and stop the case on another state'.",
      "lesson": {
        "name": "derive-fixture-state-from-real-producers",
        "revision": "40a0c7d",
        "digest": "007c3dbff6700838aa805476828f3b4f38432ad4a491f1aa0413dcf016c65076"
      }
    },
    {
      "id": "bbe9439d-c8d8-455f-b9d8-dfbfffa5dfbe",
      "date": "2026-11-14",
      "action": "The Verify child ran the probe cases of #312 as one parallel batch on one fixture board. The cases phone-long-error (run 1) and disabled (run 2) switch the fake gh to fail and end with a state read-ok that does not refresh the board, so the board kept the read failure.",
      "expected": "Each probe case runs on the state that it needs (a fresh read for every case but the read-failure cases), and a case that changes the fixture state restores it, so no later case measures a leaked state.",
      "observed": "Run 1: resize failed 8 of 49 checks on span.sb-text 'cannot read: gh: HTTP 502 from' (scrollWidth 526, clientWidth 256 at 375px), then passed 49/0 after a refresh; the cases after phone-long-error in that batch reported 0 failed on the leaked state. Run 2 (sequential, with a source read before each case): the read before tokens returned error 'gh: HTTP 502 from api.github.com' after disabled; that tokens run was discarded and rerun on a fresh read (33/0).",
      "source": {
        "kind": "tool-output",
        "excerpt": "disabled: 209, 0. This case LEFT a read failure on the board (the read-ok end state does not refresh): the next check read error: \"gh: HTTP 502 from api.github.com\".",
        "reference": "docs/superpowers/verification/312/verify/report.md of the #312 lane (copied to the main checkout)"
      },
      "inference": "Likely cause: the fixture state read-ok removes the fail switch but does not trigger the board's read refresh, and the cases had no precondition read of the board source. Alternative: parallel cases on one board share state by design, so any state-changing case leaks. Uncertain: whether the earlier 0-failed results of run 1 were true; run 2 reran them in sequence and they passed.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "40cdb46ac7b198be13cd9a8fb71e116a41ed4fd1",
      "lesson": {
        "name": "derive-fixture-state-from-real-producers",
        "revision": "40cdb46ac7b198be13cd9a8fb71e116a41ed4fd1",
        "digest": "62157e607b579ae5952f87acc0d3ea41274ee242fa66ef0a83f8985f0891bd2d"
      }
    },
    {
      "id": "5b0d7c1e-3f2a-4c8e-9a61-7d2e4b9f0310",
      "date": "2026-11-13",
      "action": "The Task 1 harness started a read-only board in a Herdr lab with a fake gh, but with no claude or codex on the board PATH; Tasks 2-7 probes and the first Verify run (V1-V9 and 23 captures) ran on it.",
      "expected": "The probe board shows the same enabled Run and Open agent rows and buttons as the real board, so the V8 oracle 'Go to #<n> first, Run rows follow' and the V7 look captures can be judged.",
      "observed": "The lab board reported 'celetis: claude is not on PATH'; Search #119 listed only 'Show the details' under 'Actions for #119', with no Run rows, and the Run and Open agent buttons in all captures were grey (disabled). After adding fake claude/codex (print a version, start nothing) to the lab PATH, the same search listed 'Run triage on opus at medium', 'Run #119 with claude', 'Run #119 with codex', and the whole Verify run and all captures had to be renewed.",
      "source": {
        "kind": "tool-output",
        "excerpt": "lab board: \"celetis: claude is not on PATH\"; Actions for #119 holds only \"Show the details\" and no Run rows",
        "reference": "https://github.com/ddinkov10/celetis/issues/310#issuecomment-6863157921"
      },
      "inference": "The harness derived the card states from the real producers (readBoard, place) but not the host-availability input of the board, which gates the Run actions. Uncertain whether an earlier task probe that asserted an Enter result on a Run action passed for the wrong reason; Task 3 'enter' used a Go action.",
      "diagnosis": [
        "wrong-or-incomplete-rule"
      ],
      "revision": "e277ce319936cde4be328a4c1e9826777ae53448",
      "lesson": {
        "name": "derive-fixture-state-from-real-producers",
        "revision": "e277ce3",
        "digest": "62157e607b579ae5952f87acc0d3ea41274ee242fa66ef0a83f8985f0891bd2d"
      }
    },
    {
      "id": "1b47ed80-9522-46b0-b863-21e64039221e",
      "date": "2026-11-10",
      "action": "The V3 probe changed fixture gates and immediately read /api/board. After the cached manual value failed the auto assertion, its first repair polled that GET for 40 seconds without requesting refresh.",
      "expected": "Each configuration case checks a board snapshot produced from that case, through the supported refresh operation.",
      "observed": "The initial baseline and changed runs reported manual/me instead of auto. The repaired runs failed with AssertionError: fresh board configuration auto. engine/board/reads.ts uses BACKGROUND_MS = 300_000; beforeBoard serves its current snapshot, while POST /api/refresh awaits reads.refresh().",
      "source": {
        "kind": "tool-output",
        "excerpt": "Initial board-manual.log: 'manual' !== 'auto'. Repaired board-manual-fresh.log: AssertionError: fresh board configuration auto. Source reads.ts: BACKGROUND_MS = 300_000; perimeter.ts /api/refresh: await reads.refresh().",
        "reference": "https://github.com/ddinkov10/celetis/issues/287"
      },
      "inference": "Inferred: the probe treated a successful read as a new production of configuration state. The retry changed only the wait duration, retaining that premise. No product defect was established.",
      "diagnosis": [
        "not-followed"
      ],
      "revision": "d202da5567890379c7e2e663b367d04f430b688d",
      "brief": "Task 1 carried derive-fixture-state-from-real-producers; V3 changes fixture gate configuration and checks actual board output.",
      "lesson": {
        "name": "derive-fixture-state-from-real-producers",
        "revision": "d202da5567890379c7e2e663b367d04f430b688d",
        "digest": "64f614a98cec93390990e94c5d0f26d7a9dd0180bc74c672483b790c9d8fa27f"
      }
    },
    {
      "id": "94d13517-e442-49d2-8cd4-ab39af3120ab",
      "date": "2026-11-07",
      "action": "The Task 2 implementer wrote probe case (h), a board Run press that waits for its answer when the update restart begins, from the plan's fixture text (daemon-bin/hc with fx/data/hc-run-blocks) and its oracle (the press gets the stop line), without tracing where the press waits. Two runs failed on the same case.",
      "expected": "The case holds the press before the daemon answers it, so the restart begins while the press waits.",
      "observed": "green-1: the run refused before hc run, because the plugin metadata named B while the daemon ran A' (the session plugin check). green-2: the press answered 200 {\"ok\":true} before the restart, because the daemon answers a run request before the tab opens; the setup guard passed because the answer promise settled after the process-table read.",
      "source": {
        "kind": "tool-output",
        "excerpt": "green-2/green-2.out: check (h) setup: the run of the press waits in hc run: PASS, then check (h) the press gets the stop line ...: FAIL {\"status\":200,\"body\":{\"ok\":true}}",
        "reference": "docs/superpowers/verification/250-t2/green-2/ of the lane feat/250-host-the-board-server-the; Task 2 report in the runtime report of #250"
      },
      "inference": "Reported by the child: the brief named the fixture concretely, and the child treated it as already derived. Inferred by the coordinator: the plan derived the wait from the spec's open-risk text (up to 120 seconds for a run request) and not from the answer point of the run request in the daemon; so both the plan and the first two runs skipped the trace. Uncertain whether the plan session read the answer point.",
      "diagnosis": [
        "not-followed"
      ],
      "revision": "b32bf78",
      "brief": "The Task 2 brief carried derive-plan-oracle-values-from-real-producers (sha256:82374a5e...) and derive-fixture-state-from-real-producers (sha256:ce2880a0...) with their rules (.superpowers/sdd/250/task-2-brief.md, Lesson rules).",
      "lesson": {
        "name": "derive-plan-oracle-values-from-real-producers",
        "revision": "b1c4a621bcd19a32f8badacd3515a039e560d318",
        "digest": "82374a5ef999ae3a64156d1c366b1c8de2160cb0d321e022fddb8d4122e121c3"
      }
    },
    {
      "id": "54868064-84e3-4b42-b637-5158819141f3",
      "date": "2026-11-06",
      "action": "The Task 3 records probe started the quota-wait issue #5 of its old-state fixture through a shared CLI helper (baseCli) that adds --agent claude.",
      "expected": "A run with the default agent choice, so that the run waits when both synthetic hosts are blocked, as the Task 2 probe move.ts starts it (celetis-flow 5 with no agent).",
      "observed": "The run record held \"selection\":{\"explicit\":\"claude\"}, so the fixture did not reach the planned state; the implementer stopped the RED attempt and corrected the probe before any evidence was accepted.",
      "source": {
        "kind": "tool-output",
        "excerpt": "check old state: the run record of #3 names its released session: FAIL [{… \"input\":{\"kind\":\"number\",\"number\":3,\"selection\":{\"explicit\":\"claude\"} …}]",
        "reference": "ddinkov10/celetis#141 Task 3 report, section Incidents (the first RED output was overwritten)"
      },
      "inference": "Reported by the implementer: a shared CLI helper that adds --agent claude hid the input that the derived state needs. Uncertain whether the helper or the case setup should own the choice.",
      "diagnosis": [
        "not-followed"
      ],
      "revision": "396d2a4",
      "brief": "The Task 3 lesson rules carried derive-fixture-state-from-real-producers (trace the state to its real input producer; confirm that the fixture reaches the required state).",
      "lesson": {
        "name": "derive-fixture-state-from-real-producers",
        "revision": "396d2a4",
        "digest": "fa0750b7eb699d677cb04d9153641bf0226578b3d7e2c0b637ae867d2cecba2f"
      }
    },
    {
      "id": "56808cf1-ad1f-42c9-9cae-0d5498577b30",
      "date": "2026-11-05",
      "action": "The temporary #245 driver added ready-for-agent to an unstarted bug issue and waited for the card to move from Idle to Needs you.",
      "expected": "The scenario creates a real data change that moves another card between columns.",
      "observed": "The wait timed out. data.ts derives started from a later stage and urgent from hotfix; PLACERS.ready uses started or urgent, so ready-for-agent alone leaves the card in Idle.",
      "source": {
        "kind": "tool-output",
        "excerpt": "browser-second.json: V2 shrink, empty, focus, and details recorded, then TimeoutError: forFunction: Timeout 15000ms exceeded. data.ts:68-69 derives started and urgent; place.ts:95 selects Needs you only for started || urgent.",
        "reference": "ddinkov10/celetis#245; retained verification logs"
      },
      "inference": "The local mismatch is confirmed. The reason for the unchecked assumption is inferred; no broader cause is established.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "40a31cb92ecce73591fc4c75321489240c5392fa plus the Idle scroll fix"
    }
  ],
  "recurrences": 9,
  "reviews": [
    {
      "id": "6b06a4d9-8913-44c4-9181-015b1c981f26",
      "requestDigest": "bcf33c8389893662e01c8f442e7797f277c99c717fd3da994f5a9293027e46b1",
      "date": "2026-11-05",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #44; claude child opus/high\n\nEdit under the reviewer rules: the retained timeout and the source establish the incident; the lane's engine/board/data.ts derives started from a later stage and urgent from hotfix, and engine/board/place.ts places ready in Needs you only for started or urgent. No active or historical lesson states this rule. The edit makes the title a plain statement of the rule, removes an unrelated scan-boundary clause from the Fix, and states the rule as applicability, action, and check. The rule agrees with the test-behavior-not-implementation principle: the fixture exercises the real producer, and the check still observes the required state. Incident evidence stays unchanged.",
      "related": [
        "derive-fixture-state-from-real-producers"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "No structural follow-up is required by this decision."
      }
    },
    {
      "id": "ff1757e1-7636-4c87-aeca-a5363f0e3fb7",
      "requestDigest": "9302bff6c7644bfa22e86c1bfbb34e916e85f3e6dde6e665c857aba8fb5ecd7e",
      "date": "2026-11-06",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #274; claude child opus/high\n\nMerge, under the reviewer rules: the proposal states the rule of the active lesson derive-fixture-state-from-real-producers (trace a derived state to its real input producer, and confirm that the fixture reaches it) for one more input path, and its incident is a recurrence that the brief carried (diagnosis not-followed). The retained output \"the run record of #3 names its released session: FAIL\" with \"selection\":{\"explicit\":\"claude\"} establishes that a shared helper stored an explicit agent where the case needed the default choice; the implementer stopped the attempt before any evidence was accepted. The survivor keeps the active name and every incident and review, and adds the check of the stored input before the wait to the action and the check of the rule. The cause stays labeled as the inference of the implementer, with its uncertainty about the owner of the choice. The rule adds a check, weakens none, and widens no permission; it agrees with the principle test-behavior-not-implementation.",
      "related": [
        "check-the-stored-input-of-a-fixture-producer",
        "derive-fixture-state-from-real-producers"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text, because the fixture inputs vary by case. This decision requires no structural follow-up."
      }
    },
    {
      "id": "c2d35260-383f-451e-b78a-84b84b2b515b",
      "requestDigest": "f44156c02db2fb6ebece8626f65d7b7f4f459989466b4021421a3d75abcd2278",
      "date": "2026-11-07",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #250; claude child opus/high\n\nMerge under the reviewer rules: the active lesson derive-fixture-state-from-real-producers states the same rule (trace a derived state that a fixture must produce to its real producer, and confirm that the fixture reaches it before the check accepts the result); a request that is still unanswered at a later event is such a state, and the brief of the task carried the lesson (diagnosis not-followed). The incident is observed: the lane retains docs/superpowers/verification/250-t2/green-2/green-2.out with \"check (h) setup: the run of the press waits in hc run: PASS\" followed by the FAIL {\"status\":200,\"body\":{\"ok\":true}}, and green-3 retains the PASS with the 409 stop line. The block is a fixture choice, not an oracle value, so derive-plan-oracle-values-from-real-producers is the related lesson, not the target. The survivor keeps the active name and every incident and review, and adds the answer-point trace, the direct observation of the unanswered request, and a control with the block after the answer point. The causes stay labeled as the report of the child and the inference of the coordinator. The rule adds a check, weakens none, and agrees with the test-behavior-not-implementation principle of the plugin celetis.",
      "related": [
        "trace-the-answer-point-before-holding-a-request-in-flight",
        "derive-fixture-state-from-real-producers"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text, because the answer point and the block depend on each request path. This decision requires no structural follow-up."
      }
    },
    {
      "id": "b64a2625-1adf-42d1-9bf9-1ef38dfc8974",
      "requestDigest": "1a2fecd85c89bb990aef441506d0b2fc1bf8bd67c66945268514bbf4c04c977d",
      "date": "2026-11-10",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #287; codex child host default/high\n\nMerge under the reviewer rule for the same active rule: trace the derived fixture state to its real producer and reach that state before accepting the check. The proposal applies this rule to a cached model and a missing refresh completion. Retain the observed failed assertions and source excerpt, every incident, original source, and prior review. Keep the claimed successful-read assumption and exact timing uncertainty separate from observations. Add the specific cached-model action and independent freshness check to the survivor. check-refresh-causes-before-first-document concerns scheduler retry causes, so its rule remains separate and compatible. The merged rule agrees with AGENTS.md, runtime-verification, and test-behavior-not-implementation; it grants no new act or tracked test and weakens no gate. Any helper stays proposed.",
      "related": [
        "refresh-the-board-before-checking-new-fixture-config",
        "derive-fixture-state-from-real-producers"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "A reusable temporary board fixture helper could change configuration, await the supported refresh operation, and compare the new model. Such structural work needs separate authorization and adds no tracked test in this review."
      }
    },
    {
      "id": "2b6af16a-fc5e-42fc-b05b-64b5a68f6d73",
      "requestDigest": "fb63efd822cf96a7953e9f50bf2a92b77600a9456cdc360c87293318b9fab9df",
      "date": "2026-11-13",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #310; claude child opus/high\n\nMerge under the reviewer rule for the same active rule: the active lesson derive-fixture-state-from-real-producers says to trace a derived state that a fixture must produce to its real producer, and to reach that state before the check accepts the result. The enabled Run and Open agent controls of the board are such a derived state, and the host commands on PATH are an input of its producer; the proposal itself names this lesson as the rule that the harness did not apply (diagnosis wrong-or-incomplete-rule). The retained output \"celetis: claude is not on PATH\" and the Actions for #119 list with only \"Show the details\" establish the incident. The survivor keeps the active name and every incident, source, and review, and adds the enabled-control case to the applicability, the action, and the check, with the detection signature of the proposal. The cause stays labeled as inference, with its alternative and its uncertainty. probe-real-tool-semantics-behind-fakes concerns the target inputs of a faked call, so it stays separate and becomes a related lesson. The rule adds a check, weakens none, adds no network or credential act, and agrees with AGENTS.md, \"Host checks\", and the principle test-behavior-not-implementation of the plugin celetis.",
      "related": [
        "give-a-probe-board-the-host-commands-of-the-real-board",
        "derive-fixture-state-from-real-producers"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "A harness smoke step could fail a probe board that prints `is not on PATH` before the first probe. Such structural work needs separate authorization and adds no tracked test in this review."
      }
    },
    {
      "id": "aa99a3a3-f922-4e5e-9283-5c46a94c3204",
      "requestDigest": "2f1ed69d487f5d88d767010155456a592700813d6b7832b9cc8afcaad23ca02d",
      "date": "2026-11-14",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #312; claude child opus/high\n\nMerge under the reviewer rules: the active lesson derive-fixture-state-from-real-producers states the same rule (after a change of the inputs behind a cached read model, use the refresh producer, and confirm that the fixture reaches the required state before the check accepts the result). The incident is a recurrence of that rule: the retained report of the #312 lane (docs/superpowers/verification/312/verify/report.md) records that the state read-ok removed the fail switch without a refresh, that resize failed 8 of 49 on the leaked read failure and passed 49/0 after a refresh, and that a source read after the case disabled returned the HTTP 502 error. The proposal adds only the application to several cases on one shared fixture: a state read before each case, a confirmed restore, and state-changing cases in sequence. The survivor keeps the active name, every incident and review, and the cause as a labeled inference with its alternative and uncertainty. The proposal tags verification, fixture, and browser are not in the tag vocabulary, and AGENTS.md names no lesson tags, so the survivor adds only false-positive. isolate-verification-barriers-per-attempt is about state that an earlier run leaves in a directory, so it stays a separate related lesson. The rule adds a check, weakens none, widens no permission, and agrees with the principle test-behavior-not-implementation of the plugin celetis.",
      "related": [
        "confirm-the-fixture-state-before-each-probe-case",
        "derive-fixture-state-from-real-producers"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "A separately authorized fixture helper could read the state that a case needs from the shared fixture before the case starts, and confirm the restore after a case that changes the state. This decision does not authorize or verify it, and it adds no tracked test."
      }
    },
    {
      "id": "b1e15f86-3303-4a68-a3c3-b2524be9545e",
      "requestDigest": "ba30bd8b984b84786beb65eee61beaf74459e04437a0122d0754cd0f47e6912f",
      "date": "2026-11-15",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #325; claude child opus/high\n\nMerge (reviewer rules, \"Merge\"): the active lesson derive-fixture-state-from-real-producers already states the rule of the proposal for cases that share one fixture (read the state that each case needs before its first measurement). The #325 incident is a not-followed recurrence of that rule, with page state in browser storage as the shared fixture. The survivor keeps every incident and adds the browser-storage case to its applicability, action, and check.",
      "related": [
        "read-the-persisted-view-before-each-capture-of-a-shared-page",
        "derive-fixture-state-from-real-producers"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "A capture helper of the project that reads and restores the stored page state before each capture needs separate authorization."
      }
    },
    {
      "id": "b0242205-e8bd-4a9c-baac-e3a892821b53",
      "requestDigest": "4569f4ceccade04e42be0b9745d5ede72a3c1695adba5f4a9a324371d4631f15",
      "date": "2026-12-27",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #636; claude child opus/high\n\nMerge (reviewer rules, \"Merge\"): the active lesson derive-fixture-state-from-real-producers states the rule of the proposal (trace a derived state to its real producer and choose inputs that the producer gives), the incident names it as the examined lesson that was not followed, and the proposal asks for this merge. The survivor adds the shaped view of a review finding, and the session that accepts the finding, to the applicability, action, and check. The incident is observed tool output of #631; engine/lib/coordinator/types.ts of this lane gives key and go for the state dialog. No live or historical lesson holds the incident. The rule widens no permission, weakens no check, and adds no network or credential act. The survivor keeps every incident and review and labels the cause as inference.",
      "related": [
        "check-the-fixture-of-a-finding-against-its-producer",
        "derive-fixture-state-from-real-producers"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "A test view builder that takes the actions of a Coordinator view from permittedActions[state] needs separate authorization."
      }
    },
    {
      "id": "d4b00d5c-c040-4ba3-b58b-5207ef7d3716",
      "requestDigest": "3ea78c781f0a7600a1f32a733131c7e2037f719c1414bffd29306283443d2499",
      "date": "2026-12-27",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #645; claude child opus/high\n\nRecord of the check issue #645 (\"The record of a check issue\"). The claim of the lane is true: the check rejects the view of the newest incident (#631), and the base accepted it. Correction of the Fix section only: its sentence on #631 said that a test view builder remains proposed work, and #645 now enforces that part with a type. The Rule section, the incidents, and the prior reviews are unchanged. The enforced part covers one field pair of one view, so the lesson stays active.",
      "related": [
        "derive-fixture-state-from-real-producers"
      ],
      "followUp": {
        "state": "verified",
        "detail": "Check: the type CoordinatorView of engine/board/types.ts takes state and actions from the union PermittedActions of engine/lib/coordinator/types.ts, which derives one member for each state from permittedActions. The job 'tsc runtime' of scripts/verify.ts (tsconfig.runtime.json) compiles the tracked tests with it, so the verify gate refuses a typed view whose actions are not the actions of its state. Part that stays text: a view that the type does not see (raw JSON, a cast, a probe outside the compile, for example in .celetis/scratch/), a Pick or Omit of the view, Object.assign on a view, the other fields such as keys, the acceptance of a finding by a rerun of the same shaped input, and the other seven incidents (#245, #141, #250, #287, #310, #312, #325), whose states come from producers at run time.",
        "reference": "#645",
        "evidence": "The curation child ran tsc -p tsconfig.runtime.json on copies of the lane outside the checkout. Recorded case, a typed CoordinatorView with state 'dialog' and actions ['open','say','interrupt','end'], at 743aed32: exit 1, TS2322: Type '\"say\"' is not assignable to type '\"end\" | \"go\" | \"interrupt\" | \"open\"', and TS2322: Type '\"interrupt\"' is not assignable to type '\"go\" | \"key\" | \"open\"'. The same file at the base 75ae4d70: exit 0. The view with ['key','go'] at 743aed32: exit 0. The tests/browser/coordinator.test.ts of dd94e73d (#631), which holds the recorded view, compiled with the types of 743aed32: exit 1, with the same two errors at line 87."
      }
    },
    {
      "id": "fe5c0e40-a874-4a2f-b5c0-7b0d18846c50",
      "requestDigest": "7167adfd319685cfcd8c1f092be054519f2f31312eee9197eb57b0100e849f3d",
      "date": "2026-12-28",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #551; claude child opus/high\n\nMerge (reviewer rule: merge a proposal into an active lesson that states the same rule, and keep every incident). The incident names derive-fixture-state-from-real-producers as the examined lesson, with the diagnosis not-retrieved, and the check of the proposal is the rule of that lesson: a fixture has only a combination that the producer gives. This review read tests/browser/scene.ts (card() sets run: true), engine/board/place.ts (a blocked card gets assist and no run), and the commit 0fb06c71, which corrects the three fixtures. The survivor adds the shaped card, view, or mock answer of a test, the default of a shared helper, and the plan or coordinator that selects the lessons of such a task. The part of the proposal on the lesson lines of a brief stays one clause, because task-lessons.md already gives the general procedure. The merge adds an incident that the verified check of #645 accepted, so the follow-up goes back to proposed and names the gap. The survivor keeps every incident and review and labels each inferred cause. The rule widens no permission, weakens no check, and adds no network or credential act.",
      "related": [
        "carry-the-fixture-lesson-to-each-task-that-shapes-a-card",
        "derive-fixture-state-from-real-producers"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "Gap of #645: the type CoordinatorView refuses only a coordinator view, so the verify gate accepted the new mistake. Proposed check: the type Card of engine/board/types.ts ties run, resume, assist, go, and aside to state, as PLACERS and the other placers of engine/board/place.ts give them, and card() of tests/browser/scene.ts takes its defaults from the state. The job 'tsc runtime' of scripts/verify.ts then refuses a fixture card with state 'blocked' and run: true. It needs separate authorization."
      }
    },
    {
      "id": "a327ca97-60ce-4845-9e17-c8af41a855cb",
      "requestDigest": "47fec3808bdea49f9b28b3d3da7894b7a5a268e95aefb7ac818c61019f8ce27a",
      "date": "2026-12-28",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #659; claude child opus/high\n\nMerge (reviewer rule: merge a proposal into an active lesson that states the same rule, and keep every incident). The rule of the proposal is the shaped-card case of the active lesson: override each default of the helper that the producer does not give. The incident names that lesson as the examined lesson, with the diagnosis not-followed. This review read engine/board/place.ts (isOpen needs noRun === null, and it gives run, resume, assist, and aside), ran card(A,{state:'failed',step:'implement',run:false}) at c4f30d2a (run false, aside true), and read the fix of the lane, which corrects the two noRun fixtures of tests/browser/cards.test.ts. No live or historical lesson holds the incident. The survivor adds the other inputs of the producer, with noRun as the example, and the search after a new default. The cause stays labeled as inference. The rule widens no permission, weakens no check, and adds no network or credential act; it agrees with the principle test-behavior-not-implementation.",
      "related": [
        "override-action-defaults-in-each-no-run-fixture",
        "derive-fixture-state-from-real-producers"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "Gap of the check of #659: the type Card ties the action fields to state and cannot see noRun, a field of the board, so the verify gate accepts card(A, { state: 'failed', run: false }) with aside: true in a fixture that sets noRun. Proposed check: emptyScene of tests/browser/scene.ts refuses a card with a true run, resume, assist, or aside while noRun is set. The verify gate does not run the browser tests, so the step verify gives its result."
      }
    },
    {
      "id": "a7c9ea9a-18f0-425a-91b6-ee9d1704b136",
      "requestDigest": "2a5b833434d20fe447bd6fc6910288325f45308b04e5d49f5e1009535fa59132",
      "date": "2026-12-28",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #659; claude child opus/high\n\nRecord of the check issue #659 (\"The record of a check issue\"). The claim of the lane is true: the check rejects the recorded mistake of #577, and the base accepted it. Correction of the Fix section only: its text on #577 said that the type Card still accepts state 'blocked' with run: true, and #659 now refuses it. The Rule section, the incidents, and the prior reviews are unchanged. This landing also merged the noRun incident of #659, which the check does not reject; the detail names that gap. The enforced part covers five fields of one type, so the lesson stays active.",
      "related": [
        "derive-fixture-state-from-real-producers"
      ],
      "followUp": {
        "state": "verified",
        "detail": "Check: the type Card of engine/board/types.ts is a union on state that ties run, resume, assist, go, and aside to the state, and CardPatch gives the same rule to issueCard of engine/board/place.ts and to card() of tests/browser/scene.ts. The job 'tsc runtime' of scripts/verify.ts (tsconfig.runtime.json) compiles the tracked tests with it, so the verify gate refuses a typed card with another combination. Part that stays text: raw JSON, a cast, Object.assign, and a probe outside the compile (for example in .celetis/scratch/); undefined in a patch, and a write through a type with no readonly; the other fields of a card and its column (for example sessionId, failure, act, held, waitFor); the relation between two permitted fields (run and aside of a failed issue); the mock answers and the views other than Card and CoordinatorView; the acceptance of a finding by a rerun of the same shaped input; the incidents with a state that a producer gives at run time (#245, #141, #250, #287, #310, #312, #325); and the incident of #659 (final-review-659-finding-2): the type cannot see noRun, a field of the board. Still proposed for that last gap, not built: emptyScene of tests/browser/scene.ts refuses a card with a true run, resume, assist, or aside while noRun is set.",
        "reference": "#659",
        "evidence": "The curation child ran tsc -p tsconfig.runtime.json on copies outside the checkout. Recorded mistake of #577, card(A, { state: 'blocked', run: true }), with the lane code at e41d39dc: exit 1, tests/browser/zz-proof.ts(3,52): error TS2322: Type 'true' is not assignable to type 'false'. A typed Card with state 'blocked' and run: true: TS2322, Types of property 'run' are incompatible. card(A, { assist: true }) with no state: TS2345. A write to run of a card: TS2540. The same file at the base 45f1158d: exit 0. card(A, { state: 'blocked' }) at e41d39dc: exit 0, and it gives assist true and run false. The tests/browser/sheet.test.ts of e4e2452f (#577), which holds the recorded fixtures, with the lane code: exit 1, at the type of its wrapper parameters. Limits confirmed with exit 0: run: undefined in a patch, a write through { run: boolean }, a cast, and card(A, { state: 'failed', run: false }), which keeps aside: true."
      }
    }
  ]
}
---
# Derive fixture state from its real producer

## What happened

The temporary #245 driver added ready-for-agent to an unstarted bug issue and waited for the card to move from Idle to Needs you. The wait timed out. data.ts derives started from a later stage and urgent from hotfix; PLACERS.ready uses started or urgent, so ready-for-agent alone leaves the card in Idle.

In Task 3 of #141 on 2026-11-06, the records probe started a quota-wait run of its fixture through a shared helper that adds `--agent claude`. The run record then held `"selection":{"explicit":"claude"}` in place of the default choice, and the fixture did not reach the state that the case needed. The implementer saw the stored input in the first RED output, stopped that attempt, and corrected the probe before any evidence was accepted. The task brief carried this lesson.

In Task 2 of #250 on 2026-11-07, probe case (h) needed a board Run press that still waits for its answer when the daemon restarts. The plan named the block: a fixture `hc` that blocks `hc run` while a flag file exists, and the implementer used it. Two runs failed on the case. In green-1, the run refused before `hc run` because of the session plugin check. In green-2, the daemon answered the press with `200 {"ok":true}` before the restart, because the daemon answers a run request before the tab opens; the setup guard `the run of the press waits in hc run: PASS` read a promise flag between process-table samples and passed. The third attempt held the first decision read of the run (a slow fake GitHub read) instead, and the press got the stop line. The task brief carried this lesson and derive-plan-oracle-values-from-real-producers.

In #287, a V3 board probe changed fixture gate configuration and read `/api/board`. Its auto case saw the previous manual snapshot. A repair polled the same GET for 40 seconds and failed again. The retained source excerpt shows a 300-second background interval and a supported `POST /api/refresh` operation that awaits the read refresh. No product defect was established.

In the Verify phase of #310 on 2026-11-13, the harness started a read-only board in a Herdr lab with a fake `gh` and an adapter that rejects every start, but with no `claude` or `codex` on the board PATH. The board printed `celetis: claude is not on PATH` and disabled each Run and Open agent control. Task probes and the first Verify run (V1-V9 and 23 captures) ran on that board. The V8 check of an Idle card found only `Show the details` under `Actions for #119`, and every capture showed grey Run buttons. With fake `claude` and `codex` (print a version, start nothing) on the lab PATH, the same search listed the Run rows, and the whole Verify run and its captures were renewed.

In the Verify phase of #312 on 2026-11-14, the probe cases ran on one fixture board. The cases `phone-long-error` (run 1) and `disabled` (run 2) switched the fake `gh` to fail and ended with the state `read-ok`, which removes the switch but does not refresh the board. The board kept the read failure. In run 1, a later `resize` case failed 8 of 49 checks on `span.sb-text` "cannot read: gh: HTTP 502 from" and passed 49/0 after a refresh; the other cases after `phone-long-error` reported 0 failed on the leaked state. Run 2 ran the cases in sequence with a read of the board source before each case. After `disabled`, that read returned `error: "gh: HTTP 502 from api.github.com"`, and the next case ran again on a fresh read (33/0).

In the V4 diagnosis of #325 on 2026-11-15, a capture script took one capture of each structural state of the board from a fresh page load and an opener act. The board keeps the view (Now or Pipeline) and the open epic groups in `localStorage`. After the first Pipeline state, each later Now capture loaded the Pipeline view, and a click on the open epic group #314 closed it. The session saw it in a read of the page state, discarded every capture, and took them again with a read of the view before each state. No wrong capture reached the issue. The brief carried this lesson.

In Task 2 of #631 on 2026-12-26, a reviewer reported that the Coordinator header overflows by 46px on a phone. The probe used the state `dialog` with the actions `open, say, interrupt, end`. The session ran the same probe, saw the same number, and accepted the finding. The producer, `permittedActions` in `engine/lib/coordinator/types.ts`, gives only `key` and `go` in that state, and the header has 0px overflow with them (tool output). The first repair cut the state word in the real state, and a second commit removed that repair. The reviewer had this lesson in the sheet.

In Task 8 of #577 on 2026-12-27, the browser tests of the details sheet built their cards with the shared helper `card()` of `tests/browser/scene.ts`, which sets `run: true`. The tests kept that default for blocked, session, and dirty cards. The producer `engine/board/place.ts` gives a blocked card `assist` and no `run`. The task review found the difference, and 0fb06c71 corrected the three fixtures. This lesson was not in the lines of the task.

In Task 1 of #659 on 2026-12-28, `card()` got defaults from the state, and a failed card then had `aside: true`. The fixture of the test "a failed card with no run possible shows the disabled Run" set `noRun` and only `run: false`, so it kept `aside: true`. With `noRun` set, `engine/board/place.ts` gives `run: false` and `aside: false`. The card type and the browser tests passed. The final review found the difference, and the lane of #659 corrected that fixture and a second `noRun` fixture that kept `assist`. The lines of the task named this lesson.

## Root cause

The source and retained output establish the #245 mismatch. Inferred: the fixture author assumed a boundary without reading its actual producer. No wider product defect is established.

In #141, reported by the implementer and inferred: a shared command helper added an input (`--agent claude`) that the derived state depends on, and the case did not read the stored input of the producer before the wait. Uncertain: whether the helper or the case setup should own the choice.

In #250, observed: the run request of the daemon answers at admission, before `hc run` of its tab, so a block in `hc run` does not hold the answer. Reported by the child: the brief named the fixture concretely, and the child treated it as already derived. Inferred by the coordinator: the plan derived the wait from the spec's open-risk text, not from the answer point in the producer. Uncertain: whether the plan session read the answer point.

For #287, inferred: the probe treated a successful cached GET as a new production of the model. The second attempt kept that premise and changed only the wait. The exact timing of the first read is uncertain.

In #310, inferred: the harness derived the card states from the real producers, but missed one input of the board, the host commands on PATH, which gates the Run and Open agent controls. The harness author did not count host availability as an input of a derived state. Alternative: the brief named only `gh` and the adapter as fakes. Uncertain: whether an earlier task probe that asserted an Enter result on a Run action passed for the wrong reason; the Task 3 enter case used a Go action.

For #312, inferred, not proven: the restore state `read-ok` changed the input behind the cached board model without its refresh producer, and no case read the board state before its first measurement. Alternative: cases on one shared board share state by design, so each case that changes the state leaks into the next case. Uncertain: whether the 0-failed results of run 1 after the leak were true; run 2 ran them again in sequence and they passed.

For #325, observed: the page stores the view in `localStorage` (`engine/board/page/ui.ts`), and a fresh load does not reset it. Inferred: the script took a fresh load as a reset of the page state, and did not apply the carried rule for shared fixtures (read the state before each case). Uncertain: whether the script author read the rule as limited to server-side state.

For #631, inferred: a rerun with the same input proves the measurement, not the input, and neither the reviewer nor the session read the producer of the view. Uncertain: whether the reviewer read the rule as limited to runtime labs.

For #577, observed: the brief of the task did not hold this lesson. Inferred: the plan selected it only for the task with the end-to-end test. Uncertain: whether the default of the helper would have hidden the difference also with the lesson.

For #659, inferred: the session corrected only the fixtures that the compiler or a test refused, and did not search the fixtures with `noRun`. Observed: `noRun` is a field of the board and not of the card, so the type of a card cannot see it.

## Fix

The temporary checks were corrected against the existing source. Proposed prevention remains text because derived state producers vary by project and by state. No new enforcement is claimed.

Proposed in #141, not enforced: before a case waits for a derived state, read the input that its producer stored (there `input.selection` of the run record) and compare it with the input that the derivation needs.

Proposed in #250, not enforced: before a case or a plan needs a request in flight, read the answer point of that request in its producer and choose a block that comes before it. Observe "unanswered" directly at the moment of the event (the connection state, or a fixture log line written before the answer), not by a promise flag read between other samples. The choice of the block depends on the request path, so the rule stays text.

Proposed in #287, not enforced: after changing inputs behind a cached read model, use the supported refresh producer and its completion boundary before the assertion. Retain the old snapshot, the completion, and the new independently expected values. A reusable fixture helper remains proposed work that needs separate authorization.

Proposed in #310, not enforced: before the first probe, compare the probe board with the real board for each control that a case acts on or a capture shows, and give the probe process each host command that the page checks, as a fake that answers its read and starts nothing. A harness smoke step that fails when the board prints `is not on PATH` remains proposed structural work that needs separate authorization.

Proposed in #312, not enforced: when several cases share one fixture, each case reads the state that it needs from the target (for example the read source of `/api/board`) before its first measurement and stops on another state. A case that changes the shared state restores it through its producer and the refresh, and confirms the restore. Cases that change shared state run in sequence, not in a parallel batch. A fixture helper that every case calls first remains proposed work that needs separate authorization.

Proposed in #325, not enforced: a capture script reads and logs the stored view and the open regions of the page before each capture, and restores the needed state through the page's own control. A capture helper of the project remains proposed work that needs separate authorization.

Proposed in #631, not enforced: before a session accepts a finding that rests on a shaped view, it reads the producer of each shaped field and reruns the probe with a combination that the producer gives. Enforced since #645 for one part: the type `CoordinatorView` ties `actions` to `state`, so the `tsc` job of the verify gate refuses a typed view with another combination. Each other view and field has its own producer, so the rest of the rule stays text.

Proposed in #577, not enforced: a test that shapes a card names the producer of each shaped field and overrides each default of the helper that the producer does not give for that state. The type of #645 covers only `CoordinatorView`. Enforced since #659 for the action fields of a card: the type `Card` of `engine/board/types.ts` ties `run`, `resume`, `assist`, `go`, and `aside` to `state`, and `card()` of `tests/browser/scene.ts` takes its defaults from the state, so the `tsc runtime` job of the verify gate refuses a typed card with `state: 'blocked'` and `run: true`. The other fields of a card, and an input that the type cannot see, stay text.

Proposed in #659, not enforced: a check in `emptyScene` of `tests/browser/scene.ts` that refuses a card with a true `run`, `resume`, `assist`, or `aside` while `noRun` is set.

## Detection signature

The board prints `celetis: <host> is not on PATH`; Run and Open agent controls are disabled; a Search for an Idle card lists no Run rows. A fixture card sets `state` and leaves `run`, `resume`, `assist`, `go`, or `aside` at the default of the helper. A fixture sets `noRun`, and one of its cards has a true `run`, `resume`, `assist`, or `aside`. Two captures of different states show the same screen, or a capture of a toggle state shows the opposite state.

## Rule

Applies when a runtime fixture must produce a derived state for a check, including a cached read model after its inputs change, a request that must still be unanswered at a later event (a stop, a restart, a timeout), the enabled state of a control that a case uses or a capture shows, each case of several cases that share one fixture (a board, a server, a lab, or one page whose state browser storage keeps over a fresh load), a shaped card, view, or mock answer that a test writes, also through a shared helper with default values, for the author of the test and for the plan or the coordinator that selects the lessons of the task, and a shaped view, a mock, or a patched answer that a review finding rests on, for the reviewer that reports the finding and for the session that reruns it before it accepts it. Action: trace that state to its real input producer, and choose inputs that satisfy the existing derivation. For a cached model, trace and use the supported refresh producer and its completion boundary before asserting the new model; a successful cached read alone is no evidence of refresh. When a shared helper starts the producer, read the input that the producer stored (for example the selection of a run record) before the case waits, and stop the case when it differs from the input that the derivation needs. For a request in flight, find the point where its producer answers, put the block before that point, and observe the unanswered request directly when the event begins. For a control of a page, list each external command and service that the page reads to enable it (for the Celetis board, the host commands `claude` and `codex` on PATH), and give the probe process a fake of each that answers its read and starts nothing. When several cases share one fixture, read the state that each case needs from the target before its first measurement, and stop the case on another state; a fresh page load does not reset the state that the page keeps in browser storage (for the Celetis board, the view and the open epic groups), so read that state too and restore it through the page's own control; restore a state that a case changed through its producer and its refresh, confirm the restored state, and run state-changing cases in sequence, not in a parallel batch. For a shaped card, view, or mock answer of a test, name the producer file of each shaped field, and override each default of the helper that the producer does not give for that state and for each other input of the fixture that the producer reads (for the Celetis board, a `noRun` that is not null makes `run`, `resume`, `assist`, and `aside` false); when a change gives a shared helper a new default, search each fixture that sets such an input, because a compiler or a test that passes does not show the difference; a plan or a coordinator carries this lesson to each task that writes one. For a finding that rests on a shaped view, find the producer of each shaped field that the finding needs, and rerun the probe with a combination that the producer gives; a rerun of the same shaped input proves only the measurement. Check: for a cached model, retain the old snapshot, refresh completion, and new independently expected values, and do not accept a no-refresh control as fresh evidence. The case output shows the stored input next to the expected input before the wait, and shows a request in flight still unanswered when the event begins; a control with the block after the answer point fails that observation; before the first probe, the page shows no unavailable-host message, and each control that a case uses or a capture shows is enabled as on the real board; the evidence shows the state read before each case of a shared fixture (for captures of one page, the read view and open regions, equal to the state that the key of the capture names), and a control that leaves a changed state makes the next case refuse to start instead of measuring it; each shaped fixture of a test has only a combination that its producer gives; an accepted finding names the producer and the file line that gives its combination; and the fixture reaches the required state before the check accepts the scenario result.

## Related lessons

[[derive-plan-oracle-values-from-real-producers]]
[[probe-real-tool-semantics-behind-fakes]]
[[isolate-verification-barriers-per-attempt]]
