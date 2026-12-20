---
{
  "schema": 1,
  "name": "probe-each-exit-of-an-external-tool-that-agent-text-branches-on",
  "description": "Agent text branched on outcomes of a command with no probe of the exact form: #441 (motion-capture exits 1 with no frames), #461 (issue view --latest exits 2 on a heading with no '## '), #459 (next after an already sent refusal resumes the running child), and #493 (init with two engines writes other example test files)",
  "tags": [
    "process",
    "false-negative",
    "recurring"
  ],
  "date": "2026-12-03",
  "status": "active",
  "source": "The implement session of #493 on Claude Code, Task 5 and its review, 2026-12-20\n\nagent final review of #459 (lane feat/459-intent-a-session-builds-the)\n\nThe implement session of #461 on Claude Code, task audits of Tasks 2 and 3, 2026-12-07\n\nagent: final whole-branch review of #441 (inline implement session), reviewer probe confirmed by the session",
  "incidents": [
    {
      "id": "f9f597d7-f129-4341-80cb-c5357287fb10",
      "date": "2026-12-20",
      "action": "Task 5 wrote `npx e2e run tests/example.e2e.ts` as the proof of setup for each product, and permitted the option value `--engine web,mobile`. Task 1 had probed `init` only with `web` and only with `mobile`.",
      "expected": "The text names the files that `init` writes for each value that it permits.",
      "observed": "For `web,mobile`, `init` writes `tests/web.e2e.ts` and `tests/mobile.e2e.ts`, so the named file does not exist and the proof gives a false failure. The reading case on two hosts repeated the wrong path, and a review that read the package source found it.",
      "source": {
        "kind": "tool-output",
        "excerpt": "e2e 0.26.1, docs/reference/cli.mdx:181: \"With several engines, one file per engine instead, such as `tests/web.e2e.ts` and `tests/electron.e2e.ts`\"",
        "reference": "https://github.com/ddinkov10/celetis/issues/493 (commits f349d3d4 and ad8601c6)"
      },
      "inference": "Inferred, not proven: the probe task and the text task used different value sets, and no step compared them. Alternative: the author read the two single-value probes as a proof for the combination.",
      "diagnosis": [
        "not-retrieved"
      ],
      "revision": "f349d3d4156daf3b2cb9e8dc6a8105206d9daf0b",
      "brief": "The lesson rules of Task 5 in the plan of #493 do not list probe-each-exit-of-an-external-tool-that-agent-text-branches-on, whose rule asks for a probe \"with each chosen value in the form that the text writes\"."
    },
    {
      "id": "06cdd0da-ee89-4a30-8cb4-ab5ccfcd9e15",
      "date": "2026-12-08",
      "action": "Task 6 of #459 wrote in dispatch.md: \"When the reason says that the dispatch is voided, already sent, or unknown, run `next` again with the same arguments… It returns the current dispatch, or the same one when nothing changed.\"",
      "expected": "For an \"already sent\" refusal the earlier call already ran, so the session sends nothing more and waits for that child; only voided, unknown, and no-record refusals lead to `next`.",
      "observed": "A library probe of the lane engine at 3c40e6c: after a marked and started call and a denied duplicate, `next implementer` returned {\"status\":\"ready\",\"action\":\"resume\",\"child\":\"a1111111111111111\",\"sameId\":false}, a new resume that sends the running child a second brief; with the first call still in flight, `next` gives setup \"its call is sent with no execution\".",
      "source": {
        "kind": "tool-output",
        "excerpt": "next after \"already sent\": {\"status\":\"ready\",\"action\":\"resume\",\"child\":\"a1111111111111111\",\"sameId\":false}",
        "reference": "https://github.com/ddinkov10/celetis/issues/459 (final review of the build; fix commit c5406f2)"
      },
      "inference": "The text grouped three refusal reasons under one recovery act from the plan wording without a probe of the state that each reason leaves. Uncertain: the plan Task 6 Step 2 mandated the grouping, so the plan, not only the implementer, carried the premise.",
      "diagnosis": [
        "not-retrieved"
      ],
      "revision": "6e63dbe",
      "brief": "The Task 6 brief of #459 carried ten lesson rules; this lesson was not among them (plan Task 6 \"Lesson rules\").",
      "lesson": {
        "name": "probe-each-exit-of-an-external-tool-that-agent-text-branches-on",
        "revision": "1e19dbd",
        "digest": "2ae666c3be0acee4069ac5c2a1b231ecf67631b1f23f0565bc8674e7d52e90d2"
      }
    },
    {
      "id": "abdfa433-639a-427d-9f24-f2573db28c4f",
      "date": "2026-12-07",
      "action": "Task 3 of #461 wrote `celetis --agent <host> issue <n> view --latest 'Reading checks for #<n>'` into plugins/celetis/skills/verify/SKILL.md and branched on exit 3 (no report) and exit 6, with no probe of that form.",
      "expected": "The text names a heading form that the command accepts, and each exit that it branches on comes from a probe of that exact form.",
      "observed": "The fresh task reviewer probed the form: the heading with no '## ' exits 2 (usage); with '## Reading checks for #461' it exits 3.",
      "source": {
        "kind": "tool-output",
        "excerpt": "view --latest 'Reading checks for #461' -> exit 2 (usage; engine/issue.ts:352 takes only a heading that starts with '## '); view --latest '## Reading checks for #461' -> exit 3",
        "reference": "fix commit 8baa656 on the lane of #461"
      },
      "inference": "Inferred: the session took the heading form from its own report line and did not run the command; the lesson probe-each-exit-of-an-external-tool-that-agent-text-branches-on was not in the Task 3 brief, and its scope says 'external tool', so a session can read it as not covering a command of the project. Alternative: the rule was known and skipped.",
      "diagnosis": [
        "not-retrieved"
      ],
      "revision": "bc07282",
      "brief": ".superpowers/sdd/461/task-3-brief.md of the lane of #461 lists no probe lesson",
      "lesson": {
        "name": "probe-each-exit-of-an-external-tool-that-agent-text-branches-on",
        "revision": "067448737f00bf754a013ecd14c75ca86ec6d1f3",
        "digest": "286899ac1837d842d54ad7d49c1a70f90121ca132148305acb6a67bcc9c8c840"
      }
    },
    {
      "id": "890b45f4-2a08-4f71-9907-5fcc9970c377",
      "date": "2026-12-03",
      "action": "The plan and the build of #441 wrote \"a motion whose frames show a sign-in page\" as a no-capture case of the motion pass in plugins/celetis/references/procedures/design.md",
      "expected": "Each no-capture case of the text matches the observed outcome of motion-capture, so that a failed capture of one motion has an act",
      "observed": "motion-capture on a sign-in fixture exited 1 with no frames; the text had no case for a non-zero exit of one motion",
      "source": {
        "kind": "tool-output",
        "excerpt": "impeccable 4.13.1: motion-capture file:///<fixture>/signin.html --click #t --region #box --out-dir <dir> -> \"Motion capture: Capture region not found\", exit 1",
        "reference": "https://github.com/ddinkov10/celetis/issues/441"
      },
      "inference": "The premise came from a source read and a passing probe; no failure case was probed. Uncertain whether a carried lesson would have caught it.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "6c4cc61"
    }
  ],
  "recurrences": 3,
  "reviews": [
    {
      "id": "ae391586-74f8-4116-8b33-9d42ddab418d",
      "requestDigest": "f9f9e4fcfdd8fbd763d77b13919ca73f9d8db7a263b8013dbeb1a6f58c9af0ed",
      "date": "2026-12-03",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #441; claude child opus/high\n\nEdit (reviewer rules): the proposal has observed tool-output evidence (motion-capture of impeccable 4.13.1 on a sign-in fixture exited 1 with \"Motion capture: Capture region not found\" and wrote no frame, and the lane fix 4e1e941 adds the act for a non-zero exit). Its rule states applicability, action, and check, keeps the inference labeled, widens no permission, weakens no check or gate, adds no network or credential act, and contradicts no instruction, skill, or principle. No live or historical lesson states the same rule: observe-a-tui-start-behavior-with-the-tui-before-a-plan-builds-on-it covers a TUI start behavior, take-a-native-result-shape-from-a-recorded-real-call a native result shape, state-the-limits-of-a-check-from-a-probe-of-its-configuration the limits of a configured check, and state-the-act-of-each-new-code-of-a-moved-site a moved exit site; none holds its incident. Edit: the rule required a probe of every branch, which some outcomes (for example a server fault) cannot get from a safe probe input; the edited rule labels such a branch unverified with its missing probe, as the TUI start lesson does, so the rule can always be followed.",
      "related": [
        "probe-each-exit-of-an-external-tool-that-agent-text-branches-on"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text: which outcomes of an external tool a branch needs is a judgment of the plan."
      }
    },
    {
      "id": "6223b00a-b14c-48a6-b9af-423ba7a962eb",
      "requestDigest": "246aefcb7bed2a23ed30d94221c5238a45bc1a9b3d6e440f27e4c05c3aa29555",
      "date": "2026-12-07",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #457; claude child opus/high\n\nMerge (reviewer rules: merge a proposal into an active lesson that states the same rule, and keep every incident). The proposal states the rule of the active lesson probe-each-exit-of-an-external-tool-that-agent-text-branches-on (probe each outcome that agent text branches on before the text is written), and its incident names that lesson as not retrieved; its own Fix proposes to widen that lesson. The incident is observed tool output, and the lane agrees: engine/issue.ts:352 accepts a --latest heading only when it starts with '## ', and plugins/celetis/skills/verify/SKILL.md:80 now reads '## Reading checks for #<n>'. No live or historical lesson holds the incident. The survivor keeps the active name, so carried references stay valid, keeps every incident, source, and review, and widens the scope to a command of the project and to the exact form of a chosen value; the inferred cause stays labeled. The tags agent-text and cli of the proposal are not in the tag vocabulary and are not kept. name-the-accepted-spelling-of-each-value-that-agent-text-passes-to-a-command stays a separate rule (name the accepted values in the text) and is linked. The rule adds a check, weakens none, widens no permission, and adds no network or credential act.",
      "related": [
        "probe-each-command-form-that-agent-text-passes-a-chosen-value",
        "probe-each-exit-of-an-external-tool-that-agent-text-branches-on"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "A check of the verify gate that refuses an `issue <n> view --latest` argument in agent text that does not start with '## '. This structural work needs separate authorization; this review changes lesson data only.",
        "owner": "the maintainer"
      }
    },
    {
      "id": "31693d8b-6b77-4737-bfb2-d31ceff776f1",
      "requestDigest": "12646602363bebbc732b324b291c1e917b97762d7197524bd6d39f471dbbc6f8",
      "date": "2026-12-08",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #463; claude child opus/high\n\nMerge (reviewer rules: merge a proposal into an active lesson that states the same rule, and keep every incident). The proposal applies when agent text names the next act for a refusal reason of a command; the active lesson probe-each-exit-of-an-external-tool-that-agent-text-branches-on applies when agent text names an act for an outcome of a command, and requires a probe of each outcome before the text is written. The incident names that lesson as not retrieved. The incident is observed tool output (next after an already sent refusal returned a new resume to the running child), and the lane holds the fix c5406f2. No live or historical lesson holds the incident. The survivor keeps the active name, every incident, source, and review, adds the refusal reason to the scope, and makes explicit that a named next act gets a probe in the state of its outcome; the inferred cause stays labeled with the plan alternative. The tag false-positive of the proposal is not kept, because the survivor already has false-negative; recurring is added for three incidents. run-a-command-of-a-spec-in-the-state-that-it-targets is linked as related. The rule adds a check, weakens none, widens no permission, and adds no network or credential act.",
      "related": [
        "probe-the-state-after-each-refusal-that-agent-text-routes-to-an-act",
        "probe-each-exit-of-an-external-tool-that-agent-text-branches-on"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text: which act each outcome of a command needs is a judgment of the plan."
      }
    },
    {
      "id": "467ed0e2-f820-48fa-acae-48c9f89d0ef8",
      "requestDigest": "7d627bc3365bb0c388f50da51e112b65cdd304e755f0e2a5d3bcb999fadb3d5f",
      "date": "2026-12-21",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #493; claude child opus/high\n\nMerge (reviewer rules: merge a proposal into an active lesson that states the same rule, and keep every incident). The rule of the active lesson probe-each-exit-of-an-external-tool-that-agent-text-branches-on already asks for a probe of the exact command form \"with each chosen value in the form that the text writes\" for each outcome, a written file too, that agent text names; the value web,mobile of the proposal is such a chosen value, and its incident brief names that lesson as not retrieved in Task 5. The incident is observed evidence (the e2e 0.26.1 document line cli.mdx:181), and the lane agrees: plugins/celetis/skills/setup/E2E.md:79 and plugins/celetis/docs/setup.md:738 now name tests/web.e2e.ts and tests/mobile.e2e.ts for web,mobile (fix commit ad8601c6). No live or historical lesson holds the incident. The survivor keeps the active name, every incident, source, and review, and makes explicit that each permitted value and combination of a list option gets a probe, or a labeled read of the documents and source of the pinned version; the inferred cause stays labeled with its alternative. The tag test of the proposal is not kept, because the lesson is about agent text and the survivor already has false-negative. The rule adds a check, weakens none, widens no permission, and adds no network or credential act.",
      "related": [
        "read-the-tool-output-for-each-value-combination-that-agent-text-permits",
        "probe-each-exit-of-an-external-tool-that-agent-text-branches-on"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text: which values and combinations of an option the text permits, and which outcomes a branch needs, is a judgment of the plan."
      }
    }
  ]
}
---
# Probe each exit of a command, also a command of the project, before agent text branches on it

