# A chief session decides for the maintainer

## Date

2026-12-30

## Related

- [Issue #668](https://github.com/ddinkov10/celetis/issues/668): the request and the spec (the body of the issue, `Spec: 2026-12-28`), with its logic demo, its external facts, and its risks. It is a child of the epic [#627](https://github.com/ddinkov10/celetis/issues/627).
- These records changed a clause:
  - [ADR-0007](0007-specify-is-a-step-of-the-runner.md): the `specify` session of a run with a live chief.
  - [ADR-0011](0011-a-step-session-hands-a-stop-to-the-issue.md): the `specify` sessions that get the step text.
  - [ADR-0060](0060-impeccable-gives-the-options-of-web-and-mobile-look-decisions.md): the chief can pick a look.
  - [ADR-0067](0067-component-research-binds-behavior-and-guides-looks.md): the pick of a look of a model.
  - [ADR-0063](0063-a-step-stops-only-for-an-act-outside-the-session.md): the source of an answer to a live question.
  - [ADR-0069](0069-step-agent-preference-is-tracked-policy.md): the interactive sessions that take the order of hosts.
  - [ADR-0097](0097-a-coordinator-session-steers-the-runs-for-the-maintainer.md): who gets the questions of the coordinator, and the authorities of a message.
  - [ADR-0101](0101-a-run-session-tab-never-takes-the-focus.md): the focus of the tabs of the two sessions.
  - [ADR-0104](0104-a-host-states-what-it-can-run.md): the commands that check the wiring.
  - [ADR-0125](0125-each-agent-form-is-an-mcp-tool-that-runs-the-cli.md) and [ADR-0130](0130-the-agents-on-claude-code-call-the-mcp-tools.md): the forms that get no MCP tool.
  - [ADR-0128](0128-the-coordinator-session-starts-assist-runs-for-held-issues.md): the chief never allows the removal of a hold.
  - [ADR-0159](0159-the-hand-built-prototype-picks-in-one-ask.md), [ADR-0164](0164-a-look-decision-can-create-or-replace-the-visual-world.md), and [ADR-0165](0165-a-logic-decision-of-specify-gets-its-logic-demo-with-no-request.md): the pick and the verdict of a run with a chief.
  - [ADR-0166](0166-an-interactive-opencode-session-starts-on-the-configured-model-and-a-usage-block-needs-that-model.md) and [ADR-0175](0175-a-session-starts-only-on-a-host-that-the-project-is-wired-for.md): the interactive sessions.
  - [ADR-0177](0177-the-celetis-source-runs-its-own-engine-and-skills.md): the commands that run the trunk copy.
  - [ADR-0194](0194-the-sessions-of-a-celetis-source-follow-the-trunk-copy.md): the sessions that have a start revision.
- [ADR-0227](0227-a-channel-brings-a-question-of-a-run-to-the-maintainer.md): a channel brings a question of a run to a work item.
- [ADR-0225](0225-work-without-the-maintainer-goes-through-the-chief.md): no unattended mode, the duty of the chief, the resume of auto mode, and the acceptance.
- `plugins/celetis/skills/chief/SKILL.md`, `plugins/celetis/references/procedures/stop/chief.md`, `plugins/celetis/references/procedures/stop/check.md`, "The source of an answer", and `engine/README.md`, "The chief session", hold the rules that this record decides.

## Context

The maintainer talked to the coordinator session, and that session brought each consent, each look pick, and each spec approval to the maintainer (ADR-0097). So the maintainer made routine decisions, and the runs waited. The epic #627 holds the words of the maintainer: "i ijust make decision that has to handle responsiblity for this factory".

## Constraints and evidence

- Claude Code docs, read 2026-12-28: auto mode treats an approval claim that another agent relays as untrusted input. Its classifier also blocks by default the launch of an agent loop that runs without human approval.
- The major 4 is covered, so the change only adds forms, one authority of the header, one header line, one skill, and two records.
- Prior art: in Gas Town, each tier resolves an escalation or forwards it to the next tier. In Paperclip, agents run the daily work, and a short list of approvals goes to the person. Codex Auto-review lets a separate reviewer agent decide the approval requests.

## Decision

The maintainer picked approach B on 2026-12-28. The maintainer wrote that the coordinator has the goal "to be like an operator in the factory itself". "The chief is a step above." The maintainer also picked a new authority for the decisions of the chief.

1. **A chief session above the coordinator.** `celetis chief` opens it in a tab `Chief`, and the coordinator first when none lives. The maintainer talks to it, or replies on the work item of a linked issue (ADR-0227). The coordinator stays the one session that sends text into a run and that changes the queue.
2. **What the chief decides.** It decides each question of a run for which none of the six blocks of `stop/blocks.md`, "What still blocks", holds. The blocks and the holds go to the maintainer. The allow for the removal of a hold goes there too. So does the approval of a command that a guard of the host refused. The chief also orders the starts, the resumes, the queue changes, and the acceptance of a finished epic (ADR-0225). An assist run and `daemon auto on|off` need a direct order of the maintainer. So does a steering text that changes what gets built. So does each start, resume, or retry of the lane `quick`, and each queue change that starts it. Only a person starts that lane (ADR-0221). `chief resume` needs no order, because the daemon holds its rules (ADR-0225).
3. **A third authority.** A message into a run has the authority `maintainer`, `chief`, or `coordinator`, from wide to narrow. A `chief` answer is an approval, a consent, a pick, or a product decision only when the run asked that question and no block holds. The run checks the blocks itself, so one wrong judgment of the chief alone does not pass a block. A `coordinator` text settles no block in any project.
4. **The guard of an answer.** Only the chief session can save a `chief` answer: the daemon checks its token, and `coordinator send` takes no authority `chief`. The daemon saves the answer before it tells the coordinator. While a question of the same issue is open in a channel, no `chief` answer is saved (ADR-0227). The daemon types each saved answer with its header one time, with one exception. After an unknown outcome, only an answer to a channel question stays saved, and the daemon can type that answer again. The daemon types an answer only into the run session for which the chief saved it, and only for the same coordinator process. The token is a guard against a confused agent. It is no security boundary (ADR-0097).
5. **The maintainer hears each decision.** The daemon saves an entry for each `chief` answer and order, and for each `coordinator send --as coordinator` while a chief lives. The chief lists the open entries at each message of the maintainer. An entry stays over a restart of the daemon and of each session, so a report that a session lost comes again.
6. **A question that the chief can read.** A step that starts while the chief is on duty gets the header line `- chief: yes` (ADR-0225). A step of an issue with a link to a channel gets it too (ADR-0227). It asks in the text of its message and ends the turn, and on Claude Code its session has no question tool. It takes the hand-built path for a look decision and makes no pick. A `quick` step and an `assist` session get no line and ask as before. An acceptance run of a chief gets the line (ADR-0225).

## Constitution

Read: `CONSTITUTION.md`, amended 2026-12-02.

- Serves: 1 Intent to release: a change with no block reaches the trunk with no wait for the maintainer.
- Serves: 2 Autonomous steps: a live question gets its answer from the chief, and only a block waits for a person.
- Hard limits and non-goals: none touched. The approval of an update is a block, so the chief never gives it.

## Alternatives considered

- **A. The coordinator session becomes the chief.** One session does both jobs. It was the first spec of #668. The maintainer rejected it on 2026-12-28.
- **C. Each run decides alone and passes only the blocks.** No second agent looks at a spec, and the acceptance of #627 wants the answer from the team layer. Rejected.
- **The chief starts the unattended time** on a direct order of the maintainer, by `chief unattended`. Dropped: ADR-0225 removed the unattended mode.

## Consequences

- The maintainer talks to one session, and a change with no block does not wait.
- Two sessions cost more tokens than one, and a question that is not routine costs one more turn.
- The chief can misjudge a block. A wrong decision can land, and its undo is a new change.
- The limits of a start are text. The record holds each start that the chief ordered until the chief marks it as told.
- The classifier of auto mode can refuse a command of the chief or doubt a relayed text. The chief then reports the refusal.
- `celetis chief` opens in the permission mode of the user. `chief --auto`, an open by the daemon, and `chief coordinator` use the mode `auto` (ADR-0225). In a mode that asks for each command, a send waits for the maintainer.
- A resume line that the engine prints carries no step text. So a Claude Code session that a person resumes by hand with it has no question tool and no header line.
- An engine from before this change refuses a session record that holds `chief: true`.
- **Not checked:** Codex (ADR-0146), where `specify` gets no step text and so no line. On Codex and OpenCode, the engine closes no question tool, so only the step text keeps a session from a dialog. The reading cases of the chief did not run on OpenCode, because the lab refuses that host. So no check shows that an OpenCode session follows that text.

## Confirmation

The unit tests `engine/lib/chief/chief.test.ts` and `engine/lib/chief/decisions.test.ts` check the guard of an answer and the record. `engine/lib/workflow/workflow.test.ts` checks which steps get the header line.

## Reconsider when

The maintainer rejects decisions of the chief often. A host gives a send into an open dialog.
