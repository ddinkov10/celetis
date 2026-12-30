# A channel brings a question of a run to the maintainer

## Date

2026-12-30

## Related

- [Issue #557](https://github.com/ddinkov10/celetis/issues/557): the request and the spec, which is the body of the issue. The spec holds the decisions of the maintainer of 2026-12-28.
- Three comments of issue #557 change the spec. They are [the end of the unattended mode](https://github.com/ddinkov10/celetis/issues/557#issuecomment-8166836899), [the opens of the chief](https://github.com/ddinkov10/celetis/issues/557#issuecomment-8167569526), and [the split of the work with #672](https://github.com/ddinkov10/celetis/issues/557#issuecomment-8168991020).
- [The results of the checks on the real Azure](https://github.com/ddinkov10/celetis/issues/557#issuecomment-8195007998), 2026-12-29.
- These records changed a clause:
  - [ADR-0007](0007-specify-is-a-step-of-the-runner.md) and [ADR-0011](0011-a-step-session-hands-a-stop-to-the-issue.md): the steps that get the header line.
  - [ADR-0063](0063-a-step-stops-only-for-an-act-outside-the-session.md): where the maintainer can answer a live question.
  - [ADR-0097](0097-a-coordinator-session-steers-the-runs-for-the-maintainer.md): a second place for the words of the maintainer, and the kept answer.
  - [ADR-0224](0224-a-chief-session-decides-for-the-maintainer.md): the open of the chief, the guard of an answer, and the delivery.
  - [ADR-0225](0225-work-without-the-maintainer-goes-through-the-chief.md): the opens of the chief for one item of a channel.
- [ADR-0204](0204-plane-is-a-third-tracker-behind-the-port.md): a key of another service that comes only from the environment.
- `plugins/celetis/skills/chief/CHANNEL.md`, `plugins/celetis/docs/workflow.md`, "The channel", and `engine/README.md`, "The channel", hold the rules that this record decides.

## Context

A question of a run waits in a tab of the maintainer's machine. When the maintainer is away, the run waits and the team sees nothing. The team works on a board of another tracker. The maintainer wants each question as a comment on the active work item of that board, and the answer back to the run from there.

## Constraints and evidence

- The first board is Azure Boards. The check on the real Azure on 2026-12-29: a mention of the own account sends a mail, so one account is enough. The mail shows the name, bold type, and the characters `<` and `&` correctly. A personal access token works on `connectionData`, and it gives the account ID that each comment author has. A wrong token gets HTTP 302 to a sign-in page, not 401.
- The text of a posted comment comes back with `<` as `&lt;` and `&` as `&amp;`.
- A post with no answer can still create the comment later.
- One person, not a team bot, holds the account. The maintainer writes replies with the same account that posts the questions.
- The turn number of a session goes up by one for each text that is typed or sent into it.

## Decision

The maintainer picked approach 1 of the spec: the daemon talks to the server.

1. **A channel is a port of the engine.** The port is in `engine/lib/channel/`, and one adapter per kind knows its server. The core knows a channel, not Azure. An entry of `channels` in `.celetis.yaml` is the consent of the project to send its questions to that board. Each person who can read the work item can read them. The maintainer names the work item of an issue with `issue <n> channel <url>`, and no agent does.
2. **The daemon holds the channel.** It posts each comment, reads replies each 30 seconds, closes a question, and keeps a record. The key comes only from `AZURE_DEVOPS_EXT_PAT` of the daemon, and the engine writes it into no config, record, log, printed line, or session environment file.
3. **A comment counts by its author.** It counts only when the account of the maintainer wrote it and edited it last. The account is the field `account` of the entry, else the account of the key. Each comment of the factory ends with the line `Sent automatically by <name> · <code>`, and such a comment never counts. The maintainer asked that the factory answer under their name too.
4. **A reply is only an answer.** A reply is the words of the maintainer only as the answer to the open question of its reference. It is never a new instruction, a steering text, or an order. A consent can come as such a reply. The chief takes it, and passes it as `authority: maintainer`. While a question of an issue is open, `chief answer --as chief` and `coordinator send --as coordinator` exit 3 for it. So does `coordinator deliver` of a saved answer of the chief. A saved answer for a channel question stays until a definite send, so an unknown outcome loses no word of the maintainer.
5. **One open question for each work item and each wait.** A question closes on a definite send, on another turn number, or on the end of the run. A failed read closes nothing. A comment counts one time, and the record keeps a closed question for 24 hours. A comment of another account gets one fixed reply, and a late reply of the maintainer gets one.
6. **A post is never sent twice without a look.** After an unknown outcome, the daemon waits 30 seconds, looks for the reference, posts one more time, and looks again. Ten minutes with no answer fail the post. A notice is for a dialog or a hold, and no reply reaches the run or releases the hold from it.
7. **A linked issue gets the header line.** A step of an issue with a link gets `- chief: yes`, also with no chief session. So its question is in text that the chief can post. A step of the lane `quick` never gets it.
8. **The daemon opens the chief for one item, at most 3 times.** An item is one of three. A run waits, or has a hold, with no question and no notice. A reply is not handled. A post failed and no session got the note. A chief opened so does that one thing. It approves no other work, starts nothing, and ends. The coordinator that the daemon opened with it ends with that chief, and a coordinator that lived before stays. The opens for one item do not count in the 3 opens of 24 hours of the duty. The spec of #672 left this choice to #557.

## Constitution

Read: `CONSTITUTION.md`, amended 2026-12-02.

- Serves: 2 Autonomous steps: a live question reaches the maintainer and its answer reaches the run with no visit of the tab.
- Hard limits and non-goals: none touched.

## Alternatives considered

- **2. An agent session reads and writes the board with the MCP server of Microsoft.** The rules would be only instructions of a skill, and each check would cost tokens. Rejected.
- **3. Azure Boards as a tracker.** The team would see each spec and plan there, and it would not serve another service such as Slack. Rejected.
- **A queue of Azure for the replies** (Service Bus or Storage). It needs one more resource and a subscription. The daemon polls.
- **A bot account of the factory.** It separates the two authors. The maintainer asked for their own account first. Deferred.
- **Ignoring each comment of the maintainer's account,** as OpenClaw does for its own user. The maintainer answers with that account, so the footer marks the factory comments.

## Consequences

- The maintainer answers on the board of the team, from any device. With no link, a question waits in the session as before.
- The daemon can open a chief for a routine question. The cost is one idle session.
- A late create can leave two comments with one reference. A reply that the maintainer wrote for one question after the next one appeared counts for the next one.
- Two runs on one work item: the second waits. A chief or coordinator that stops at a dialog or a usage limit makes no new call.
- The key is visible to each agent of the same login. The rule is a guard against a confused agent, not a security boundary. A daemon that starts from a shell with no key posts nothing (issue #539).
- Another service needs its own form of link and its own check after a lost connection.
- **Not checked:** Codex with a channel (ADR-0146), and the look of a comment on the work item page. No check ran a real channel session on OpenCode. The reading cases R1 to R7 of the chief and the coordinator passed on OpenCode 2.7.0.

## Confirmation

The unit tests `engine/lib/channel/{azure,channel,desk,questions}.test.ts`, `engine/lib/chief/{chief,decisions}.test.ts`, `engine/lib/coordinator/coordinator.test.ts`, `engine/lib/setup/channel.test.ts`, and `engine/lib/config/core.test.ts` check the parts. The integration tests `tests/integration/channel.test.ts` and `channel-questions.test.ts` check the whole path against a fake server.

## Reconsider when

A team wants more than one person to answer. A service gives a push that the engine can take with no new public endpoint. The maintainer wants a factory account of its own.