## What happened

The spec and plan of #441 (2026-12-03) wrote the motion pass of `design.md` with the premise that `motion-capture` of `impeccable` 4.13.1 writes frames of a sign-in page when the page asks for a sign-in. The plan probed only one passing run (exit 0, nine frames). The build copied the premise into "A motion with no capture": "a motion whose frames show a sign-in page". The final whole-branch review probed the verb on a sign-in fixture: it exited 1 with `Motion capture: Capture region not found` and wrote no frame. A wrong selector and a page that does not rest give the same kind of exit 1. So the text gave no act for one motion whose capture failed.

In #461 (2026-12-07), Task 3 wrote `issue <n> view --latest 'Reading checks for #<n>'` into the `verify` skill and branched on exit 3 and exit 6, with no run of that form. The task reviewer ran it: it exits 2 (usage), because `view --latest` takes only a heading that starts with `## ` (`engine/issue.ts:352`). Commit 8baa656 changed the heading to `## Reading checks for #<n>` in the report and in both reads.

In #459 (2026-12-08), Task 6 wrote in `dispatch.md` that a refusal whose reason says that the dispatch is voided, already sent, or unknown leads to `next` again with the same arguments, which returns the current dispatch. The final review probed the lane engine at 3c40e6c: after a marked and started call and a denied duplicate, `next implementer` returned `{"status":"ready","action":"resume","child":"a1111111111111111","sameId":false}`, a new resume that sends the running child a second brief. Fix commit c5406f2 made an already sent refusal send nothing and run no `next`.

