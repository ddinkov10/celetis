# The engine

`engine/` is the Celetis engine: the master daemon of a repository, its runs, the session tabs that
the runs open and end, and the records that they keep. This document holds the rules of the engine.
[The workflow](../plugins/celetis/docs/workflow.md) holds what a person does and what a session
sees, and [the board document](board/README.md) holds the board. The command forms, their printed
lines, and their exit codes are in [The commands](../plugins/celetis/docs/commands.md). The formats
of the records and of the requests are the types and the schemas of `engine/lib/`.

## Requirements

[Requirements](../plugins/celetis/README.md#requirements) of the plugin names the platforms, the
tools, and their versions. The engine adds these rules:

- `celetis daemon start` reads `.celetis.yaml`, then checks the terminal parts and `gh` before
  it spawns the daemon (the row of `daemon` in [The commands](../plugins/celetis/docs/commands.md) gives the conditions). The daemon
  repeats the checks before each run starts, except that a resume does not check `gh`. A failed
  check refuses the request; for a queue wake, its line becomes the queue error.
- With `tracker: plane`, `celetis daemon start` exits 3 when `PLANE_API_KEY` is not set in its environment, and `celetis setup write` stops with no change. The daemon checks the key at the start of a run and of an Assist session, and a resume does not check it. A step session tab checks it in its own environment ([The session tab](#the-session-tab)).
- Complete the normal folder trust of the host before a run. The daemon never answers that prompt.

## The tracker of a process

The entry `engine/celetis` reads `tracker` of the `.celetis.yaml` of the main checkout and gives it
to the command as `CELETIS_TRACKER` (`github` with no checkout or no valid file). The key grammar of
the process comes from this value, so a lane worktree cannot change the grammar. The daemon, its
runs, and its board inherit the value from `daemon start`, and the board page takes the grammar from
`grammar` of each board document. The tracker and the code host of each command come from the
`tracker` and the `landing` of the main config. With `plane`, the key `PLANE_API_KEY` comes from the environment of the process, and the config holds no key ([The Plane tracker](../plugins/celetis/docs/issue-tracker.md#the-plane-tracker)).

## The start of a step

A run uses the environment of the daemon ([The master daemon](#the-master-daemon)). Its request
carries only `--agent` and `CELETIS_AGENT` (the host selection), `--effort`, and `--model`. No other
variable of the shell of the command (for example `PATH`, `CLAUDE_CONFIG_DIR`, or `CODEX_HOME`)
reaches the run.

Intake, Assist, and Make visual share the independent-session launcher. A default launch selects the
first host of the current order that can run an interactive session, is wired for the project, and has no confirmed active
block in the per-host usage records (`engine/lib/agent/usage.ts`); when each default host is
blocked, it starts no agent. An explicit choice keeps its exact host. Exhaustion never moves a
conversation to another host. `CELETIS_SESSION_AGENT` carries attribution only, and an inherited
explicit `CELETIS_AGENT` keeps its user meaning.

**The capability of a host.** The adapter of each host states what it can run
([ADR-0104](../docs/adr/0104-a-host-states-what-it-can-run.md);
[OpenCode](../docs/hosts/opencode.md), "The capability"). A start or a command that the selected
host cannot run exits 3 with a line that names the hosts that can. The default order and the quota
recovery skip such a host, except the preferred host of `agents.steps.<step>`.

**The wiring of a host.** A session starts only on a host that the project is wired for
([ADR-0175](../docs/adr/0175-a-session-starts-only-on-a-host-that-the-project-is-wired-for.md)).
The wired hosts are the team order, `agents.order` of `.celetis.yaml` of the main checkout. The function
`readWiredHosts` (`engine/lib/agent/order.ts`) reads them with no Git process. A config that is missing
or does not validate wires no host. The functions `capableOrder` and `startChoice` (`engine/lib/host/hosts.ts`)
apply them with the capability. They apply to the selection of a step, `interactiveHost`, and the
predicted start of each step of the board. These readers apply only the wired hosts:

- the quota wait (`renewedHost`), which also requires the capability
- the board agent state and the predicted next start of the board
- the press choice of the board
- the pinned host of the queue

The function `requireWired` (`engine/lib/setup/status.ts`) runs after `requireCan` in `requireStart`
and `interactiveHost`, and in the clients of `visual` and `coordinator` for an explicit host. It adds the
lock file `.celetis-lock.yaml` and the host part of `setup status` for the host, in the main checkout and with no
tracking check. When the host has a stop, it exits 3 with the stops and the act. It prints no
suggestion ([`setup status`](../plugins/celetis/docs/setup.md#setup-status)).
`setup`, `land`, `dispatch`, and `capscore` take no wiring check. Where no host is eligible, the start refuses
with the cause of the first host of the order, and the quota wait wakes so that the next selection
refuses.

**The answer.** These forms start work: `run <n>`, `run resume`, `run assist`, `run accept`, `run retry`, and
a `queue action` with a wake. Each one sends one request to the master daemon of the Git common folder.
So a linked worktree reaches the daemon of its main checkout. It waits for the answer and never sends the
request again. The daemon answers after the checks before the first session and its first decision
read ([The master daemon](#the-master-daemon), "The requests"). A daemon of another engine revision
gets no request. An answer that cannot be read is an unknown outcome.

**A start with one number** asks the daemon for a run of the issue. The run starts the step of the
decision, whatever its gate, and at each session end it starts each next step whose gate is `auto`.
The run ends the issue at the first of these, in this order: a stop, the same step again ("no
progress"), a refused skip, or a `manual` gate. With the default gates, each next step is `manual`.

**The maximum of agents.** The daemon starts a step session only while fewer step sessions work
than `maxAgents` of the main `.celetis.yaml` (default 3). The keeper `engine/lib/daemon/slots.ts` keeps the
count and the line. A session works from the admission through its open, while its status is
`working`, during its step-end check, and while its run is `stopping`. A run that a successor daemon
takes over with a session holds its slot until the daemon reads that session.
The line admits no start during the takeover, and one admission runs at its end.
A slot ask of an auto run that comes during the takeover gets its answer at that admission.
A count that fails prints one line, and the daemon continues.
A session that is not `working` for 15 seconds waits for you and holds no slot (`classify` of
`engine/lib/slot/slot.ts`). A run in `quota-wait`, an assist session, and an intake session hold
no slot. A start with no free slot goes into the state `slot-wait`. Its answer adds
`waits for a free slot (<working> of <max> work)`. At the end of a step, a run that continues
enters the line as a next step. Until the daemon knows its next step, the run holds its place but
`daemon status` does not show it in the line. The line admits the next steps first, then each other
start, each group by its time of entry. The daemon reads `maxAgents` and the sessions again at each
admission. It also reads them every 5 seconds while the line holds a run or a session has stopped
work less than 15 seconds ago. It also reads them for each read of its status, by `daemon status` or
the board, and before each pick of auto mode. Each such read costs one read of `.celetis.yaml` and
one `hc get` for each live step session.
A read that does not answer in 2 seconds counts the session as working, and the daemon log names
it.
A raised maximum starts the waiting work. A lowered maximum
stops no session. With an invalid `.celetis.yaml`, no run of the line starts, and `daemon status`
shows the error.

**The model and the effort level.** The daemon resolves one pair, a model and an effort level, for
each session. Each value is the first present of: the override of this start, the `sessions` pin of
the step in the main `.celetis.yaml` ([Fields and
defaults](../plugins/celetis/docs/configuration.md#fields-and-defaults)), the decision of the step
before, and the default `opus` and `medium`. The decision is the newest `Effort: <step> <model>
<level>` comment for the step ([What lives on the
issue](../plugins/celetis/docs/issue-tracker.md#what-lives-on-the-issue), "Effort"); `Effort: <step>
<level>` is no decision. `--model` and `--effort` override the pair for the first session of this
start only, also over a pin, and write no decision on the issue. "The arguments of a session" gives
how each host applies the pair.

**A refused skip.** Between two steps of one start, the script refuses a next step that skips a step
of its lane. Let S be the step that ended, and T the next step in the lane of the decision. T can
start when its position in the lane is at most one more than the position of S (`bug` has the
position of `plan`). After a lane change, T must be the first step of the lane, and `triage` can
always start. A refusal adds the row of T to the `no-progress` file and ends the issue; the skip
check comes before the gate check. The first step of a start with one number, and the first step
that auto mode takes, have no skip check, so a start with the number overrides a refusal.

**Auto mode** of the daemon takes the first open issue, in its own order, that meets each of these
tests:

- Its decision is a Run with the gate `auto`.
- Its lane is in `autoLanes` of the main `.celetis.yaml`. With no `autoLanes`, each lane but `quick`
  passes. With an empty list, no lane passes. `quick` never passes. A
  Run with no lane counts as `triage`.
- Its step has no row in the `no-progress` file.
- Its number is not in the `set-aside` file.
- Its lock is free.
- It passes the blocker test.

With an empty `autoLanes`, auto mode stays on and asks again each 60 seconds, so a later edit of the
list applies. Auto mode takes no epic.

Auto mode runs that issue as a start with one number, but starts no `manual` step. It does not wait
for that run: it picks again at once, as long as the keeper has a free slot ("The maximum of
agents"). With no free slot it asks again each 5 seconds. A run of auto mode asks the keeper for a
slot and never joins the line. When a Run press or a queue run waits in the line, the run ends with
`no slot is free` and nothing started. That end has the exit code 0. Auto mode then asks again after
5 seconds. When no issue can start, when the issue started no session, or when the resolver cannot
read the open issues or the `set-aside` file, it waits 60 seconds. It prints one line for the whole
wait when no issue can start or a read fails. It prints no line when the issue started no session.
With the GitHub tracker, auto mode lists the open issues at each pick. It reads the comments and label
events of an issue again only when its update time, its comment count, or the login changed. It keeps
them for at most 10 minutes, and not for an issue that changed in the last minute. So a comment edit,
or a changed association of an author, can delay a pick by 10 minutes. Before auto mode picks an issue,
it reads that issue again and does each test on the new decision. When a test fails, it goes on with
the other issues. The board keeps no timeline.
The command `celetis --agent <host> next-step --open` shows the decision of each open issue. It does
not show the order of auto mode or the blocker test. [The master daemon](#the-master-daemon), "The
requests", gives auto off.

**The acceptance of an epic.** The run kind `accept` opens one `accept-epic` session in the main checkout,
in a new background tab. `run accept <n>` starts it, and auto mode never does.

- **One attempt for each state.** A state is the reason of the wait with the closed and total count of the
  children. At the end of the session, the run reads the state again. With no change, or with a failed read, it
  adds a row to the `no-progress` file. `acceptanceLine` gives the row. The form
  `run accept <n>` then refuses that state. For a second attempt, run `celetis accept-epic <n>`.
- **The end.** The step-end watch ends the session at a new result of the epic. The run saves no
  session record, so Resume never offers it. A successor daemon takes over the run and starts no second
  session. A host that gives no session ID before the start, such as Codex, has no step-end watch for it.
- **A Stop by a person.** The Stop press ends the session and adds the epic to the `set-aside` file.
  The command `celetis run <n>` starts no session and removes the row. The form
  `run accept <n>` refuses the epic. The Accept press and `celetis accept-epic <n>` run the acceptance but
  keep the row.

**The order of auto mode.** `pickOrder` of `engine/lib/run/pick.ts` puts each issue with a Run in
the lane `hotfix` before each other issue, at any priority. The hotfixes among themselves, and then
the other issues, go by priority: `urgent`, `high`, `medium`, `low`. An issue with no priority has
the rank of `medium`. Equal issues go by number, and local issues go by creation time. An
`autoLanes` with no `hotfix` gives no hotfix, because the order changes no other test
([ADR-0211](../docs/adr/0211-auto-mode-picks-by-lane-priority-and-blockers.md)).

**The blocker test of auto mode.** Auto mode skips an issue with an open blocker, and an issue whose
blockers it cannot read. It makes this test last, and only for an issue that passes each other test.
A blocker count of 0 sends no request. On GitHub, a blocker that the token cannot see is not in the
list. So auto mode also skips an issue when the list has no open blocker and is shorter than the
count. An open count of 0 is the exception, because each hidden blocker is then closed. The log
names each skipped issue:

- With a pick: `auto mode skips #10 (open blocker), #12 (blockers not readable)`.
- With no pick:
  `no auto step can start; auto mode skips #10 (open blocker); auto mode asks again each 60 seconds`.

Each later pass tests the issue again. Each other start (a number, a Run press, a queue run,
`run resume`, `run accept`) has no blocker test.

**The lanes of auto mode.** A run of auto mode tests the lane before each step that it starts. A
step whose lane is outside `autoLanes` starts no session and ends the issue as at a `manual` gate,
with no row in the `no-progress` file, so auto mode takes the next issue. The test comes before the
no-progress check and the skip check. The quota recovery of a started step has no lane test, and a
successor daemon keeps the test of a run that it takes over.
Each other start (a number, a Run press, a queue run, `run resume`, `run assist`, `run accept`) works in each
lane. The engine reads `autoLanes` at each pick and before each step, so an edit applies with no
restart. With an empty list, a run of auto mode ends before its next step. An invalid list refuses the
next operation of auto mode and ends auto mode, as each other invalid field does.

**The form `run resume <n>`** reopens the exact session of the saved session record
([Sessions](#sessions)) in a new background tab, with its saved host and checkout. A Resume press of
the board types this form. When the newest attempt of the issue is `failed` with the cause
`broken-session` for the saved step, it refuses with code 3 and opens no tab: Resume would replay
the error, so use Start fresh. A resumed Claude session gets the usage hook of a new attempt, and
the run watches its failures ([A failed run](#a-failed-run)).

**The form `run assist <n>`** opens an assist session in the main checkout, in a new background tab,
for an issue with `needs-info`, `ready-for-human`, or `deferred`. It refuses a closed issue and an
issue with no hold. The session saves no session record, so the record of a stopped step stays for
`run resume <n>`. The run has no step-end watch and ends with the session. The direct command
`celetis assist <n>` is no run. On OpenCode, the adapter creates the session before the tab opens
([The coordinator session](#the-coordinator-session), "The open").

**The form `run accept <n>`** starts the acceptance of an epic with the decision `epic-waits`. Each other
issue gets the refusal `run: #<n> is no epic that waits for its acceptance` with code 3. The run reads the
decision again before its session, and a changed epic also ends with code 3. The run holds the issue
lock, so a second `run accept <n>` gets the lock refusal. With no free slot, the start joins the line as
`run <n>` does.

The daemon makes two more checks before the start. An epic in the `set-aside` file gets a refusal with
code 3, and a failed read of the file refuses with code 6. A state with a row in the `no-progress` file
gets a refusal with code 3 that gives the reason of the wait. Both refusals with code 3 name
`celetis accept-epic <n>`, and a refusal changes no file.

While the duty of the chief is `wanted`, the session starts in the mode `auto` with the header of
`acceptHeader`. Else it starts in the mode `user` with no header, and it can ask the person.

Issue locks and the lock `auto` of auto mode are Git refs under `refs/celetis/locks/`. The owner
record `{ daemon, session }` holds the PIDs and process start times of the daemon and the foreground
session. On macOS and Linux, a start time is the UTC text of `ps` with the mark `UTC` at its end. A
text of an earlier v4 release has no mark, and it matches the same start in each time zone. Either
live process keeps the lock, also after a killed daemon, and a process that the engine cannot read
keeps it too. A failed read of a lock ref or of its owner record also keeps the lock. A take or a
look for the holder then stops with an error. A run that adopts the lock gets `unknown` and reads
again. Only a definite read frees it: the process does not exist, has another start, or (the daemon
PID) does not run `daemon.ts`. So a session that outlives its daemon holds the lock until it exits.
All hosts and a manual resume share the issue lock. A landing holds the lock ref `land-<n>`, with
the daemon as owner, or with no daemon the `land` process
([A landing](../plugins/celetis/docs/workflow.md#a-landing)).

The `no-progress` file in `<git common dir>/celetis/` has one row for each step that ended with no
progress or that the script refused as a skip. Auto mode, the board, and `run accept` read it; an
explicit issue start can start that step. The `set-aside` file in the same folder holds one issue key per line, for
each issue that the maintainer set aside. Auto mode and `run accept` start no issue of the file. A run of a number,
a resume, or a queue removes the number when it takes the issue lock. So a refused start keeps it.
An assist run, an acceptance, and auto mode remove none. Only the master daemon writes the file: `POST /aside`, and
a Stop after the proven end of its session ([A stop of a run](#a-stop-of-a-run)). A read failure
starts no issue in auto mode. An explicit start and `run accept` end with that error before a session starts.

**The arguments of a session.** [Claude Code](../docs/hosts/claude-code.md#the-daemon),
[Codex](../docs/hosts/codex.md#the-daemon-and-developer_instructions), and
[OpenCode](../docs/hosts/opencode.md#the-daemon) give the arguments of a step session. Codex keeps
the model of its config and gets only a level (`engine/lib/workflow/effort.ts`). A failed model read
of Codex starts no session. No document content is evaluated as shell code. A failed read or create
for OpenCode opens no tab, and a failed create can leave an empty session. The start line names the
model, the level, and their sources, and on Codex and OpenCode the model that the host keeps. After
the barrier release, the daemon presses Enter once in an OpenCode tab when the prompt shows there
and the session has no user message at or after the start, because the TUI submits `--prompt` of a
session that exists before it attaches only on some starts
([OpenCode](../docs/hosts/opencode.md#the-daemon), "The prompt submit").

Before the tab opens, the daemon writes the session environment of the host as a JSON object to the
file `env` of the start folder ([The session tab](#the-session-tab)); for OpenCode it names the
skills of the plugin root and the step text file `step.md`. For each host it also sets
`PLAYWRIGHT_MCP_OUTPUT_DIR` to the folder `playwright-mcp` of the start folder. A Playwright MCP
server of the session writes its automatically named files there, outside every working tree. A
session that `celetis` starts in the terminal gets a start folder of its own for this variable. The
command removes that folder when the host exits. A Resume writes both files again, and
only an OpenCode Resume checks the contract version of the plugin first. A failure there ends the
run, opens no tab, and writes no session record.

## The continuous queue

The queue keeps one order of issues and one agent choice. Each started queued issue is its own run
of kind `queue`. The run has its own issue lock, its own slot, and its own place in the line ("The
maximum of agents"). One run drives one issue, not the whole queue.

The record (`engine/lib/queue/types.ts`, schema 5) holds `id`, `revision`, `choice`, `numbers`, and
`entries`. The list `numbers` is the order of the queued issues. The list `entries` holds one entry
for each queued issue that has started. An entry holds its `state`: `starting`, `running`, `quota-wait`, `me-gate`,
or `error`. It also holds its host, its wait, its last result, its act, its `request`, and its
`launch` token. A queued issue with no entry waits.

**Who starts a queued issue.** Only the master daemon writes a launch token, under the write lock of
the queue. The daemon starts the next issue at an Add, at the end of a queue run, and at its own
start. It also starts the next issue when a queue run leaves the line. The daemon takes the first
queued issue with no entry. It writes an entry in `starting` with a new token, and starts its run.
Only one waiting issue of the queue is in the line at a time. So a Run press after an Add waits
behind that issue, not behind the whole queue. Continue and Retry write
the `request` of their entry; the daemon then writes a new token and starts the run of that entry.
The run checks its token at its start, takes its step from `request`, and writes `running`.

A manual gate, an error, an unreadable issue, a quota wait, and a Stop end or hold only their own
entry. The other issues go on, and the next waiting issue takes the free slot. A start of the daemon
starts, in queue order, each entry that no live run owns and that is in `starting` or holds a
`request`. An unowned entry in `running` or `quota-wait` with no `request` already had a session:
its run was interrupted, and only Try again starts it.

**The actions.** Add appends one eligible issue. Move and Remove act only on a waiting issue.
Continue and Retry name their issue and act only on its entry: Continue authorizes exactly the
displayed step, and Retry authorizes recovery of that step. A Retry with a null step only
acknowledges a fresh terminal result. The agent choice stays fixed while the queue is nonempty. An
explicit host must match a saved explicit choice, and a saved default choice refuses an explicit
host. A default choice selects the host of each start from the order of its step ([The agent of each
start](#the-agent-of-each-start)).

`queue status` does no workflow action. It prints the queue view with the field `slots`. That field is
the slots view of `daemon status`. It is null when no daemon of this engine revision answers. `queue action` saves the
change and prints the queue view.
The `expected` of an action is the `id` of the queue. Each action checks its own condition under the
write lock, so a change of another entry refuses no action. No action needs a daemon. When
the change can start work, the action wakes the daemon with the `id` and the `choice` of the queue.
With no daemon, an Add, a Continue, or a Retry prints `queue: no daemon runs; the work starts when
the daemon starts`, and the daemon starts the work at its start. When a started queue run waits for a free
slot, the answer of the wake adds `waits for a free slot (<working> of <max> work)`. Then `queue action`
prints that line after the view, with the prefix `queue: `.

A launch token starts work once: a stale token starts nothing. A run that ends before it starts its
issue writes the error into its entry, and Try again recovers it. Only fresh resolver results of
finished or wontfix remove an issue, and an unreadable issue stays queued with an error. An issue
cannot leave while its run or foreground owns it. An Add after the final drain starts more work
without reload or reset.

**Automatic storage preparation.** Ordinary queue readers and writers convert valid schemas 1 to 4
to schema 5 once ([ADR-0070](../docs/adr/0070-automatic-runtime-state-migration.md);
`engine/lib/state/migration.ts`). A schema-4 record keeps its order and its choice. Its current
issue becomes the one entry, with its state and its launch token. Its authorization becomes the
`request` of that entry. Only this conversion takes the lock `queue`. At the update, a live queue run
of an older engine holds the lock `queue`. Its successor adopts the lock, converts the record, and
releases the lock. A
caller that does not own the queue starts the internal form `daemon --prepare-state queue` or
`daemon --prepare-state session <n>` through the entry `engine/celetis` of the same revision. It
starts no terminal, host, tracker read, or workflow action. Live owners and busy locks refuse; retry
through the ordinary operation after the owner exits. A private `.bak` sibling keeps the exact
original bytes and is never restored over live data automatically. A retry after an interruption
sees the old record or the complete current record; this holds on the supported local filesystem,
and it is no power-loss guarantee. Invalid or unreadable storage requires repair; it is never empty.

## The master daemon

The master daemon is one long-lived process for one repository (the Git common folder of its working
folder) that runs many issue runs at the same time
([ADR-0072](https://github.com/ddinkov10/celetis/blob/main/docs/adr/0072-one-master-daemon-runs-every-issue-run.md)).
It runs each landing of `celetis --agent <host> land` in its process, one at a time; with no daemon,
`land` runs the landing in its own process ([A
landing](../plugins/celetis/docs/workflow.md#a-landing)). It serves requests over HTTP on a Unix
socket, and the board on a loopback port ([The board](board/README.md#start)). Its process is
`engine/daemon.ts --daemon` (a successor adds `--after <pid> <start>`, "The restart"). The lock,
step-end, and recovery checks see an ended daemon only after the definite read of
[The start of a step](#the-start-of-a-step). Nothing starts a daemon by itself. The shared locks
keep one owner for each issue and for auto mode, also across a second daemon.

**The commands.** The row of `daemon` in [The commands](../plugins/celetis/docs/commands.md) gives
each form, its lines, and its exit codes. A daemon is running only when the identity file
`daemon/daemon.json` names a PID with that start time and a command that holds `daemon.ts`; when the
process table cannot be read, no form starts a daemon. On Windows, the daemon leaves the job of its
terminal when the job allows it; else it ends when that terminal closes.

The daemon gets the environment of the shell of `daemon start`, except `HC_SCOPE` (with it, the
daemon would end at `hc kill` of its terminal) and `PORT` (only the board reads it). A later change
of the shell environment reaches no running daemon, run, or landing: stop the daemon and start it
again from a shell with the new value. This holds for `PLANE_API_KEY` too.

**The start.** `engine/lib/daemon/server/server.ts` holds the order. A maintainer must keep these
invariants of it:

- The path of the socket (a hash of the Git common folder under a private folder of the user) is
  checked before any folder or lock is made (`engine/lib/daemon/types.ts` holds the length limit).
- The daemon takes the lock `daemon` before it serves or writes anything, and its first lifecycle
  entry is `daemon.started`.
- The board opens before the takeover of the runs. A board port that cannot open releases `daemon`
  and exits before any takeover. ([Start](board/README.md#start) of the board document gives the
  port rules.)
- The takeover of the runs ("The takeover") makes one adoption attempt for each record before the
  socket serves. From the open of the board to the end of the takeover, the daemon refuses each
  board request that takes a lock (Run, Resume, Retry, a queue action, a queue reconcile) with 503,
  so no press takes an issue lock before the adoption of its old run.
  A status read of the board in that time counts each run that the daemon took over so far.
- The daemon writes the identity file after it serves, and it removes a stale socket file first.
- A successor waits for the old daemon to end, then starts in the same order with the board port of
  "The restart". An auto mode that the old daemon carried turns on after the identity file
  (`engine/lib/daemon/autostart.ts`). Auto mode is off at each other start, also after a crash.

The socket folder is private to the user, and the daemon uses no token: any process of the same user
can send a request. On Windows, SYSTEM and the administrators can also reach the folder, and the
daemon and each client check its owner and access list (`daemon start` and `daemon status` give the
exit codes). A short race stays: when no daemon holds the folder, another user can plant a folder
between that check and the connect. The root `%TEMP%\celetis` keeps its inherited access list, so
other users of the host can still read or change the dispatch and lesson records there
([ADR-0107](https://github.com/ddinkov10/celetis/blob/main/docs/adr/0107-native-windows-is-a-support-target-again.md)).

**The requests.** The board sends its requests in the daemon process, with no socket, and gets the
same answers. It calls the acts of the coordinator session with no path of the socket ([The
coordinator session](#the-coordinator-session), "The board acts"). The file
`engine/lib/daemon/types.ts` holds each path and body (a body is JSON of at most 16 KiB with exactly
its keys). The file `engine/lib/daemon/server/requests.ts` answers each request with its status code
(a refusal has the line and the exit code of its cause). In the same folder, `runs.ts`, `queue.ts`,
`auto.ts`, and `presses.ts` hold the codes of a run, of the queue, of auto mode, and of a press. The
file `reply.ts` gives the code of an error that a request throws. Each `number` is an issue key as a
JSON string that the grammar of the tracker accepts.

`selection` is `{explicit?, environment?}`: an explicit host, the `CELETIS_AGENT` value of the
client, or neither. Each run and each landing selects its host from its own request; the
`CELETIS_AGENT` of the daemon never selects a host. A queue wake and a reconcile use the recorded
agent choice of the queue. An Add uses the request selection; each other action of a queue with a
recorded choice refuses another named host and uses the recorded choice.

A `/land` request answers a stream of the output of the landing and its last status
(`engine/lib/daemon/landing.ts`). Its body is `{number, subject, selection, from}` for an issue, or
`{branch, remove, selection, from}` for a long-lived branch, or `{update, selection, from}` for the back-merge
of `land --update`. The landings of an issue, a branch, and an update share one line, and the daemon runs
one landing at a time. A request for a branch or an update target that is already in the line gets status 409
and exit 3. A landing of a branch or an update writes no issue. The back-merge of a marked issue runs inside
the landing of that issue, under the same line.

`from` is the top-level folder of the checkout of the client. The
landing uses it only to refuse a run from inside the lane worktree. `/held-land` and `/held-discard`
come only from the board. They hold the lock `land-<n>` and refuse when a landing or a run of the
issue is active. `/held-land` requires the decision `held` or `released` and refuses, and writes
nothing, for a `head` or a `patch` that differs from the latest record and from the current branch
("A held change" of [the workflow document](../plugins/celetis/docs/workflow.md#a-held-change));
only a record of the login that the engine uses for the tracker counts. For a `held` issue it writes
`## Released`, then runs the landing of `/land`; a landing that ends with 4 or 5 gets `## Landing
refused` and the label `ready-for-human`. `/held-discard` pushes the lane branch to `origin`, closes
the issue as `wontfix`, and removes the lane worktree. A refusal of any act leaves the earlier acts
in place, so the press can run again. Their Git network acts run with no prompt
(`engine/lib/landing/press.ts`). `/trunk-move` moves a daemon of a Celetis source to a trunk tip
("The restart").

A queue wake that the daemon refuses with 409 writes `error` to the queue record with the refusal
line, and the person fixes the cause and uses Try again. The daemon never writes over a live queue
run. A 503 writes nothing: the record keeps its `request` or its `numbers`, and the daemon starts that work at its next start.

A start request (run, queue, resume, assist, accept) answers after the checks before the first session.
The answer comes before the session tab opens, or at a quota wait. The code of the answer is not the code of the run
outcome: each end before a session, also a busy issue lock or a failed tracker read, ends the run
with the outcome code 0 and no `run-exit` event, so auto mode takes the next issue. Only a resume
run, an assist run, and an acceptance end with the refusal code. When a stop begins before the answer, the answer is
503, and the stop detaches that run: it starts no session and keeps no lock and no run record. A
queue wake that the run claimed before the stop leaves the queue record `running` with no owner, and
a deliberate Try again starts it.

Auto on starts the loop of auto mode, which takes each free slot and holds the lock `auto`; a
lock of another daemon refuses it. Auto off stops new picks. Each issue run that the loop took
continues to its end. The loop then releases `auto`, and the status says `stopping` until then. An
auto on while the loop is `stopping` turns the same loop on again, unless the loop has already
started to end: then auto on waits until the loop released `auto`, and starts a new loop. A later
auto on or auto off in that wait wins: the waiting auto on answers 200 and starts no loop. An issue
run that ends with a nonzero code ends the loop, and the status then says `off`. The other runs of
the loop continue to their end. A run that ends with `no slot is free` is no such failure.
This holds also for an auto run that a successor daemon took over. A failed run or an error of the loop
ends auto mode. Until that end, an auto on gets 409 with exit 3 and changes nothing. The daemon log
has the line of this refusal once.

**The locks of a run.** Each run has its own lock owner. A run that ends while its session lives
(for example after a quota recovery that cannot prove that the session stopped) leaves each lock
that it holds to that session alone. Each later start then finds the lock free when the session
ends. A detached run keeps its owner records ("The stop").

**The run machine.** A run is a state machine that a table defines
([ADR-0103](https://github.com/ddinkov10/celetis/blob/main/docs/adr/0103-a-run-of-the-daemon-is-an-explicit-state-machine.md)).
The folder `engine/lib/run/machine/` holds the states, the events, the effects, and the table, with no I/O.
The folder `engine/lib/run/activities/` holds the activities, which do the I/O. They share the I/O
context of `engine/lib/run/io/`. The file `engine/lib/run/engine.ts` holds the driver of a run and the
loop of auto mode. The file `engine/lib/run/effects.ts` performs the effects.
Each state has one activity, which returns one event; a throw is the event `failed` of the current state.
A taken-over run starts in `adopting` and uses the same table as a new run. The status label (`state` in the
status row and in the run record) is an output of the run, not the machine state. The machine has 18
states, and each state except `finished` waits for one thing:

| State | The run waits for |
| --- | --- |
| `starting` | The setup check; for a queue run, the check of its launch token against its entry |
| `admitting` | The lock of the issue and its first record |
| `binding` | The recovery record of the issue |
| `resolving` | The next step from the resolver |
| `selecting` | The effective agent order and the usage records |
| `quota-wait` | A reset, a renewed agent that can run the step and is wired, no eligible agent, or Retry |
| `slot-wait` | A free slot under the maximum of agents ("The maximum of agents"), or a Stop |
| `preparing` | The preflight of the host and the session arguments |
| `opening` | The session tab and its start barrier |
| `live` | The end of the session, with the step-end watch and the usage watch; after a Stop, the proof of the end |
| `closing` | The end of an issue: the watch stops, the lock is released (not after an unproved Stop) |
| `advancing` | The removal of a closed issue and its entry from the queue |
| `reporting` | A queue run after a failure: the error state goes into its entry |
| `adopting`, `observing`, `ended` | A takeover: the locks of the run record, its queue entry and the session phase, a session that ended while no daemon ran |
| `ending` | The cleanup of the run |
| `finished` | Nothing: it holds the end of the run |

**The status object.** `engine/lib/daemon/types.ts` holds its schema. A finished run, also a refused
run request, stays in the status with its outcome until the daemon stops. The status label has eleven
values. A landing row is `runs` or `waits`, and has `issue` or `branch`. The `attention` field is in "The coordinator
session". The field `slots` holds the count of the sessions that work, the
maximum, the error of the config, and the line ("The maximum of agents").

**The output.** Each line that the daemon writes starts with the time and a tag (the first 8
characters of the run ID, `land-<n>`, `land-<branch>`, or `daemon`). Apart from the lifecycle log ([The lifecycle
log](#the-lifecycle-log)), the daemon writes no log file: the process that starts it decides where
its stdout and stderr go. A run that ends with a nonzero code adds the event `run-exit` to the event
record, and a landing that ends with a nonzero status adds `land-exit` or `land-defect` ([The event
record](#the-event-record)).

**The stop.** A stop request, SIGINT, SIGTERM, or SIGHUP stops the daemon. It answers the stop
request first and gives each later request 503, except a stop request during a restart. It detaches
each run and the loop and keeps the run record of each detached run. It aborts each landing as a
lost client does ([A landing](../plugins/celetis/docs/workflow.md#a-landing)), and waits until each
run ends and each landing released its lock and wrote its last record. A board request in flight
gets at most 5 seconds; a longer one loses its connection, and its work ends with the daemon. Then
the daemon closes the board and the socket, removes the identity file, writes `daemon.ended`, and
releases `daemon`. A restart stops in the same way, then starts its successor. A `land` client that
gets 503 meanwhile, or that finds no daemon while a successor is due, waits up to 120 seconds for a
daemon that takes its request ([A landing](../plugins/celetis/docs/workflow.md#a-landing)).

A detached run stops its step-end watch and its usage watch and removes its step-end record. It
closes a tab whose start barrier it did not release, and the tab of a normal end that waits for the
next session tab. It does not end a released session, close its tab, or remove its start folder: the
session holds the lock after the daemon exits, and the next daemon adopts it. The run does not write
the queue record or change the recovery record, so a stopped queue keeps its state ([A stop of a
run](#a-stop-of-a-run)). A stop while the quota recovery proves the end of a refused session writes
no end of that session: the next daemon proves it again and continues the recovery. A run that the
stop detaches before its session tab is open, or while it opens, starts no step and writes no
session record. Its run record keeps the run before that step, except for a run that has not answered
its request yet: that request gets 503, and the record goes.

**The takeover.** The daemon keeps one run record for each run at `daemon/runs/<run ID>.json` with
what a new daemon needs to continue the run (`engine/lib/run/record.ts` holds the schema; ADR-0126
and
[ADR-0070](https://github.com/ddinkov10/celetis/blob/main/docs/adr/0070-automatic-runtime-state-migration.md)
give the conversion of older schemas). A run that ends removes its record; a detached run keeps it,
except a run whose answer was 503. The `go` file of the start folder, not the record, tells whether
the barrier was released.

At its start, after it holds `daemon`, the daemon reads the records in the order of their file
names. It takes over the records with a session first, so each such run holds its slot before a
run of the line asks for one. It does not take over a record that is not valid JSON, that has
another schema, that does not
validate, whose ID differs from its file name, or that keeps the quota wait of an older engine. It
moves such a record to `daemon/refused/` and never overwrites a file there; its line names the
target and the state of the start barrier, and a session that still runs stays in its tab (close the
tab when its work is done). When the move fails, the file stays and the next start tries again. A
record that the daemon cannot read stays and gets the same read at the next start. Each such line
has one `run.refused` entry in the lifecycle log. The daemon closes no tab of a refused record and
does not touch its start folder (`engine/lib/daemon/server/takeover.ts` holds the lines).

For each other record, the daemon adopts the issue lock with a new lock owner. It takes the session
identity of the recorded barrier, else of the `pid` file of the start folder. A queue run of an older engine adopts
the `queue` lock first. The adoption takes a free lock, and a lock whose owner record names no daemon or
a gone daemon (a definite read), with no live session or with the recorded session. Another live
owner ends the run with a line that names its PID; its record goes, and the queue record, the
recovery record, and the tabs stay. An unknown process read keeps the record and the lock (the state
of the row is `taken-over`) and reads again each 2 seconds. A taken lock continues the run by its
phase: a live session gets its step-end watch and its usage watch again; an ended session gets the
normal end with the status of the `status` file (143 with the file `terminated` is 0, no valid
status is unknown), and a usage block in its one observation starts the quota recovery for the
default choice ([A session that ended while no daemon
ran](#a-session-that-ended-while-no-daemon-ran)); a session whose start folder has no `go` file ends
the run with no step started. A resume run and an assist run have no step-end watch. An acceptance
has one. A run of the
loop keeps the lane test of auto mode. The daemon serves requests only after one adoption attempt
for each record, so a request for an issue whose record still reads unknown gets the lock refusal.

**A queue run.** After the adoption, the daemon reads the queue record again. A record with another
ID, or whose first number is not the recorded issue, ends the run with the outcome `stopped` and the
queue record unchanged. Else the run continues its issue, then drains to the next issues. A stop
between two issues continues the drain at the next start.

**A quota recovery.** A recovery record of another schema, or with an invalid field, is refused with
its path and is never read as empty. When the recovery record names a daemon that is gone (a
definite read), the new daemon becomes its owner. A `POST /retry` needs a run of this daemon for
that issue whose state is not `ending` or `finished`; so a second Retry of a wait that woke gets the
answer of the first. A quota wait continues with its recorded wait ID, step authority, agent choice,
and usage records, and the daemon prints the wait line again with the same wait ID. A wait whose ID
the recovery record no longer has ends its run.

**Per-run failures.** A refusal line, a startup error, a failed queue save, a failed write of the
run record, and an unexpected error end only their run, with the outcome `stopped`. A released
session that still runs in its tab keeps its start folder (OpenCode reads `step.md` there at each
turn). An unexpected error also adds the defect event `run-defect`. One failure stops the whole
daemon with exit 6: a step-end record that can neither be removed nor emptied, because only the end
of the daemon that the record names revokes it. The sessions stay open in their tabs.

**A removed engine version.** The daemon and its runs read the entry of its version folder,
`engine/celetis`, each 5 seconds (for a daemon of a checkout, that folder is the checkout; for a daemon of a Celetis
source, it is the folder of the trunk copy at its revision). When the
entry is absent or is not a regular file, as after an update that removed the folder, the daemon
stops as above and exits 3 ([Updates](../plugins/celetis/README.md#updates)). A read that fails with
another error stops nothing. The sessions stay in their tabs, and their run records stay for the
next start.

**The restart.** An approved update of the board, or **Restart** of the board after a terminal
update ([Open work during updates](board/README.md#start)), restarts a daemon that runs from the
version folder of its revision (`<base>/.local/share/celetis/versions/<revision>`; a failed read
counts as a checkout). A daemon of a checkout does not restart for an update: its update completes, and the
update view says `updated`. A daemon of a Celetis source restarts at a landing
([ADR-0177](https://github.com/ddinkov10/celetis/blob/main/docs/adr/0177-the-celetis-source-runs-its-own-engine-and-skills.md))
and at a confirmed move to a trunk tip.
The old daemon stops, and a new process takes over
([ADR-0077](https://github.com/ddinkov10/celetis/blob/main/docs/adr/0077-the-master-daemon-hosts-the-board-and-restarts-as-a-successor.md)).
It runs the installed engine after an update, and the staged trunk copy after a landing or a move:

1. The claim. At an update, the daemon validates the installed engine before it stops. A failed
   validation keeps the daemon running and the update view says `update-failed`. At a landing or a
   move, the claim is the staged trunk copy, which its install validated. A claim after a stop began changes
   nothing, so one restart runs at a time.
2. The stop, as "The stop" says. A stop that reaches the daemon after the claim and before its exit
   cancels the successor: a `POST /stop` (it gets the line
   `daemon: the stop cancels the restart; no successor starts` with exit 0, not 503), a signal, or a
   fatal stop. No daemon runs after it.
3. The spawn. After the release of `daemon`, the daemon starts one detached successor through the
   entry `engine/celetis` of the engine of the restart. That engine is the installed engine after an
   update, and the trunk copy after a landing or a move. The successor runs the internal form
   `daemon --daemon --after <pid> <start>`, with `--auto <JSON>` when auto mode is `on`. The JSON
   holds the selection. The environment of the successor has no
   `HC_SCOPE`, and its `PORT` is the actual board port. Before the spawn of a restart to
   a trunk copy, the daemon moves `current` of the trunk copy store to the revision of the successor;
   a failed move prints its line and exits 6 with no spawn. A failed spawn exits 6; the runs stay detached for the next start.
4. The wait. The successor waits for a definite `gone` of the old daemon (an `unknown` read waits
   too). After 60 seconds it stops with exit 3 and no lock.
5. The port. The board of the successor tries the port of `PORT` first, so the page reconnects at
   its URL. Only the board gets that `PORT`: no run or landing suite gets the board port.
6. Auto mode. The successor makes `POST /auto` with `on: true` after its identity file. The request
   has the selection of the old loop. A refusal goes to the log once, and auto
   mode stays off. An old daemon can carry the key `unattended` of an earlier engine. The successor refuses
   that value. Auto mode that was `off` or `stopping` at the claim stays off. The new loop takes its first
   issue only after each taken-over run of auto mode ends.

In a Celetis source repository, a landing can also restart the daemon. After a landing ends with its
change on the trunk, the landing fetches the trunk and installs the trunk copy at the fetched
revision ([The engine of a Celetis source](../plugins/celetis/docs/install-and-update.md#the-engine-of-a-celetis-source)), while it still holds its
place in the line. It prints `land: installs the trunk copy at <12>`, then
`land: the trunk copy at <12> is installed`, or
`land: warning: the trunk copy at <12> did not install: <cause>; the daemon keeps <12>`. The status
of the landing does not change. A `land` client that leaves does not stop this install; a stop of
the daemon does. When the line is empty and an installed trunk copy differs from the
revision of the daemon, the daemon restarts on that copy, also after a failed landing or install. An
update of the user install does not restart this daemon. With no daemon, `land` installs the trunk
copy and moves `current` to it, and a failure ends its warning with `the trunk copy stays at <12>`.

A confirmed move restarts a daemon of a Celetis source on a newer trunk tip, in the steps of a
landing. The request `POST /trunk-move {"target":<commit>}` names the target. Only a daemon that runs
from a version folder of the trunk copy store, with a Celetis source as its main checkout, accepts it.
Each other daemon refuses it with `daemon: this daemon runs no trunk copy of a Celetis source` and
409. At each request, the daemon reads the remote trunk tip again, with one fetch and a limit of 30
seconds. It refuses these moves (`engine/lib/source/move.ts`):

- A target that is not that tip: `update: <12> is not the remote trunk tip <12>; check again`.
- A move when the read fails: `update: the remote trunk cannot be read: <reason>`, with code 6.
- A target that is not newer than its revision or the staged trunk copy.
- A move while a landing runs.
- A move to another target while a move runs.

A request for the target of the running move gets 200 again. After the answer, the daemon installs
the trunk copy at the target and stages it. When a landing starts during the move, the restart
waits for an empty line. When that landing staged a newer copy, the daemon keeps that copy and
restarts on the landed tip. A failed install stages nothing, and the daemon keeps its revision.
For a running daemon, `current` still moves only at the spawn of the successor.

`celetis daemon start` from a trunk copy of a Celetis source asks for the same move
([The engine of a Celetis source](../plugins/celetis/docs/install-and-update.md#the-engine-of-a-celetis-source)
gives its lines). It reads the remote trunk tip after its lines for a running daemon, or before the
spawn with no daemon. An approved move of a running daemon sends `POST /trunk-move`. The start
prints the answer of the daemon, or a warning when the daemon does not answer, and exits 0. With no daemon, the start installs the trunk copy at the tip,
moves `current` to it, and spawns the daemon from it. A failed install spawns the daemon from the
engine of the start, and `current` stays. No flag, no environment value, and no piped answer
approves a move: the question needs a terminal on the standard input and the standard output.

The successor argument list is a contract between two engine versions. The successor refuses a list
of another shape with exit 2, before its wait. A `--auto` value that the new engine refuses does not
stop the successor: it serves with auto mode off and prints the refused value.

Between the stop and the takeover, no daemon steers the sessions: a session that ends its step in
that gap waits until the successor takes over its run. Before it closes its socket, the old daemon
writes `daemon/successor.json` (`engine/lib/daemon/handover.ts`): the PID and the start time of the
due process (first the old daemon, after the spawn the successor) and the revision of `current`
before the restart. The successor removes it after its identity file, and a failed restart removes
it too. The record is due only while its process lives, so a record that a crash leaves is not due.
A client that finds no daemon while a successor is due does not act as if no daemon ran:

- `land` prints the wait line and waits up to 120 seconds for a daemon that takes its request. It
  never runs a direct landing while a successor is due. After the limit, it prints
  `land: blocked: the daemon restarts and takes no request yet; run the land again after its start`
  and exits 6.
- `celetis daemon stop` creates `daemon/successor.claim`. The old daemon checks the claim before it
  moves `current`, and the successor checks it before it takes `daemon`; the first one to create the
  file decides. With the claim of the stop, the restart ends with no daemon, `current` goes back to
  its revision before the restart, and the stop prints
  `daemon: the stop cancels the restart; no successor starts`. When the successor claimed first, the
  stop waits for its start and stops it.

## The engine and the plugin

The daemon uses the version folder of the engine that started it for the resolver and entry of each
run. Numbered starts, auto-mode starts, and later steps make no update call. The form `run resume`
makes no update call and keeps its saved identity. Before a step starts, the daemon checks that the
entry of its version folder is still a file ([The master daemon](#the-master-daemon), "A removed
engine version"). [Updates](../plugins/celetis/README.md#updates) gives the contract check of the
plugin before each new step session: the engine must serve the contract version that the plugin of
the session's host needs. When it does not, the daemon also writes no session record. So the skills,
the step text, and the engine of a step session share one contract version. Known concrete policy
conflicts are diagnosed. Running consumers do not reserve the update mutex. Run and exact Resume
bind their Codex session to the active installed root through a command-only Local marketplace. A
Git SHA ref alone can force same-revision replacement and is reserved for approved application.
External package edits stay outside the update protocol. Read-only thread and configuration checks
of Codex do not trigger a startup refresh. A restart of the daemon alone updates nothing. After
`celetis update`, the runs of the restarted daemon use the new engine.

## The MCP server

`celetis --agent <host> mcp` (`engine/mcp.ts`) serves the agent forms of the contract as MCP tools
over stdio. It needs an explicit `--agent <host>`, and it ends when its stdin closes. A tool call
runs one form of the CLI in a child process, so a tool and the shell command of its form share the
locks, the exit classes, the outputs, and the daemon requests. A new agent form of
`engine/lib/contract/contract.ts` gets its tool with no second table
([ADR-0125](../docs/adr/0125-each-agent-form-is-an-mcp-tool-that-runs-the-cli.md)).

**The start.** Only the Claude manifest `plugins/celetis/.claude-plugin/plugin.json` holds the
server, because the Codex plugin shares the folder `plugins/celetis/`. Claude Code names each tool
`mcp__plugin_celetis_celetis__<tool>`. By the documents of Claude Code 2.1.330 ([Time limits on MCP
tool calls](https://code.claude.com/docs/en/mcp.md)), a `timeout` of 1000 or more limits one call
and is a floor of the idle window (30 minutes for a stdio server), and a call of the main
conversation that runs for more than two minutes moves to a background task. No real session has
shown these effects yet. On Windows, Claude Code 2.1.330 started the server through the `.cmd` shim
on `PATH`, with the environment and the start folder of the session ([issue
#357](https://github.com/ddinkov10/celetis/issues/357), "Design probes"). In a Celetis source, the
folder check of the entry (`engine/lib/source/source.ts`) passes the server at its start to the
engine of that folder, so the tool list comes from that engine, and so does each call in a Celetis
source checkout. The start on macOS and
Linux (a POSIX `sh` shim) is unchecked. The maintainer checks it by hand after the landing.

**The tool set.** `engine/lib/mcp/tools.ts` builds it from `commands` of the contract. It takes
each agent form that is not `internal`, does not hand the terminal to a host session, and is not for a
person only. So `intake`, `assist
<n>`, `visual`, `dispatch` (it binds its records to the current session, which changes on `/clear`),
`update` (under the hard limit "No agent approval of an update" of `CONSTITUTION.md`), `install`,
`agents`, `root`, `mcp`, and the internal forms of `daemon` are no tools. Each tool has the required
parameter `checkout`: the absolute path of a folder that exists, where the form runs. The server
accepts each such folder of the machine, also a folder outside the project of the session. A
permission rule cannot limit a parameter of an MCP tool (the documents of Claude Code 2.1.330,
[Match by input parameter](https://code.claude.com/docs/en/permissions.md)). So a rule that allows a
tool, for example `issue_comment` or `land`, allows its act in each folder that a call names. The
annotation `readOnlyHint` is `true` only when each form of the tool declares `read: true`: it
changes none of the project checkout, Git, the tracker, the daemon or its state, a session, the
queue, a lesson store, a dispatch record, or an installation (the event-record entry of a nonzero
exit and a transient lock file do not count). `setup check` is not a read: it runs `git fetch`.

**A call.** The SDK checks the input against the strict schema of the tool, and the server checks
`checkout` and selects the form ("The selection and the guard"). A server that does not run from
a version folder of the install picks the engine of each call. In a Celetis source checkout it takes
these three steps. It runs the trunk copy while that copy serves the contract and the digest of the
start entry.
It finds that copy at `<common>/celetis/current` when its root has the shape
`<common>/celetis/versions/<revision>`. That `<common>` must be the Git common folder of the checkout
of the call. A root of another shape, or of another repository, has none. Else it runs its own
root while the folder of its engine exists. Else the call refuses with a line that tells you to
start a fresh session. A call whose `checkout` is in no Celetis source checkout runs the installed
engine when it serves the start entry, and else refuses. With no installed
engine, the line is
`celetis: no engine is installed, and this session runs a Celetis source engine only in a Celetis source checkout; install the engine, then call again`.
A server of the install picks the engine of each call
([ADR-0148](../docs/adr/0148-a-session-server-follows-the-installed-engine.md)): the installed
engine when it serves the contract and the digest of the start entry, else the start engine while
its version folder exists, else the call refuses with a line that tells you to start a fresh
session. It runs `<root>/engine/celetis --agent <host> <arguments>` with Bun
([ADR-0083](../docs/adr/0083-a-library-starts-a-celetis-process-through-the-program-entry.md)) in
`checkout`, with no stdin and no shell, waits for the exit of the child, then at most one second for
its pipes, so a descendant such as the daemon of `daemon start` cannot hold the call. A refusal
before the run starts no process. `engine/lib/mcp/call.ts` holds the result shape; a long result of
a nonzero code is also saved to a file.

**The selection and the guard.** The server treats the input as untrusted, and the CLI parses it
again. An input that matches no form, or two forms with different argument lists, gives code 2. The
guard also refuses, and starts no process, when a string value or an array element starts with `-`,
when the built list matches exactly a form that the input did not select (for example `issue_view`
with `n` set to `create` builds `issue create view`), or when the built list starts with two or more
leading literal words of a form outside the tool. Forms of the same tool are exempt.

**These rules also hold.**

- **The revision.** The tool list and its schemas come from the start revision of the server. An
  update reaches the calls of an open session with no reconnect. A new tool shows only in a fresh
  session. A server that does not start from the install runs a call with the trunk copy in a
  Celetis source checkout. It runs that copy only while it serves the start entry, and that copy can
  be newer than the start revision. Else it runs its own files, as they are at the call. A call
  whose `checkout` is in no Celetis source checkout runs the installed engine when it serves, and
  else refuses. So to check a changed form in a lane, run
  `"$PWD/engine/celetis"` by its path, not through the server. This does not check a changed form of
  `land`, `queue`, `run`, `coordinator`, `assist`, `accept-epic`, `intake`, `daemon`, or `sauron`. It also checks
  no form of the main checkout. The entry runs those commands, and each form of the main checkout,
  with the trunk copy. Run the script of such a command in the lane by its path instead:
  `bun --no-env-file --no-install --config=/dev/null --no-macros engine/<name>.ts --agent <host> <arguments>`.
- **No timeout and no kill.** The server sets no timer on a child and sends it no signal, also for
  `land` and `worktree`. A cancel of the client does not end the child.
- **Concurrent calls.** Each call starts its own child. The locks of the CLI order them.
- **The environment.** The child gets the environment of the session, for example
  `CELETIS_COORDINATOR` of the coordinator session, with `BUN_RUNTIME_TRANSPILER_CACHE_PATH=0` and
  `DO_NOT_TRACK=1`. The entry of the server records the `DO_NOT_TRACK` of the session in
  `CELETIS_PERSON_DO_NOT_TRACK`, and the child keeps it.

**The gate.** `checkTools` of `scripts/verify.ts` refuses a tool set that breaks the rules above
(the names, the `checkout` parameter, the `read` value, the forms that no tool may hold, and the
guard on the sample input of each form). It does not check the text of a description, or that a
`read` value is true.

**Limits.** The macOS and Linux start is unchecked. Claude Code 2.1.330 sends a successful text
result of more than 50,000 characters to a file, and it keeps only the first and the last 5,000
characters of an error text of more than about 11,000 characters ([MCP output limits and
warnings](https://code.claude.com/docs/en/mcp.md)). The server sets no size limit, and it holds the
whole output of a child in memory. A session that ends during a call leaves its child running, and
the output goes nowhere, as for a shell call.

## The session tab

For each session, also an exact resume, the daemon opens a new hc terminal (`hc run --bg --no-parent
--no-notify`) with a tab in the main checkout, with the labels `herdr.space=<id>` and
`celetis.link=#<n> <step>`. The tab is in the space of the Herdr app that has the name of the folder
of the main checkout, and its name is `#<n> <step>`. When that space is missing, the Herdr app makes
it. The file lock `<git common dir>/celetis/space.lock` lets one process at a time find or make the
space. The file lock `lesson-check.lock` in the same folder is for the landing ("Guards").

The tab runs the start barrier, the internal form `daemon --session-start …`, through the engine
entry `engine/celetis` of the engine of the daemon. On macOS and Linux, the tab runs through a login
shell of `$SHELL` and keeps a shell after the barrier exits. On Windows, a tab wrapper sets the
isolation variables, starts the entry with no shell (ADR-0034), and holds the tab until Enter. The
protocol uses a private start folder in `<git common dir>/celetis/`:

1. The barrier writes `pid`: its PID and its process start. The daemon accepts that record only when
   that process runs, has that start, and runs `daemon.ts`.
2. The daemon registers that PID in the issue lock. For a step, it also publishes the step-end
   record and starts the job of the step end. It then writes `go`, which releases the barrier.
3. After `go`, the barrier reads `env`, one JSON object of strings. An invalid `env` writes status 1
   and starts no host. Else it starts the host as its child and writes the exit status of the host
   to `status`. On Windows, it first joins a job object for the attempt, so each process of the host
   is a member of that job; a failed join starts no host.

The exit of the barrier is the one sign that the session ended. A missing or invalid `status`, for
example after a person closed the tab, is an unknown status, and it counts as a failure: before
issue progress, the attempt ends as `failed` with the cause Unknown ([A failed run](#a-failed-run)).

The session gets the login environment of its tab, not the environment of the daemon. In a Plane project, a step session whose tab environment has no `PLANE_API_KEY` ends before its agent starts, with the line `PLANE_API_KEY is not set; set it for your login, then start a new terminal and the daemon again`. The Assist tab skips that check. The barrier
sets `CELETIS_SESSION_AGENT` and `CELETIS_ATTEMPT`, removes `CLAUDE_CODE_EFFORT_LEVEL` for Claude,
sets `CODEX_HOME` to the resolved native home for Codex, and removes `OPENCODE_CONFIG_CONTENT`,
`OPENCODE_CONFIG`, and `OPENCODE_CONFIG_DIR` for OpenCode. The daemon gives the tab its
`CELETIS_PERSON_DO_NOT_TRACK`, and the barrier gives the host the `DO_NOT_TRACK` of the person from
it ([Configuration](../plugins/celetis/docs/configuration.md#validation-and-reader-interface)). The
values of `env` come last and replace a value of the tab. The daemon reads no `HC_TERMINAL_ID`, so
a run that an agent starts from its shell tool opens tabs of its own and does not touch the terminal
of its session.

Each session tab of a run, also of a resume, opens in the background, and the focus of the Herdr app
does not move. Go of the board brings it to the front. A tab that a person opens (New intake,
Assist, Make visual, and Open shell of the board, and `celetis coordinator`) comes to the front. The
daemon closes a tab (`hc kill`, then `hc rm`) only after a normal end: the status is 0, or 143 with
the file `terminated` of the step end ([The step
end](../plugins/celetis/docs/workflow.md#the-step-end)), and, for a step, a saved turn has a
verified identity. It closes that tab after the next session tab of the same start is open, or when
the run ends. Each other end leaves the tab open with the last screen of the host and a shell under
it. A tab whose barrier the daemon did not release closes, and no host starts in it. While the
terminal stays live and the barrier has not reported, the daemon warns once after 60 seconds and
waits on; check the login files of `$SHELL` in that tab (on Windows, read that tab). The warning
shows only as the `line` of the row of `celetis daemon status` and in `daemon/daemon.log`.

## The coordinator session

The coordinator session is one interactive session of a host with the skill `coordinate`, in a tab
that the daemon opens. It is no run: it has no issue, no issue lock, no step-end watch, and no
resume by the daemon. You end it in its tab, or with End session on the board ("The board acts").

**The forms.** `celetis coordinator` (`engine/coordinator.ts`) and its `status`, `read`, `send`, and
`end` forms send one request each to the daemon. The row of `coordinator` in [The
commands](../plugins/celetis/docs/commands.md) gives the lines and the exit codes. The board opens
the session with the default agent order and no focus move (the quiet open).

**The open.** The daemon answers one open at a time (`engine/lib/coordinator/session.ts`). When
the barrier process of the coordinator record runs, it brings the tab to the front (not for the
quiet open) and opens nothing; when the process is gone, it removes the record and its start folder.
Else it selects the host as `assist` does, runs the host checks and the contract check of its plugin
([The engine and the plugin](#the-engine-and-the-plugin)), and opens the tab `Coordinator` in the
main checkout as a session tab ([The session tab](#the-session-tab)). For OpenCode, it first creates
the session on a short private server with the configured model and a new `ses_` ID
([OpenCode](../docs/hosts/opencode.md#interactive-sessions), "Interactive sessions"); a failed read
or create opens no tab. The host gets the interactive arguments of `assist` and the prompt of the
skill `coordinate`, and the tab sets `CELETIS_COORDINATOR=<token>`, a new random UUID. A tab that
ends before the barrier reports, a barrier record that is not valid, and 60 seconds with no barrier
record close the tab and remove the start folder; a failed read of the terminal does not end the
wait, and a daemon stop in the wait closes the tab. Then the daemon writes the coordinator record
and releases the barrier. For OpenCode, it presses Enter once in the tab when the prompt waits
there, as for a step ("The arguments of a session"). Each refusal is a 409 answer ("The requests").

**The record.** `daemon/coordinator.json` (mode 0600; `engine/lib/coordinator/coordinator.ts` holds
its schema) names the host, the terminal, the barrier process, the start folder, the value of
`CELETIS_COORDINATOR`, the prompt, and the native session ID: the `--session-id` of Claude Code, the
`ses_` ID of OpenCode, and `null` at the open for Codex. For Codex, the daemon searches in each pass
for the one thread of the main checkout with the exact prompt that starts at or after the open, and
writes its ID at one confirmed match. No match searches again in the next pass. Two or more matches
are no identity: the daemon prints one line and stops the search for that record. The daemon is the
one writer of the record. It reads the barrier process each 2 seconds, and removes the record and
the start folder only after a definite read that the process is gone. A record that does not
validate is no record: the next open writes over it. A record of schema 1 is not valid: end its
session in its tab, and the next open starts a session with an ID.

**The takeover.** Before it opens the board, a daemon, also a successor, reads the record. It takes
over a record whose barrier runs, also with `session: null`, keeps a record whose read fails, and
removes a record whose barrier is gone. Until its loop of the record, the attention states, and the
notes starts, `open` and `act` of the board answer the takeover line. `celetis daemon stop` keeps
the record and leaves the session open in its tab. Until the next start, each form of `coordinator`
exits 3 with the line of no daemon.

**The value of the session.** Each command of the session has `CELETIS_COORDINATOR`, which the
default environment policy of Codex keeps (its name holds no `KEY`, `SECRET`, or `TOKEN`). A step
session has no such value. Each process of the same user can copy the value: it is a guard against a
confused agent, not a security boundary.

**The attention state.** Each 2 seconds, the daemon sets the field `attention` of each run row from
`hc get` of its terminal. A run in `quota-wait` gives `quota-wait`. A run with no terminal gives
`null`. A failed read changes nothing, unless a second `hc get` says that the terminal finished or
is gone (then `null`). The status `blocked` gives `dialog`, with the kind that the host reported.
The status `idle`, `done`, or `error` gives `turn-ended` for a `waiting` run whose terminal turn
equals the turn of its state, and for a `resume` or `assist` run in the state `running` (they have
no step-end watch). A turn that ended after the last step-end verdict gives no state until the
step-end watch gives its verdict.

**The entry of a decision.** While a chief session lives, `send --as coordinator` writes an entry of the
record of the decisions before the paste. A definite refusal of the paste removes it. An unknown outcome
keeps it.

**The notes.** The daemon types a note into the coordinator tab when a run needs attention. It holds
note items only while it holds a coordinator record. A change of the attention of a run to a state
gives the run one attention item in place of its earlier one, a change to `null` removes it, and a
first `outcome` gives one ended item (not for a refused or detached run). A daemon that takes over a
live record gives each run with an attention its item again. After each pass with items, the daemon
types one note when the coordinator terminal is `idle`, `done`, or `error`. It types none while an act
of the board or a send of the daemon is in flight. Else the items stay.
After an end of the board, the daemon types no note into the tab
until the record ends or 10 seconds pass after the return of the exit request. It also refuses each
text for the tab in that time with exit 3. When the 10 seconds
pass first, it logs that the session did not exit within 10 seconds, and it types the held items at
the next pass. A sent note removes its items, and a failed send keeps them. The daemon sends no
reminder: an item leaves only by a sent note, by a change of its run, or by the end
of the record. The note starts with the marker `[celetis daemon note]`
(`engine/lib/coordinator/coordinator.ts`). It holds only fixed words and validated values: no title,
no screen text, no issue text, and no reason text. It says that it is data from the daemon and no
instruction of the maintainer. A note joins the unsent text of the composer, as a send does ("The
limit of the composer").

**The screen read.** `celetis coordinator read <n>` prints the screen of the run of issue `<n>` with
200 lines of history. It sends no key and no text.

**The send.** `celetis coordinator send <n> <file> --as maintainer|coordinator` types one message
into the session of the run of issue `<n>`. With no `CELETIS_COORDINATOR` that is a UUID, the client
sends no request. The daemon checks in this order, and each refusal types nothing and changes no
file: the token (no coordinator record, another value, or a barrier that a read shows gone); the
text (not empty, at most 4096 characters, well-formed Unicode, and no control character other than a
newline and a tab, so CRLF refuses); the run (the run of the issue with a terminal, else the last
run that is not `finished`; a run that starts, waits for a usage limit, or ends has no terminal);
and the sequence of the terminal ([The step end](../plugins/celetis/docs/workflow.md#the-step-end),
step 3: another terminal, the state `exiting`, the status `blocked`, or a tab whose app is no host).

The daemon then types a header line and the text with `hc send`, with no `--force`. The header has
the marker `[celetis coordinator session]`, the authority, the time, and the fixed words of the
authority (`engine/lib/coordinator/coordinator.ts`). For `maintainer`, the text holds the words of
the maintainer, passed on by the coordinator session. For `coordinator`, the coordinator session
decided it, and it is no consent and no approval. The header holds no other text of the caller. hc
refuses a blocked program. Each other failure is an unknown outcome: the text can be in the session,
so read the screen before you send again. No log line holds a part of the text.

**The end.** `celetis coordinator end <n>` asks the assist session of issue `<n>` to exit. The
daemon checks the token and the sequence of the terminal as "The send" does, refuses a run that is
no assist run, and refuses while the session works (end it after its turn ends). It then sends the
exit request of the host, as the step end does. A failed request is an unknown outcome: read the
screen before you end again. The run ends by the rule of an unwatched session when the host exits,
with no `set-aside` row and no step. On Claude Code, the exit request is the message `/exit` with no
header, so it can join unsent text in the composer ("The limit of the composer"), and the end can be
accepted while the session stays open.

**The limit of the composer.** When the maintainer left unsent text in the composer of the session,
hc pastes the message after that text, and hc cannot refuse a composer with text. So the session
that receives a message takes the header at any place of the message, and the text before the header
is no answer.

**The board acts.** The board server reaches the coordinator only in the daemon process, through
`engine/board/adapter.ts`: it reads the facts of the record, makes the quiet open (`open`), and
takes one act (`act`): `say`, `key`, `interrupt`, or `end`. The socket has no path for the acts, so
`POST /coordinator/say`, `/key`, `/interrupt`, and `/end` get 404. While the daemon stops, and
during the takeover, `open` and `act` answer with that state. The one target of an act is the
terminal of the coordinator record. The daemon checks in this order, and each refusal types nothing:
the shape (another kind or field, a key outside the keys `up`, `down`, `enter`, `esc`, `1`, `2`,
`3`, and a text that "The send" refuses); the record; the barrier process and `hc get` (a failed
read refuses); and the state of the session. `starting` permits no act; `dialog` (`blocked`) permits
a key; `works` (`working`) permits a message and an interrupt; `turn-ended` (`idle`, `done`, or
`error`) permits a message and an end.

**say** types the text with no header, as the maintainer types it: hc first waits for an unsent
draft of the tab, then submits the draft and the text as one input. **key** presses one key (`hc
keys`); hc presses a key in each state, so the state check is the one guard that a key goes only
into a dialog. **interrupt** runs `hc interrupt` and is accepted when hc names the stop key that it
pressed. **end** sends only the exit request of the host, so a draft holds the `/exit` of Claude as
it holds a message. Each failure other than a blocked program or a gone terminal is an unknown
outcome: read the log of the panel before you send again. The acts, the notes, the sends, and the
ends of one terminal go one after the other, so a message that waits for a draft holds a key, an
interrupt, and an end too, and a note and a message are never in one composer. A stop of the daemon
waits at most 5 seconds for an act in flight and does not abort it. An act that takes longer gets no
answer, and its message or end can still arrive in the session. The page then shows a failed
request, keeps the text, and shows the line of an unknown outcome. A note never waits behind an act
in flight, and the items of a stopped daemon end with it.

**The board.** The coordinator session is no item of the strip Human sessions ([The
cards](board/README.md#the-cards)). Its one place on the board is the header control `Coordinator`.

**The usage capture.** Each start gets a usage attempt of its own, and the record keeps it. A Claude
session gets the `Stop` and `StopFailure` hooks of a step session, and they write to
`usage-captures/<attempt id>`. The daemon reads there whether the last turn ended at a usage limit.
It removes that folder with the record. The capture follows one session ID, so a session that changes
its ID, for example after `/clear`, keeps its last observation.

**Limit.** The daemon does not copy this observation into the shared usage record, so it blocks no
host for a run. A usage limit of its host stops the coordinator session as it stops an `assist`
session.

## The chief session

The chief session is one interactive session of a host with the skill `chief`, in a tab `Chief`. The
daemon keeps it as it keeps the coordinator session (`engine/lib/coordinator/session.ts`). It has the
record `daemon/chief.json`, a start barrier, the takeover, and no resume. Its tab sets
`CELETIS_CHIEF=<token>`.

**The forms.** `celetis chief` (`engine/chief.ts`) and its other forms send one request each to the
daemon (`engine/lib/chief/chief.ts`). The row of `chief` in [The
commands](../plugins/celetis/docs/commands.md) gives the lines and the exit codes. `celetis chief`
opens the coordinator session first. When that start fails, it opens no chief.
`celetis chief --auto` opens both sessions in the start mode `auto`. It then turns auto mode on. It
also records that the maintainer left. When auto mode goes off before that record, it exits 3 and says
that the two are not together. The command `celetis sauron` prints the eye and sends the same request
(`engine/lib/chief/request.ts`). `celetis daemon status` names the chief session.

**The caller of `chief --auto`.** Only a person runs `celetis chief --auto` and `celetis sauron`. In an
agent session, both exit 3 before they send a request to the daemon. An agent session is a process
with a non-empty value in the session variable of a host, for example `CLAUDE_CODE_SESSION_ID`. This
guard stops an agent that runs the command, but not a program that removes the variable from its
environment.

**The duty of the chief.** `daemon/duty.json` (`engine/lib/chief/duty.ts`) says whether the chief
stays at work. Its states are `home`, `wanted`, and `stopped`. It holds the selection of the last
open. It also holds the time of each open by the daemon. The field `together` says whether auto
mode came on with the chief. `createChief` is its one writer. The daemon looks at the record and at
the chief process each 2 seconds:

- **`wanted` with no chief.** The daemon opens the chief and the coordinator again, with no change
  of the focus, in the start mode `auto`. It writes the time of the open before the open. After a
  failed open, it waits at least 60 seconds. An open by a person counts no time. With no live
  chief, it also sets the count to 0.
- **3 opens in 24 hours.** The next end sets `stopped`, and the daemon opens the chief no more. The
  coordinator gets one note, and one more after each start of the daemon. The log and
  `celetis daemon status` give the line. Only `celetis chief` or `celetis chief --auto` opens the
  chief again.
- **`home` with a live chief.** The daemon sends the exit request of the host after a turn ended.
  It sends it again after the grace when the session still lives. A chief with the mark of an open for
  one item stays until its items end.
- **`home` with no chief.** The daemon opens the chief only for an item of a channel ("The open for one
  item" in [The channel](#the-channel)).

`celetis chief end` sets `home`. An `/exit` in the tab does not: the daemon then opens the chief
again. Only a definite end of the process counts: a failed read opens nothing. The same holds when a
start of the daemon cannot read `chief.json` or `coordinator.json`. The log names the file one time,
and the stage is `closed`, because the daemon sees no chief. An open by a person replaces the record.
It does not end a session of the old record.

A start of the daemon that takes no work over is `COMPUTER_RESTARTED` in the record. A live chief
with no `duty.json` gets the state `wanted`, unless it has the mark of an open for one item. With a damaged `duty.json`, the daemon starts, opens
nothing, and keeps the file, and each form that reads it exits 6.

**The resume after a failed run.** An auto run that ends with a code other than 0 while auto mode is on
goes into the field `failures` of `duty.json` (`RUN_FAILED`). It holds the issue, the step, the cause,
and the error class. A run with no known cause has `null` for both, and the reason of its end as the
detail. The field `autoStop` gives the reason of the last end of auto mode. It is `run` for a failed
run and `error` for an internal error. An internal error keeps its mark, also when a run fails after
it.

`chief resume` turns auto mode on again with the saved selection. It checks and starts in one serial
section, so two calls start one loop. It exits 3 in each of these cases:

- `together` is `false`.
- Auto mode is on or still ends.
- `autoStop` is not `run`.
- Two entries of `failures` have the same cause and the same error class.

`failures` stays over a resume. It becomes empty when a person turns auto mode on or off, and at `celetis chief --auto`. A start of the daemon that takes no work over empties it too. When a person turns auto mode off, or at such a start, `together` also becomes `false`.

When auto mode is off after a failed run or an internal error, the daemon types one note into the
chief tab. The note names each failed run and says whether a resume is possible. A new chief session
gets the note again, and so does a live chief after a start of the daemon. The note holds no detail
text of a run: `chief status` gives it.

**The usage limit.** This part applies while the chief is `wanted`. The last turn of one of the two
sessions can end at a usage limit. The daemon then types a note into that session each 60 minutes. A
failed read of the usage keeps the last answer, so the 60 minutes go on. The time of the last note
is only in memory, so a restart of the daemon starts the 60 minutes again.

**The record of the decisions.** `daemon/decisions.json` (`engine/lib/chief/decisions.ts`) holds each
saved answer and each open entry. An entry is an `answer` or an `order` with the authority `chief`. A
`coordinator send --as coordinator` while a chief lives is an entry too. The record stays over a
restart of the daemon and of each session. With a damaged record, each form that reads it exits 6 and
types nothing. `chief told <id>` accepts an ID that is closed already. It exits 3 only for an ID that
was never given.

**The answer.** `chief answer` saves the text before it types the ready line into the coordinator
session. A definite refusal of that paste removes the save (exit 3). An unknown outcome keeps it
(exit 6). A refused new answer can leave an earlier one saved. The refusal line then ends with that
fact and the authority of the earlier answer. `coordinator deliver` types the saved text one time.
An answer to an ended turn holds the number of that turn. When the run works again, or a later turn
ended, `coordinator deliver` drops the answer with its open entry and exits 3. While the run works, an
answer with the authority `chief` is refused with exit 3, and nothing is saved. The words of the
maintainer can steer a session that works: such an answer has no turn, and it is delivered.

**The texts to the two sessions.** `chief order`, `coordinator pass`, and `chief answer` refuse a
dialog with exit 3. After an end of the board, they refuse each text for that session with exit 3. The
refusal ends when the record ends or 10 seconds pass.

**The note.** The daemon types a note into the chief tab when the coordinator session ends. A daemon
that starts with a live chief and no live coordinator session types the note too.

**The questions of a step.** A step that starts while the duty is `wanted` gets the line `- chief: yes` in its header, so it asks its questions as text. On Claude Code, the start removes the
question tool, and `specify` gets the step text too. A step of an issue with a link to an entry of
`channels` gets the same line with no duty. A new step, the next step of a run, and a quota retry each read the duty again. The engine saves the flag as `chief` in the
session record. So `run resume <n>` starts the session with the same line and arguments, also after
the chief ended. The lane `quick` and `assist` get no line.
The run kind `accept` gets the header of `acceptHeader` with this line and has no session record.

**The start mode.** The record of each of the two sessions names its mode in `mode`. The command
`celetis chief` opens in the mode `user`. This is the permission mode of the user. The form
`celetis chief --auto`, an open by the daemon, and `celetis chief coordinator` use the mode `auto`.
Only the Claude Code adapter has a start mode, so a session of another host keeps the mode `user`. A record
with no `mode` has the mode `user` too. The chief session has a usage capture as the coordinator
session has.

**Limit.** In a permission mode that asks for each command, a send of the chief or the coordinator
waits for the maintainer in that tab.

## The channel

An entry of `channels` in `.celetis.yaml` lets the chief session ask the maintainer on a work item of
another tracker. The act `issue <n> channel <url>` links an issue to its work item. The desk
(`engine/lib/channel/desk.ts`) of the daemon posts the comments, reads the replies, and closes the
questions. Only `engine/lib/channel/azure.ts` knows the server. The daemon reads `channels` from the main
checkout and the key from `AZURE_DEVOPS_EXT_PAT` of its environment. It writes the key to no file and
no log. With no key, it starts as usual, and `chief comment` exits 3.

**The record.** `daemon/questions.json` (`engine/lib/channel/questions.ts`) holds each comment of the
daemon with its reference, its wait, and its post. It also holds the replies of the maintainer and the
ends of runs with a hold. It holds the notes that no chief session has yet, and the opens of the chief for
each item. A closed question stays in a list until the daemon told each other wait that the work item is
free. The list keeps the runs that a pass could not read, so one such run delays no other note. The desk
is its one writer. A question or a notice keeps the work item and the account of its first post, also when its entry leaves
`channels`. A closed question leaves the record after 24 hours. With no `channels`, the daemon makes
no request and no record.

**The comments.** `chief comment` has three forms:

- **`--question`** is for the ended turn that waits. A wait has at most one question, and a work item
  has at most one open question.
- **`--notice`** tells that a run waits or ended with a hold. The daemon adds the fixed sentence that a
  reply does not reach the run or does not release the hold. A dialog always gets the first sentence, also
  with a hold.
- **No option** is a reply under the newest question.

The command writes the row to the record and answers with the reference. The post comes later. The
daemon reads the link again before each post.

**The post.** The daemon writes `sentAt` before the request. So a stop or a failed write of the result
never causes a second post without a look:

- **A refusal** fails the post. It is a 4xx, a read that the server refused, a missing key, or a link that
  no longer names the work item. The note says that nothing was written. After an earlier post with an
  unknown outcome, the note says that the comment of that post can still appear.
- **A wait** that the server asks for (`Retry-After`) sends no request. The post stays in the record, and
  goes out after the wait. After 10 minutes of waits, the post fails as a refusal.
- **An unknown outcome** can leave a comment on the board. It is no answer, a 5xx, a stop of the daemon, or
  a failed write of the result to the record. After 30 seconds, the daemon looks for the reference in the
  comments. When the look does not find it, the daemon posts one more time and looks again. A second miss
  fails the post.
- **No answer to a read for 10 minutes** fails the post. After a sent post, the note says that the
  comment can be on the board.

A new `chief comment --question` for the same wait after a failure keeps the reference and starts with
a look.

**The replies.** The daemon reads the comments of a posted question each 30 seconds, also for 24 hours
after the question closed. A comment counts when the account of the maintainer wrote it and edited it
last. The first comment of another account gets one fixed reply. A comment with the footer of the daemon
never counts. The first late reply gives one note, and each later one gives no note.

**The close.** A question or a notice closes as `delivered` after a definite send of an answer. It closes as
`moved` at another turn number, and as `ended` when the run or its terminal ended. A failed read closes
nothing.

While a question of an issue is open, only the maintainer answers for that issue. Then `chief answer --as chief` and
`coordinator send --as coordinator` exit 3. The form `coordinator deliver` also exits 3 for a saved
answer of the authority `chief`. That answer stays saved until an answer of the maintainer replaces it.
Until the daemon read the record once after its start, a question can be open. So a record that it cannot
read makes these three commands exit 6 for each answer, also of the maintainer, and nothing is sent.
The forms `chief comment` and `chief comments` exit 6 too. The daemon tries the read again each 30
seconds.

**The notes.** The daemon types a note into the chief session for a post, a failed post, a reply, and a
work item that is free again. A note holds fixed words, the issue, and the reference, never the text of a
comment. It leaves the record only after the daemon typed it. A new chief session gets one note with each
open question and each reply that is not handled. The daemon types no note before it read the record.
`chief comments <n>` gives the texts.

**The holds.** The daemon keeps the end of a run in the record while its issue has a hold. It reads
the hold again each 5 minutes and drops the end when the hold is gone.

**The open for one item.** In the duty state `home`, the daemon opens the chief and the coordinator for an
item of an issue with a link. An item is one of these:

- A run waits with an ended turn or a dialog, or it ended with a hold. The wait has no question and no
  notice yet. A run at a usage limit gives no item. A run of the kind `resume`, `assist`, or `accept`
  gives an item only for a dialog, because a person sits at it.
- A reply of the maintainer to an open question is not handled.
- A post failed, and no session got the note.

The open changes no focus and uses the start mode `auto`. The daemon writes the count of the item before
the open. Each item gets at most 3 opens, and these opens do not count in `opens` of the duty. After a
failed open, the daemon waits at least 60 seconds.

The record of each session that the daemon opened so has the mark `errand`. The mark stays over a restart
of the daemon. The field `errand` of `chief status` and `coordinator status` gives the issues that still
need this chief, or `null` with no mark. The daemon sends the exit request to a marked chief when no item, no note, no
open post, and no saved answer is left. A marked coordinator ends after its chief. A coordinator with no
mark stays. The command `celetis chief` removes both marks, so these sessions stay as the normal ones. The
command `celetis coordinator` removes the mark of the coordinator only, also while the chief has its mark. The
command `celetis chief coordinator` removes the mark of the coordinator only when the chief has no mark.
The command `chief end` ends the chief, and the daemon opens it again only for an item with fewer than 3
opens.

The daemon reads the link of an issue only while its run waits or its end is in the record. It keeps the
answer for 60 seconds. A failed read opens and ends nothing. The same holds for a run whose state the
daemon does not know yet after its restart.

## The message router

The message router tells a running session of a lane about each landed change that touches its work.
The daemon writes the mail (`engine/lib/message-router/message-router.ts`). A check in the session
delivers it. The section "The message router" of the
[Claude Code](../docs/hosts/claude-code.md#the-message-router) document and of the
[OpenCode](../docs/hosts/opencode.md#the-message-router) document gives the check and the registration
of that host.

**The session folder.** Each registered session has the private folder
`celetis-message-router/<session id>/` in the Git folder of its lane worktree:

| File | Writer | Content |
| --- | --- | --- |
| `session.json` | The first check | The host, the session, the lane, the start mark, and the path of the session record |
| `mail.json` | The daemon; a delivery removes it | The entries that wait for the session |
| `told.json` | The daemon | The commits that got an entry (`told`), and the closed commits (`closed`) |
| `mail.refused.json` | The check | A mail that the engine could not read |
| `record.jsonl` | The OpenCode plugin | The tool calls and the tool results of an OpenCode session, with mode 0600. It is the session record of that host |
| `write.lock` | The daemon and the check | The lock of the mail and of `told.json` |

**The pass.** The daemon starts the first pass at its start, and each next pass 2 seconds after the end
of the last one. A stop of the daemon aborts a pass. Each pass looks at each folder with a
`session.json`. A session is due when one of these values is new since its last compare:

- the tip of `origin/<lane base>`
- the head of the lane
- the file or the size of the session record

Each compare reads the lane base again. A new daemon has no last compare, so each session is due in its first pass.
The router fetches nothing: it sees a change when `origin/<lane base>` moves in this repository. It skips a
session with no session record, no lane branch, or no lane base, and closes no change for it.

**The compare.** The router reads each commit from the start mark to the tip of the lane base, with no
merge commit. So on an epic base, each landing counts alone. It leaves out each commit of `told.json`,
and each generated file (`linguist-generated`). It also leaves out each landing of the issue of the lane
itself. It writes nothing for such a landing, because the landing can remove the session folder at the
same time. It compares the rest with the tool calls and the tool results of the session record
(`engine/lib/message-router/compare.ts`). An entry has one of two levels:

- **Full.** The change replaced a line that a tool result showed, and the record names its file. The
  line has 30 or more characters. The compare ignores quotes, backslashes, backticks, and the width of
  white space. The entry gives the place, the old lines, and the new lines.
- **One line.** The change touched a file that a tool input names, or it is of an issue that the
  session viewed. The entry gives the names only.

The files `AGENTS.md` and `CLAUDE.md` in the root count as read and used by each session.

**The closed changes.** A closed change gives no later entry. The router closes a change with no link that
the lane already has. While the last row of the record is half written, it closes no such change. A change
that the lane does not have stays open, and the router compares it with each later row. So a later read of
the old text still gives an entry.

**The log lines.** Each line starts with `daemon: message router:` and holds no text of a session:

| Line after the start | When |
| --- | --- |
| `<session> <lane>: #<issue> <commit> full` (or `line`) | One time for each entry that goes into the mail. A commit with no issue has no `#<issue>` |
| `<session> <lane>: no tool call in the <n> rows of the session record` | One time, when a change is open and 10 or more rows hold no tool call that the router can read |
| `<commit>: cannot read the whole change` | One time for a commit whose change Git could not return |
| `<session>: <error>` | A failed compare of one session, one time until a compare of that session passes |
| `<error>` | A pass that failed whole |

**Limits.**

- The folder of an ended session stays until its worktree goes. Until then, the router still writes
  mail into it.
- The text of a merge commit gives no note.
- A line that a tool cut does not match.
- A change whose patch Git cannot return gives at most a one-line entry, and the log names its commit.
  The router does not close such a change as a change with no link, so a new daemon reads it again.

## A stop of a run

A `run` or `queue` form has nothing to stop ([Start the
script](../plugins/celetis/docs/workflow.md#start-the-script)). `celetis daemon stop` detaches every
run ([The master daemon](#the-master-daemon), "The stop"). A session whose barrier the run released
stays open in its tab and keeps the issue lock until it exits, so leave it with `/exit`. Before the
release, the run closes the tab.

**The Stop of a run.** The request `POST /halt` (the board Stop) ends the session of one run of the
daemon. A run in `slot-wait` has no session: a Stop takes it out of the line and ends it with the
outcome `stopped`, and nothing starts.

A Stop refuses, and changes nothing, in these cases:

- No run of the daemon holds the issue (close its tab, then use Set aside).
- A landing of the issue runs (wait, then stop again).
- The terminal of the run is another one (the card is stale).
- The run has no session that runs now.
- The host is Codex, which has no proved end (close its tab, then use Set aside).

The file `engine/lib/daemon/server/requests.ts` holds the order and the lines.

An accepted Stop sets the stop flag of the run (the key `stop` of the run record),
marks the run `stopping`, closes the tab, and proves the end of the attempt (step 2 of [Usage-limit
recovery](#usage-limit-recovery)). It records the event `attempt-signalled` for the processes that
it signalled. A process on the terminal that the proof first sees after the tab close is only
counted, unless its environment carries the attempt marker.

The flag wins over each session end: when the session ends (any exit code) or the usage watch
reports a block, the run proves the end and writes no recovery record. A proven end removes the
start folder, adds the issue to the `set-aside` file, records no no-progress row, starts no next
step, and ends the run with the outcome `stopped`; a queue run gets the queue state `error`. An
unproved end adds no set-aside row. It keeps the issue lock until the daemon stops, and its line
tells you to end the running processes, then restart the daemon. While the run is `stopping`, `POST
/land` of the issue refuses.

When the session has not ended 60 seconds after the Stop request, the daemon clears the flag, closes
the held job, restores the state of the run, and the run goes on. A successor daemon that adopts a
record with the flag keeps the flag, does not close the tab again, and clears the flag at the rest
of the 60 seconds. A session that ended while no daemon ran ends as a Stop. So does a record with
the flag and no session, or a session that did not start: the run adds the issue to the `set-aside`
file and starts no step. A usage block that arrives while the flag is set waits for the session end.
When the flag clears first, the run handles the block as a usage-limit recovery.

## The agent of each start

At each start, the daemon reads the effective order, the main config, and the per-host usage records
again. The effective order is `agents.order` of `.celetis.local.yaml` of the main checkout, else of
`.celetis.yaml` ([Agent selection and model setup](../plugins/celetis/docs/configuration.md#agent-selection-and-model-setup)).
When `agents.steps` names a preferred agent for the step and the effective order includes it, that
agent comes first. The default choice takes
the first host of that order that the project is wired for and that has no active block. An explicit
choice keeps its host and ignores the preference. A preferred agent that the project is not wired for
stops the start, also when it has a block, and no next agent is tried. The preflight and the contract check of the selected host run after the selection. A
missing executable or another setup error of a preferred agent stops the start, and no next agent is
tried. The remedy is a local exclusion of that agent in `.celetis.local.yaml`.

Each step session gets a usage attempt. A Claude step gets attempt-local `Stop` and `StopFailure`
hooks through `--settings`. The hooks run with no shell, so they run on Windows with and without Git
Bash. Each hook starts Bun with `BUN_RUNTIME_TRANSPILER_CACHE_PATH=0` and `DO_NOT_TRACK=1`. On macOS
and Linux it sets them with `/usr/bin/env`, and on Windows with a `bun -e` wrapper. That wrapper
itself runs with the `DO_NOT_TRACK` of Claude: the value of the person when a launcher recorded it,
else `1`. The hooks run
`git`, so `git` must be on the `PATH` of Claude, else the host records no usage.
The daemon reads a Codex step through `thread/read` and `thread/turns/list` after it saves its
verified ID. The daemon acts only on the observation of its own attempt, also when the shared record
keeps a newer attempt.

## Usage-limit recovery

On Claude, a refusal is a `StopFailure` with `rate_limit` and the text of a plan limit. The plan
limits are the session, weekly, 5-hour, Opus, Sonnet, Fable, and general usage limits. The block
applies to the whole host, also for the limit of one model family. A spend limit and a generic HTTP
429 are no refusal: the session stays open, and no wait starts.

Only a daemon-owned step with the default choice continues on another agent. A confirmed refusal of
an explicit host is recorded; that session stays open, and no other agent starts. After a confirmed
refusal of the default host, the daemon:

1. Saves the block, writes `<git common dir>/celetis/recovery/<n>.json` with the state `recovering`
   (`engine/lib/run/quota-recovery.ts`), and stops the job of the step end.
2. Ends only its own attempt, with each process of it
   ([ADR-0113](../docs/adr/0113-the-attempt-end-ends-each-process-of-the-attempt.md);
   `engine/lib/run/attempt-end.ts`). The barrier gives the host `CELETIS_ATTEMPT=<attempt id>`, and
   each child inherits it. A resume session also gets an attempt ID in its run record, so a Stop
   proves its end the same way. Codex has no proved end on either platform, so its result is always
   `unverified`.

   On macOS and Linux, the members are the processes of the tree under the barrier, the processes
   with the attempt entry in their environment, and the processes on the controlling terminal of the
   tab outside the tab shell. The daemon, the tab shell, the barrier, and PID 1 are never members.
   After the exit request, a grace, and SIGTERM, the daemon ends each member that still runs, so a
   writer that left the tree, as with `cmd &` or `nohup`, still ends. The result is `unverified` for
   a session with no controlling terminal, a missing marker, a failed process read, and a member
   that still runs after the final read. A process whose two `ps` views differ and whose text holds
   the entry is only counted. The check cannot see a process that leaves the tree and the terminal
   and whose environment `ps` cannot show: one that clears the entry, or a macOS platform binary
   such as `/bin/sh`. No Linux run has proved the Linux terminal names (`pts/<n>`).

   On Windows, the members are the processes of the job of the barrier ([The session
   tab](#the-session-tab)). A Stop opens the job before it closes the tab. When the first read holds
   no process other than the barrier, the attempt is quiescent. Else the daemon ends the members, or
   the whole job when the barrier has ended; a Stop sends no exit request. When the barrier does not
   run at the start of a recovery check, the daemon ends no member and waits for the members to end.
   A barrier that has ended gets no exit request.
   A job that cannot be opened, a failed read, and a member that still runs give `unverified`. The
   check cannot see a process that a broker starts outside the job, for example a scheduled task or
   a WMI process.
3. On `unverified`, starts no other agent. The tab stays open, and the run keeps the issue lock. The
   daemon stops with a line that names the reason, the running PIDs, and the native resume command
   of the session from the main checkout.
4. After proof, archives the session record ([Sessions](#sessions)) and binds the one dirty lane of
   the issue: its path, branch, HEAD, and a digest of its status, diff, and untracked files. Two or
   more dirty lanes give no binding.
5. Reads the issue again. When the record, the live daemon, the issue lock, the attempt, and the
   lane binding all match, the bound lane does not stop the read. A dirty main checkout, another
   dirty lane, a changed branch, HEAD, or digest, and an unresolved merge, rebase, cherry-pick, or
   revert still stop it.
6. Starts the same step again on the next eligible host of the effective order of the step, when the
   decision is the same step with the same spec digest and `## Plan` comment. The first
   authorization of the start still holds, so the skip, no-progress, and gate checks do not apply to
   this retry. A changed spec or plan of that step stops. A new step follows the normal checks, its
   gate included.

The retry session gets `CELETIS_RECOVERY`, the attempt ID, in its environment, and `- recovery: yes`
in its header. A `specify` session with no step text gets no header line at its retry. `worktree`
validates the recovery record again ([the lane
worktree](../plugins/celetis/references/procedures/worktree/worktree.md)). A normal end of a session removes
the recovery record. The next step computes its own effective order, so a recovered preferred host
takes the next step. A preference change or a recovered block does not stop a session that works.

## A failed run

The usage hook of a Claude step session or resumed session records each `StopFailure` of its
attempt, except `rate_limit`, which stays the usage-limit recovery above. The capture folder of the
attempt holds `failures.json` (the hook is its only writer) and `retries.json` (the daemon is its
only writer), each with mode 0600 and its last 64 entries. An unreadable `failures.json` reads as an
empty list, and the next write of the hook replaces it. An unreadable `retries.json` stops the
automatic retries: no retry is due, the run types nothing, and the daemon does not write the file. A
`Stop` after a failure records a success, which ends the failure series. A second retry entry with
the same failure and kind replaces the first. A press entry that is sent or of unknown result starts
a new series; a skipped press entry does not, so the cause stays.

`engine/lib/failure/failure.ts` maps each `error` value to a cause and each cause to its actions
(Resume, Start fresh). A Codex step never gets Start fresh. Codex and OpenCode steps have no failure
and retry records: each of their failures has the cause Unknown. Only a provider fault retries by
itself, twice, with the text `Continue.`. A third provider fault, a skipped retry, or another cause
in the same series stops the retries. On Claude Code 2.1.332, a 400 `invalid_request_error` gave the
`error` value `unknown`, not `invalid_request`, so it gets the cause Unknown ([the Premise proof of
#372](https://github.com/ddinkov10/celetis/issues/372#issuecomment-7253779434)). Other 400 bodies
are unverified.

While a step session or a resumed session is live, the run reads the two files and shows the open
failure as `failure` of its status row. At the due time of a retry, the run types `Continue.` only
when the terminal is `idle`, `done`, or `error`. It records the result before and after the send, so
it never types the text twice. At `working` or `blocked`, it types nothing and records `skipped`,
which stops the retries. A Stop request, the exit request, and the end of the watch also type
nothing. A daemon that takes over a run keeps the count and the time of its retries.

The run writes the end of a step attempt once, after the resolve that follows the session end. When
the next step is still the step of the session, an open failure or a nonzero exit gives the outcome
`failed` with its cause, and the no-progress row of the step, so auto mode and the queue skip the
issue. A session that ended after the issue moved on keeps the outcome `exited`, and its failures
are history only. A session with no saved turn ends as `failed` at once, with no resolve. A failed
resolve, and a failed act of the session end, end the attempt as `exited`. When the daemon ends
before the resolve, the attempt stays `open`. A resumed session ends its attempt in the same way,
with the saved step as the step of the session; a failed read of the failures or of the resolve ends
it as `exited`. An assist session has no usage hook and no failure watch.

**The presses.** The board sends Resume as `POST /continue` and Start fresh as `POST /fresh`, with
the terminal of the card or `null`. One press of an issue runs at a time. When a run of the daemon
holds the issue, the press is for its live session, and the daemon refuses it when the host is Codex
(Start fresh only), the terminal of the run is another one, the run is `stopping`, its row has no
`failure`, an automatic retry waits, or the actions of the cause lack the press. With no such run, a
press with a terminal is for a session that ended and refuses as a stale card.

- **Resume of a live session** types `Continue.` in the sequence of the terminal, as an automatic
  retry does, and records a `press` retry entry. It types nothing when the open failure changed to a
  cause with no Resume or to a waiting retry. When the terminal works or shows a dialog, it refuses:
  answer it in its tab. A send with an unknown result refuses too, and the text can be in the
  session, so read the tab before another press.
- **Resume with no live run** (terminal `null`) refuses as a stale card unless the newest attempt of
  the issue is `failed` with a cause that has Resume. It is then `POST /resume`.
- **Start fresh of a live session** sets the stop flag of the run with the cause of its row (`fresh`
  of the key `stop`), and the run ends the session as a Stop does. With a proved end, the run writes
  the end `failed` with that cause, copies the session record to the archive of the issue, and ends,
  with no set-aside row, no no-progress row, and no recovery record. An `unverified` proof ends the
  run and keeps the issue lock, as for a Stop.
- **Start fresh with no live run** reads the newest attempt of the issue. It refuses when that
  attempt is not `failed`, when its host is Codex, and when its cause has no Start fresh. Under the
  issue lock, it copies the session record to the archive under the ID of that attempt, then starts
  a run of the issue as `POST /run` does, with the host of that attempt as the explicit host and its
  step as the authorized step. The first resolve of that run has no no-progress, step-skip, or gate
  check; the lane and dirty-tree checks apply. When the next step of the issue is another step, the
  run starts nothing.

## A session that ended while no daemon ran

The master daemon applies the same steps to a usage block that it reads after the session ended,
with another proof in step 2. The barrier and its process tree are gone, so the daemon sends no exit
request. The members come from the run record, which keeps the PID of the tab shell and the terminal
name of the barrier: each process with the attempt marker in its environment, which the daemon can
signal, and each process on that terminal outside the tree of the tab shell, which it only counts. A
control child with a new `CELETIS_ATTEMPT` value must show in the read, else the result is
`unverified`. A failed process read, a member that still runs after the final read, and a record
with no tab shell or terminal give `unverified`; else the result is `quiescent`. The proof cannot
see a process that left the terminal and whose environment `ps` cannot show. When the barrier of a
live refusal ends before step 2 reads it, the daemon uses this proof with no tab shell, so the
result is `unverified`.

On Windows, the job ends with the barrier, so a session that ended by itself leaves no job to read.
At the exit of the host, the barrier writes the file `job-empty` of its start folder when its job
holds no process other than the barrier. On this path, and for a live refusal whose barrier ended
before the daemon opened the job, the proof is `quiescent` when the barrier is gone and that file
exists, else `unverified`. So a process that outlived the host keeps the result `unverified`, also
after it ended.

## Exhaustion

In one cycle, the daemon attempts each included host at most once. When no host can start, it keeps
the issue lock, writes the state `waiting` with a new wait ID, and prints one line that names each
host with its reason and its reset (or unknown), the wake time, and the Retry command `celetis run
retry <n> <wait id>`. Only a supplied future reset sets a wake, at the earliest one. The daemon
starts one new cycle at the deadline, after Retry, or after a newer accepted observation of an
included host has no block. A clock change can move the wake, but it cannot make a loop. `run retry`
writes one wake request for the live waiter of the issue; a repeated request with the same ID is one
cycle. Another wait ID, no wait, or a run that stopped refuses; Retry never starts a run. When the
daemon cannot read the daemon of the wait, Retry refuses with exit 6. Retry lets
that cycle attempt blocked hosts once each in the effective order of the step, and keeps their
records. A stop of the daemon ends the wait loop and its wake. The record stays and authorizes
nothing until the next daemon takes the wait over ("A quota recovery"). A new start of the issue
that is no takeover removes the record and evaluates the issue again.

## Guards

[Personal landing permission](../plugins/celetis/README.md#personal-landing-permission) of the
plugin README, and [Claude permissions:
`.claude/settings.json`](../plugins/celetis/docs/setup.md#claude-permissions-claudesettingsjson),
[OpenCode permissions:
`opencode.json`](../plugins/celetis/docs/setup.md#opencode-permissions-opencodejson), and [Codex
permissions:
`.codex/rules/celetis.rules`](../plugins/celetis/docs/setup.md#codex-permissions-codexrulesceletisrules)
of the setup document, are the source for the rules and their checks. Claude uses
`.claude/settings.json`; Codex uses a trusted `.codex/rules/` configuration. Both cover the current
bare and explicit-host landing forms and restrict direct `gh pr merge`. OpenCode lands no change;
the project policy of `opencode.json` denies direct `gh pr merge`. The plugin does not grant
permissions. Retain each product project's own restricted acts.

The landing script holds the landing guard of the issue for each caller: a session, the maintainer
in a shell, and the hotfix checklist
([Branches, PRs, merge](../plugins/celetis/docs/issue-tracker.md#branches-prs-merge)). The main and
lane checkout guards apply on both hosts. For an issue with the label `lesson-check`, the landing
also reads the lessons of the project at the tip of the lane branch. It refuses with exit 4 when no
lesson has a newest review with the follow-up `verified` or `not-needed` and the reference `#<n>`. A
lesson that the title names and that is retired with no current replacement needs no record. The
landing makes this check before it holds a change, and again before the change goes to the lane
base.

After the close of its issue, a landing on the trunk opens at most one issue, for a due lesson. A due
lesson is active, and its newest review proposes a check for three or more of its incidents. No issue
covers a due lesson. The code is `openLessonCheck` in `engine/lib/landing/lesson-check.ts`. [A
landing](../plugins/celetis/docs/workflow.md#a-landing) gives the rules and the lines. The landing
reads the check issues and creates the issue under the file lock
`<git common dir>/celetis/lesson-check.lock`. So two landings of one clone do not create at the same time. The lock
has no wait: a landing that finds it held goes on with no line. Two clones share no lock, so they can
open two issues for one lesson.

Host rules do not inspect the commands inside an allowed script or enforce every alternate
command spelling. Codex prefix rules govern requests outside its sandbox; they do not create a
stronger sandbox.

## Sessions

The hc terminal of each session tab, also a resume tab, has the label `celetis.link` with the value
`#<n> <step>`; the tab of an assist run has the value `#<n> assist`. The label links the live card
to the issue on the board. It is not the saved session ID, and the tab name is not either.

From the main checkout, `celetis --agent <host> run resume 402` asks the daemon to resume. The
daemon run holds the shared issue lock until the session exits. Under that lock, it validates the
current record for #402 and opens its exact host and session ID at the level of the record. The
resume passes no model. On the Anthropic API, Claude Code keeps the model of the transcript, unless
`ANTHROPIC_MODEL` is set in the environment of the daemon. No `gh` call, completion job, or update
runs during resume. A missing or invalid record stops with a recovery action. A record with no
verified ID directs you to `claude --resume` or `codex resume --no-daemon`, by its saved host. Exact
run resume needs a verified session identity and a saved turn, which the daemon saves for each step
session that it starts. A resumed session stays open until you leave it.

The record at `<git common dir>/celetis/sessions/<n>.json` (`engine/lib/run/session.ts` holds the
schema) is written atomically, and its `effort` is the level that the daemon requested after the
Codex clamp. Before the daemon uses or replaces a current record, it converts a valid older record
under the issue lock and keeps the original bytes in an immutable sibling backup (a schema-1 record
gets the `effort` `high`, which does not describe the effort of the original session). An
unsupported schema, an invalid issue number, and invalid data stop without replacement. Before a
usage-limit recovery replaces this record, the daemon copies it unchanged to `<git common
dir>/celetis/sessions/<n>/<attempt id>.json`. An interrupted archive is completed: a copy that holds
only the start of the record is written again. Resume reads only the current record.

The daemon supplies the identity, not the terminal; a label or a tab name is never an identity
([ADR-0058](https://github.com/ddinkov10/celetis/blob/main/docs/adr/0058-herdr-core-hosts-the-agent-terminals.md)).
For a Claude step and an OpenCode step, the daemon chooses the ID (OpenCode creates the session with
it before the tab opens). For a Codex step, the daemon takes the one thread of the app-server
`thread/list` whose `cwd` is the main checkout, whose `createdAt` is at or after the step start, and
whose `preview` is the exact step prompt. No match means that the thread is not there yet. Two or
more matches are an invalid identity. The saved turn is verified by host: for Claude, a current
saved user turn with matching ID, cwd, and launch time; for Codex, `thread/read` and
`thread/turns/list`, with no resume and no model turn; for OpenCode, as
[OpenCode](../docs/hosts/opencode.md#the-daemon), "The session check", says.

If startup has not verified identity and a saved turn after 60 seconds, the daemon prints one
warning, on each host, that tells the person to check setup prompts in the tab of the session.
Verification continues while the foreground runs, until a saved turn verifies, an invalid identity
ends the watcher, or cancellation stops it. A late verified turn enters the normal completion checks
without a restart. An invalid identity ends the watcher with the startup error and the last 40 lines
of the terminal. A failed write of the record ends the watcher too, and the startup error names the
cause and the repair. A foreground exit without a verified saved turn also reports the startup error,
unless an earlier terminal failure already reported it. The exit ends the attempt as `failed`, with
the cause Setup fault (no start) for Claude and Unknown for another host, and writes the no-progress
row of its step ([A failed run](#a-failed-run)). A record with a null ID cannot be used for exact
run resume.

## The attempt record

The daemon writes one record for each session attempt of an issue, for a later session or a person
to read. The record is local and has no network part. The file is `<git common
dir>/celetis/attempts/<n>/<attempt id>.json` (folders 0700, files 0600). The daemon is the only
writer. It writes the file atomically when the attempt starts, when it ends, and when its use is known.
The schema is in `engine/lib/attempt/attempt.ts`. `end.at` is the time when the daemon recorded the
end, not the session end. Only a record of an earlier engine has the outcome `no-saved-turn`: this
engine ends a session with no saved turn as `failed` ([A failed run](#a-failed-run)). `not-started`
means that a takeover proved that the start barrier was never released; else the attempt stays
`open`. `open` means only that the daemon recorded no end, not that the session still runs or that
it crashed. A failed write does not stop the run; it records one `workflow` entry named
`attempt-record` in the event record. `celetis --agent <host> attempts <n>` prints the table of one
issue ([The commands](../plugins/celetis/docs/commands.md) gives its lines and exit codes).

After the end, the daemon reads the session one time and adds the optional field `use`:

- `sessionId` is the session of the attempt.
- `costUsd` and `tokens` are the totals that the host gives. For Claude Code they cover the child agents
  too, and the cost is the list price, not the bill of a subscription. For OpenCode they are the sum of
  the answers in the export of the session. The cost is `null` when the host gives no cost, or when it
  cannot price a model. An OpenCode cost of 0 with tokens is `null` too.
- `waits` holds the times when the session waited for a person. `null` means that the session does not
  show them.
- `children` holds the name, model, times, and total tokens of each child agent. The times are those
  of its first and last message. An empty list means no child agent. `null` means that the daemon could
  not read them, or that the host does not give them (OpenCode).

A record with no `use` means that the use was not recorded. This is so for an attempt of an earlier
engine, an attempt with no session, and each Codex attempt. It is also so after a failed read, which
adds one `attempt-record` entry and does not stop the run. The read has a limit of 30 seconds, and the
next act of the run waits for it.

The use of a resumed attempt covers only that attempt, not the earlier part of the session. Claude Code
keeps a cost counter, which a resume can continue. For a continued counter, the daemon subtracts its
last value before the attempt. `costUsd` and `tokens` are `null` when that value is missing. They are
also `null` when a Claude Code session has no cost line after its last answer, for example after a kill
([ADR-0226](../docs/adr/0226-the-attempt-record-holds-the-use-of-a-step.md)).

The limits: the record is in one clone, so another clone has none of it. No rule removes an old
file. A removed clone loses its record.

## The event record

Each Celetis process that detects a failure appends one entry to the event record of the user. A
later session reads the record with `celetis --agent <host> events [--after <id>]`. The record is
local and has no network part. All processes write one shared file under a lock
([ADR-0066](https://github.com/ddinkov10/celetis/blob/main/docs/adr/0066-one-shared-event-record-with-a-lock.md)).
The record holds failures only. The other entries go to the lifecycle log of the repository ([The
lifecycle log](#the-lifecycle-log)).

The record folder is `<base>/.local/state/celetis/` (`<base>` is `CELETIS_HOME` when it is set, else
the home folder; a relative `CELETIS_HOME` is an error of the record). It holds `events.jsonl`, the
one older file `events.1.jsonl` after the first rotation, and the lock file `events.lock`. The
folder has mode 0700 and belongs to the current user, and each file has mode 0600 (on Windows, the
mode rule does not apply). An entry is one JSON line (`engine/lib/state/events.ts` holds the fields,
the fingerprint, and the cut of a long line). The `host` comes from `--agent`, then
`CELETIS_SESSION_AGENT`, then `CELETIS_AGENT`, else `null`. The record holds no environment value.

The three kinds:

- **defect:** an error that is not a `HostError` ends a process or a run of the daemon, or a board
  request ends with status 500. An error that a top-level `catch` prints before exit 1 is also a
  defect with its stack.
- **refusal:** a process ends with a nonzero code and no defect. Usage errors, config errors, and
  results such as the exit 4 of `worktree` are refusals.
- **workflow:** the daemon or the board reports a failure and continues. Each such entry has a
  stable kebab-case `name` that its site in `engine/` gives, for example `run-exit`, `land-exit`,
  `no-progress`, `run-failed`, `provider-retry`, `attempt-signalled`, `board-request`, and
  `board-update`.

Each sub-command, the launcher before it replaces its process, the session-start child of the
daemon, and the update worker of the board record. The `build`, `verify`, `install-tools`, and
`events` commands, a product script that a Celetis process runs, and the host sessions do not. A
child process records its own failure, and a parent records nothing when it passes on the exit code
of a child unchanged. For a landing of the daemon, the daemon records the landing, and the `land`
client records only its own refusals; a direct landing records its nonzero end. A process that ends
with 0, 129, 130, or 143 writes no exit entry. A board request with status 4xx and the board health
reads are not recorded. The board does not repeat a failed update check on its own
([Start](board/README.md#start) of the board document), and a page read that fails each time gives
one entry for each read.

Each write takes an exclusive lock on `events.lock` and retries for 2 seconds at most. It appends
the whole line with one write. When `events.jsonl` is then larger than 5 MiB, the writer renames it
to `events.1.jsonl`, which replaces the older file, so the record is about 10 MiB at most. A record
that cannot complete changes no exit code, stdout, or other stderr text of the process; it prints
one line with the reason and writes no entry. `celetis events` takes a shared lock with the same
2-second bound. It follows no link and reads only a regular file that is private to the current
user: a link, a FIFO, another file type, or a file that is not private is an unsafe file, and the
command prints one `state:` line and exits 6 (on Windows, the read follows a link, and the mode rule
does not apply). It skips the incomplete last line of a file and reports another invalid line on
stderr. With `--after <id>` and no kept entry with that `id`, it prints all entries. It writes
nothing to the record, also not its own failures. The row of `events` in [The
commands](../plugins/celetis/docs/commands.md) gives its exit codes.

The record has these gaps:

- a stop of the native Claude Code entry hook (the native API of the hook has no file write);
- a refusal of the command entry hook, which exits 0;
- a failure that only an agent sees, such as a failed tool call (the skills `feedback` and
  `lesson` cover it);
- a rejected promise that nothing awaits (Bun 1.4.4 ends the process with status 1, but gives
  the `exit` event the code 0);
- a crash before the recorder loads, and a `SIGKILL`;
- the exit codes 129, 130, and 143;
- a process that an uncaught `HostError` ends, which records a refusal with an empty message.

Only macOS has runtime evidence. The `flock` exit path on
Linux, and `LockFileEx`, the rename over an existing file, and the exit handler on Windows, are not
checked.

## The lifecycle log

The master daemon appends one entry to the lifecycle log of its repository for each change of its
work that `engine/lib/daemon/lifecycle.ts` lists (it holds the fields and the types). A person or a
tool reads the log with `celetis --agent <host> daemon events [--after <id>]`, also when no daemon
runs. The log is local and has no network part
([ADR-0141](https://github.com/ddinkov10/celetis/blob/main/docs/adr/0141-the-daemon-keeps-a-lifecycle-log-of-its-own.md)).
The log folder is the daemon folder, `<git common dir>/celetis/daemon/`, which also holds
`daemon.log`. It holds the three files of the event record (same modes), and a repository whose
daemon never started has no log.

**The writer.** Only the master daemon writes. Its first entry is `daemon.started` with `seq` 1,
right after it takes the lock `daemon`. A daemon that does not get the lock writes nothing, so one
daemon writes at a time. The coordinator session, the board, the queue record, and the `land`
command with no daemon write no entry. A write follows the event record (the lock with a 2-second
bound, one whole line, the end of a partial last line, the rotation at 5 MiB), so the log is about
10 MiB at most and the oldest entries leave with the rotation. While a reader holds the shared lock,
a write and the daemon process wait up to 2 seconds. `seq` starts at 1 at each daemon start and
grows by 1 for each entry that the daemon tries to write; a gap means a lost write. The entry holds
no environment value, no `argv`, and no `cwd`.

The log has two state axes, and each has one writer site. **The machine state** (18 states, "The run
machine") comes only from the driver of the run, so the log holds each transition. **The
status label** (the `state` field of the status row) has eleven values and is the stable view. A run
that a takeover adopts gives no `step.started` for its live session in the log of the new daemon;
the daemon before wrote it. A detached run at a daemon stop gives `run.ended` with `end` `detached`,
and the successor continues the same run ID with `run.started` with `adopted` `true`. A detached
live session gives no `step.ended`.

**The landing entries.** A landing of an issue has `issue` set. A landing of a branch has `issue` `null`
and the field `branch`. A landing of `land --update` has `issue` `null` and the field `update`. The entry
`landing.waits` names the landing ahead in `ahead` (an issue), `aheadBranch` (a branch), or `aheadUpdate`
(an update).

**The order.** The file order is the write order, and the entries of two runs interleave in the
order that they happened. A `run.status` entry can come before the `run.transition` of the same
cycle. When the entry or an effect threw, the log has one `run.transition` with `event` `failed` and
`dropped`. A daemon that a `SIGKILL` or a crash ends writes no `daemon.ended`. **A failed write.** A
write that fails changes no run, no landing, and no answer of the daemon; the daemon prints one line
for each reason to the daemon log, never as the last line of a run or the `message` of a `run-exit`
entry.

**The reader.** `celetis --agent <host> daemon events [--after <id>]` reads the log of the
repository of its checkout, with no request to the daemon. It reads as `celetis events` does ([The
event record](#the-event-record)). The read writes no entry; it makes the lock file `events.lock`
only when a log file exists and the lock file does not. Three facts bound a reader:

- A `run.transition` uses the state names of the engine revision in `daemon.revision`. A later
  engine can rename a state, so a tool that keys on a name must read the revision.
- `numbers` of `run.started` is `null` for each run today.
- The log keeps about 10 MiB of entries. A daemon that runs long loses its oldest entries.

## Limits

- A session that waits holds its run. Each Run press and each start with a number is its own run in
  the daemon, so another issue can run beside it. The daemon sees only its own locks: while a run
  works on an issue, start each step of that issue through the script or the board, not by hand in a
  session of your own.
- The board has no control for auto mode ([Start the
  script](../plugins/celetis/docs/workflow.md#start-the-script)). With `triage` as `auto`, and with
  no `autoLanes` or with `triage` in that list, it classifies each new issue, and a splitter
  question of `/celetis:triage` holds it until you answer. With `specify` as `auto`, it can open a
  design session for a feature with no spec. The `autoLanes` must be absent or name `feature`. The
  order of auto mode picks the feature. That session holds it until the spec is on the issue or you
  leave the session.
- [A stop of a run](#a-stop-of-a-run) gives how the runs stop. The lock stays while the daemon or
  its session is live. After both exit, a new run can claim the stale lock; the session record
  stays.
- Auto mode that runs long opens one tab for each session. A normal end closes its tab. Each tab of
  a failed end, and each tab whose daemon stopped, stays open until you close it.
- A session gets the login environment of its tab, not the environment of the daemon or of the shell
  of the command. In a Plane project, set `PLANE_API_KEY` for the login, not only for the shell of the daemon.
  When `CLAUDE_CONFIG_DIR` or `CODEX_HOME` of the daemon differs from that of the
  session, the daemon looks for the saved turn in the wrong place: it warns after 60 seconds, and
  the session does not end by itself.
- For a command in another terminal program, whether `herdr-app do pane.focus` brings the window of
  the Herdr app to the front is not checked.
- The Herdr app closes a space when its last tab closes; the next session tab makes it again in the
  background, at the end of the space list. Auto mode that waits for work keeps the tab of its last
  normal end open until it starts the next session or stops, so the space keeps its place ([The
  session tab](#the-session-tab)).
- The script does not end the step of a session outside herdr-core, for example in a Code tab of the
  desktop app or in another terminal program. The [Limits](board/README.md#limits) of the board give
  its card.
- The script ends a step only from the status that the host reports with OSC 7501. A host that
  reports no status, for example Claude Code before 2.1.295, gets no step end and no card: leave its
  session with `/exit`.
- The script finds the thread of a Codex step by the exact prompt of the step in `preview` of
  `thread/list` ([Sessions](#sessions)). When a Codex release changes `preview`, no thread matches:
  the script warns after 60 seconds, and the session does not end by itself. When a person starts
  the same prompt in the main checkout at the same moment, two threads match, and the job ends with
  the startup error that no single session identity can be saved.
- Claude receives `/exit` through its composer, so text that a person types at the same moment can
  join that command ([The step end](../plugins/celetis/docs/workflow.md#the-step-end)).
- The `hc` and `herdr-app` calls of the script use the API of herdr-core 0.1.19 and the commands of
  the Herdr app 0.1.18. Both are previews (version 0.x), so a later 0.x release can break the step
  end. Two step ends are not checked: after a `celetis --agent <host> land` run ends (ADR-0008), and
  after the session adds `ready-for-human` at a stop (ADR-0011).
- A later update can remove the version folder of the engine that started the daemon
  ([Updates](../plugins/celetis/README.md#updates)). The daemon then stops with the true cause ("A
  removed engine version" of [The master daemon](#the-master-daemon)), and the board stops with it (ADR-0092).
  Restart the daemon from the installed engine, then send the request again.
- The output of the master daemon grows with each run. The daemon does not rotate or trim it.
- A host can run a session on another model or level than the pair, and the daemon does not see it.
  In Claude Code, `/model` in the session changes the model, and an `availableModels` list that
  blocks the model of the pair starts the session on the default model. A resume on Amazon Bedrock,
  Google Cloud's Agent Platform, or Microsoft Foundry does not restore the model of the transcript,
  and no resume does when `ANTHROPIC_MODEL` is set in the environment of the daemon. The daemon
  removes only the process variable `CLAUDE_CODE_EFFORT_LEVEL`. It does not change the same variable
  in the `env` block of a Claude Code settings file, which outranks `--effort`, or `maxEffortLevel`
  and an organization cap, which run a higher level at the cap. Claude Code runs a level that the
  model does not support at the highest supported level below it. The start line names the model,
  the level, and their sources; on Codex it also names the configured model and the applied level.
