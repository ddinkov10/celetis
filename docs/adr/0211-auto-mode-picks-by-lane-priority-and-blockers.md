# Auto mode picks by the hotfix lane, the priority, and the blockers

## Date

2026-12-28

## Related

- [Issue #538](https://github.com/ddinkov10/celetis/issues/538): the spec (the body of the issue) holds the intent, the prior art, and the accepted logic demo.
- [ADR-0096](0096-the-lanes-of-auto-mode-are-tracked-policy.md): the lanes of auto mode. Its clause 2 names the conditions of the pick. This record gives the order and the blocker test.
- [ADR-0145](0145-a-held-issue-waits-only-on-a-tracker-relation-or-a-label.md): the blocker relation and its effect on the card of a held issue. Its decision 1 leaves the blocker test of auto mode to this record.
- [ADR-0182](0182-a-maximum-of-agents-admits-the-starts-of-the-daemon-by-one-line.md): the slots and the line of starts. This record changes neither.
- [ADR-0126](0126-a-local-tracker-in-the-git-bug-format.md): the local tracker and its git-bug data.
- [ADR-0204](0204-plane-is-a-third-tracker-behind-the-port.md): the Plane tracker and its hidden blockers.
- `engine/lib/run/pick.ts`: `pickOrder`, `pickIssue`, and `skipText`. `autoLoop` of `engine/lib/run/engine.ts` calls them.
- `plugins/celetis/docs/issue-tracker.md`, "The priority": the levels and the act `priority`.
- [ADR-0213](0213-a-project-can-run-unattended.md): a waiting epic of an unattended project takes the order and the blocker test.

## Context

Auto mode took the lowest open issue that met its tests. An urgent issue waited behind each older issue, and a hotfix waited too. Auto mode also started work on an issue whose blocker was open. The maintainer could correct the order only with a start by hand or with the queue.

## Constraints and evidence

- GitHub, Plane, and the git-bug format can each hold one priority for an issue. A label for the priority would be a second source in two of them.
- The issue list of GitHub gives two counts for each issue: the blockers, and the open blockers. Plane and the local tracker give no count.
- A GitHub token can lack access to the repository of a blocker. An observation on 2026-12-19 showed the result. The blocker read answers 200 with an empty list, and the counts still hold the blocker. The counts are 1 and 1 while it is open, and 1 and 0 after its close.
- A blocker read is a request, so the state can change while it runs. `autoLoop` permits no `await` between its last check and the launch. Else a signal can miss the run.
- Symphony sorts the candidates by priority and then by age, and it starts no issue with an open blocker. Beads offers only work with no open blocker, by priority.

## Decision

1. **The order.** Auto mode sorts the open issues by three keys, in this order:
   1. The lane. Each issue whose next step runs in the lane `hotfix` goes before each other issue, at any priority.
   2. The priority: `urgent`, `high`, `medium`, `low`. No priority has the rank of `medium`. This key also orders the hotfixes among themselves.
   3. `compareIssues`: the lower number first, and with the local tracker the older issue first.
2. **The tests.** The tests of ADR-0096 stay and come first. In a project with `unattended: true`, an epic that waits for its acceptance passes them by its stop `epic-waits` (ADR-0213). With an empty `autoLanes`, it does not pass (ADR-0096). It takes the order and the blocker test like each other issue. Auto mode reads the blockers only for an issue that passes them, and it reads none after the pick. A blocker count of 0 needs no read.
3. **The blocker test.** Auto mode skips an issue with an open blocker. It also skips an issue whose blockers it cannot read, until the next pass. A list with no open blocker is unreadable when it is shorter than the count of blockers. An open count of 0 is the exception, because each hidden blocker is then closed.
4. **The log.** Each skip is in the log line of the pass with its cause: `open blocker` or `blockers not readable`.
5. **The home of the priority.** The priority lives in the tracker, and the engine keeps no copy. GitHub has the issue field `Priority`, Plane has the `priority` of the work item, and the local tracker has the metadata key `celetis-priority`.
6. **Only auto mode.** A start with a number, a Run press, a queue run, and a resume have no blocker test and keep their order. The acceptance run that auto mode starts has the blocker test (ADR-0213). The order of `next-step --open` stays.

## Constitution

Read: `CONSTITUTION.md`, amended 2026-12-02.

- Serves: 1 Intent to release. The most important work that can land goes first.
- Serves: 2 Autonomous steps. Auto mode waits for a blocker with no hold, and it starts the issue after the blocker closes.
- Serves: 4 Product neutrality. Each project sets its priorities in its own tracker.
- Hard limits and non-goals: none touched.

## Alternatives considered

- **The lowest number first (ADR-0096 before this record).** It needs no data. Rejected: the age of an issue does not show its importance, and it starts blocked work.
- **No priority goes last, as in Symphony.** Rejected: each issue from before the priority would wait behind each `low` issue.
- **A weighted score with the age, as in Slurm.** It prevents a long wait of a `low` issue. Rejected: a person cannot predict the next issue from its fields.
- **A blocker inherits the priority of the issue that it blocks.** Rejected: it needs the blockers of each open issue in each pass. A person can raise the priority of the blocker.
- **A configuration field for the order.** Rejected: no project asked for another order, and the field would be a released format.
- **The open count alone decides.** It saves the read. Rejected: only GitHub gives it, and the count comes from a list that can be older than a new blocker.

## Consequences

- An urgent issue and a hotfix start at the next free slot. A run in progress continues, because the order has no preemption.
- An `autoLanes` with no `hotfix` still gives no hotfix to auto mode. The order applies only to the issues that pass the tests.
- A `low` issue can wait without limit while more important issues arrive.
- Issues that block each other never start in auto mode. The log names them.
- A blocker that a person adds after the read does not stop the start. The maintainer accepted this gap in the logic demo.
- The GitHub counts show a hidden blocker. Plane and the local tracker give no count, so a blocker that a Plane read leaves out does not stop a start.
- The act `priority` needs GraphQL on GitHub, because REST has no list of the fields of a repository.
- `celetis-priority` is a kept format: local issues hold it, so a later engine must read it.

## Reconsider when

- `low` issues wait too long in a project, so that the age must count.
- Plane gives a count of the blockers, or GitHub shows a hidden blocker in the list.
- A project needs its own order.
- A start with a number or the queue needs the blocker test.