In #493 (2026-12-20), Task 1 probed `init` of the test runner `e2e` with one engine at a time (`web`, then `mobile`). Task 5 wrote setup text that also permits `--engine web,mobile`, and named `tests/example.e2e.ts` as the example test of each case. With two engines, `init` writes one file for each engine, `tests/web.e2e.ts` and `tests/mobile.e2e.ts` (e2e 0.26.1, `docs/reference/cli.mdx:181`), so the named file does not exist and the proof gives a false failure. The reading case on two hosts repeated the wrong path; a review that read the package source found it. Fix commit ad8601c6 names the example test of each target.

## Root cause

Inferred: the plan took the failure behavior of the tool from a reading of its source and from the passing probe, not from a probe of each failure case that the text branches on. Two fresh-reader audits read the text against the spec and the skill files, not against a run, so they did not catch it. Alternative: the reviewer focus named the case, but as a premise to keep, not as a claim to probe.

In #461, inferred: the session took the heading form from its own report line and did not run the command. This lesson did not reach the Task 3 brief, and its scope named an external tool, so a session could read it as not covering a command of the project. Alternative: the rule was known and skipped.

In #459, inferred: the text took one act for three refusal reasons from the plan wording, and no probe ran that act in the state that each reason leaves. This lesson did not reach the Task 6 brief. Uncertain: Step 2 of Task 6 of the plan required the grouping, so the plan carried the premise too.

