# A maximum of agents in `.celetis.yaml` admits the starts of the daemon by one line

## Date

2026-12-20

## Related

- [Issue #156](https://github.com/ddinkov10/celetis/issues/156): the spec, with the maintainer's answers on the
  scope, the default, the range, and the board.
- [ADR-0002](0002-loop-script-and-mod-run-the-agent-flow.md): the consequence that removed `max_concurrent`, and
  made one automatic runner work on one issue at a time, is replaced by this decision.
- [ADR-0007](0007-specify-is-a-step-of-the-runner.md),
  [ADR-0077](0077-the-master-daemon-hosts-the-board-and-restarts-as-a-successor.md), and
  [ADR-0096](0096-the-lanes-of-auto-mode-are-tracked-policy.md): their "one issue at a time" of auto mode, and of
  the queue, goes.
- [ADR-0070](0070-automatic-runtime-state-migration.md), [ADR-0072](0072-one-master-daemon-runs-every-issue-run.md),
  [ADR-0073](0073-the-runner-commands-are-clients-of-the-master-daemon.md),
  [ADR-0076](0076-the-board-presses-are-requests-of-the-master-daemon.md), and
  [ADR-0103](0103-a-run-of-the-daemon-is-an-explicit-state-machine.md): each has a clause that this decision
  changes. The clause is edited in place.
- [ADR-0213](0213-a-project-can-run-unattended.md): an acceptance session of auto mode holds a slot.

## Context

The engine started one issue at a time. Auto mode took one issue. The queue ran one issue at a time inside one run.
That run held the lock `queue` for its whole length (ADR-0072). ADR-0002 made one automatic runner work on one issue at a time.

The maintainer now wants more issues to move at the same time, within a load that the maintainer sets. Each working
agent session costs memory, CPU, and tokens. A machine with no limit can start more sessions than it can carry.

A limit needs three things that the serial design did not have:

- One value that the maintainer controls.
- One place that counts the sessions that work, and one order for the starts that wait.
- A queue whose issues are separate runs. One run that drives the whole queue cannot hold one slot for each of
  several issues.

## Constraints and evidence

- A session that waits for the maintainer (a question, a manual gate) must not hold a slot. One idle session could
  stop the whole line. The maintainer answered "It does not count".
- The maintainer picked the scope and the place of the value from three approaches (see the alternatives). The
  pick is "C. .celetis.yaml field", with the default "3 (Recommended)", the range 1 to 16, and one count for each
  repository. The board shows the value and does not change it.
- One master daemon serves one repository. Its runs are the only step sessions that it can count.
- `.celetis.yaml` is read with a validation that refuses each invalid field before any start.
- The record of the queue (schema 4) holds one current issue, so it cannot describe several started issues.
  ADR-0070 says that an accepted format changes by a bumped schema. Each supported predecessor gets a conversion.

## Decision

1. **The maximum is a field of `.celetis.yaml`.** `maxAgents` is an integer from 1 to 16. With no field it is 3.
   The daemon reads it from the main checkout at each admission, so a new value applies with no restart. The
   config schema is 4, which adds the optional field. An invalid file refuses the config before any start.
2. **One line admits each start.** The keeper `engine/lib/daemon/slots.ts` keeps the count and the line. A start
   takes a slot only while fewer step sessions work than `maxAgents`. A session holds a slot from its admission
   through its open. It holds the slot while its status is `working`. It holds it during its step-end check, and
   while its run is `stopping`. A run that a successor daemon takes over with a session holds its slot until the
   daemon reads that session. The successor takes over such a run before each run of the line.
   A slot ask of an auto run that comes during the takeover gets its answer at the end of the takeover.
   The line admits no start until the takeover ends.
   `classify` of `engine/lib/slot/slot.ts` returns `works` or `waits-for-you`. A session that is not `working` for
   15 seconds waits for you and holds no slot. A run in `quota-wait`, an assist session, and an intake session
   hold no slot. An acceptance session of auto mode holds a slot (ADR-0213).
3. **The order of the line.** The next steps of runs that continue go first. Then each other start goes, each group
   by its time of entry. The daemon reads `maxAgents` and the sessions again at each admission. It also reads them
   every 5 seconds while the line holds a run, or while a session stopped work less than 15 seconds ago. It also
   reads them for each read of its status and before each pick of auto mode.
   A session read that does not answer in 2 seconds counts the session as working. A raised
   maximum starts the waiting work. A lowered maximum stops no session.
4. **A start with no free slot is in the state `slot-wait`.** It sits after `selecting` and `quota-wait` and before
   `preparing`, so the run machine has 18 states, and the status label set has eleven values. A Stop takes a
   `slot-wait` run out of the line and ends it with the outcome `stopped`. The answer of a start adds
   `waits for a free slot (<working> of <max> work)`. With an invalid `.celetis.yaml`, no run of the line starts,
   and `daemon status` shows the error. The status object gains `slots: { working, max, error, line }`.
5. **Auto mode takes each free slot.** It keeps its lock `auto` and its loop. It picks again at once while a slot is
   free. It asks again every 5 seconds when none is. It asks the keeper for a slot and never joins the line. Its
   run reserves the slot at its own slot wait. A run that ends with `no slot is free` ends with the exit code 0
   and is no failure, also after a takeover. The 60-second
   back-off stays for the case that no issue can start. A nonzero end of one run ends the loop, and the other runs
   continue. Across a restart the new loop waits for each auto run that the successor took over.
6. **The queue starts one run for each queued issue.** Each started queue issue is its own run of kind `queue`
   with its own issue lock, slot, and place in the line. The run-long lock `queue` is gone. The name stays only
   for the short write lock of the queue record and for the conversion. Only the master daemon writes a launch
   token, through `createQueueStarter` of `engine/lib/queue/starter.ts`. It scans at the daemon start and when a
   queue run leaves the line or ends. It also scans at the wake of an Add, a Continue, or a Retry. One waiting
   queue issue is in the line at a time. A manual gate, an error, a quota wait, or a Stop holds only its own
   entry. No queue action needs a daemon. With no daemon, the work starts when the daemon starts. A stale token ends the run with
   `queue: stale launch token; no session started`.
7. **The queue record is schema 5.** It holds `id`, `revision`, `choice`, `numbers`, and `entries`. An entry has
   a `state` (`starting`, `running`, `quota-wait`, `me-gate`, or `error`), its host, wait, last result, act,
   `request`, and `launch` token. The action contract is `expected = { id }`. The request of the daemon is
   `POST /queue {"id","choice"}`. The contract version is 22, and the engine no longer serves 21. The digest does not
   cover these two JSON bodies, so only the version check stops an older plugin.
8. **One conversion, as an exception.** A queue record of schemas 1 to 4 converts once to schema 5. The current
   issue of schema 4 becomes the one entry, and its authorization becomes the `request`. A successor adopts the
   lock of a live old queue run. The maintainer allowed this one conversion as an exception to "no migrations".
9. **A change that only adds keeps its schema.** The run record stays at schema 5. It gains the optional
   `line: { at, next, step? }` and the state `slot-wait`, as `stop` and `input.step` are optional today. ADR-0070
   states this rule. The config schema goes from 3 to 4 for the optional `maxAgents`, because the config is a
   different store.

## Constitution

Read: `CONSTITUTION.md`, amended 2026-12-02.

- Serves: 2 Autonomous steps. The queue and auto mode start each issue that a free slot allows. A start that waits
  starts by itself, so the maintainer needs no act to use the machine.
- Serves: 1 Intent to release. More issues move at the same time, within a load that the maintainer sets.
- Tension: 3 Verified landing. Parallel lanes reach the landing more often at the same time, so a landing more
  often meets a trunk that moved. The landing still checks the exact tip that lands, one landing at a time, so
  nothing of this goal is lost. Only the time to land can grow.
- Hard limits and non-goals: none touched.

## Alternatives considered

- **A. One maximum for the whole machine,** in the user state folder of Celetis, counted across each daemon with a
  shared lease. It caps the load of a machine with two active repositories. Rejected: it costs a lease between
  daemons, with the recovery of a dead owner, and the maintainer chose a count for each repository.
- **B. One maximum for each repository in a machine-local record** in the Git common folder, like the old store of the agent order
  ([ADR-0067](0067-local-agent-priority-and-usage-recovery.md), [ADR-0195](0195-the-agent-order-and-every-celetis-choice-live-in-celetis-yaml.md)). It is the simplest.
  Rejected: it does not cap a machine with two active repositories, and the maintainer chose a committed value.
- **C. A field of `.celetis.yaml`.** Picked by the maintainer. It is committed and the same on each clone and
  machine, and it needs no new store.
- **Keep one run for the whole queue** and give it one slot. Rejected: the queue could then never use more than
  one slot, so queued issues would not move at the same time.
- **A flag "waits for a slot" beside the run state.** Rejected for a state `slot-wait` of the run machine
  ([ADR-0103](0103-a-run-of-the-daemon-is-an-explicit-state-machine.md)): a flag needs a second boolean to keep in
  step with the state.

## Consequences

- The scope of the count is one repository. A machine with two active repositories runs up to twice the maximum.
- The value is tracked policy. A change is a commit that lands like each other change. It reaches the daemon when
  the landing pulls the main checkout. It also reaches the daemon at once when the maintainer edits the file of the
  main checkout by hand.
- The board shows the value read only. A control that changes it would write a tracked file in the main checkout,
  where no lane works. Or it would commit to the trunk around the landing.
- The queue and auto mode are clients of one admission. No document describes one issue at a time any more.
- A lowered maximum stops no session, so the count can be above the maximum until sessions end.
- The queue conversion is the one migration of this decision. The run record needs none.
- A queue entry in `running` or `quota-wait` with no live run and no `request` needs a Try again after a daemon
  start. An entry in `starting`, or one that holds a `request`, starts again in queue order.
- This decision supersedes the consequence of ADR-0002, "`max_concurrent` goes: one automatic runner works on one
  issue at a time". ADR-0002 now points here. The other records in the Related list were edited in place.

## Reconsider when

- Two active repositories on one machine overload it, and the maintainer wants one cap for the machine (alternative A).
- The board needs a control that changes the value, and a way to write the tracked file safely exists (the third bullet of the Consequences).
