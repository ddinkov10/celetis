# Work without the maintainer goes through the chief

## Date

2026-12-30

## Related

- [Issue #672](https://github.com/ddinkov10/celetis/issues/672): the spec (the body of the issue, `Spec: 2026-12-29`), with its logic demo, external facts, and risks. Its body and its comments hold the decisions of the maintainer that this record names. The plan decisions of the issue are not approved by the maintainer.
- [Issue #668](https://github.com/ddinkov10/celetis/issues/668) and [ADR-0224](0224-a-chief-session-decides-for-the-maintainer.md): the chief session, what it decides, and the six blocks that it cannot pass.
- [ADR-0227](0227-a-channel-brings-a-question-of-a-run-to-the-maintainer.md): the opens of the chief for one item of a channel.
- [ADR-0056](0056-epic-completion-requires-declared-acceptance.md): the acceptance of an epic.
- [ADR-0072](0072-one-master-daemon-runs-every-issue-run.md) and [ADR-0077](0077-the-master-daemon-hosts-the-board-and-restarts-as-a-successor.md): a start of the daemon keeps auto mode off, and an update restart carries it.
- [ADR-0096](0096-the-lanes-of-auto-mode-are-tracked-policy.md): the lanes of auto mode.
- `plugins/celetis/skills/chief/SKILL.md`, `plugins/celetis/docs/workflow.md`, "Work while you are away", and `engine/README.md`, "The chief session".

## Context

A project could run unattended, by a field of its configuration or by a runtime form for one time. In that mode each session decided alone. The chief session of #668 is newer, and it decides for the maintainer with the blocks in force. Two ways to work without the maintainer stayed side by side. The maintainer said:

> i think there shoulnd't be unattended work after chief lands, it should be alive and work goes thhrough him, untanededn was created before him

Without the unattended mode, the factory needs three things. The chief must still live at night. A failed run must not end the night. A finished epic must still get its acceptance.

## Constraints and evidence

- The major 4 is covered. Each removed part is new since the last release of the major, or it has an exception entry. Each entry has the recorded yes of the maintainer on #672.
- Claude Code docs, read 2026-12-29 for #672: an interactive session at a usage limit waits and continues after the reset. It does not continue after a reset more than 24 hours away, or with an API key.
- Prior art: an Erlang/OTP supervisor and systemd allow a fixed number of restarts in a time span and then stop. Kubernetes restarts with a growing delay and never stops.
- The step `verify` of #672 probed the check of the host in a lab. It used Claude Code 2.1.358 in the permission mode `auto`, with a standing instruction and no order of a person. The host permitted `celetis --agent claude chief --auto` in the shell in 1 of 2 runs, and `celetis sauron` in 1 of 1 run. So the host does not refuse each such run.
- The usage events of interactive sessions are not proved. The note at a usage limit depends on them.

## Decision

The maintainer picked approach A of the spec on 2026-12-29: the daemon holds the rules.

1. **No unattended mode.** The configuration field, the flag of `daemon auto on`, the form `chief unattended`, the header line, and the decision rule of that mode are gone. Schema 13 removes the field, and setup deletes it. The maintainer approved the delete by setup on #672. A session of a step asks, or it holds the issue by the six blocks, which now stand in `stop/blocks.md`. No project and no time lets a session decide alone.
2. **The duty of the chief is a record of the daemon.** It says `home`, `wanted`, or `stopped`. While it is `wanted`, the daemon opens a chief that ended, and the coordinator with it. An end by `chief end` is the maintainer sending it home, and it stays closed. One exception holds for an item of an issue with a link to a channel. While the duty is `home`, the daemon opens the chief for that item. It does so at most 3 times for each item (ADR-0227). An `/exit` or a closed tab is no such end, because a lost session and a wanted end look the same to the daemon. On whether the end of the chief also stops auto mode, the maintainer said: "no, i think they are separate things". So `chief end` leaves auto mode as it is.
3. **3 opens in 24 hours.** After them the duty is `stopped`, and only a person opens the chief again. A broken session must not spend tokens all night. The opens for an item of a channel do not count. A usage limit opens no second chief and counts nothing.
4. **One command starts the chief with auto mode.** `celetis chief --auto`, with the alias `sauron`. The maintainer asked for "cheif plus auto mode, and there should be an option to start this". The alias is an easter egg. In an agent session, both exit 3 before a request to the daemon. An agent session is a process with a non-empty value in the session variable of a host adapter. The specification says that a person runs the two commands. A session decided to add the check in the step `verify` of #672, and the maintainer did not approve the check.
5. **The chief turns auto mode on again after a first failed run**, with `chief resume`, only when the two were started together. The same cause and error class twice keeps auto mode off. So two runs with no cause count as the same when their error class is equal. Two runs with the cause `unknown` do so too. An internal error of the daemon keeps it off too. A person's `daemon auto off`, a `chief end`, and a start of the daemon that takes no work over (a computer restart, a crash, `daemon stop`), end the permission. The daemon checks these rules, not the text of a skill.
6. **The chief accepts a finished epic**, by `celetis run accept <n>`, which the coordinator sends on its order, with auto mode on or off. The maintainer said "chief do it". Auto mode starts no acceptance. The daemon refuses an epic that the maintainer set aside, and one whose earlier acceptance changed nothing. The second refusal ends when the state of the epic changes. In both cases, and with no chief, the epic waits for the Accept press or for `celetis accept-epic <n>`.
7. **The acceptance run** takes a slot and the issue lock, and saves no session record. It records an attempt that did not change the state of the epic, and `run accept` then refuses that state. A successor daemon adopts it. A Stop sets the epic aside, so only the maintainer starts its acceptance again. While the duty is `wanted`, its session runs in the mode `auto` with the line `- chief: yes`.

## Constitution

Read: `CONSTITUTION.md`, amended 2026-12-02.

- Serves: 1 Intent to release: work goes on while the maintainer is away, and one failed run no longer ends the night.
- Serves: 2 Autonomous steps: the chief answers a live question, and with no chief the question waits in the tab.
- Hard limits and non-goals: none touched.

## Alternatives considered

- **A. The daemon holds the rules (picked).**
- **B. The skill text holds the rules of the opens and of the resume.** Nothing stops a wrong restart. Rejected.
- **C. Keep the unattended time under a new name.** A part of the old mode stays. Rejected.
- **The unattended mode**, a configuration field and a runtime form for one time. Each session decided alone, so no role stood for the maintainer. Dropped for the reason in Context.
- **A growing delay between the opens, with no limit,** as Kubernetes does it. A broken session then costs tokens with no end. Rejected for the fixed number of systemd and Erlang/OTP.

## Consequences

- One rule for work without the maintainer: the chief stands in, or the work waits.
- A chief that is on all the time costs tokens.
- With no chief, a finished epic and each question wait for the maintainer. For an issue with a link, the daemon opens a chief that brings the question to the work item (ADR-0227).
- A ready issue or epic with no ended run gives the chief no signal. The chief looks when a message comes.
- The chief can turn auto mode on by a plain `daemon auto on`, which checks no caller. Only the text of the skill forbids it.
- A person who types `! celetis chief --auto` in a Claude Code session is refused too, and needs a terminal of their own.
- The check of `chief --auto` and `sauron` stops an agent only when its shell has the variable. It does not stop a program that removes the variable from its environment.
- The classifier of auto mode can refuse `chief resume`.
- A chief or coordinator that was open before `chief --auto` keeps its permission mode.
- The note at a usage limit needs a usage capture. Codex and OpenCode have no capture; the daemon reads their session data, and a session with no limit there gets no note.
- **Not checked:** Codex (ADR-0146). OpenCode ran no session with these forms.

## Confirmation

`engine/lib/chief/duty.test.ts` checks the states and the limit of opens. It also checks the refusals of the resume. `engine/lib/chief/chief.test.ts` checks the retry and the note at a usage limit. It also checks the end of the permission at a start. `engine/lib/host/hosts.test.ts` checks the session variable of each host. The test "An agent session starts no chief with auto mode" of `tests/integration/chief-duty.test.ts` checks both commands.

## Reconsider when

A chief that is on all night costs more than the work that it saves. The limit of 3 opens stops a chief that only had a short host fault. Or a host gives a guard on `daemon auto on` for an agent session.