In #493, inferred, not proven: the probe task and the text task used different value sets, and no step compared them. This lesson was not in the lesson rules of Task 5. Alternative: the author took the two single-value probes as a proof for the combination.

## Fix

Proposed: when a plan writes agent text that branches on the outcome of an external tool, the plan probes each branch input (each failure case too) and quotes the exit code and the output line in its external facts. The rule stays text, because which outcomes a branch needs is a judgment of the plan.

After #461, the rule covers each command that agent text runs, also a command of the project, and the exact form of each value that the text chooses (a heading, a name, a mode). Proposed structural follow-up, which needs separate authorization: a check of the verify gate that refuses an `issue <n> view --latest` argument in agent text that does not start with `## `. Not proven.

After #459, the rule also covers the act that the text names after an outcome, for example a rerun after a refusal reason: run that act in the state that the outcome leaves. This stays text, because the mapping of outcomes to acts is a judgment.

After #493, the rule also covers each combination of values that the text permits for an option that takes more than one value: a probe of each single value does not prove the combination. Proposed, not enforced: a plan whose text passes a list option gives its probe task one probe with two values. This stays text, because the set of permitted values is a judgment of the text.

## Detection signature

A command form in a skill or a module, with a branch on its exits, and no recorded probe of that form; a run of that form exits 2 (usage), or gives an outcome that no branch names.

