# A message router tells a session which landed changes touch its work

## Date

2026-12-29 (the date of the last change of the decision)

## Related

- [Issue #563](https://github.com/ddinkov10/celetis/issues/563): the spec (the body of the issue, `Spec: 2026-12-28`) and the plan.
- [Issue #679](https://github.com/ddinkov10/celetis/issues/679): the spec of the rule for a call inside `execute` (the issue body) and [the live checks](https://github.com/ddinkov10/celetis/issues/679#issuecomment-8185078824).
- [ADR-0097](0097-a-coordinator-session-steers-the-runs-for-the-maintainer.md): the coordinator sends text into a session. ADR-0097 stays as it is. The router adds no use of that send path.
- [ADR-0110](0110-the-coordinator-chat-reads-the-session-record-of-the-host.md): the board reads no private file of an agent, except the record of the coordinator session (its decision 3). That limit holds for the board. It does not hold for the engine, which reads the session record of each lane session on this computer for the router.
- [ADR-0146](0146-codex-support-stays-as-it-is-until-the-maintainer-resumes-it.md): Codex gets no router part.

## Context

A session in a lane works for a long time on what it read at its start. Another session can land a change in the meantime. Nothing told the first session, so it could decide on an old picture. The maintainer runs two or more sessions at once and asked for a way to learn of such changes while the work goes on.

## Constraints and evidence

- The daemon already runs a watch loop for the coordinator notes. Its interval is 2 s.
- The coordinator notes reach only the coordinator session. A lane session gets no note from the daemon today.
- A start of the engine takes 0.44 to 0.82 s on the maintainer's Mac, as measured in the spec. A check after each action must not start the engine when no mail waits.
- Claude Code runs a hook after each batch of tool calls (`PostToolBatch`) and when a prompt is submitted (`UserPromptSubmit`). Both accept `additionalContext`, at most 10,000 characters.
- OpenCode lets a plugin replace the result of a tool call (`execute.after`). On 2.7.0, each hook event has `codemode`, which is `true` for a call that a script makes inside `execute` (https://github.com/anomalyco/opencode/blob/v2.7.0/packages/plugin/src/promise/tool.ts, https://github.com/anomalyco/opencode/blob/v2.7.0/packages/core/src/tool.ts).
- A design probe of #679 on OpenCode 2.7.0 lost a note that went into the result of a call inside `execute`. The script returned only the `output` field.
- Live sessions of OpenCode 2.7.0 on Windows 11 checked both kinds of call ([report](https://github.com/ddinkov10/celetis/issues/679#issuecomment-8185078824)). A direct call ended with the note, and the model used its new line. With a call inside `execute`, the inner row had no `result`, the mail stayed, and the `execute` result held the note one time.
- The spec replayed 82 past sessions of this repository, with 281 pairs of a session and a foreign landing.
  - Telling each landing gave 281 notes in 82 sessions. The median was 1 note for each session, 90% of the sessions had at most 4 notes, and the most was 56.
  - The rule with the full level only gave 63 notes in 40 sessions. The median was 0, 90% had at most 2 notes, and the most was 9.
  - The two-level rule, which is picked, gave 130 notes in 62 sessions. The median was 1, 90% had at most 3 notes, and the most was 17.
  - The replay covers main sessions only. It leaves out closed issues, and it counts notes, not their use.

## Decision

The daemon runs a message router. It compares the landed changes with what each lane session read and used, and it writes a mailbox for each session.

1. **The session folder.** For each lane session, the router keeps a folder `celetis-message-router/<session id>/` in the private Git folder of the lane worktree. The folder holds these files:
   - `session.json`: the schema, the host, the session ID, the lane, the record path, and the start mark.
   - `mail.json`: the entries that wait. It exists only while something waits.
   - `told.json`: the commits that the session was told about, and the commits that were closed.
   - `mail.refused.json`: a mail that the engine cannot read.
   - `write.lock`: the lock of the mail and of `told.json`.
   - `record.jsonl`: on OpenCode, the rows that the plugin writes.

   The folder is the claim of a registration. A folder with no `session.json` means that its one registration failed. The folder goes away with the worktree.
2. **The start mark.** The start mark is the merge base of two commits. The first is the lane `HEAD` at the registration. The second is the tip of `origin/<lane base>` at the first row of the session record on Claude Code, and at `startedAt` on OpenCode. When the reflog has no such entry, the tip at the registration counts. A transcript that Claude Code moved to another project folder is found by its session ID.
3. **The loop.** The router loop runs in the daemon every 2 s. It reads each registered session and compares each landed commit of `<start mark>..origin/<lane base>` that is not a merge commit. A landing is one squash commit, so each landing counts alone, also on an epic branch. The router also leaves out the landing of the issue of the lane itself. It writes nothing for that landing, because the landing can remove the session folder at the same time. The router compares states, not events, so a restart of the daemon loses no change.
4. **The two levels.**
   - A full entry: the change replaces or removes a line that the session read, and the session record names the path of that file. The entry shows the file, the line, the old text, and the new text.
   - A one-line entry: the change touches a file that the session used, or it lands an issue that the session viewed in a tool call.
   - At both levels, the files `AGENTS.md` and `CLAUDE.md` in the root count as read and used from the start of each session.
   - A line counts only with 30 or more characters after the spaces are made single. A file with the Git attribute `linguist-generated` never counts.
   - A change is told one time, at the level of that moment.
5. **The check.** A small check registers the session and delivers the mail. On Claude Code it is a command hook of the plugin on `PostToolBatch` and `UserPromptSubmit`. It runs after each batch of tool calls and each prompt. On OpenCode it is the tool hook of the project plugin, which runs after each tool call. A call that a script makes inside `execute` takes no mail and gets no note, and its row has no result. The model does not read that result. The note comes on the `execute` call. On Claude Code, after the first registration, a check with no mail runs one Git command and tests for one file. It starts no engine. The first check of a session starts the engine once, also with no mail. On OpenCode, the plugin runs no Git command. The engine runs Git at the registration and when mail waits. A failure of the check blocks no action and prints nothing into the session.
6. **The note.** The note starts with two lines. They say that the changes are information, and that the note is no instruction, no answer, and no approval. A note has at most 8,000 characters. The router writes the text from the trunk. It writes no text of a session record into a note, a log, or the mailbox.
7. **The waiting.** The router has no gate for a question of the person. A note comes only with a hook event, so the host sets when it arrives. On Claude Code the note comes with the answer, on `UserPromptSubmit`. On OpenCode it comes after the first action that follows the answer, because OpenCode has no hook for a prompt in this design. A subagent never takes the mail.
8. **The kind of mail.** There is one kind of mail, `landed`. A second kind of message reuses the mailbox and the check.

The change adds no setting, no public command, and no screen. The daemon log holds one line for each mailed change and one line for an error of a session. It also holds one line for a change that cannot be read. It also holds one line for a session record with many rows and no tool call.

The contract version 40 (`engine/lib/contract/versions.json`) adds the check. The plugin text does not need that version, so this change did not raise `plugins/celetis/contract.json`. An engine that does not know the check makes the check fail, and that failure is quiet and stops no action.

## Alternatives considered

1. **Each session checks itself.** After each action, a small check compares the trunk with the last check, and the session does the comparison. It needs no daemon. It has no mailbox, so a second kind of message needs a new part. It was not picked for that reason.
2. **The daemon types the note into the session** with the existing send path (ADR-0097). It reuses the most code. It was not picked. It reaches only the sessions that the daemon started. The note can join a text that the maintainer did not send yet. The note also looks like a prompt.

The router with a mailbox for each session was picked. It has the most parts, and it is quiet while the daemon is off.

For a call inside `execute` on OpenCode, the spec of #679 rejected two other ways:

1. **Put the note into the `output` of the inner call.** It changes data that a script reads, so it can break the script. The script can also drop the note.
2. **Send the note as a session message through the plugin API.** A note that looks like a prompt is rejected above.

## Consequences

- A lane session learns of a landed change at the end of its current action, with the file, the line, and the change.
- The check adds a small cost to each action. On Claude Code, a check with no mail after the first registration costs one Git command and one file test.
- The router adds a folder for each lane session in the private Git folder. The folder goes away with the worktree.
- A session can still see a changed file before the note comes. A note that comes too late is a known limit.
- A Windows drive letter in another case can give no note for a file. That case is not checked. On Windows, only the OpenCode notes of #679 were checked live.
- Claude Code and OpenCode are the only hosts with the check. Codex is not checked (ADR-0146).
- The OpenCode part was checked live on Windows 11 only. macOS is not checked.

## Confirmation

- The integration tests `tests/integration/message-router-change.test.ts`, `tests/integration/message-router-check.test.ts`, `tests/integration/message-router-loop.test.ts`, `tests/integration/message-router-opencode.test.ts`, and `tests/integration/message-router-scenarios.test.ts`.
- The unit tests of `engine/lib/message-router/`.
- The verify gate `scripts/verify.ts`.

## Reconsider when

- A second kind of message is needed, and the mailbox does not carry it.
- Claude Code changes the format of its transcript, or its hook input, or the context limit of a hook.
- OpenCode changes the result of `execute.after`, or the `codemode` field of its event.
