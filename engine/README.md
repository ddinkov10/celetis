# The engine

`engine/` is the Celetis engine: the master daemon of a repository, its runs, the session tabs
that the runs open and end, and the records that they keep. This document holds the rules of the
engine. [The workflow](../plugins/celetis/docs/workflow.md) holds what a person does and what a
session sees, and [the board document](board/README.md) holds the board.

## Requirements

[Requirements](../plugins/celetis/README.md#requirements) of the plugin names the platforms, the
tools, and their versions. The engine adds these rules:

- `celetis daemon start` checks `hc`, its server, `herdr-app`, and the window of the Herdr app
  before it spawns the daemon. It also checks `gh` on `PATH`, except in a project with the local
  tracker and the `merge` landing; a project with no valid `.celetis.yaml` counts as GitHub. The
  row of `daemon` in [The commands](../plugins/celetis/README.md#the-commands) gives its exit
  codes. The daemon does the same checks before each run reads its issue (a number, auto mode, a
  queue wake, `run resume`, and `run assist`). A failed check refuses the request with the same
  code and a line that names the missing part and how to start it; for a queue wake, the line
  becomes the queue error.
- Complete the normal folder trust of the host before a run. The daemon never answers that prompt.

## The tracker of a process

The entry `engine/celetis` reads `tracker` of the `.celetis.yaml` of the main checkout and gives it
to the command as `CELETIS_TRACKER` (`github` with no checkout or no valid file; the command then
reports the config itself). The key grammar of the process comes from this value, so a lane
worktree cannot change the grammar. The daemon, its runs, and its board inherit the value from
`daemon start`. The board page takes the grammar from `grammar` of each board document. The
tracker and the code host of each command come from the `tracker` and the `landing` of the main
config.

## The start of a step

A run uses the environment of the daemon ([The master daemon](#the-master-daemon)). Its request
carries only `--agent` and `CELETIS_AGENT` (the host selection), `--effort`, and `--model`. No
other variable of the shell of the command (for example `PATH`, `CLAUDE_CONFIG_DIR`, or
`CODEX_HOME`) reaches the run.

Intake, Assist, and Make visual share the independent-session launcher. A default launch selects the
first host of the current order that can run an interactive session and has no confirmed active
block in the per-host usage records of the Git common directory. An explicit choice keeps its exact
host. An elapsed supplied reset permits an attempt and keeps the stored block. When each default
host is blocked, the launch reports each block and its supplied reset, or unknown, and starts no
agent. The normal preflight of the selected host stays binding; other errors do not select another
host. A usage observation counts only for its verified session and attempt; stale and duplicate
observations are refused. An unknown observation keeps a block; a verified availability can clear
it. A running independent session keeps native recovery and its exit status. Exhaustion never
transfers its conversation or starts a replacement. `CELETIS_SESSION_AGENT` carries attribution
only. An inherited explicit `CELETIS_AGENT` keeps its user meaning.

**The capability of a host.** The adapter of each host states what it can run
([ADR-0104](../docs/adr/0104-a-host-states-what-it-can-run.md)). OpenCode runs each step of a run,
`land`, `dispatch` (with `capscore`), each interactive session (`assist`, `intake`, `visual`,
`coordinator`, and `run assist`), and `setup` ([OpenCode](../docs/hosts/opencode.md), "The
capability"). A start of a step that the selected host cannot run (also a Resume or the next step of
a run), and each command that it cannot run (`land`, `dispatch`, `capscore`, `assist`, `intake`,
`visual`, `coordinator`, and `setup`), exit 3 with a line that names the host, what it runs, and the
hosts that can. No other host starts. The default order and the quota recovery skip such a host for
the step, except the preferred host of `agents.<step>`. With no host left, the start refuses with
that line.

**The answer.** Each form that starts work (`run <n>`, `run resume`, `run assist`, `run retry`,
and a `queue action` with a wake) sends one request to the master daemon of the Git common folder,
so a linked worktree reaches the daemon of its main checkout. It waits at most 120 seconds, prints
the answer, and exits. It never sends the request again. The daemon answers after the checks
before the first session of the run and its first decision read
([The master daemon](#the-master-daemon), "The requests"); a
quota wait at the first session is accepted. A daemon of another engine revision gets no request.
An answer that cannot be read, also a code that is no exit class, is an unknown outcome. The rows
of `run` and `queue` in [The commands](../plugins/celetis/README.md#the-commands) give the lines
and the exit codes.

**A start with one number** asks the daemon for a run of the issue. The run reads the decision of
the issue (a Run of a step, or a stop) and starts the step of a Run, whatever its gate. At each
session end it reads the decision again and starts each next step whose gate is `auto`. The gate of
a Run is the value of its lane and step in `gates`, or `gates.triage` for a Run with no lane. The
run ends the issue at the first of these, in this order: a stop, the same step again ("no
progress"), a refused skip, or a `manual` gate. At a `manual` gate it prints
`the gate of <step> in the lane <lane> is manual: celetis --agent <host> run <n> starts <command>`,
or `the gate of triage is manual: …` for a Run with no lane. With the default gates, each next
step is `manual`.

**The model and the effort level.** The daemon resolves one pair, a model and an effort level, for
each session. Each value is the first present of: the override of this start, the `sessions` pin
of the step in the main `.celetis.yaml`
([Fields and defaults](../plugins/celetis/docs/configuration.md#fields-and-defaults)), the
decision of the step before, and the default `opus` and `medium`. The decision is the newest
`Effort: <step> <model> <level>` comment for the step
([What lives on the issue](../plugins/celetis/docs/issue-tracker.md#what-lives-on-the-issue),
"Effort"); `Effort: <step> <level>` is no decision. The source of each value is `override`,
`pinned`, `decided`, or `default`. `--model <model>` and `--effort <level>`, before or after the
number, override the pair for the first session of this start only, also over a pin. The model is
`haiku`, `sonnet`, `opus`, or `fable`; the level is `low`, `medium`, `high`, `xhigh`, or `max`. Each
later step of the start uses its own pin and decision, and an override writes no decision on the
issue. "The arguments of a session" gives how each host applies
the pair.

**A refused skip.** Between two steps of one start, the script refuses a next step that skips a step
of its lane. Let S be the step that ended, and T the next step in the lane of the decision. T can
start when its position in the lane is at most one more than the position of S. In the lane `bug`, S
= `bug` has the position of `plan` (a `bug` session also writes the plan). After a lane change, T
must be the first step of the lane. `triage` can always start. At a refusal the run prints the skip
line, which names T, the skipped steps, and S ([What the script prints, and your
act](../plugins/celetis/docs/workflow.md#what-the-script-prints-and-your-act)), adds the row
`<n>\t<run line of T>` to the record, and ends the issue. The skip check comes before the gate
check, so a refused step with a `manual` gate also gets a row. The first step of a start with one
number, and the first step that auto mode takes, have no skip check. So a start with the number
overrides a refusal: it starts T.

**Auto mode** of the daemon takes the lowest open issue whose decision is a Run with the gate
`auto`, whose lane is in `autoLanes` of the main `.celetis.yaml`, whose step has no row in the
record, whose number is not in the `set-aside` file, and whose lock is free. A Run with no lane
counts as the name `triage` of the list. With no `autoLanes`, each lane passes. It runs that issue
as a start with one number, but starts no `manual` step, and then picks again. When no issue can
start, the issue started no session, or the resolver cannot read GitHub or the `set-aside` file, it
waits 60 seconds and prints one line for the whole wait.
`celetis --agent <host> next-step --open` shows the line of each open issue and so why it does not
start. [The master daemon](#the-master-daemon), "The requests", gives auto off.

**The lanes of auto mode.** A run of auto mode tests the lane before each step that it starts, the
first step too. Before a step whose lane is outside `autoLanes`, the run prints
`#<n>: autoLanes does not name <name>: celetis --agent <host> run <n> starts <command>` (`<name>` is
the lane of the decision, or `triage`). It starts no session and ends the issue as at a `manual`
gate, with the end kind `gate` and code 0, so auto mode takes the next issue. The test comes before
the no-progress check and the skip check, and adds no row to the record. The quota recovery of a
started step has no lane test. A successor daemon keeps the test of a run that it takes over. No
other run has a lane test: a start with a number, a Run press, a queue run, `run resume`, and
`run assist` work in each lane, and `run retry` only wakes the quota wait of a run. The engine reads
`autoLanes` at each pick and before each step, so an edit applies with no daemon restart and no new
auto on, and a running session keeps running. An invalid list refuses the next operation of auto
mode and ends auto mode, as each other invalid field does.

**The form `run resume <n>`** asks the daemon to reopen the exact session of the record
`<git common dir>/celetis/sessions/<n>.json`, with its saved host and checkout, in a new background
tab ([Sessions](#sessions)). A Resume press of the board types this form. When the newest attempt
of the issue is `failed` with the cause `broken-session` for the saved step, it refuses with
`#<n>: the saved session of <step> is broken: Resume replays its error; use Start fresh`, code 3,
and opens no tab. A resumed Claude session gets the usage hook of a new attempt
(`--settings <file>`, no `--session-id`), and the run watches its failures
([A failed run](#a-failed-run)).

**The form `run assist <n>`** asks the daemon to open an assist session for an issue with
`needs-info`, `ready-for-human`, or `deferred`, in the main checkout, in a new background tab
`#<n> assist`. The run takes the issue lock, then reads the issue. An unreadable issue refuses with
code 6. A closed issue (`daemon: #<n> is closed; no assist session starts`) and an issue with no
hold (`daemon: #<n> has no hold (needs-info, ready-for-human, or deferred); no assist session starts`)
refuse with code 3. The session starts the skill `assist` with the input `#<n> coordinator` and no
saved session record, so the record of a stopped step stays for `run resume <n>`. On OpenCode, the
adapter creates the session before the tab opens, with the refusals of the coordinator open
([The coordinator session](#the-coordinator-session), "The open", step 4), and after the barrier
release the daemon runs the press of a step with the label `#<n>` until the session ends. The run has no
step-end watch and ends with the session. The direct command `celetis assist <n>` is no run.

Issue locks and the lock `auto` of auto mode are Git refs under `refs/celetis/locks/`. The owner
record `{ daemon, session }` holds the PIDs and process start times of the daemon and the
foreground session. Either live process keeps the lock, also after a killed daemon. A process that
the engine cannot read also keeps it. Only a definite read frees it: the process does not exist,
has another start, or (the daemon PID) does not run `daemon.ts`. So a session that outlives its
daemon holds the lock, and no new start for the issue begins until the session exits. All hosts
and a manual resume share the issue lock. A landing holds the lock ref `land-<n>`: in the master
daemon with the daemon as owner, and with no daemon with the `land` process as the session
([A landing](../plugins/celetis/docs/workflow.md#a-landing)).

The `no-progress` file in `<git common dir>/celetis/` has one row for each step that ended with no
progress or that the script refused as a skip. Auto mode and the board read it; an explicit issue
start can start that step.

The `set-aside` file in the same folder holds one issue key per line, for each issue that the
maintainer set aside, across step changes. Auto mode starts no issue of the file. The board shows
the issue as set aside in Idle, after a held issue lock and before a dirty lane worktree and a
no-progress row. A run of a number, a resume, or a queue (`celetis run <n>`,
`celetis run resume <n>`, the board Run and Resume, and each issue of a queue run) removes the
number when it takes the issue lock, so a refused start keeps it. An assist run
(`celetis run assist <n>`) and auto mode remove no number. Only the master daemon writes the file:
`POST /aside` adds a number under the issue lock, and a Stop adds the number of its run after the
proven end of the session ([A stop of a run](#a-stop-of-a-run)). A missing file holds no issue, and
a line that is not a positive number has no effect. Each other read failure is an error of the board
read: auto mode starts no issue in that pass, and an explicit start ends with that error before a
session starts. A run of auto mode reads the file again after it takes the issue lock. When the
issue is in the file, or the read fails, the run prints the cause, ends with the outcome `stopped`
(no failure), releases the lock, and starts nothing.

**The arguments of a session.** [Claude Code](../docs/hosts/claude-code.md#the-daemon) and
[Codex](../docs/hosts/codex.md#the-daemon-and-developer_instructions) give the arguments of a step
session, with the Codex prompt. Claude Code gets `--model <model>` and `--effort <level>` of the
pair. Codex keeps the model of its config and gets only a level: a `pinned` or `override` level as
it is, else the level raised by the tier of the model: 0 levels for `haiku` and `sonnet`, 1 for
`opus`, 2 for `fable`, at most `max`. Then the supported levels of the Codex model apply. A failed
model read of Codex starts no session and writes no session record. No document content is evaluated
as shell code. The daemon then prints the start line
`start: <prompt> on <model> (<source>) at <level> (<source>)`. On Codex the line ends with
`; codex keeps its configured model <codex model> and applies <applied level>`.
[OpenCode](../docs/hosts/opencode.md#the-daemon) gets
`--standalone --auto -s <id> --prompt <prompt>`. The engine first creates that session with the
configured model of OpenCode and the supported variant for the level, raised as for Codex. A refused
or failed read or create opens no tab, and a failed create can leave an empty session. The start
line ends with
`; opencode keeps its configured model <provider>/<model> and applies <applied level>`. After the
barrier release, the daemon presses Enter once in the tab when the prompt shows there and the
session has no user message at or after the start: the TUI submits `--prompt` of a session that
exists before it attaches only on some starts
([OpenCode](../docs/hosts/opencode.md#the-daemon), "The prompt submit").

Before the tab opens, the daemon writes the session environment of the host as a JSON object to
the file `env` of the start folder ([The session tab](#the-session-tab)): for OpenCode,
`OPENCODE_CONFIG_CONTENT`, which names the skills of the plugin root and the step text file
`step.md` of the start folder; for Claude Code and Codex, `{}`. A Resume writes both files again in
its own start folder; only an OpenCode Resume checks the contract version of the plugin first. A
failure there ends the run with `daemon: #<n> cannot prepare the session environment: <cause>`,
opens no tab, and writes no session record.

## The continuous queue

Add stores one eligible issue, and starts its displayed first step when the queue is empty. A
later Add appends; it does not interrupt current work or authorize a stopped step. Only waiting
issues can move or leave through an edit. The agent choice stays fixed while the queue is
nonempty: an incoming explicit host must match a saved explicit choice, and a saved default choice
refuses an explicit host before admission or wake claim. With no explicit input, Continue, Retry,
and waiting edits keep the saved choice. Status does not select work. Each later step, also the
first step of waiting work, follows fresh project gates. Continue authorizes exactly the displayed
step. Retry authorizes recovery of that displayed step; a null step only acknowledges a fresh
terminal result and authorizes no later issue.

The public forms are `queue status` and `queue action '<QueueAction JSON>'`. Status may prepare
supported old storage, but does no workflow action. Action stores a change and prints the queue
view. When the change issued a wake, it sends the wake to the daemon and prints the answer
([The start of a step](#the-start-of-a-step), "The answer"). An action that would issue a wake (an
Add to an empty queue, a Continue, or a Retry) checks the daemon before the admission. A move, a
remove, and an Add to a nonempty queue need no daemon. When the daemon stops between the admission
and the wake, the queue keeps an unowned pending launch, which a deliberate Try again recovers.

Each action has `expected: {id, revision, current}`, where current is the issue key of the first
issue, as a JSON string (`"12"`). Only a missing record accepts null ID, revision 0, and null
current. Add has kind, number, and step; move has kind, number, and direction up/down; remove has
kind and number; continue and retry have kind and step. Each `number` is an issue key as a JSON
string. Only Retry permits a null step. Extra fields, unsafe integers, a key that the grammar of
the tracker refuses, duplicates, a stale identity, revision, or current, current-row edits, and a
conflicting agent choice refuse.

Schema 4 is at `<git common dir>/celetis/queue.json`. It has an ID and an increasing revision,
ordered unique issue keys in `numbers` (each a JSON string), the fixed agent choice (`default`, or
`explicit` with its host), the active host, current and last Runs, reason/action, a wait ID, and a
nullable launch token with one-step authorization for the first issue. Its states are empty,
starting, running, quota-wait, me-gate, and error. Empty keeps the record identity but has no
numbers, choice, or active host. A default choice stays default: each start selects its host from
the effective order of its step ([The agent of each start](#the-agent-of-each-start)). The active
host is the host of the current session, or null. `quota-wait` has the wait ID of the issue's
recovery record and no active host ([Usage-limit recovery](#usage-limit-recovery)). The record has
no completed rows, history, reset, or tab-local draft.

The lock file `queue-write.lock` serializes each write of the record, and a writer waits at most 10
seconds for it. A launch token starts work once: a delayed or duplicate wake starts nothing.
Waiting edits keep a pending token and the current stop. An Add before or after the final drain
is not lost.

The board keeps two local trend files beside it, `trend-samples.jsonl` and `trend-cache.jsonl`
(mode 0600, one JSON object per line). A sample line is `{at, needs, working}` with counts or null;
a cache line is a commit line `{sha, issue, at}` or an issue line `{issue, createdAt}`. The lock
file `trends-write.lock` serializes each append and each prune, and a writer waits at most 10
seconds for it. A read skips a line that does not parse. The prune keeps the samples of the last 7
days and the commit lines of the last 56 days with the issue lines that they name.

A live foreground keeps ownership when its daemon dies. A save failure prevents further starts. An
unowned pending or running record permits a deliberate Try again; it never starts again by itself.
A question remains a live session; use Go to answer it.

Only fresh resolver results of finished or wontfix remove work. A full board read, or a read of a
queued issue, resolves waiting members, also issues that are not in the open list. Unreadable
members stay queued with an error. A current issue cannot drain while its run or foreground owns
it. When an unowned stopped current closes, the queue advances with normal gates or becomes empty.
An Add after the final drain starts more work without reload or reset.

**Automatic storage preparation.** Ordinary queue readers and writers convert valid schemas 1, 2,
and 3 to schema 4 ([ADR-0070](../docs/adr/0070-automatic-runtime-state-migration.md) gives what
schemas 1 and 2 keep). Each issue number of `numbers` and of the launch authorization becomes its
key, a JSON string (`12` becomes `"12"`); each other field and the revision of schema 3 stay. From
schema 1 or 2 the revision advances once. A number that the grammar of the tracker refuses (for
example `0`) refuses the record intact. A valid current record or an absent record causes no
conversion or archive.

A caller that does not own the queue and its current issue starts the internal form
`daemon --prepare-state queue` or `daemon --prepare-state session <n>` through the entry
`engine/celetis` of the same revision. On macOS and Linux the entry replaces its process with
`daemon.ts`; on Windows the launcher starts `daemon.ts` as a child and stays its parent. The
preparation starts no terminal, host, GitHub read, or workflow action. Live owners and busy locks
refuse; the preparation takes no ownership from them. Retry through the ordinary operation after the
owner exits.

Before the replacement, a private sibling
`queue.json.schema-<source schema>.<SHA-256 of original bytes>.bak` keeps the exact original bytes.
An identical safe archive is used again; conflicting archives refuse. Backups stay, and are never
restored over live data automatically. A retry after an interruption of the process sees the old
record or the complete current record, and does not advance the revision again. This holds on the
supported local filesystem; it is no power-loss guarantee. Invalid JSON/UTF-8, unknown fields or
schemas, unsafe storage, unmappable values, and failed writes refuse with the record path and cause.
No missing Run or authorization is invented. Invalid or unreadable storage requires repair; it is
never empty. Product configuration and installation adoption stay outside this runtime-state
exception (ADR-0070).

## The master daemon

The master daemon is one long-lived process for one repository (the Git common folder of its working
folder) that runs many issue runs at the same time
([ADR-0072](https://github.com/ddinkov10/celetis/blob/main/docs/adr/0072-one-master-daemon-runs-every-issue-run.md)).
It runs each landing of `celetis --agent <host> land` in its process, one at a time; with no daemon,
`land` runs the landing in its own process ([A
landing](../plugins/celetis/docs/workflow.md#a-landing)). It serves requests over HTTP on a Unix
socket, and the board on a loopback port ([The board](board/README.md#start)). Its process is
`engine/daemon.ts --daemon` (a successor adds `--after <pid> <start>`, "The restart"); the lock,
step-end, and recovery checks accept only such a process as the daemon. Nothing starts a daemon by
itself. The `run`, `queue`, and `land` commands send their requests to it, and the board presses go
to it in its process ([The start of a step](#the-start-of-a-step), "The answer"). The shared locks
keep one owner for each issue, for the queue, and for auto mode, also across a second daemon.

**The commands.** `celetis daemon start`, `status`, `stop`, `auto on|off`, and `events` find the
daemon of the Git common folder of the current folder, also from a linked worktree. The row of
`daemon` in [The commands](../plugins/celetis/README.md#the-commands) gives the output and the exit
codes of each form.

- `start` replaces no running daemon, and reads no status of a daemon of another revision. Else it
  spawns `engine/daemon.ts --daemon` in the main checkout, detached, with stdin closed and stdout
  and stderr appended to `daemon/daemon.log` (0600). It polls the status for at most 30 seconds.
  Another daemon that wins a race is printed as a running daemon. On Windows, the daemon has a
  console with no window and leaves the job of its terminal when the job allows it, so it runs after
  that terminal closes. When it stays in a job (or the read fails), `start` prints
  `daemon: this terminal does not let the daemon leave its job; the daemon ends when this terminal closes`
  on stderr after its start line, and still exits 0.
- `status` reads no status of a daemon of another revision.
- `stop` sends `POST /stop` and waits at most 60 seconds until the process is gone.
- `auto on` and `auto off` send `POST /auto` with the host of `--agent` and `CELETIS_AGENT` (each
  only when present), wait at most 120 seconds, and never send again. On an accept they read the
  status.
- A daemon is running only when the identity file names a PID with that start time and a command
  that holds `daemon.ts`. When the process table cannot be read, each form exits 6 and `start`
  spawns nothing.

The daemon gets the environment of the shell of `daemon start`, except `HC_SCOPE` (with it, the
daemon would end at `hc kill` of its terminal) and `PORT` (only the board reads it). A later change
of the shell environment reaches no running daemon, run, or landing: stop the daemon and start it
again from a shell with the new value.

**The start.** In this order, the daemon:

1. finds the main checkout and the Git common folder of its working folder;
2. makes the socket path `/tmp/celetis-<uid>/daemon/<first 16 hex digits of the SHA-256 of the
   Git common folder>.sock`; on Windows, `%TEMP%\celetis\daemon\<the same digits>.sock`. A path of
   104 bytes or more stops the start with exit 3, before any folder or lock;
3. makes `<git common dir>/celetis/daemon/` and its `runs/` folder (0700), and the socket folder
   `/tmp/celetis-<uid>/daemon/` (0700); on Windows, `%TEMP%\celetis\daemon\`. On Windows, it keeps
   the socket folder from a rename until it exits, sets a protected access list on it (the current
   user, SYSTEM, and the administrators, with no inherited entry), and checks the owner and the
   list. It exits 3 when another user owns the folder, the folder denies the current user access,
   the folder is a reparse point, or another user can still reach the folder, and 6 when a security
   call fails; `daemon start` then exits 6;
4. takes the lock ref `daemon` with its process start. A failed read of the start exits 6. When
   another live process holds `daemon`, the daemon names its PID and exits 3. Else it writes
   `daemon.started` ([The lifecycle log](#the-lifecycle-log));
5. reads `board.port` of the main `.celetis.yaml` with the full validation of the config, default
   4403. A file with an error prints the diagnostic of the config reader and exits with its code;
6. reads the coordinator record ([The coordinator session](#the-coordinator-session), "The
   takeover"), then opens the board ([Start](board/README.md#start) of the board document gives
   its lines). A nonzero `Number(PORT)` of its environment is an exact port; else the board takes
   the first free port from `board.port` through 65535. A port that cannot open releases `daemon`
   and exits 6, before the takeover of a run;
7. reads the run records, moves aside each record that it can never take over, makes one adoption
   attempt for each other record ("The takeover"), then starts the loop of the coordinator session;
8. removes a socket file that a killed daemon left;
9. serves on the socket;
10. writes the identity file `daemon/daemon.json` (0600):
    `{schema: 1, pid, start, revision, main, common, socket}`, where `start` is the process start
    time and `revision` is the Git revision of the engine;
11. prints its PID and its socket.

A successor first waits for the old daemon to end, then starts in this order, with the board port
of "The restart". After step 11, it turns auto mode on when the old daemon carried it.

From the open of the board to the end of the takeover, the board serves the page and its reads,
but the daemon refuses each request of the board (Run, Resume, Retry, a queue action, a queue
reconcile) with 503 and code 3. So no press takes an issue lock before the adoption of its old run.

The socket folder is private to the user, and the daemon uses no token: any process of the same user
can send a request. On Windows, SYSTEM and the administrators can also reach the folder. When a
daemon runs, each client checks the owner and the access list of the folder before it connects.
Before the spawn, `daemon start` checks a socket folder that exists (the reparse point, the access
list, the owner), and exits 3 with the folder in its line. A client and `daemon start` exit 3 when
another user owns the folder, the folder denies the current user access, or another user can reach
it, and 6 when the list cannot be read. A short race stays: when no daemon holds the folder, another
user can plant a folder between that check and the connect. The root `%TEMP%\celetis` keeps its
inherited access list, so other users of the host can still read or change the dispatch and lesson
records there
([ADR-0107](https://github.com/ddinkov10/celetis/blob/main/docs/adr/0107-native-windows-is-a-support-target-again.md)).
Auto mode is off at each start, also after a crash. Only a successor turns it on again, with the
selection of the old loop ("The restart").

**The requests.** The board sends its requests in the daemon process, with no socket, and gets the
same answers. It calls the acts of the coordinator session with no path of the table below
([The coordinator session](#the-coordinator-session), "The board acts"). A body is JSON of at most
16 KiB, with exactly these keys:

| Request | Body | Effect |
| --- | --- | --- |
| `GET /status` | none | The status object |
| `POST /run` | `{number, selection, effort, model}` | A start with one number; `effort` is a level or `null`, and `model` is a model or `null` |
| `POST /auto` | `{on, selection}` | Auto mode on or off |
| `POST /queue` | `{id, token, selection}` | The claim and the run of a queue wake that a `queue action` issued |
| `POST /resume` | `{number, selection}` | `run resume <number>` |
| `POST /assist` | `{number, selection}` | `run assist <number>` |
| `POST /retry` | `{number, waitId}` | The wake of the live quota wait, as `run retry <number> <waitId>` |
| `POST /aside` | `{number}` | The Set aside of an issue: under the issue lock, the daemon adds the number to the `set-aside` file. It refuses with 409 and `daemon: #<n> runs now; use Stop` when another owner holds the lock or a run of the daemon has the issue in a state other than `finished`. It releases the lock at the end of the request |
| `POST /halt` | `{number, terminal}` | The Stop of a run ([A stop of a run](#a-stop-of-a-run)); `terminal` is a safe terminal ID |
| `POST /continue` | `{number, terminal}` | The Resume of a failed session ([A failed run](#a-failed-run)); `terminal` is a safe terminal ID or `null` |
| `POST /fresh` | `{number, terminal}` | The Start fresh of a failed session ([A failed run](#a-failed-run)); `terminal` is a safe terminal ID or `null` |
| `POST /stop` | `{}` | The stop of the daemon |
| `POST /queue/action` | `{action, selection}` | A queue action, as `queue action '<QueueAction JSON>'`; `action` is that JSON |
| `POST /queue/reconcile` | `{}` | The queue reconcile of a board read |
| `POST /land` | `{number, subject, selection, from}` | A landing, as `celetis --agent <host> land <number> '<subject>'` from the folder `from`; the answer is a stream (below) |
| `POST /held-land` | `{number, head, patch}` | The Land press of a held change; the answer comes after the landing ends (below) |
| `POST /held-discard` | `{number}` | The Discard press of a held change (below) |
| `POST /coordinator/open` | `{selection}` | The open of the coordinator session, as `celetis coordinator`; the answer is `{accepted: true, opened}` ([The coordinator session](#the-coordinator-session)) |
| `POST /coordinator/read` | `{number}` | The screen read, as `celetis coordinator read <number>`; the answer is `{accepted: true, text, complete, why}` ([The coordinator session](#the-coordinator-session)) |
| `POST /coordinator/send` | `{number, authority, text, token}` | The send, as `celetis coordinator send <number> <file> --as <authority>`; `authority` is `maintainer` or `coordinator`, `text` is a string, and `token` is a UUID; the answer is `{accepted: true, run: null}` ([The coordinator session](#the-coordinator-session)) |
| `POST /coordinator/end-assist` | `{number, token}` | The end, as `celetis coordinator end <number>`; `token` is a UUID; the answer is `{accepted: true, run: null}` ([The coordinator session](#the-coordinator-session)) |

Each `number` is an issue key as a JSON string (`"12"`) that the grammar of the tracker accepts. A
JSON number (`12`) or a string that the grammar refuses (`"012"`) gives the 400 answer with the
usage line.

`selection` is `{explicit?, environment?}`: an explicit host (`claude`, `codex`, or `opencode`), the
`CELETIS_AGENT` value of the client, or neither. Each run and each landing selects its host from
its own request, as `celetis --agent <host> run` does from its prefix and its environment; the
`CELETIS_AGENT` of the daemon never selects a host. A queue wake and a reconcile use the recorded
agent choice of the queue. An Add uses the request selection; each other action of a queue with a
recorded choice refuses another named host with code 2, and uses the recorded choice.

A `/land` body has the issue key `number`, a `subject` that `land` accepts (a Conventional Commit
subject with no newline and no ` (#<number>)` at its end), and an absolute `from`, the top-level
folder of the checkout of the client; the landing uses `from` only to refuse a run from inside the
lane worktree. The daemon answers an accepted `/land` at once with 200 and a stream of NDJSON lines
(`application/x-ndjson`), in the order of the writes: `{"out": <text>}` for a write of the landing
to stdout, `{"err": <text>}` for a write to stderr, an empty line each 5 seconds, and one last line
`{"code": <status>}`. A landing behind another writes one `out` record first ([A
landing](../plugins/celetis/docs/workflow.md#a-landing)). Each character of `<text>` is one byte of
the write (U+0000 to U+00FF), and the client writes the bytes unchanged. A refused `/land` gets the
refusal answers below, with no stream.

A `/held-land` or `/held-discard` body has the issue key `number`; `/held-land` also has `head` and
`patch`, each 40 lowercase hex digits. Only the board calls them. The daemon holds the lock
`land-<n>` for the press, and refuses with 409 and code 3 when a landing or a run of the issue is
active, or another press of the issue runs. `/held-land` requires the decision `held` or
`released`. It refuses, and writes nothing, for a `head` or a `patch` that differs from the latest
record and from the current branch ("A held change" of
[the workflow document](../plugins/celetis/docs/workflow.md#a-held-change)). For a `released` issue
whose lane branch has other content, the line names the command
`celetis --agent <host> land <n> '<subject>'`, which writes a new `## Held`. Only a record of the
login that the engine uses for the tracker counts; a failed read of that login is 409 with code 6.
For a `held` issue it writes `## Released`. It then runs the landing of `/land`, with the subject of
the latest `## Held`, the default host selection, and the main checkout as `from`. A landing that
ends with 4 or 5 gets `## Landing refused` with its last `land:` line and the label
`ready-for-human`. The answer is `{accepted: true, run: null}` when the landing ends with 0, else
409 with the `land:` line and its exit code. `/held-discard` pushes the lane branch to `origin`,
closes the issue as `wontfix`, and removes the lane worktree. A refusal of any act leaves the
earlier acts in place, so the press can run again. The Git network acts of both presses run with
no prompt (`GIT_TERMINAL_PROMPT=0`, an empty `GIT_ASKPASS`). They use, in this order: the
`GIT_SSH_COMMAND` of the daemon unchanged; the effective `core.sshCommand` of the main checkout with
`-o BatchMode=yes` added; with `GIT_SSH` set, no `GIT_SSH_COMMAND`, so that program runs unchanged;
else `ssh -o BatchMode=yes`.

An answer is `{accepted: true, run}` or `{accepted: false, line, code}`. `run` is the run ID, or
`null` for `/auto`, `/retry`, `/aside`, `/halt`, a `/continue` of a live session, `/held-land`,
`/held-discard`, and `/stop`. A queue action and a reconcile answer `{accepted: true, run, view}`:
`view` is the queue view of `queue status` after the change, and `run` is the run ID of its queue
wake, or `null`. Such a wake starts as `POST /queue` does. When the daemon refuses that wake with
409, it writes `error` to the queue record, with the refusal line as the reason and an act that
tells the person to fix the launch failure and then use Try again. It never writes over a live
queue run. A 503 writes nothing: the record keeps its pending launch for a deliberate Try again. A
refusal has the line and the exit code of its cause:

| Status | When |
| --- | --- |
| 200 | An accepted request, the status object, and the stream of a landing |
| 400 | A body that is not valid: the usage line, code 2 |
| 404, 405 | Another path, or another method for a path; code 2 |
| 409 | A refused admission or an end before the first session, with its line and code: for example a busy issue lock with code 3, a failed GitHub read of the issue with code 6, and a finished issue with code 0. A refused queue action or reconcile, with the line and code of `queue action`: for example a stale `expected` with code 3 |
| 413 | A body of more than 16 KiB; code 2 |
| 503 | Code 3: a request that arrives during a stop (except `POST /stop` during a restart, "The restart"); the answer of a run, queue, resume, assist, or auto on request, or of a queue action or reconcile with a wake, after a stop began; a run, resume, retry, aside, halt, held-land, held-discard, queue action, or reconcile request of the board before the end of the takeover. A status read that began before the stop answers 200 |
| 500 | An unexpected error of the daemon while it answers: its message, code 1 |

A run, queue, resume, or assist request answers directly before the session tab opens, or at a
quota wait. Before that come each check before the first session: the issue lock, the host
selection, the setup checks of `gh` (not for a resume), `hc`, and the Herdr app, a stale launch
token, the first decision read for a run and a queue, the saved session for a resume, and, for an
assist request, the read of the hold, the contract version of the plugin, and the skill `assist`.
An end at the first decision is a refusal with the line and the code of that end. The code of the
answer is not the code of the run outcome: each end before a session, also a busy issue lock
(code 3) or a failed GitHub read of the issue (code 6), ends the run with the outcome code 0 and no
`run-exit` event, so auto mode takes the next issue. Only a resume run and an assist run end with
the refusal code, with a `run-exit` event for code 3 or 6. When a stop begins before the answer,
the answer is 503, and the stop detaches that run: it starts no session and keeps no lock and no
run record. A queue wake that the run claimed before the stop leaves the queue record `running`
with no owner, and a deliberate Try again of the queue starts it.

Auto on starts the loop of auto mode, which takes one issue at a time and holds the lock `auto`.
When auto mode of another daemon or its session holds that lock, auto on gets 409 with a line that
names its PID. A second auto on while the loop is on changes nothing. Auto off stops new picks: the
issue run that the loop took continues to its end, and the loop then releases `auto`; until then,
the status says `stopping`. An auto on while the loop is `stopping` turns the same loop on again:
the status says `on`, and the loop takes the next issue after its current issue run. When the loop
has already started to end, auto on waits until it released `auto`, then starts a new loop; a later
auto on or auto off in that wait wins, and the waiting auto on answers 200 and starts no loop. An
issue run that ends with a nonzero code ends the loop, and the status then says `off`.

**The locks of a run.** Each run has its own lock owner. A run that ends while its session lives
(for example after a quota recovery that cannot prove that the session stopped) leaves each lock
that it holds to that session alone. Each later start then finds the lock free when the session
ends. A detached run keeps its owner records ("The stop").

**The run machine.** A run is a state machine that a table defines
([ADR-0103](https://github.com/ddinkov10/celetis/blob/main/docs/adr/0103-a-run-of-the-daemon-is-an-explicit-state-machine.md)).
Three files hold it:

| File | Holds |
| --- | --- |
| `engine/lib/run/machine.ts` | The states, the events, the effects, and the table, with no I/O |
| `engine/lib/run/activities.ts` | The activities and the effects, which do the I/O |
| `engine/lib/run/engine.ts` | The driver of a run and the loop of auto mode |

Each state has one activity, which does I/O and returns one event. The table gives the next state
and the effects for a state and an event. A throw is the event `failed` of the current state. A
taken-over run starts in `adopting` and uses the same table as a new run. The status label
(`state` in "The status object" and in the run record) is an output of the run, not the machine
state. The machine has 17 states. Each state except `finished` waits for this:

| State | The run waits for |
| --- | --- |
| `starting` | The setup check of a request run, and for a queue run the lock `queue` and the claim of the queue record |
| `admitting` | The lock of the issue and the first record of the issue |
| `binding` | The recovery record of the issue: a new issue run clears it, a taken-over issue run clears it or adopts it |
| `resolving` | The next step of the issue from the resolver |
| `selecting` | The agent order and the usage records |
| `quota-wait` | A reset, a renewed agent that can run the step, or Retry |
| `preparing` | The preflight of the host and the session arguments; a resume run selects its saved session here, and an assist run reads the hold of its issue here |
| `opening` | The session tab and its start barrier |
| `live` | The release of the barrier of a new session, then the end of the session, with the step-end watch and the usage watch for a step session; after a Stop, the proof of the end ([A stop of a run](#a-stop-of-a-run)) |
| `closing` | The end of an issue: the watch stops, the step-end record goes, the unreleased tab closes, and the lock of the issue is released, except after an unproved Stop |
| `advancing` | The removal of a closed issue from the queue |
| `reporting` | A queue run after a failure: the tabs close and the error state goes into the queue record |
| `adopting` | A takeover: the locks of the run record |
| `observing` | A takeover: the queue record and the phase of the recorded session |
| `ended` | A takeover: the session that ended while no daemon ran |
| `ending` | The cleanup of the run |
| `finished` | Nothing. It holds the end of the run and has no activity. |

**The status object.** `{schema: 1, daemon, board, auto, runs, landings, coordinator}`. `daemon` is
the identity file. `board` is the URL of the board, `http://127.0.0.1:<port>`. `auto` is `on`,
`off`, or `stopping`. `coordinator` is `true` while the daemon holds a coordinator record
([The coordinator session](#the-coordinator-session)). Each run has one row, in start order:

| Field | Value |
| --- | --- |
| `id` | The run ID |
| `kind` | `number`, `auto`, `queue`, or `resume` |
| `issue`, `numbers` | The current issue key; the issue keys of a queue run, else `null`. Each key is a JSON string (`"12"`) |
| `step`, `host`, `tab` | The step, the host, and the tab name of the current session, else `null` |
| `terminal` | The terminal ID of the current session, else `null` |
| `state` | `starting`, `running`, `checking`, `waiting`, `exiting`, `quota-wait`, `stopping`, `ending`, `taken-over`, or `finished` |
| `line` | The last daemon line of the run, else `null` |
| `changedMs` | The time of the last change of `state`, in milliseconds since 1970 UTC |
| `session` | `runs`, `gone`, or `unknown`: a process read of the start barrier of the current session at this status read, else `null` |
| `attention` | `{state, kind, changedMs}` while the run needs a decision, else `null`: `state` is `dialog`, `turn-ended`, or `quota-wait`; `kind` is `permission`, `question`, or `auth` for a `dialog` that the host named, else `null`; `changedMs` is the time that the pair entered its state ([The coordinator session](#the-coordinator-session)) |
| `outcome` | `{kind, reason, code}` of a finished run (`closed`, `gate`, or `stopped`), else `null` |
| `failure` | `{cause, detail, error, retry, attempt}` while the live session has an open failure, else `null`: the cause, the detail, the `error` type, the attempt ID, and `retry` `{index, at}` for the automatic retry that waits (`index` 1 or 2, `at` in milliseconds since 1970 UTC), else `null` ([A failed run](#a-failed-run)) |

A finished run, also a refused run request, stays in the status with its outcome until the daemon
stops. A text field has at most 4096 characters.

`landings` has one row `{issue, state, changedMs}` for each landing in the line, in request order,
with the issue key as a JSON string. `state` is `runs` for the landing at the head and `waits` for
each other one; `changedMs` is the time that the landing entered its state, in milliseconds since
1970 UTC. A landing leaves the list when it ends. `celetis daemon status` prints one line for each
row (the issue, the state, and the time) after the run lines.

**The output.** Each line that the daemon writes to its stdout or stderr starts with
`<ISO time> <tag> `. The tag is the first 8 characters of the run ID for a line of a run,
`land-<n>` for a line of the landing of #<n>, else `daemon`, also for the lines of the board. A line
of a run is a daemon line, apart from the lines that keep their own prefix. Apart from the
lifecycle log ([The lifecycle log](#the-lifecycle-log)) and the events below, the daemon writes no
log file; the process that starts the daemon decides where its stdout and stderr go. A run that
ends with a nonzero code adds the event `run-exit` to the event record, with its last line as
`message`. Each write of a landing, also of its suite, also goes to the stream of its request with
no time and no tag; when the client is gone, it goes only to the log. A landing that ends with a
nonzero status adds the event `land-exit`, or `land-defect` for an unexpected error.
[The event record](#the-event-record) gives its other entries.

**The stop.** A stop request, SIGINT, SIGTERM, or SIGHUP stops the daemon. The daemon answers the
stop request first and gives each later request 503, except a stop request during a restart ("The
restart"). It detaches each run and the loop, keeps the run record of each detached run, and aborts
each landing as a lost client does
([A landing](../plugins/celetis/docs/workflow.md#a-landing); a suite that still runs 10 seconds
after its SIGTERM gets SIGKILL). It waits until each run ends and each landing released its lock,
wrote its last record, and lost its client (at most 5 seconds after that record). Then it waits at
most 5 seconds for the board requests in flight, which get the answer of the daemon; the daemon
then waits for each run that such a request started. A longer board request loses its connection,
and its work ends with the daemon. Then the daemon closes the board, closes the socket (the socket
file goes), removes the identity file, writes `daemon.ended` to the lifecycle log, and releases
`daemon`. It exits 0 after a stop request and 128 plus the number of a signal. A restart stops in
the same way, then starts its successor ("The restart").

A detached run stops its step-end watch and its usage watch and removes its step-end record. It
closes a tab whose start barrier it did not release, and the tab of a normal end that waits for the
next session tab ([The session tab](#the-session-tab)). It does not end a released session, close
its tab, or remove its start folder. A lock with a live session keeps its owner record: the session
holds the lock after the daemon exits, and the next daemon adopts it. The run does not write the
queue record or change the recovery record, so a stopped queue keeps its state
([A stop of a run](#a-stop-of-a-run)). A stop while the quota recovery proves the end of a refused
session writes no end of that session: the next daemon proves the end again and continues the
recovery. A run that the stop detaches before its session tab is open, or while it opens, starts no
step: it closes that tab, writes no session record, and begins no usage attempt. Its run record
keeps the run before that step, except for a run that has not answered its request yet: that
request gets 503, and the record goes ("The requests").

**The takeover.** The daemon keeps one run record for each run at `daemon/runs/<run ID>.json`
(0600), with what a new daemon needs to continue the run, also the key `stop` (`{terminal, at}`)
while a Stop is pending ([A stop of a run](#a-stop-of-a-run)). A run that ends removes its record. A
detached run keeps it, except a run whose answer was 503. The `go` file of the start folder, not the
record, tells whether the barrier was released. The record has `schema: 5`, with its paths under
`<git common dir>/celetis/`. Its issue keys are JSON strings (`"12"`), and its `session.record` is a
saved session of schema 3. At the start, a schema-2 or schema-3 record converts to schema 5 only
when each `plan` of the record is `null`: a record with a numeric `plan` is refused with
`the record is not a valid run record`. A schema-4 record is refused with
`the record has another schema`
([ADR-0126](https://github.com/ddinkov10/celetis/blob/main/docs/adr/0126-a-local-tracker-in-the-git-bug-format.md)).
The conversion writes each issue number as its key, converts the embedded session record by the rule
of the saved session, and keeps each other field. A number that the grammar of the tracker refuses
refuses the record intact. A `number`, `auto`, or `queue` input with `quiet` is not valid, so its
record does not convert. The conversion keeps the exact original bytes in an immutable sibling
archive
([ADR-0070](https://github.com/ddinkov10/celetis/blob/main/docs/adr/0070-automatic-runtime-state-migration.md)).

At its start, after it holds `daemon`, the daemon reads the records in the order of their file
names. It does not take over a record that is not valid JSON, that has another schema, that does not
validate, whose ID differs from its file name, or that keeps the quota wait of an older engine. It
moves such a record, with its bytes and its mode, to
`daemon/refused/<run ID>@<UTC time of the move>.json` (0700, made at the first move), with the time
in the form `20261128T101112.345Z`. It never overwrites a file there. The line names the target and
the state of the start barrier of the record:
`daemon: cannot take over <path>: <reason>; moved it to <target>;` and then `its session has ended`,
`its session still runs in the tab <tab>: close the tab when its work is done`,
`the state of its session in the tab <tab> is unknown`, or `it names no session`. The tab comes from
`session.tab` with each control character as a space, cut at 4096 characters, or is `its tab` when
the record has none. When the move fails (a file of the target name, a `refused` path that is not a
private folder, or an error of the rename), the file stays:
`daemon: cannot take over <path>: <reason>; cannot move it to <target>: <cause>; the next start tries again; its session stays in its tab`.
A record that the daemon cannot read (an error of the read, of the storage check, or of the
conversion) stays with its bytes, and gets the same read at the next start:
`daemon: cannot take over <path>: <cause>; the next start reads it again; its session stays in its tab`.
Each such line has one `run.refused` entry in the lifecycle log ([The lifecycle
log](#the-lifecycle-log)). A file that goes away between the list and the read gets no line. The
daemon closes no tab of a refused record, and does not touch its start folder.

For each other record, the daemon adopts the issue lock with a new lock owner and the session
identity of the recorded barrier, else of the `pid` file of the start folder; a queue run adopts the
`queue` lock first. The adoption takes a free lock, and a lock whose owner record names no daemon or
a gone daemon (a definite read), with no live session or with the recorded session. The owner record
then names the new daemon and keeps that session.

- Another live owner holds the lock: the run ends with a line that names the PID of that owner.
  Its record goes. The queue record, the recovery record, and the tabs stay as they are.
- A process read is unknown: the record and the lock stay, the state of the row is `taken-over`,
  and the daemon reads again each 2 seconds.
- The daemon takes the lock: it writes the record again with its own identity and continues the
  run by its phase.

The daemon serves requests only after one adoption attempt for each record. So a request for an
issue whose record still reads unknown gets the lock refusal.

| Phase | The daemon |
| --- | --- |
| A session whose start folder has no `go` file | Closes its tab, when the record knows it, and ends the run: no step was started |
| A live session: the barrier runs with its start, and its command holds `daemon.ts` | Writes the step-end record `checking` under its own identity and runs the step-end watch and the usage watch. After the session end, the run continues with the gates of a continuing run, with no effort override |
| An ended session: the barrier is gone | Verifies the saved session identity once, records one usage observation of the attempt, and applies the normal end with the status of the `status` file; 143 with the file `terminated` of the step end is the status 0. No valid status is an unknown status. Then the next steps follow |
| A barrier read that is unknown | Keeps the record, the lock, and the start folder, and reads again each 2 seconds |
| Between two steps | Reads the resolver again and continues with the gates of a continuing run |
| Before the first step | Starts the accepted request with its gate rule, its effort, and its queue request |

A resume run and an assist run have the same phases with no step-end watch. The finished tab of a
record closes when the next session tab opens, or at the end of the run. A run of the loop
continues as a run after a takeover, and keeps the lane test of auto mode
([The start of a step](#the-start-of-a-step), "The lanes of auto mode"). Auto mode stays off,
except for a successor that carries it ("The restart", step 6). A usage block in the one
observation of an ended session starts the quota recovery for the default choice
([Usage-limit recovery](#usage-limit-recovery),
[A session that ended while no daemon ran](#a-session-that-ended-while-no-daemon-ran)); for an
explicit host, the normal end applies.

**A queue run.** After the adoption, the daemon reads the queue record again. A record with another
ID, or whose first number is not the recorded issue, ends the run with the outcome `stopped`, code
0, and the line of that end; the queue record does not change. Else the run continues its issue by
the phase, then drains to the next issues. A launch token of the claim that the queue record still
holds goes, and the state becomes `running`. A stop between two issues continues the drain at the
next start. A session whose start folder has no `go` file ends the issue as the table says, and the
queue state becomes `error` with that line.

**A quota recovery.** The recovery record has `schema: 4` with the key `daemon`. A valid schema-2
record with `plan: null` converts to schema 4 when it is read ([Usage-limit
recovery](#usage-limit-recovery)). A record of another schema, or with an invalid field, is refused
with its path and `invalid or obsolete recovery record; inspect it, then remove it`; it is never
read as empty. When the recovery record names a daemon that is gone (a definite read), the new
daemon becomes its owner, and Retry and the bound lane of the recovery accept it. A `POST /retry`
needs a run of this daemon for that issue whose state is not `ending` or `finished`; else it gets
code 3, and the line asks for a new start of the run. So a second Retry of a wait that woke gets the
answer of the first. An unknown read keeps the record and reads again each 2 seconds. A quota wait
continues with its recorded wait ID, step authority, agent choice, and the usage records that it
saw. The daemon prints the wait line again with the same wait ID, so `run retry <n> <wait id>` of
that wait wakes it. A wait whose ID the recovery record no longer has ends its run. A run record of
an older engine has no `opencode` key in the usage records of its wait. The daemon moves it aside as
above, with a line that starts with
`daemon: cannot take over <path>: the record keeps the quota wait of an older engine; start the run again; moved it to <target>;`.

**Per-run failures.** A refusal line, a startup error, a failed queue save, a failed write of the
run record, and an unexpected error end only their run, with the outcome `stopped`, the line, and
the code. A released session that still runs in its tab keeps its start folder (OpenCode reads
`step.md` there at each turn); the run removes each other start folder. An unexpected error also
prints its stack and adds the defect event `run-defect`. One failure stops the whole daemon with
exit 6: a step-end record that can neither be removed nor emptied, because only the end of the
daemon that the record names revokes it. The sessions stay open in their tabs.

**A removed engine version.** The daemon and its runs read the entry of its version folder,
`engine/celetis`, each 5 seconds. For a daemon of a checkout, that folder is the checkout. When the
entry is absent or is not a regular file, as after an update that removed the folder, the daemon
stops as above and exits 3 ([Updates](../plugins/celetis/README.md#updates)). A read that fails
with another error, for example a permission error, stops nothing. The sessions stay in their tabs,
and their run records stay for the next start.

**The restart.** An approved update of the board, or **Restart** of the board after a terminal
update ([Open work during updates](board/README.md#start)), restarts a daemon that runs from the
version folder of its revision, `<base>/.local/share/celetis/versions/<revision>` (the real paths,
read once at the start; a failed read counts as a checkout). A daemon of a checkout never restarts:
its update completes, and the update view says `updated`. The old daemon stops, and a new process of
the installed engine takes over
([ADR-0077](https://github.com/ddinkov10/celetis/blob/main/docs/adr/0077-the-master-daemon-hosts-the-board-and-restarts-as-a-successor.md)):

1. The claim. After the answer of the approval or of the restart request is sent, the daemon
   validates the installed engine: the link names the target, and the source, revision, and clean
   state of its folder are the target. A restart request also validates it once before its answer.
   A failed validation keeps the daemon running, and the update view is `update-failed` with the
   validation line. Else it prints the revision of the installed engine and stops. A claim after a
   stop began (`daemon stop`, a signal, a removed engine version) changes nothing and starts no
   successor, so one restart runs at a time.
2. The stop, as "The stop" says. A stop that reaches the daemon after the claim and before its exit
   cancels the successor: a `POST /stop` (it gets the accepted answer, not 503, so
   `celetis daemon stop` ends normally), SIGINT, SIGTERM, SIGHUP, or a fatal stop such as a
   removed engine version. The daemon then exits with the code of that stop: 0 for a stop request,
   128 plus the number of a signal, 3 for a removed engine version, 6 for the step-end failure
   ("Per-run failures"). No daemon runs after it. The page shows the timeout with the recovery
   line.
3. The spawn. After the release of `daemon`, the daemon starts one detached successor, the
   internal form `daemon --daemon --after <pid> <start>` through the entry `engine/celetis` of the
   installed engine, with `--auto <JSON>` when auto mode is `on`. The successor process is
   `engine/daemon.ts --daemon --after <pid> <start>`. It runs in the main checkout, with the
   environment of the daemon, `HC_SCOPE` removed, and `PORT` set to the actual board port, and its
   stdout and stderr append to `daemon/daemon.log`. Then the old daemon exits 0. A failed spawn
   exits 6, and its line asks for `celetis daemon start`; the runs stay detached for the next start.
4. The wait. The successor reads `{pid, start}` of the old daemon each 250 ms until a definite
   `gone`; an `unknown` read waits too. After 60 seconds it stops with exit 3 and no lock. Else it
   starts as "The start" says and takes over the runs.
5. The port. The board of the successor tries the port of `PORT` first, so the page reconnects at
   its URL. When that port is in use, it searches from `board.port` and prints the new URL to the
   log; `celetis daemon status` prints it. Only the board gets that `PORT`: no run or landing suite
   gets the board port.
6. Auto mode. When auto mode is `on` at the claim, `--auto` carries `{"selection":<selection>}` of
   the loop, and the successor makes that `POST /auto` with `on: true` after its identity file. A
   refusal, for example a lock `auto` of another daemon, goes to the log once, and auto mode stays
   off. Auto mode that is `off` or `stopping` at the claim stays off. The new loop holds `auto` and
   the status says `on` at once, but the loop takes its first issue only after each taken-over run
   of auto mode ends, so auto mode takes one issue at a time across a restart. When one of those
   runs ends with a nonzero code, the loop ends after they all end: it takes no issue, releases
   `auto`, and the status says `off`. An auto off in that wait gives `stopping` until those runs
   end, and a stop in that wait starts nothing. An auto on after a normal start does not wait
   ("The requests").

The successor argument list is a contract between two engine versions. The successor refuses a
list of another shape (`--after` with no PID and start, another option, an extra item) with exit 2,
before its wait. A `--auto` value that the new engine refuses (no JSON, no object, or no valid
`POST /auto` body) does not stop the successor: it serves with auto mode off, and after its
identity file it prints the refused value.

Between the stop and the takeover, no daemon steers the sessions: a session that ends its step in
that gap waits until the successor takes over its run. A known limit: after the old daemon spawned
the successor and exited, or after it closed its socket, a stop does not reach it. Until the
successor writes its identity file, `celetis daemon stop` finds no daemon, and the successor still
starts; stop it after its start.

## The engine and the plugin

The daemon uses the version folder of the engine that started it for the resolver and entry of
each run. Numbered starts, auto-mode starts, and later steps make no update call. The form
`run resume` makes no update call and keeps its saved identity. Before a step starts, the daemon
checks that the entry of its version folder, `engine/celetis`, is still a file
([The master daemon](#the-master-daemon), "A removed engine version").
[Updates](../plugins/celetis/README.md#updates) gives the contract check of the plugin before each
new step session: the engine must serve the contract version that the plugin of the session's host
needs. When it does not, the daemon also writes no session record. So the skills,
the step text, and the engine of a step session share one contract version. Known concrete policy
conflicts are diagnosed. Running consumers do not reserve the update mutex. Run and exact Resume
bind their Codex session to the active installed root through a command-only Local marketplace. A
Git SHA ref alone can force same-revision replacement and is reserved for approved application.
External package edits stay outside the update protocol. Read-only thread and configuration checks
of Codex do not trigger a startup refresh.

[Updates](../plugins/celetis/README.md#updates) owns the read-only check, terminal-confirmed
one-command update, its updater mutex and deadline, and native cache replacement. A restart of the
daemon alone updates nothing. After `celetis update`, the runs of the restarted daemon use the new
engine.

## The MCP server

`celetis --agent <host> mcp` (`engine/mcp.ts`) serves the agent forms of the contract as MCP tools
over stdio. It needs an explicit `--agent <host>`, and it ends when its stdin closes. A tool call runs
one form of the CLI in a child process, so a tool and the shell command of its form share the locks,
the exit classes, the outputs, and the daemon requests. A new agent form of
`engine/lib/contract/contract.ts` gets its tool with no second table
([ADR-0125](../docs/adr/0125-each-agent-form-is-an-mcp-tool-that-runs-the-cli.md)).

**The start.**

- The key `mcpServers` of `plugins/celetis/.claude-plugin/plugin.json` holds the server `celetis`:
  the command `celetis`, the arguments `--agent claude mcp`, and the `timeout` 100000000
  milliseconds (about 27.8 hours). Only the Claude manifest holds the server, because the Codex
  plugin shares the folder `plugins/celetis/`.
- Claude Code names each tool `mcp__plugin_celetis_celetis__<tool>`.
- By the documents of Claude Code 2.1.330
  ([Time limits on MCP tool calls](https://code.claude.com/docs/en/mcp.md)), a `timeout` of 1000 or
  more limits one call and is a floor of the idle window (30 minutes for a stdio server). A call of
  the main conversation that runs for more than two minutes moves to a background task. No real
  session has shown these effects yet.
- On Windows, Claude Code 2.1.330 started the server through the `.cmd` shim on `PATH`, with the
  environment and the start folder of the session
  ([issue #357](https://github.com/ddinkov10/celetis/issues/357), "Design probes"). The start on
  macOS and Linux (a POSIX `sh` shim) is unchecked. The maintainer checks it by hand after the
  landing.

**The tool set.** The server builds it from `commands` of the contract.

- A form is covered when its entry has `agent: true`, is not `internal`, and does not hand the
  terminal to a host session. The forms that are not covered:
  - `intake`, `assist <n>`, and `visual <n> <sha>`: each starts a host session in the terminal of
    the caller.
  - Each form of `dispatch` (`sessionBound` in the contract): it binds its records to the current
    session, which changes on `/clear`. The agent text keeps the shell command.
  - `update`, `install`, `agents`, `root`, and `mcp` (`agent: false`). The agent text keeps the shell
    command of `agents read` and `update check`. `update` is also under the hard limit "No agent
    approval of an update" of `CONSTITUTION.md`.
  - The internal forms `daemon --daemon`, `--session-start`, and `--prepare-state`.
- The name of a tool is the literal words of its form joined by `_`, for example `issue_route` for
  `issue <n> route feature|bug|chore|hotfix`, `daemon_status`, `run_resume`, and `lesson-store_read`. Forms with
  one name make one tool, for example the `run <n>` forms, `next-step <n>` with `next-step --open`,
  `worktree <n>` with `worktree --remove <n>`, and the `setup try` forms.
- Each placeholder, enum word (`a|b|c`), and flag of a form is a parameter. A flag value `a|b|c`, as
  in `--state open|closed`, is an enum. A flag with no value is a boolean, and a flag that repeats (`--attach`, `--ignore`) is an array. A `--x` word inside a form,
  as in `worktree --remove <n>`, is a required boolean. The field `names` of a form names a parameter
  that is not a word, for example `judgment`, `verification`, `consequence`, `novelty`, `scope`, and
  `security` for the digits `J V B N S X`.
- Each tool has the required parameter `checkout`: the absolute path of a folder that exists, where
  the form runs. The server accepts each such folder of the machine, also a folder outside the
  project of the session. A permission rule cannot limit a parameter of an MCP tool (the documents of
  Claude Code 2.1.330, [Match by input parameter](https://code.claude.com/docs/en/permissions.md)).
  So a rule that allows a tool, for example `issue_comment` or `land`, allows its act in each folder
  that a call names.
- The description of a tool holds the `purpose`, else the `help` summary, of each form, with its
  words and required parameters, as in `run <n> --effort <level>` (`n, effort`). The gate
  refuses a covered form with neither. These texts are outside the digest of the contract.
- The annotation `readOnlyHint` is `true` only when each form of the tool declares `read: true`. A
  form is a read when it changes none of these: the project checkout, Git, the tracker, the daemon or
  its state, a session, the queue, a lesson store, a dispatch record, or an installation. The
  event-record entry of a nonzero exit and a transient lock file do not count. `setup check` is not a
  read: it runs `git fetch`.

**A call.**

1. The SDK checks the input against the strict schema of the tool. An input that fails, or an
   unknown tool, gets the error of the SDK, and the call does not run.
2. A `checkout` that is not absolute, or not a folder, gives code 2. On Windows, a path whose root has
   no drive letter and is no UNC root, for example `\Windows` or `/Windows`, is not absolute.
3. The server selects the form and builds the argument list ("The selection and the guard"). A
   refusal gives code 2 with the usage line of the command.
4. The server picks the engine of the call
   ([ADR-0148](../docs/adr/0148-a-session-server-follows-the-installed-engine.md)). The start entry
   is the entry with the highest `contract` in `engine/lib/contract/versions.json` of the server. It
   picks the installed engine when its root is the start root, or when its
   `engine/lib/contract/versions.json` has the `contract` and the `digest` of the start entry. Else, or
   with no installed engine, it picks the start engine while its version folder exists. Else the
   result has code 3 and one of these lines:
   - `celetis: an update removed the engine version of this session; start a fresh session`, with no
     installed engine;
   - the error of the read of the installed engine, for example
     `celetis: CELETIS_HOME must be an absolute path: <path>` or
     `celetis: the installed engine cannot be read: <message>`;
   - `celetis: the installed engine does not serve contract <n> of the tools of this session; start a fresh session`.
5. The server runs `<root>/engine/celetis --agent <host> <arguments>` of the picked engine with Bun
   ([ADR-0083](../docs/adr/0083-a-library-starts-a-celetis-process-through-the-program-entry.md)), in
   `checkout`, with no stdin and no shell. A relative file path resolves against `checkout`.
6. The server waits for the exit of the child, then at most one second for its pipes, so a
   descendant such as the daemon of `daemon start` cannot hold the call. A child that cannot start
   gives code 6.

A refusal before step 5 starts no process. The result is `{ code, class, saved?, json | stdout, stderr }`,
in this key order. `class` is the exit class of the code, or `null` for a code that no class declares.
`json` is the parsed stdout only when the stdout is one JSON value that prints back to the same text
(compact or with an indent of 2, with or without one final newline). Else `stdout` holds the text as
it is, also for JSON Lines (`events`) and an empty stdout (`stdout: ""`). For a nonzero code whose
result is longer than 10,000 characters, the server also writes it to `result.json` in a new
`celetis-mcp-` folder of the temporary folder, and `saved` is the absolute path of the file. The
result comes as `structuredContent` and as JSON text in one text block. `isError` is `true` when
`code` is not 0.

**The selection and the guard.** The server treats the input as untrusted, and the CLI parses it
again.

- A form matches an input when the input holds each required parameter of the form and no parameter
  outside the form. A `false` boolean, an empty array, and an absent value count as not given.
- An input that matches no form gives code 2. When two or more forms match and build different
  argument lists, the input gives code 2. For example, `run` with `n`, `effort`, and `model` matches
  both flag forms of `run <n>`, and both build `run <n> --effort <level> --model <model>`.
- The guard refuses with code 2 and starts no process when:
  - a string value, or an element of an array, starts with `-`;
  - the built list matches exactly a form that the input did not select, for example `issue_view`
    with `n` set to `create` builds `issue create view`, which is `issue create <file>`;
  - the built list starts with two or more leading literal words of a form outside the tool, for
    example `issue_comment` with `n` set to `create` builds `issue create comment a.md`. Forms of the
    same tool are exempt.

**These rules also hold.**

- **The revision.** The tool list and its schemas come from the start revision of the server. An
  update reaches the calls of an open session with no reconnect (step 4 of "A call"). A new tool shows
  only in a fresh session. A server that starts from a checkout (for example
  `"$PWD/engine/celetis" --agent claude mcp`) also runs the installed engine when it serves the start
  entry. So to check a changed form of the checkout, run
  `"$PWD/engine/celetis"` by its path, not through the server.
- **No timeout and no kill.** The server sets no timer on a child and sends it no signal, also for
  `land` and `worktree`. A cancel of the client does not end the child.
- **Concurrent calls.** Each call starts its own child. The locks of the CLI order them.
- **The environment.** The child gets the environment of the session, for example
  `CELETIS_COORDINATOR` of the coordinator session, with `BUN_RUNTIME_TRANSPILER_CACHE_PATH=0` and
  `DO_NOT_TRACK=1`.

**The gate.** `scripts/verify.ts` reports an error when:

- `names` names a word that is no placeholder or enum word of the form;
- an agent form is no tool and is not one of the forms that are not covered;
- a covered form has no `read` value;
- a placeholder or enum word has no parameter name, a form gives one parameter name twice, or a
  parameter is named `checkout`;
- a tool name breaks the MCP name rule (1 to 128 characters of `A-Z`, `a-z`, `0-9`, `_`, `-`, and `.`),
  or two tools get one name in Claude Code, where each other character becomes `_`;
- a tool holds a form of `update`, `install`, `agents`, `root`, `mcp`, or `dispatch`;
- one parameter of a tool has two kinds or two value lists;
- one input of a tool matches two forms with different argument lists;
- the guard refuses the sample input of a form, or that input builds a list that does not match the
  form.

The gate does not check the text of a description, or that a `read` value is true.

**Limits.**

- The macOS and Linux start is unchecked ("The start").
- Claude Code 2.1.330 sends a successful text result of more than 50,000 characters to a file. Of an
  error text of more than about 11,000 characters, it keeps the first and the last 5,000 characters
  ([MCP output limits and warnings](https://code.claude.com/docs/en/mcp.md)). The server sets no size
  limit, and it holds the whole output of a child in memory. For a long error, `saved` is in the first
  5,000 characters, and the file keeps each line that the cut removes.
- A session that ends during a call leaves its child running, and the output goes nowhere, as for a
  shell call.

## The session tab

For each session, also an exact resume, the daemon opens a new hc terminal (`hc run --bg --no-parent
--no-notify`) with a tab in the main checkout, with the labels `herdr.space=<id>` and
`celetis.link=#<n> <step>`. The tab is in the space of the Herdr app that has the
name of the folder of the main checkout, and its name is `#<n> <step>`. When that space is missing,
the Herdr app makes it, and the daemon names it. The file lock `<git common dir>/celetis/space.lock`
lets one process at a time find or make the space. The wait for a new space stops after 10 seconds.

The tab runs the start barrier, the internal form
`daemon --session-start <folder> <daemon PID> <host> <attempt ID or -> <recovery or -> <arguments>`,
through the engine entry `engine/celetis` of the engine of the daemon. On macOS and Linux, the tab
runs through a login shell of `$SHELL` and keeps a shell after the barrier exits. The entry replaces
its process with `daemon.ts --session-start …` under the same PID. On Windows, a tab wrapper (`bun -e`
with the isolation flags) sets `BUN_RUNTIME_TRANSPILER_CACHE_PATH=0`, `DO_NOT_TRACK=1`, and the other
variables of the tab, and starts the entry with no shell. The entry starts
`daemon.ts --session-start …` as a child ([The master daemon](#the-master-daemon) and ADR-0034).
After the program exits, the wrapper holds the tab with
`<program> exited <code>. Press Enter to close this tab.` until Enter.

`<folder>` is a private start folder in `<git common dir>/celetis/`:

1. The barrier writes `pid` there: its PID and its process start. The daemon accepts that record
   only when that process runs, has that start, and runs `daemon.ts`.
2. The daemon registers that PID in the issue lock. For a step, it also publishes the step-end
   record and starts the job of the step end. It then writes `go`, which releases the barrier.
3. The barrier waits for `go` while the daemon lives; it exits with status 3 before `go` only when
   the daemon process does not exist. After `go`, it reads `env`, one JSON object of strings. An
   invalid `env` writes `error` and the status 1 to `status`, exits with status 1, and starts no host.
   Else the barrier starts the host as its child, writes the exit status of the host to `status`,
   and exits with that status. On Windows, before it starts the host, the barrier creates and joins
   the job object `Local\celetis-attempt-<attempt ID>` (`Local\celetis-session-<folder name>` for `-`)
   with no breakaway, so each process of the host is a member of that job. A job name that exists
   already, or a failed create or join, gives status 6 with the line on stderr, and no host starts.

The exit of the barrier is the one sign that the session ended. A missing or invalid `status`, for
example after a person closed the tab, is an unknown status, and it counts as a failure: before issue
progress, the attempt ends as `failed` with the cause Unknown ([A failed run](#a-failed-run)).

The session gets the login environment of its tab, not the environment of the daemon. The barrier
sets `CELETIS_SESSION_AGENT` to the host, and `CELETIS_ATTEMPT` to the attempt ID of a step session, a
resume session, or the session of an assist run. It removes `CLAUDE_CODE_EFFORT_LEVEL` for Claude,
sets `CODEX_HOME` to the resolved native home for Codex, and removes `OPENCODE_CONFIG_CONTENT`,
`OPENCODE_CONFIG`, and `OPENCODE_CONFIG_DIR` for OpenCode. The values of `env` come last and replace
a value of the tab. The daemon reads no `HC_TERMINAL_ID`, so a run that an agent starts from its shell
tool opens tabs of its own and does not touch the terminal of its session.

Each session tab of a run, also of a resume, opens in the background, and the focus of the Herdr app
does not move. Go of the board brings it to the front. A tab that a person opens (New intake, Assist,
Make visual, and Open shell of the board, and `celetis coordinator`) comes to the front. The daemon
closes a tab (`hc kill`, then `hc rm`) only after a normal end: the status is 0, or 143 with the file
`terminated` of the step end ([The step end](../plugins/celetis/docs/workflow.md#the-step-end)), and,
for a step, a saved turn has a verified identity. It closes that tab after the next session tab of
the same start is open, or when the run ends. Each other end leaves the tab open with the last screen
of the host and a shell under it: another nonzero or unknown status, a session with no verified
identity, and a session whose daemon stopped. A tab whose barrier the daemon did not release closes,
and no host starts in it.

The run ends with code 6 when the tab cannot open, when the tab ends before its barrier reports, or
when the barrier record is not valid. It ends with code 3 when the space lock stays held. While the
terminal stays live and the barrier has not reported, the daemon warns once after 60 seconds and
waits on. On macOS and Linux, the lines of an early tab end and of the warning ask you to check the
login files of `$SHELL` in that tab; on Windows, they ask you to read that tab. These lines show only
as the `line` of the row of `celetis daemon status` and in `daemon/daemon.log`.

## The coordinator session

The coordinator session is one interactive session of a host with the skill `coordinate`, in a tab
that the daemon opens. It is no run: it has no issue, no issue lock, no step-end watch, and no resume
by the daemon. You end it in its tab, or with End session on the board ("The board acts").

**The forms.** `celetis coordinator` (`engine/coordinator.ts`) sends `POST /coordinator/open` with the
selection of `--agent` and `CELETIS_AGENT`, as `run` does, and waits at most 120 seconds.
`celetis coordinator status` prints the object of `GET /status` as one JSON line. The forms `read <n>`,
`send <n> <file> --as maintainer|coordinator`, and `end <n>` send `POST /coordinator/read`,
`POST /coordinator/send`, and `POST /coordinator/end-assist`. The row of `coordinator` in
[The commands](../plugins/celetis/README.md#the-commands) gives the lines and the exit codes. The board
opens the session with the default agent order and no focus move (the quiet open).

**The open.** The daemon answers one open at a time. In this order, it:

1. reads the barrier process of the coordinator record, when there is one. When it runs, the daemon
   brings the tab to the front (not for the quiet open) and answers `{accepted: true, opened: false}`.
   A failed focus, and a failed read, refuse with code 6; the record stays. When the process is gone,
   the daemon removes the record and its start folder;
2. selects the host as `assist` does, with the local order and the usage records;
3. checks the native home of the host, the update policy of its plugin, the host on `PATH`, the
   contract version of its plugin ([The engine and the plugin](#the-engine-and-the-plugin)), the file
   `skills/coordinate/SKILL.md` of the plugin root, and `hc` and the Herdr app;
4. for OpenCode, creates the session on a short private server, with the configured model and a new
   `ses_` ID ([OpenCode](../docs/hosts/opencode.md#interactive-sessions), "Interactive sessions"). A
   failed model read refuses the open with `daemon: cannot read the OpenCode model; start the run again`,
   and a failed create with
   `daemon: cannot create the OpenCode session <id>; it can exist with no message; start the run again`,
   each with code 6, and opens no tab. Then it opens the tab `Coordinator` in the main checkout as a session tab
   ([The session tab](#the-session-tab)), with the focus only for `celetis coordinator`. The barrier form
   is `daemon --session-start <folder> <daemon PID> <host> - - <arguments>`. The host gets
   the interactive arguments of `assist` and the prompt of the skill `coordinate`: for Claude Code
   after `--session-id <uuid>`, for OpenCode after `-s <ses_id>`, each a new ID. For OpenCode,
   `OPENCODE_CONFIG_CONTENT` holds the skills of the plugin root and no step text. The tab sets
   `BUN_RUNTIME_TRANSPILER_CACHE_PATH=0`, `DO_NOT_TRACK=1`, and `CELETIS_COORDINATOR=<token>`, a new
   random UUID. After an exit with status 0, the tab keeps no shell (macOS and Linux) or closes
   (Windows). On Windows, another exit holds the tab until Enter;
5. waits for the barrier. A tab that ends first, a barrier record that is not valid, and 60 seconds
   with no barrier record close the tab, remove the start folder, and refuse with code 6. A failed
   read of the terminal does not end the wait. A daemon stop in the wait closes the tab, removes the
   start folder, and refuses with code 3 and the stop line;
6. writes the coordinator record, releases the barrier, and answers `{accepted: true, opened: true}`.
   For OpenCode (`promptWaits` of the adapter), it then presses Enter once in the tab when the prompt
   waits there, as for a step ("The arguments of a session"), with the label `coordinator`. The press
   stops when the daemon removes the record.

Each refusal is a 409 answer with its line and code ("The requests"). The lines of the config reader,
the contract check, and the setup checks keep their codes.

**The record.** `daemon/coordinator.json` (mode 0600):
`{schema: 2, host, terminal, barrier: {pid, start}, folder, token, session, prompt, startedAt}`.
`terminal` is the hc terminal of the tab, `barrier` the barrier process, `folder` its start folder,
`token` the value of `CELETIS_COORDINATOR`, `prompt` the last argument of the host, and `startedAt` the
time of the open in whole seconds. `session` is the native session ID: the `--session-id` of Claude
Code, the `ses_` ID of OpenCode, and `null` at the open for Codex. For Codex, the daemon searches in
each pass for the one thread of the main checkout with the exact `prompt` that starts at or after
`startedAt`. At one confirmed match, it writes the ID and prints
`daemon: coordinator: the codex session has the ID <id>`. No match searches again in the next pass. Two
or more matches are no identity: the daemon prints one line and stops the search for that record.

The daemon is the one writer of the record. It reads the barrier process each 2 seconds, and removes
the record and the start folder only after a definite read that the process is gone. A record that
does not validate is no record: the daemon prints its path and the cause once, and the next open
writes over it. A record of schema 1 is not valid: end its session in its tab, and the next open
starts a session with an ID.

**The takeover.** Before it opens the board, a daemon, also a successor, reads the record. It takes
over a record whose barrier runs, also with `session: null`, keeps a record whose read fails, and
removes a record whose barrier is gone. Until its loop of the record, the attention states, and the
notes starts, `open` and `act` of the board answer the takeover line. `celetis daemon stop` keeps the
record and leaves the session open in its tab. Until the next start, each form of `coordinator` exits
3 with the line of no daemon.

**The value of the session.** Each command of the session has `CELETIS_COORDINATOR`, which the
default environment policy of Codex keeps (its name holds no `KEY`, `SECRET`, or `TOKEN`). A step
session has no such value. Each process of the same user can copy the value: it is a guard against a
confused agent, not a security boundary.

**The attention state.** Each 2 seconds, the daemon sets the field `attention` of each run row from
`hc get` of its terminal. A run has a terminal in the states `running`, `checking`, `waiting`,
`exiting`, and `stopping`, and as a taken-over run with a live session. The first row that matches
decides:

| Row | Condition | `attention` |
| --- | --- | --- |
| 1 | The state of the run is `quota-wait` | `quota-wait`, kind `null` |
| 2 | The run has no terminal | `null` |
| 3 | The read failed, and a second `hc get` does not say that the terminal is gone | no change |
| 3a | The read failed, and the second `hc get` says that the terminal finished or is gone | `null` |
| 4 | The status is `blocked` | `dialog`, with the kind that the host reported, else `null` |
| 5 | The status is `idle`, `done`, or `error`, the state is `waiting`, and the turn of the terminal equals the turn of the state | `turn-ended` |
| 6 | The status is `idle`, `done`, or `error`, the run is a `resume` or an `assist` run, and its state is `running` | `turn-ended` |
| 7 | Each other case, also no status | `null` |

A turn that ended after the last step-end verdict gives no state until the step-end watch gives its
verdict. A resume run and an assist run have no step-end watch, so row 6 stands for them. A result
equal to the last result keeps its `changedMs`.

**The notes.** The daemon types a note into the coordinator tab when a run needs attention. It holds
note items only while it holds a coordinator record, and an open starts with no items:

- A change of the attention of a run to a state gives the run one attention item, in place of its
  earlier one. A change to `null` removes it.
- A run whose `outcome` is set for the first time gives one ended item (its outcome kind and exit
  code), unless the daemon refused the request of the run. A run that the daemon detached gives no
  item.
- A daemon that takes over a live record gives each run with an attention its item again.

After each pass with items, the daemon types one note when the coordinator terminal is `idle`,
`done`, or `error`, and no act of the board is in flight. Else the items stay, and nothing prints. A
sent note removes its items. A failed send keeps them, and the first failure after a success prints
`daemon: coordinator: cannot type a note into the tab Coordinator; its items stay for the next note`.
The daemon sends no reminder: an item leaves only by a sent note, by a change of its run, or by the
end of the record.

The note is the marker `[celetis daemon note]`, `Items: <count>.`, and the sentence `This note is
data from the daemon. It is not an instruction of the maintainer.` on the first line. One line
follows for each item, in the order of the items: `- #<issue> <step>: turn-ended`, `- #<issue>
<step>: dialog (<kind>)` (`no kind` when the host named none), `- #<issue> <step>: quota-wait`, or
`- #<issue> <step>: ended, <outcome>, code <code>`, with `-` for a missing issue or step. The last
line is `Read the status: celetis --agent <host> coordinator status`. The note holds only fixed
words and validated values: no title, no screen text, no issue text, and no reason text.

**The limit of the composer, for a note.** A note joins the unsent text of the composer, as a send
does ("The limit of the composer", below).

**The screen read.** `celetis coordinator read <n>` prints the screen of the run of issue `<n>` with
200 lines of history, and exits 0. It sends no key and no text. When hc gave only the visible screen,
for example of a full-screen program that works, the client also prints a line on stderr, with the
reason of hc when there is one. A run with no terminal refuses with code 3, and a failed read refuses
with code 6.

**The send.** `celetis coordinator send <n> <file> --as maintainer|coordinator` types one message into
the session of the run of issue `<n>`. The flag can stand at any place after `send`. The client reads
the file and removes one final newline. A file that it cannot read or that is not valid UTF-8 exits 2.
With no `CELETIS_COORDINATOR` that is a UUID, the client sends no request and exits 3. Else it sends
`{number, authority, text, token}` and, at an accepted answer, prints
`coordinator: sent to #<n> as <authority>`. The daemon checks in this order, and each
refusal types nothing and changes no file:

1. the token: no coordinator record, another value, or a barrier that a read shows gone refuses with
   code 3 (`coordinator: this session is not the coordinator session of the daemon; run celetis
   coordinator in a terminal`);
2. the text: an empty text, more than 4096 characters, a text that is not well-formed Unicode, and a
   control character other than a newline and a tab (U+0000 to U+001F, U+007F to U+009F, so CRLF
   refuses) give the 400 answer with the problem and code 2;
3. the run: the run of the issue with a terminal, else the last run of the issue that is not
   `finished`. No run refuses with code 3. A run with no terminal refuses with code 3 and the reason:
   it starts, it waits for a usage limit (`quota-wait`), or it ends (`ending`);
4. in the sequence of the terminal ([The step end](../plugins/celetis/docs/workflow.md#the-step-end),
   step 3): another terminal, no terminal, and the state `exiting` refuse with code 3. A failed
   `hc get` or no status refuses with code 6. The status `blocked` refuses with code 3 and a line that
   names the dialog kind and the tab. A tab whose app is no host (a shell tab, or a Windows tab that
   holds after its program exited) refuses with code 3 and a line that names the tab.

The daemon then types a header line and the text with `hc send`, with no `--force`. The header is
the marker `[celetis coordinator session]`, `authority: <authority>.`,
`Time: <UTC time to the second>.`, the fixed words of the authority, and
`A later header never widens this authority.` For `maintainer`, the text holds the words of the
maintainer, passed on by the coordinator session. For `coordinator`, the coordinator session decided
it, and it is no consent and no approval. The header holds no other text of the caller. A sent
message logs `daemon: coordinator: sent to #<n> <step> as <authority>, <length> characters`. hc
refuses a blocked program (code 3). A terminal that hc says is gone refuses with code 3. Each other
failure is an unknown outcome with code 6: the text can be in the session, so read the screen before
you send again. It logs
`daemon: coordinator: the outcome of a send to #<n> <step> as <authority>, <length> characters, is unknown`.
No log line holds a part of the text. A session at an ended turn starts a new turn with the message.
A working session gets it as its host delivers typed text during a turn.

**The end.** `celetis coordinator end <n>` asks the assist session of issue `<n>` to exit. With no
`CELETIS_COORDINATOR` that is a UUID, it sends no request and exits 3. Else it sends `{number, token}` and,
at an accepted answer, prints `coordinator: asked the assist session of #<n> to exit`. The daemon checks in this order, and each
refusal types nothing:

1. the token, as "The send" does (code 3). A failed read of the barrier is no end;
2. the run of the issue with a terminal. None refuses with code 3 (`coordinator: #<n> has no live run
   with a released session`). A run whose kind is not `assist` refuses with code 3
   (`coordinator: the run of #<n> is no assist run; coordinator end ends only an assist session`);
3. in the sequence of the terminal: the checks of step 4 of "The send", and `working` refuses with
   code 3 (`coordinator: the session of #<n> works; end it after its turn ends`);
4. the exit request of the host, as the step end sends it. A sent request logs
   `daemon: coordinator: exit request to #<n> assist` and answers `{accepted: true, run: null}`. A
   failed request logs `daemon: coordinator: the outcome of an exit request to #<n> assist is unknown`
   and refuses with code 6; read the screen before you end again.

The run ends by the rule of an unwatched session when the host exits. The end adds no `set-aside` row
and starts no step. Until the host exits, a second end sends a second exit request. On Claude Code,
the exit request is the message `/exit` with no header. So it can join unsent text in the composer
("The limit of the composer"), and the end can answer `{accepted: true, run: null}` while the session
stays open.

**The limit of the composer.** When the maintainer left unsent text in the composer of the session,
hc pastes the message after that text, and hc cannot refuse a composer with text. So the session that
receives a message takes the header at any place of the message, and the text before the header is no
answer.

**The board acts.** The board server reaches the coordinator only in the daemon process, through
`engine/board/adapter.ts`: it reads the facts of the record (the host, the terminal, the session ID,
and the prompt, else `null`), makes the quiet open (`open`), and takes one act (`act`):
`{kind: 'say', text}`, `{kind: 'key', key}`, `{kind: 'interrupt'}`, or `{kind: 'end'}`. The socket
has no path for the acts: `POST /coordinator/say`, `/coordinator/key`, `/coordinator/interrupt`, and
`/coordinator/end` get 404. While the daemon stops, `open` and `act` answer the stop line, and during
the takeover the takeover line, each with code 3 ("The requests"). The one target of an act is the
terminal of the coordinator record. The daemon checks in this order, and each refusal types nothing:

1. the shape: another kind or field, a key outside the table, and a text that "The send" refuses give
   the 400 answer with code 2. The keys are `up`, `down`, `enter`, `esc`, `1`, `2`, and `3`;
2. the record: no record refuses with code 3 (`coordinator: no coordinator session runs; press
   Coordinator on the board to start one`);
3. in the sequence of the coordinator terminal: the record again, then the barrier process (gone
   refuses with code 3 and the line of no record; a failed read refuses with code 6), then `hc get`.
   A failed `hc get` refuses with code 6
   (`coordinator: cannot read the hc status of the tab Coordinator; nothing was sent`);
4. the state of the session and the acts that it permits:

   | State | hc status | Acts |
   | --- | --- | --- |
   | `starting` | none | none of the four |
   | `dialog` | `blocked` | a key |
   | `works` | `working` | a message, an interrupt |
   | `turn-ended` | `idle`, `done`, or `error` | a message, an end |

   Another act refuses with code 3 and a line that names the state, with the kind of a dialog:
   `coordinator: the coordinator session shows a dialog (<kind>); a message is not possible in this
   state`.

Then the daemon does the act:

- **say** types the text with no header, as the maintainer types it, and waits at most 90 seconds.
  hc first waits for an unsent draft of the tab (60 seconds by default), then submits the draft and
  the text as one input. hc refuses a blocked program (code 3). A terminal that hc says is gone refuses
  with the line of no record. Each other failure is an unknown outcome with code 6 (`coordinator: the
  outcome of the message is unknown; read the log of the panel before you send again`);
- **key** presses one key (`hc keys`). hc presses a key in each state, so the state check is the one
  guard that a key goes only into a dialog;
- **interrupt** runs `hc interrupt` and waits at most 30 seconds. It is accepted when hc names the stop
  key that it pressed. The answer holds no result of the turn;
- **end** sends only the exit request of the host, as the step end does, and waits at most 90 seconds:
  a draft holds the `/exit` of Claude as it holds a message. The record goes when a definite read
  shows that the barrier is gone ("The record").

For a key and an interrupt, a terminal that hc says is gone refuses with the line of no record, and
each other failure is an unknown outcome with code 6. A failed exit request is an unknown outcome.

An accepted act logs one line: `daemon: coordinator: board: say, <length> characters`,
`daemon: coordinator: board: key, <key>`, `daemon: coordinator: board: interrupt`, or
`daemon: coordinator: board: end`. An unknown outcome logs the same words and `; the outcome is
unknown`, and its line of code 6 tells the maintainer to read the log of the panel first. No line holds
a part of the text. The acts, the notes, the sends, and the ends of one terminal go one after the
other. So a message that waits for a draft holds a key, an interrupt, and an end too, and a note and a
message are never in one composer.

A stop of the daemon waits at most 5 seconds for an act in flight and does not abort it. An act that
takes longer gets no answer, and its message or end can still arrive in the session. The page then
shows a failed request, keeps the text, and shows the line of an unknown outcome. A note never waits
behind an act in flight, and the items of a stopped daemon end with it. Each `hc` call of a note has a
bound of 15 seconds.

**The board.** The coordinator session is no item of the strip Human sessions
([The cards](board/README.md#the-cards)). Its one place on the board is the header control
`Coordinator`.

**Limit.** The daemon records no usage observation of the coordinator session, and a usage limit of
its host stops it as it stops an `assist` session.

## A stop of a run

A `run` or `queue` form has nothing to stop
([Start the script](../plugins/celetis/docs/workflow.md#start-the-script)).
`celetis daemon stop` detaches every run ([The master daemon](#the-master-daemon), "The stop"): each
run stops its job of the step end and removes its step-end record. A session whose barrier the run
released stays open in its tab and keeps the issue lock until it exits, so leave it with `/exit`.
Before the release, the run closes the tab. A stopped queue run does not write the queue record.

**The Stop of a run.** The request `POST /halt {number, terminal}` (the board Stop) ends the session
of one run of the daemon. The daemon refuses with 409, code 3, and one line, in this order:

1. No run of the daemon holds the issue in a state other than `ending` or `finished`:
   `daemon: #<n> has no live run of the daemon; close its tab, then use Set aside`.
2. A landing of the issue runs (`status.landings`):
   `daemon: a landing of #<n> runs. Wait for the landing to end, then stop again.`
3. The terminal of the run is another one: `daemon: the card of #<n> is stale: its run has another
   session now; read the board again`.
4. The state of the run is not `running`, `waiting`, `checking`, or `stopping`, or its session has
   already ended: `daemon: #<n> has no session that runs now`.
5. The host is Codex, which has no proved end:
   `daemon: The daemon cannot prove the end of a Codex session. Close its tab, then use Set aside.`

A refused Stop changes nothing. An accepted Stop sets the stop flag of the run (the key `stop` of the
run record, with the terminal and the time), marks the run `stopping`, and closes the tab. The daemon
then proves the end of the attempt (step 2 of [Usage-limit recovery](#usage-limit-recovery)): 5 s
after the tab close, it sends SIGTERM to each member that still runs, SIGKILL 5 s later, and reads for
at most 5 s more. A failed read of the process table reads again for at most 20 s; then the result is
`unverified`. A process on the terminal that the proof first sees after the tab close is only counted,
unless its environment carries the attempt marker. When the daemon signalled a process, it prints
`#<n>: the daemon signalled <k> processes of the attempt (SIGTERM: <pid> <name>, …; SIGKILL: …)`
(on Windows `#<n>: the daemon ended <k> processes of the attempt in its job (PIDs: …)`), with the
executable name only, and records the event `attempt-signalled`. A second Stop while the flag is set
changes nothing.

The flag wins over each session end: when the session ends (any exit code) or the usage watch reports
a block, the run proves the end and writes no recovery record. A proven end removes the start folder,
adds the issue to the `set-aside` file, records no no-progress row, starts no next step, and ends the
run with the outcome `stopped` and the line `#<n>: stopped by the maintainer; set aside`. A queue run
ends as a stopped step: the queue record gets the state `error` with that reason. An unproved end adds
no set-aside row. It prints the line of an unverified recovery, with the reason
`stopped by the maintainer.`, the cause, the running PIDs, the native resume, and the act
`End those processes, then restart the daemon: celetis daemon stop, then celetis daemon start.` The
run then ends with the outcome `stopped` and keeps the issue lock until the daemon stops. While the run
is `stopping`, `POST /land` of the issue refuses with 409, code 3, and
`daemon: #<n> is stopping; the landing does not start`.

When the session has not ended 60 seconds after the Stop request, the daemon clears the flag, closes
the held job, restores the state of the run, and prints
`daemon: #<n>: the tab did not close; the run goes on`. A successor daemon that adopts a record with the flag keeps the flag, does not close the tab
again, and clears the flag at the rest of the 60 seconds. A session that ended while no daemon ran
ends as a Stop. So does a record with the flag and no session, or a session that did not start: the
run adds the issue to the `set-aside` file and starts no step. A usage block that arrives while the
flag is set waits for the session end. When the flag clears first, the run handles the block as a
usage-limit recovery.

## The agent of each start

At each start, the daemon reads the local order, the main config, and the per-host usage records
again. The effective order of the step is the local order. When the `agents` field names a preferred
agent for the step and the local order includes it, that agent comes first. The default choice takes
the first host of that order with no active block. An explicit choice keeps its host and ignores the
preference. The preflight and the contract check of the selected host run after the selection. A
missing executable or another setup error of a preferred agent stops the start, and no next agent is
tried; the remedy is a local exclusion of that agent.

Each step session gets a usage attempt. A Claude step gets attempt-local `Stop` and `StopFailure`
hooks through `--settings`, beside its `--session-id`. The hooks run with no shell, so they run on
Windows with and without Git Bash. The hooks run `git`, so `git` must be on the `PATH` of Claude, else
the host records no usage. The daemon reads a Codex step through `thread/read` and
`thread/turns/list` after it saves its verified ID. The daemon acts only on the observation of its own
attempt, also when the shared record keeps a newer attempt.

## Usage-limit recovery

Only a daemon-owned step with the default choice continues on another agent. A confirmed refusal of an
explicit host is recorded; that session stays open, and no other agent starts. After a confirmed
refusal of the default host, the daemon:

1. Saves the block, writes `<git common dir>/celetis/recovery/<n>.json` (schema 4, with the key
   `daemon`, and `issue` as the issue key in a JSON string) with the state `recovering`, and stops the
   job of the step end. A read of a schema-2 record with `plan: null` converts it to schema 4, keeps
   each other field, and keeps the original bytes in an archive file beside it. A record whose number
   the grammar of the tracker refuses stays as it is and is refused.
2. Ends only its own attempt, with each process of it
   ([ADR-0113](../docs/adr/0113-the-attempt-end-ends-each-process-of-the-attempt.md)). The barrier
   gives the host `CELETIS_ATTEMPT=<attempt id>`, and each child inherits it. A resume session also
   gets an attempt ID in its run record, so a Stop proves its end the same way. Codex has no proved
   end on either platform, so its result is always `unverified`.

   On macOS and Linux, for Claude, the members are the processes of the tree under the barrier, the
   processes with the attempt entry in their environment, and the processes on the controlling
   terminal of the tab outside the tab shell. The daemon, the tab shell, the barrier, and PID 1 are
   never members. A process whose two `ps` views differ and whose text holds the entry is only
   counted. The daemon sends `/exit`, and SIGTERM to the host when the barrier still runs 10 seconds
   later. It reads the members each 250 ms. A grace of 5 seconds starts at the earlier of the
   barrier end and that 10-second point. Then the daemon sends SIGTERM to each member that still runs with its recorded start time, SIGKILL
   5 seconds later, and reads for at most 5 seconds more. So a writer that left the tree, as with
   `cmd &` or `nohup`, still ends. The result is `unverified` for a session with no controlling
   terminal (`ps` shows none, `?`, or `??`), a missing marker, a failed process read, and a member that
   still runs after the final read (`processes of the attempt still run after SIGKILL`, with the
   running PIDs). The check cannot see a process that leaves the tree and the terminal and whose
   environment `ps` cannot show: one that clears the entry, or a macOS platform binary such as
   `/bin/sh`. No Linux run has proved the Linux terminal names (`pts/<n>`).

   On Windows, the members are the processes of the job of the barrier
   ([The session tab](#the-session-tab)). A Stop opens the job before it closes the tab. When the
   first read holds no process other than the barrier, the attempt is quiescent. Else, for a
   recovery, the daemon sends `/exit`, and ends the host with `TerminateProcess` and status 143 when
   the barrier still runs 10 seconds later. A Stop sends no request. The daemon reads the members each 250 ms. A
   grace of 5 seconds starts at the tab close for a Stop, and for a recovery at the earlier of the barrier end and that 10-second
   point. Then the daemon ends each member other than a live barrier with `TerminateProcess`, or the
   whole job with `TerminateJobObject` when the barrier has ended, and reads for at most 5 seconds
   more. When the barrier does not run at the start of a recovery check, the daemon ends no member
   and waits at most 20 seconds for the members to end. A job that cannot be opened, a failed read of
   the members, a failed exit request, and a member that still runs at the end give `unverified`, with
   the running PIDs. After a job end, the reason is
   `processes of the attempt still run after the job ended them`. After the barrier exits, the proof
   reads the record of the barrier
   ([A session that ended while no daemon ran](#a-session-that-ended-while-no-daemon-ran)). The check
   cannot see a process that a broker starts outside the job, for example a scheduled task or a WMI
   process.
3. On `unverified`, starts no other agent. The tab stays open, and the run keeps the issue lock. The
   daemon stops with a line that names the reason, the cause, the running PIDs, the tab, and the
   native resume command of the session from the main checkout.
4. After proof, archives the session record ([Sessions](#sessions)), prints the native resume command,
   and binds the one dirty lane of the issue: its path, branch, HEAD, and a digest of its status,
   diff, and untracked files. Two or more dirty lanes of the issue give no binding.
5. Reads the issue again. When the record, the live daemon, the issue lock, the attempt, and the lane
   binding all match, the bound lane does not stop the read. A dirty main checkout, another dirty
   lane, a changed branch, HEAD, or digest, and an unresolved merge, rebase, cherry-pick, or revert
   still stop it.
6. Starts the same step again on the next eligible host of the effective order of the step, when the
   decision is the same step with the same spec digest and `## Plan` comment. The first authorization
   of the start still holds, so the skip, no-progress, and gate checks do not apply to this retry. A
   changed spec or plan of that step stops. A new step follows the normal checks, its gate included.

The retry session gets `CELETIS_RECOVERY`, the attempt ID, in its environment, and `- recovery: yes`
in its header. A `specify` session has no step text, so its retry gets no header line. `worktree`
validates the recovery record again
([the lane worktree](../plugins/celetis/references/procedures/worktree.md)). A normal end of a session
removes the recovery record. The next step computes its own effective order, so a recovered preferred
host takes the next step. A preference change or a recovered block does not stop a session that
works.

## A failed run

The usage hook of a Claude step session or resumed session records each `StopFailure` of its attempt,
except `rate_limit`, which stays the usage-limit recovery above. The capture folder of the attempt
holds two more files, each with mode 0600: the hook is the only writer of `failures.json`, and the
daemon is the only writer of `retries.json`. Each file keeps its last 64 entries. A missing file reads
as an empty list. An unreadable `failures.json` reads as an empty list, and the next write of the hook
replaces it. An unreadable `retries.json` stops the automatic retries: no retry is due, the run types
nothing, and the daemon does not write the file. The watch of the session then prints one time
`daemon: #<n> cannot read retries.json in <capture folder>: no automatic retry runs, and Resume types nothing; continue in the tab <tab>`.

- A failure observation has a key (a digest of the prompt, the error, and the detail), the `error`
  type, the detail, and the time. An `error` value that the table does not list is recorded as
  `unknown`.
- The detail is `error_details`, else `last_assistant_message`, with the `error` type in parentheses,
  with no control characters or line breaks, and at most 4096 characters.
- A `Stop` after a failure records a success, which ends the failure series. A `Stop` after a
  success, and a repeated event, write nothing.
- A retry entry names the failure that it answers, its kind (`auto` or `press`), the time, and whether
  the text was sent, skipped, or of unknown result. A second entry with the same failure and kind
  replaces the first one. A press entry that is sent or of unknown result starts a new series. A
  skipped press entry does not, so the cause stays.

The cause of a failure gives its actions:

| Cause | `error` values | Actions |
| --- | --- | --- |
| Provider fault | `server_error` | Resume |
| Setup fault | `authentication_failed`, `oauth_org_not_allowed`, `account_on_hold`, `billing_error`, `model_not_found`, `cloud_credential_error` | Resume |
| Setup fault (no start) | a session that ended before a saved turn | Start fresh |
| Broken session | `invalid_request` | Start fresh |
| Unknown | `unknown`, `max_output_tokens`, a nonzero exit before progress, each failure of a Codex or OpenCode step | Resume, Start fresh |

A Codex step never gets Start fresh. Codex and OpenCode steps have no failure and retry records. Only
a provider fault retries by itself: 60 seconds and 300 seconds after the failure, with the text
`Continue.`. A third provider fault, a skipped retry, or another cause in the same series stops the
retries. On Claude Code 2.1.332, a 400 `invalid_request_error` gave the `error` value `unknown`, not
`invalid_request`, so it gets the cause Unknown
([the Premise proof of #372](https://github.com/ddinkov10/celetis/issues/372#issuecomment-7253779434)).
Other 400 bodies are unverified.

While a step session or a resumed session is live, the run reads the two files each 2 seconds and
shows the open failure as `failure` of its status row. A retry is due at its time, but never before
the watch starts; a daemon that takes over a run keeps the count and the time. At the due time, the
run types `Continue.` only when the terminal is `idle`, `done`, or `error`. It records the result
before and after the send, so it never types the text twice. At `working` or `blocked`, it types
nothing and records `skipped`, which stops the retries. A failed read of the terminal types nothing,
and the next read tries again. A Stop request, the exit request, and the end of the watch also type
nothing, and after a Stop request or an exit request `failure` shows no retry. Each automatic retry
prints one line, recorded as `provider-retry`. While a confirmed automatic retry answers the open
failure and the series has not stopped, `failure` is `null`.

The run writes the end of a step attempt once, after the resolve that follows the session end. When
the next step is still the step of the session, an open failure or a nonzero exit gives the outcome
`failed` with its cause. With no open failure, the detail is the exit code and the last non-empty line
of the terminal, at most 4096 characters, for display only. The failed end writes the no-progress row
of the step, so auto mode and the queue skip the issue, and it prints
`#<n>: the session failed: <cause>: <detail>`, recorded as `run-failed`. A session that ended after
the issue moved on keeps the outcome `exited`, and its failures are history only. A session with no
saved turn ends as `failed` at once, with no resolve. A failed resolve, and a failed act of the
session end, end the attempt as `exited`. When the daemon ends before the resolve, the attempt stays
`open`.

A resumed session (`run resume <n>`) ends its attempt in the same way, with the saved step as the step
of the session. A failed read of the failures or of the resolve ends it as `exited`. An assist session
has no usage hook and no failure watch. Resume refuses a saved session whose newest attempt ended with
`broken-session` ([The start of a step](#the-start-of-a-step)).

**The presses.** The board sends Resume as `POST /continue {number, terminal}` and Start fresh as
`POST /fresh {number, terminal}`, with the terminal of the card or `null`. One press of an issue runs at
a time; a second one gets 409 with `daemon: a press of #<n> runs; wait for its answer`. When a run of
the daemon holds the issue in a state other than `ending` or `finished`, the press is for its live
session. The daemon then refuses it with 409, code 3, and one line when the host is Codex (Start fresh
only, the line of a Codex Stop), the terminal of the run is another one or `null` (the stale-card line
of a Stop), the run is `stopping`, its row has no `failure`, an automatic retry waits, or the actions
of the cause lack the press. A Resume of a broken session gets the refusal line of `run resume <n>`.
With no such run, a press with a terminal is for a session that ended: the daemon refuses it with the
stale-card line and starts nothing.

- **Resume of a live session** types `Continue.` in the sequence of the terminal, as an automatic
  retry does, and records a `press` retry entry. It types nothing when the open failure changed to a
  cause with no Resume or to a waiting retry. The answer is `{accepted: true, run: null}`. When the
  terminal works or shows a dialog, the answer is 409 with
  `#<n>: the session works or shows a dialog; answer it in its tab`. A send that hc refuses gets the
  same answer and a skipped `press` entry, and the card keeps its cause. When the result of the send is
  unknown, the answer is 409 with code 6 and a line that the text can be in the session, so read the
  tab before another press.
- **Resume with no live run** (terminal `null`) refuses with the stale-card line unless the newest
  attempt of the issue is `failed` with a cause that has Resume. It is then `POST /resume` with the
  default selection, with its refusals.
- **Start fresh of a live session** sets the stop flag of the run with the cause of its row (`fresh`
  of the key `stop`), and the run ends the session as a Stop does. A daemon that takes over such a run
  ends it in the same way, with no new run. With a proved end, the run writes the end `failed` with that
  cause, copies the session record to the archive of the issue, removes the start folder, and ends with
  `#<n>: the failed session ended for Start fresh`. It writes no set-aside row, no no-progress row,
  and no recovery record. An `unverified` proof ends the run and keeps the issue lock, as for a Stop,
  and the answer is 409 with the line of that Stop. A tab that did not close within 60 seconds gives
  409 with `#<n>: the tab did not close; the run goes on`.
- **Start fresh with no live run**, also after the end above, reads the newest attempt of the issue.
  It refuses with 409 and code 3 when that attempt is not `failed`, when its host is Codex, and when
  its cause has no Start fresh. Under the issue lock, it copies the session record to the archive under
  the ID of that attempt. It then starts a run of the issue as `POST /run` does, with the host of that
  attempt as the explicit host and its step as the authorized step (`{step, retry: true}` for a queue
  launch), and answers with its run ID. The first resolve of that run has no no-progress, step-skip,
  or gate check; the lane and dirty-tree checks apply. When the next step of the issue is another
  step, the run starts nothing, and the answer is 409 with
  `daemon: #<n>: the displayed decision changed: <line>; no step was started`.

## A session that ended while no daemon ran

The master daemon applies the same steps to a usage block that it reads after the session ended, with
another proof in step 2. The barrier and its process tree are gone, so the daemon sends no exit
request. The members come from the run record, which keeps the PID of the tab shell and the terminal
name of the barrier: each process with the attempt marker in its environment, which the daemon can
signal, and each process on that terminal outside the tree of the tab shell, which it only counts. A
control child with a new `CELETIS_ATTEMPT` value must show in the read, else the result is
`unverified`. A failed process read reads again for at most 20 seconds in total, then gives
`unverified` with the cause that the process table could not be read. The grace of 5 seconds starts
with the proof, and the stages of step 2 follow. A member that still runs after the final read gives
`unverified` with its PIDs; else the result is `quiescent`. A record with no tab shell or terminal
gives `unverified`. The proof cannot see a process that left the terminal and whose environment `ps`
cannot show. When the barrier of a live refusal ends before step 2 reads it, the daemon uses this
proof with no tab shell, so the result is `unverified`.

On Windows, the job ends with the barrier, so a session that ended by itself leaves no job to read. At
the exit of the host, the barrier writes the file `job-empty` of its start folder when its job holds
no process other than the barrier. On this path, and for a live refusal whose barrier ended before the
daemon opened the job, the proof is `quiescent` when the barrier is gone and that file exists, else
`unverified` (`the job of the attempt could not be opened`). So a process that outlived the host keeps
the result `unverified`, also after it ended.

## Exhaustion

In one cycle, the daemon attempts each included host at most once. When no host can
start, it keeps the issue lock, writes the state `waiting` with a new wait ID, and prints one
line. The line names each host with its reason and its reset (or unknown), the wake time or that no
reset is known, and the Retry command `celetis run retry <n> <wait id>`.

Only a supplied future reset sets a wake, at the earliest one. The daemon checks each second. It starts one new cycle at the deadline, after
Retry, or after a newer accepted observation of an included host has no block. A clock change can
move the wake, but it cannot make a loop. `run retry <n> <wait id>` writes one wake request for
the live waiter of the issue. A repeated request with the same ID is one cycle. Another wait ID,
no wait, or a run that stopped refuses with exit 3; Retry never starts a run. Retry lets that
cycle attempt blocked hosts once each in the effective order of the step, and keeps their records.
A stop of the daemon ends the wait loop and its wake. The record stays and authorizes nothing until
the next daemon takes the wait over ("A quota recovery"). A new start of the issue that is no
takeover removes the record and evaluates the issue again.

## Guards

[Personal landing permission](../plugins/celetis/README.md#personal-landing-permission) of the
plugin README, and
[Claude permissions: `.claude/settings.json`](../plugins/celetis/docs/setup.md#claude-permissions-claudesettingsjson),
[OpenCode permissions: `opencode.json`](../plugins/celetis/docs/setup.md#opencode-permissions-opencodejson),
and [Codex permissions: `.codex/rules/celetis.rules`](../plugins/celetis/docs/setup.md#codex-permissions-codexrulesceletisrules)
of the setup document, are the source for the rules and their checks. Claude uses
`.claude/settings.json`; Codex uses a trusted `.codex/rules/` configuration. Both cover the current
bare and explicit-host landing forms and restrict direct `gh pr merge`. OpenCode lands no change;
the project policy of `opencode.json` denies direct `gh pr merge`. The plugin does not grant
permissions. Retain each product project's own restricted acts.

The landing script holds the landing guard of the issue for each caller: a session, the
maintainer in a shell, and the hotfix checklist
([Branches, PRs, merge](../plugins/celetis/docs/issue-tracker.md#branches-prs-merge)).
The main and lane checkout guards apply on both hosts. Host rules do not inspect the commands
inside an allowed script or enforce every alternate command spelling. Codex prefix rules govern
requests outside its sandbox; they do not create a stronger sandbox.

## Sessions

The hc terminal of each session tab, also a resume tab, has the label `celetis.link` with the
value `#<n> <step>`; the tab of an assist run has the value `#<n> assist`. The label links the live
card to the issue on the board. It is not the saved session ID, and the tab name is not either.

From the main checkout, `celetis --agent <host> run resume 402` asks the daemon to resume. The
daemon run holds the shared issue lock until the session exits. Under that lock, it validates the
current record for #402 and opens its exact host and session ID at the level of the record: Claude
gets `--effort <level>`, and Codex gets `-c model_reasoning_effort="<level>"`. The resume passes no
model. On the Anthropic API, Claude Code keeps the model of the transcript, unless
`ANTHROPIC_MODEL` is set in the environment of the daemon. No `gh` call, completion job, or update
runs during resume.

A missing or invalid record stops with a recovery action. A record with no verified ID directs you to `claude --resume` or `codex resume --no-daemon`, by its saved host.
Exact run resume needs a verified session identity and a saved turn, which the daemon saves for
each step session that it starts. A resumed session stays open until you leave it.

The record at `<git common dir>/celetis/sessions/<n>.json` has exactly seven fields:
`schema: 3`, `host`, `issue` (the issue key as a JSON string, `"12"`), `step`, absolute main
`checkout`, `session_id` (UUID or null), and `effort`, the level that the daemon requested after the
Codex clamp. The daemon writes it atomically. Before the daemon uses or replaces a current record, it
converts a valid schema-1 or schema-2 record to schema 3 under the issue lock. The conversion uses
the issue number as the key, keeps the host, step, checkout, and nullable session ID exactly, and
keeps the original bytes in an immutable sibling backup. A schema-1 record gets the `effort` `high`,
which does not describe the effort of the original session. A schema-2 record keeps its `effort`.
An unsupported schema, an invalid issue number, and invalid data stop without replacement. Before a usage-limit recovery replaces this record, the daemon copies it
unchanged to `<git common dir>/celetis/sessions/<n>/<attempt id>.json`, one file for each
interrupted attempt. Resume reads only the current record.

The daemon supplies the identity, not the terminal; a label or a tab name is never an identity
([ADR-0058](https://github.com/ddinkov10/celetis/blob/main/docs/adr/0058-herdr-core-hosts-the-agent-terminals.md)).
For a Claude step, the daemon chooses the ID and passes it with `--session-id`. For a Codex step,
the daemon takes the one thread of the app-server `thread/list` whose `cwd` is the main checkout,
whose `createdAt` is at or after the step start, and whose `preview` is the exact step prompt. No
match means that the thread is not there yet. Two or more matches are an invalid identity.
For an OpenCode step, the daemon chooses the ID, creates the session with it before the tab opens,
and passes it with `-s`.
Claude persistence is a current saved user turn with matching ID, cwd, and launch time.
Codex verifies `thread/read` and `thread/turns/list` without resuming or starting a model turn.
OpenCode persistence is an entry of `opencode session list --format json --standalone` in the main
checkout with that ID and the main checkout as its folder, and a user message at or after the start
in `opencode session export <id> --standalone`
([OpenCode](../docs/hosts/opencode.md#the-daemon), "The session check").

If startup has not verified identity and a saved turn after 60 seconds, the daemon prints one
warning, on each host. The warning says that monitoring continues and tells the person to check
setup prompts in the tab of the session. Verification continues while the foreground runs, until a
saved turn verifies, an invalid identity ends the watcher, or cancellation stops it. A late verified
turn enters the normal completion checks without a restart.

An invalid identity ends the watcher with the startup error and the last 40 lines of the terminal
(`hc read`). A foreground exit without a verified saved turn also reports the startup error, unless
an earlier terminal failure already reported it; the pending warning does not suppress it. The exit ends the attempt as `failed`, with the cause Setup fault (no start) for Claude and Unknown for
another host, and writes the no-progress row of its step ([A failed run](#a-failed-run)). A record
with a null ID cannot be used for exact run resume.

## The attempt record

The daemon writes one record for each session attempt of an issue, for a later session or a person
to read. The record is local. It has no network part.

The record of an attempt is the file `<git common dir>/celetis/attempts/<n>/<attempt id>.json`.
The folders `attempts` and `attempts/<n>` have mode 0700, and each file has mode 0600. The daemon is
the only writer. It writes the file atomically when the attempt starts, and again when it ends.

A file is one JSON object with these fields:

| Field | Value |
| --- | --- |
| `schema` | `1` |
| `id` | The attempt ID, a UUID |
| `issue` | The issue key as a string |
| `work` | The kind of work of the session |
| `start` | `new` or `resume` |
| `host` | The host of the session |
| `model` | The model that the daemon chose for a Claude session, else the model that the daemon kept, or `null` |
| `effort` | The effort level, or `null` |
| `startedAt` | ISO 8601 UTC time of the start |
| `end` | `null` while the attempt is open, else `at`, `outcome`, `code`, and `reason`, and for `failed` also `cause`, `detail`, and `error` |

`end.at` is the time when the daemon recorded the end, not the session end. The
`outcome` is `exited`, `no-saved-turn`, `usage-limit`, `stopped`, `unverified`, `not-started`,
or `failed`. `code` is the exit code of the session, or `null`. `reason` is a text of 512
characters at most, or `null`; it is `null` for `failed`. Only a record of an earlier engine
has `no-saved-turn`: this engine ends a session with no saved turn as `failed`. `cause` is
`provider-fault`, `setup-fault`, `setup-no-start`, `broken-session`, or `unknown` ([A failed run](#a-failed-run)).
`detail` is a text of 4096 characters at most. `error` is the `error` type of the `StopFailure`,
never `rate_limit`, or `null`. `not-started` means that a takeover proved that the start barrier
was never released; else the attempt stays `open`. `open` means only that the daemon recorded no
end, not that the session still runs or that it crashed.

A failed write does not stop the run. It records one `workflow` entry named `attempt-record` in
the event record.

`celetis --agent <host> attempts <n>` prints the table of one issue, oldest first. The columns are
`started ended work start host model effort outcome cause code`. A `null` prints `-`, and an open
attempt prints `open` as its outcome. A reason prints on the next line, and the detail of a
`failed` attempt prints on the next line as `  detail: <detail>`. A file that is not a valid
entry gives one line on stderr, and the read continues. With no entry, it prints
`#<n>: no attempts recorded`. The command reads only local files and writes nothing. It exits 2 for
a bad key, another form, or a folder with no Git checkout, and 6 for an unsafe or unreadable
folder.

The limits: the record is in one clone, so another clone has none of it. No rule removes an old
file. A removed clone loses its record.

## The event record

Each Celetis process that detects a failure appends one entry to the event record of the user. A
later session reads the record with `celetis --agent <host> events [--after <id>]`. The record is
local. It has no network part. All processes write one shared file under a lock
([ADR-0066](https://github.com/ddinkov10/celetis/blob/main/docs/adr/0066-one-shared-event-record-with-a-lock.md)).
The record holds failures only. The other entries go to the lifecycle log of the repository
([The lifecycle log](#the-lifecycle-log)).

The record folder is `<base>/.local/state/celetis/`. `<base>` is `CELETIS_HOME` when it is set,
else the home folder. A relative `CELETIS_HOME` is an error of the record: no entry is written.
The folder holds three files:

- `events.jsonl` is the current file.
- `events.1.jsonl` is the one older file. It exists after the first rotation.
- `events.lock` is the lock file.

The folder has mode 0700 and belongs to the current user. Each file has mode 0600. On Windows, the
mode rule does not apply. Missing parent folders get the default mode. The first write makes the
folder.

An entry is one JSON object on one line, ended by `\n`, in UTF-8:

| Field | Value |
| --- | --- |
| `schema` | `2`. An older line of schema 1 keeps its schema and holds `issue` as a JSON number |
| `id` | `<time>-<pid>-<8 hex>`. It is unique. `--after` uses it |
| `time` | ISO 8601 UTC with milliseconds |
| `kind` | `defect`, `refusal`, or `workflow` |
| `name` | `exit` for an exit entry; a stable kebab-case name for a workflow or board entry |
| `command` | The sub-command name, or the role of a process with no sub-command: `launcher`, `session-start`, `update-worker` |
| `argv` | The arguments of the process after the sub-command name |
| `cwd` | The absolute working directory |
| `host` | `claude` or `codex` from `--agent`, then `CELETIS_SESSION_AGENT`, then `CELETIS_AGENT`, else `null` |
| `revision` | The full revision of the running engine, or `null` when it is not known |
| `pid` | The process ID |
| `issue` | The issue key when the site knows it, as a string (`"12"`), else `null` |
| `code` | The exit code of an exit entry, the HTTP status of a board entry, else `null` |
| `message` | A defect: the error message. A refusal: the stderr text of the process itself. A workflow entry: the printed or returned line; for `land-exit`, the last line of the landing itself (not of its suite), or an empty text |
| `exception.type` | The class name of the error. A defect only |
| `exception.stacktrace` | `Error.stack`. A defect only |
| `fingerprint` | 16 hex digits. The same failure gives the same fingerprint |
| `truncated` | The names of the cut fields. It is absent when no field was cut |

A whole line is 16 KiB at most. When a line is too long, the writer cuts `message` first, then
`exception.stacktrace`, then the last items of `argv`. It keeps valid UTF-8 and valid JSON, and it
lists each cut field in `truncated`. The record holds no environment value.

A refusal keeps the last 16 384 UTF-16 units of the text that the process wrote with
`process.stderr.write` or `console.error`, not the text of a child process on an inherited stderr.

The three kinds:

- **defect:** an error that is not a `HostError` ends a process, or a board request ends with
  status 500. An error that a top-level `catch` prints before exit 1 is also a defect with its stack.
- **refusal:** a process ends with a nonzero code and no defect. Usage errors, config errors,
  and results such as the exit 4 of `worktree` are refusals.
- **workflow:** the daemon or the board reports a failure and continues.

These processes record: each sub-command, the launcher before it replaces its process, the
session-start child of the daemon, and the update worker of the board. These do not record:
`build`, `verify`, `install-tools`, `events`, a product script that a Celetis process runs, the
`bun --eval` helper, and the host sessions. A child process records its own failure. A parent records nothing when it passes on the exit code
of a child unchanged, and records its own error when it makes one from the failure. For a landing
of the daemon, the daemon records the landing (`land-exit`, `land-defect`), and the `land` client
records only its own refusals (for example a stream with no status), with only its own lines. A direct landing, in the `land` process, records one `land-exit` or `land-defect`
event for a nonzero end, and none for exit 0.

A process that ends with 0, 129, 130, or 143 writes no exit entry. After a successful `execve` of
the launcher, the new process records its own exit. A workflow entry and the later exit entry of
the same process both stay.

The workflow and board entries, by `name`:

| Name | Site |
| --- | --- |
| `no-progress` | The daemon stops a step that gave no progress. `issue` is set |
| `run-failed` | An attempt of a step or a resume ends as `failed` ([A failed run](#a-failed-run)). The message names the cause and the detail. `issue` is set |
| `provider-retry` | The daemon sends, skips, or cannot confirm an automatic retry after a provider fault ([A failed run](#a-failed-run)). `issue` is set |
| `step-skip` | The daemon stops a step that skips a step of the lane. `issue` is set |
| `startup-error` | A session does not start. `issue` is set |
| `step-end-write` | The daemon cannot write a step-end record and continues. `issue` is set |
| `exit-request` | The daemon cannot ask a session to exit. `issue` is set |
| `step-end-dirty` | The step end of a run reads a dirty working tree at an idle turn and prints its line once for the path. `issue` is set |
| `exit-signal` | The daemon sends SIGTERM to a Claude host that does not exit within 10 seconds of its exit request; on Windows, it ends the host process. `issue` is set |
| `exit-timeout` | A session does not exit within 10 seconds of its exit request and gets no signal, or within 10 seconds of the SIGTERM (on Windows, of the end of the host process). `issue` is set |
| `issues-read` | Auto mode cannot read the open issues from the tracker of the project |
| `queue-error` | The queue of the daemon saves the state `error`, or ends with an error |
| `run-exit` | A run of the master daemon ends with a nonzero code. `issue` and `code` are set |
| `run-defect` | A run or auto mode of the master daemon ends with an unexpected error. A defect with its stack |
| `land-exit` | A landing of the master daemon or a direct landing ends with a nonzero status, also 143, and no unexpected error. `issue` and `code` are set |
| `land-defect` | A landing of the master daemon or a direct landing ends with an unexpected error. A defect with its stack. `issue` and `code` are set |
| `board-request` | A board request ends with status 500. A defect with the stack of the cause. `code` is 500 |
| `board-terminal` | A board request ends with status 502 because the terminal core failed. `code` is 502 |
| `board-update` | The board cannot replace the engine in an update, or it cannot restart after a completed installation |

The daemon records a line once for each printed line. A no-progress stop in the queue gives both
`no-progress` and `queue-error`, and a failed stop gives both `run-failed` and `queue-error`. A
board request with status 4xx and the board health reads are not recorded.

Each check that runs gives its entries once, and the board does not repeat a failed check on
its own. A repeat is one more entry with the same fingerprint:

- The board checks for an update when it starts and 10 minutes after each check that does not fail.
  A failed check, also a manual one, sets no timer, so the automatic check stops until a person
  presses **Check again**. An update that a person starts stops this timer. A failed inspect child (one for each
  host), for example with an update source that cannot be reached, gives one refusal entry
  (`command` `update`) at each check. The worker exits 0 for a failed check and records nothing.
  A failure that the worker finds itself, such as an engine source that cannot be reached, gives
  no entry.
- Each board answer with status 500 is one entry. The page reads the board state again 5 seconds
  after each read, or 15 seconds after it when the page is hidden. A read that fails each time
  gives one entry for each read.

The fingerprint is the first 16 hex digits of SHA-256 over a key. The key parts are joined with
`\n`:

| Kind | Key |
| --- | --- |
| `defect` | `defect`, `command`, `exception.type`, and the path and function of the first stack frame in the engine, with no line or column |
| `refusal` | `refusal`, `command`, `code`, and the first line of `message`, with the engine folder as `<engine>`, each `#<key>` as `#0`, and each digit run as `0`. A key with no `#` groups by its digit runs |
| `workflow` | `workflow`, `command`, and `name` |

Each write takes an exclusive lock on `events.lock` (`flock`; `LockFileEx` on Windows) and retries
for 2 seconds at most. It appends the whole line with one write. When `events.jsonl` is then larger
than 5 MiB, the writer renames it to `events.1.jsonl`, which replaces the older file. The record is
about 10 MiB at most. When the previous writer died in the middle of a line, the next writer ends
that line with `\n` first.

A record that cannot complete changes no exit code, stdout, or other stderr text of the process. It
prints one line with the reason and writes no entry. The reasons are: the lock
is busy after 2 seconds, the folder is not private, a relative `CELETIS_HOME`, a full disk, or a
removed working directory.

`celetis --agent <host> events [--after <id>]` takes a shared lock with the same 2-second bound,
reads `events.1.jsonl` and then `events.jsonl`, and prints each entry as one JSON line on stdout,
oldest first. It prints only a line that is a JSON object with a string `id`, and skips the incomplete last line
of a file (no `\n`). Another invalid line gives one stderr line with the file name and the line
number, and the read continues. It follows no link and reads only a regular file that is private to the current user
(mode 0600). A link, a FIFO, another file type, or a file that is not private is an unsafe file:
the command prints one `state:` line and exits 6. On Windows, the read follows a link, and the mode
rule does not apply. With `--after <id>`, it prints the entries after the last entry with that
`id`. When no kept entry has the `id`, it prints one stderr line and then all entries. With no
folder or no file, it prints nothing. The exit code is 0 for each of these; the row of `events` in
[The commands](../plugins/celetis/README.md#the-commands) gives the other codes. The command writes
nothing to the record, also not its own failures.

The record has these gaps:

- A stop of the Claude Code entry hook is not in the record. The native API of the hook has no
  file write.
- A failure that only an agent sees, such as a failed tool call, is not in the record. The skills
  `feedback` and `lesson` cover it.
- A rejected promise that nothing awaits is not in the record. Bun 1.4.4 ends the process with
  status 1, but gives the `exit` event the code 0.
- A crash before the recorder loads, and a `SIGKILL`, leave no entry.
- A process that an uncaught `HostError` ends records a refusal with an empty message.
- The exit codes 129, 130, and 143 are not recorded.
- Only macOS has runtime evidence. The `flock` exit path on Linux, and `LockFileEx`, the rename
  over an existing file, and the exit handler on Windows, are not checked.

## The lifecycle log

The master daemon appends one entry to the lifecycle log of its repository for each change of its
work that the type table below lists. A person or a tool reads the log with
`celetis --agent <host> daemon events [--after <id>]`, also when no daemon runs. The log is local. It
has no network part ([ADR-0141](https://github.com/ddinkov10/celetis/blob/main/docs/adr/0141-the-daemon-keeps-a-lifecycle-log-of-its-own.md)).

The log folder is the daemon folder, `<git common dir>/celetis/daemon/`, which also holds
`daemon.log`. It holds the three files of the event record: `events.jsonl` (the current file),
`events.1.jsonl` (the one older file, after the first rotation), and the lock file `events.lock`.
The folder has mode 0700, and each file has mode 0600; on Windows, the mode rule does not apply.
The first write makes the files. A repository whose daemon never started has no log.

**The writer.** Only the master daemon writes. Its first entry is `daemon.started` with `seq` 1,
right after it takes the lock `daemon` ("The master daemon", "The start", step 4). A daemon that
does not get the lock writes nothing, so one daemon writes at a time. The coordinator session, the
board, the queue record, and the `land` command with no daemon write no entry.

A write follows the event record: the lock with a 2-second bound, one whole line, the end of a
partial last line, and the rotation at 5 MiB. The log is about 10 MiB at most; the oldest entries
leave with the rotation. A line is 16 KiB at most. The writer cuts `data.reason` first, then the
last items of `data.numbers`, keeps valid UTF-8 and JSON, and lists each cut field in
`truncated`. While a reader holds the shared lock, a write and the daemon process wait up to
2 seconds.

An entry is one JSON object on one line, ended by `\n`, in UTF-8:

| Field | Value |
| --- | --- |
| `schema` | `1` |
| `id` | `<time>-<pid>-<8 hex>`. It is unique. `--after` uses it |
| `time` | ISO 8601 UTC with milliseconds |
| `seq` | An integer that starts at 1 at each daemon start and grows by 1 for each entry that the daemon tries to write. A gap means a lost write |
| `daemon` | `{pid, revision}`: the PID of the daemon, and the full revision of its engine |
| `type` | The name of the transition, one of the table below |
| `run` | The run ID, or `null` for an entry outside a run |
| `issue` | The current issue key of the run as a string (`"12"`), the key of a landing, or `null` for an entry of no issue |
| `data` | The fields of the `type` |
| `truncated` | The names of the cut fields. It is absent when no field was cut |

The entry holds no environment value, no `argv`, and no `cwd`.

The types, in the order of the table:

| `type` | Written when | `data` |
| --- | --- | --- |
| `daemon.started` | The daemon took the lock `daemon` | `{successor}`: `true` when the daemon follows a restart |
| `daemon.ended` | The stop of the daemon completes, also after SIGINT, SIGTERM, or SIGHUP, before the release of `daemon` | `{code, restart}`: the exit code, and `true` when the stop holds the claim of a successor ("The restart"). The spawn of that successor can still fail |
| `auto.status` | The `auto` value of `daemon status` changes | `{from, to, code}`: two of `off`, `on`, and `stopping`; `code` is the exit code of the loop for a change to `off`, else `null` |
| `run.started` | The daemon makes a run: a new run, also one that the admission then refuses, or a takeover | `{kind, numbers, adopted}`: the `kind` of the request, the queue keys when they are known (else `null`), and `true` for a takeover |
| `run.transition` | The run sets the state of its machine, also to the same state, after the effects of the entry ran | `{from, event, to}`, and `dropped` when the entry or an effect threw |
| `run.status` | The status label of the run changes to another value | `{from, to}`: two values of the `state` field of the status row |
| `step.started` | A session becomes live: the machine goes from `opening` to `live`, for a step session and for an unwatched session (`run resume`, `run assist`) | `{step, host, tab, attempt}`: the work of the session, the host, the tab name, and the attempt ID or `null` |
| `step.ended` | The machine leaves `live` for another state | `{step, host, event, code}`: the event that ended the session, and the exit code of the host when it is known, else `null` |
| `run.ended` | The run reaches `finished` | `{end, code, reason}`: `closed`, `gate`, `stopped`, or `detached`, or `failed` for an unexpected error |
| `run.refused` | The takeover at the start of the daemon refuses a run record or cannot read it ("The master daemon", "The takeover") | `{reason, moved, session}`: the cause of the line; the target path in `daemon/refused/`, or `null` when the file stays; `gone`, `runs`, or `unknown`, or `null` for a record with no valid barrier or that the daemon cannot read. Its `run` is the run ID of the file name, and its `issue` is the `issue` of the record when it is an issue key, else `null` |
| `landing.waits` | A landing of the daemon waits behind another landing | `{ahead}`: the issue key of that landing |
| `landing.started` | A landing of the daemon runs | `{}` |
| `landing.ended` | A landing of the daemon ends, also one that never ran | `{code}`: the exit code of the landing |

The log has two state axes, and each has one writer site:

- **The machine state** (17 states, "The master daemon", "The run machine") comes only from the
  driver of the run, so each transition of each run is in the log. It is the view of what happens
  underneath.
- **The status label** (the `state` field of the status row, "The status object") has ten values.
  It is the stable view.

`step.started` and `step.ended` come from the machine transition. A run that a takeover adopts gives
no `step.started` for its live session in the log of the new daemon; the daemon before wrote it.
A refused admission gives `run.started`, its transitions, and `run.ended`. A detached run at a
daemon stop gives `run.ended` with `end` `detached`, and the successor continues the same run ID
with `run.started` with `adopted` `true`. A detached live session gives no `step.ended`, also when
the run passes `closing` on its way to `ending`.

**The order.** The file order is the write order. The entries of a run follow its transitions, and
the entries of two runs interleave in the order that they happened. A `run.status` entry can come
before the `run.transition` of the same cycle. When the entry or an effect threw, the log has one
`run.transition` with `event` `failed` and `dropped` (the kind of the event that did not
complete), and not the state that the first entry returned.

`seq` orders the entries of one daemon; a `daemon.started` with another PID starts a new sequence.
A daemon that a `SIGKILL` or a crash ends writes no `daemon.ended`, so the next `daemon.started`
has no `daemon.ended` before it. A gap in `seq` marks a failed write.

**A failed write.** A write that fails changes no run, no landing, no exit code, and no answer of the
daemon. The daemon prints `daemon: cannot record the lifecycle event: <reason>`
once for each reason, and again only after a later write succeeded.
The line goes to the daemon log with the tag `daemon`. It is never the last line of a run in
`daemon status` and never the `message` of a `run-exit` entry. A reason is, for example, a lock that
is busy after 2 seconds, or a folder or a file that is not private.

**The reader.** `celetis --agent <host> daemon events [--after <id>]` reads the log of the repository
of its checkout, with no request to the daemon. It reads as `celetis events` does
([The event record](#the-event-record)): the lock, the file order, the line checks, the unsafe
files (no byte read, one `state:` line, exit 6), and `--after <id>` (a reader behind the rotation
gets each kept entry). With no folder, or with no log file, it prints nothing and exits 0.

The read writes no entry. It makes the lock file `events.lock` only when a log file exists and the
lock file does not. The row of `daemon` in [The commands](../plugins/celetis/README.md#the-commands)
gives the exit codes.

Three facts bound a reader:

- A `run.transition` uses the state names of the engine revision in `daemon.revision`. A later
  engine can rename a state, so a tool that keys on a name must read the revision.
- `numbers` of `run.started` is `null` for each run today.
- The log keeps about 10 MiB of entries. A daemon that runs long loses its oldest entries.

## Limits

- A session that waits holds its run. Each Run press and each start with a number is its own run
  in the daemon, so another issue can run beside it.
- The daemon sees only its own locks. While a run works on an issue, start each step of that
  issue through the script or the board, not by hand in a session of your own.
- The board has no control for auto mode
  ([Start the script](../plugins/celetis/docs/workflow.md#start-the-script)). With `triage` as
  `auto`, and with no `autoLanes` or with `triage` in that list, it classifies each new issue, and a
  splitter question of `/celetis:triage` holds it until you answer. With `specify` as `auto`, and
  with no `autoLanes` or with `feature` in that list, it opens a design session for the lowest
  feature with no spec. That session holds it until the spec is on the issue or you leave the
  session.
- [A stop of a run](#a-stop-of-a-run) gives how the runs stop. The lock stays while the daemon or
  its session is live. After both exit, a new run can claim the stale lock; the session record
  stays.
- Auto mode that runs long opens one tab for each session. A normal end closes its tab. Each tab
  of a failed end, and each tab whose daemon stopped, stays open until you close it.
- A session gets the login environment of its tab, not the environment of the daemon or of the
  shell of the command.
  When `CLAUDE_CONFIG_DIR` or `CODEX_HOME` of the daemon differs from that of the session, the
  daemon looks for the saved turn in the wrong place: it warns after 60 seconds, and the session
  does not end by itself.
- For a command in another terminal program, whether `herdr-app do pane.focus` brings the
  window of the Herdr app to the front is not checked.
- The Herdr app closes a space when its last tab closes; the next session tab makes it again in
  the background, at the end of the space list. A normal end closes its tab late
  ([The session tab](#the-session-tab)), so the space keeps its place from one session to the next. Auto mode that waits for work keeps the tab of its last
  normal end open until it starts the next session or stops.
- The script does not end the step of a session outside herdr-core, for example in a Code tab of
  the desktop app or in another terminal program. The [Limits](board/README.md#limits) of the board
  give its card.
- The script ends a step only from the status that the host reports with OSC 7501. A host that
  reports no status, for example Claude Code before 2.1.295, gets no step end and no card: leave
  its session with `/exit`.
- The script finds the thread of a Codex step by the exact prompt of the step in `preview` of
  `thread/list` ([Sessions](#sessions)). When a Codex release changes `preview`, no thread matches:
  the script warns after 60 seconds, and the session does not end by itself. When a person starts
  the same prompt in the main checkout at the same moment, two threads match, and the job ends with
  the startup error that no single session identity can be saved.
- Claude receives `/exit` through its composer, so text that a person types at the same moment
  can join that command ([The step end](../plugins/celetis/docs/workflow.md#the-step-end)).
- The `hc` and `herdr-app` calls of the script use the API of herdr-core 0.1.19 and the commands of
  the Herdr app 0.1.18. Both are previews (version 0.x), so a later 0.x release can break the step
  end. Two step ends are not checked: after a `celetis --agent <host> land` run
  ends (ADR-0008), and after the session adds `ready-for-human` at a stop (ADR-0011).
- A later update can remove the version folder of the engine that started the daemon
  ([Updates](../plugins/celetis/README.md#updates)). The daemon then stops with the true cause
  ("A removed engine version" of [The master daemon](#the-master-daemon)), and the board stops with
  it. Restart the daemon from the installed engine, then send the request again (ADR-0012).
- The output of the master daemon grows with each run. The daemon does not rotate or trim it.
- A host can run a session on another model or level than the pair, and the daemon does not see
  it. In Claude Code, `/model` in the session changes the model, and an
  `availableModels` list that blocks the model of the pair starts the session on the default
  model. A resume on Amazon Bedrock, Google Cloud's Agent Platform, or Microsoft Foundry does not
  restore the model of the transcript, and no resume does when `ANTHROPIC_MODEL` is set in the
  environment of the daemon. The daemon removes only the process variable
  `CLAUDE_CODE_EFFORT_LEVEL`. It does not change the same variable in the `env` block of a Claude
  Code settings file, which outranks `--effort`, or `maxEffortLevel` and an organization cap,
  which run a higher level at the cap. Claude Code runs a level that the model
  does not support at the highest supported level below it. The start line names the model, the
  level, and their sources; on Codex it also names the configured model and the applied level.