## Rule

Applies when agent text names an act for an outcome of a command (an exit code, an output line, a refusal reason, a written file), also a failure case. The command can be an external tool or a command of the project, and the text can choose a value of its arguments (a heading, a name, a mode), or permit more than one value or a list of values for one option. Action: before the text is written or committed, run the exact command form that the text names, with each chosen value in the form that the text writes, on a probe input for each outcome that the text branches on, and write the branch from the observed exit code and line, quoted. When the text names a next act for an outcome (for example a rerun after a refusal reason), reproduce the state that each outcome leaves, run that act in it, and write the act from the observed result; give two outcomes one act only when their probes agree. When an option takes more than one value or a list, list each value and each combination that the text permits, and compare the list with the recorded probes: a probe of each single value does not prove a combination. When a probe of an entry is not permitted, read the documents and the source of the pinned version, and label the result unexecuted with its source line. When no safe probe input can produce an outcome, label that branch unverified in the external facts of the plan and name the missing probe. Check: each branch of the text names an outcome that a recorded probe of that exact form produced, and each named next act has a recorded probe in the state of its outcome, and each permitted value and combination of a list option names its probe or its source line, or the branch is labeled unverified with its missing probe, and no branch rests on an unlabeled premise.

## Related lessons

[[state-the-limits-of-a-check-from-a-probe-of-its-configuration]]
[[read-the-base-source-before-a-brief-states-the-old-behavior]]
[[name-the-accepted-spelling-of-each-value-that-agent-text-passes-to-a-command]]
[[run-a-command-of-a-spec-in-the-state-that-it-targets]]
