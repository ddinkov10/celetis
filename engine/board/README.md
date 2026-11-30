# The board

The agent board is one local web page for one git repository. It shows each live agent session of
the repository and each issue of its flow, and it starts a step of an issue with one press. No card
moves by hand.

**Terms.**

- **Flow:** the lanes of the work on an issue and the steps of each lane. Each read gives the lanes,
  the steps, the stages, and the gates to the page ("The data").
- **Lane:** one type of issue, for example `feature` or `bug`, with the list of its steps in order.
- **Step:** one part of the work on an issue, which one agent session does, for example `plan`.
  `triage` stands before the lanes, so no lane lists it.
- **Stage:** one column of Pipeline, the view that shows each issue at its step. Triage holds
  `triage`, and each other stage holds steps of the lanes.
- **Gate:** the rule of a pair of a lane and a step that says who starts it. `triage` of an issue
  with no lane has one gate. `manual` is your press of Run, and `auto` is auto mode of the daemon.
  The board shows `auto` on such a step while auto mode is on, and `auto off` while auto mode is off
  or stopping. The board starts no step by itself.
- **Daemon:** `engine/daemon.ts` of the engine. Its runs start the sessions of the steps and know
  how each one ended. Auto mode starts each step with the gate `auto`, in the lanes that `autoLanes`
  of the main `.celetis.yaml` names, where `triage` stands for an issue with no lane (with no
  `autoLanes`: each lane and each issue with no lane). The daemon serves the board in its own
  process, and the item `Daemon` shows its status (the field `daemon`).
- **Trunk:** the default branch of the repository (`origin/HEAD`). The changed lines of a session
  count against it. The main checkout has the trust of the trunk; the branch of an issue is in a
  lane worktree.

The board has two inputs:

- **The sessions** come from herdr-core (`hc`), which keeps the terminals of the agents. The Herdr
  app shows these terminals as tabs. A repository sets nothing for them.
- **The issues** come from one typed document that the board reads in the process of the daemon
  ("The data"). The page takes the lanes, the steps, the stages, the reasons, and the tracker name
  from that document, and holds none of its own.

The board is the folder `engine/board/`. Its server is Bun code with no dependency of its own, and
its page is bundled into `board.js` at build time, so the running board reads no package. A product
repository needs no build step, no install step, and no file of the board.
[ADR-0020](../../docs/adr/0020-the-board-is-a-part-of-the-plugin.md),
[ADR-0035](../../docs/adr/0035-the-board-is-a-part-of-the-engine.md), and
[ADR-0058](../../docs/adr/0058-herdr-core-hosts-the-agent-terminals.md) of the plugin `celetis` give
the reasons why the board is a part of the engine, reads its data in its own process, starts fixed
commands, and takes its sessions from herdr-core and its tabs from the Herdr app.

**Requirements.**

- macOS, Linux, or Windows.
- Bun 1.4.4 or later. The entry exits 3 on an older Bun.
- git 2.31 or later.
- The installed `celetis` engine for New intake, Run, Resume, Assist, Make visual, and queue actions
  (the README of the plugin, "First install").
- herdr-core 0.1.19, with `hc` on `PATH` and its server that runs, for the session cards and each
  button.
- The Herdr app 0.1.18, with `herdr-app` on `PATH` and its window open, for New intake, Run, Resume,
  Assist, Make visual, Open shell, and Go.
- `gh` on `PATH`, logged in, for the issue data of a GitHub project. The board needs no GitHub
  credentials of its own. A project with the local tracker needs no `gh`. The read also needs `ps`
  on macOS and Linux.
- The lane worktree of the issue `<n>` at `<main>/.claude/worktrees/<n>-<slug>`, where `<main>` is
  the main checkout. This layout has no setting: an agent in a worktree at another place has no
  card.
- A Chromium browser. The page is checked in Chromium browsers only.

The requirements of the daemon apply to the board
([Requirements](../README.md#requirements), [The master daemon](../README.md#the-master-daemon)).

## Start

Run `celetis daemon start` in a checkout of the repository, and open the URL of its line
`daemon: board http://127.0.0.1:<port>`. `celetis daemon status` prints that line again. With no
daemon, nothing serves the board.

[The master daemon](../README.md#the-master-daemon), "The start", gives the order of the start and
the refusal of the requests of the board before the takeover. The board start checks no update
policy: each run checks the policy of its own host before it starts a session. After it listens, the
board starts an update check of the engine and of the plugin hosts in the agent order of its
project. At each New intake, Assist, or Make visual, the fixed adapter
(`adapter.ts`) reads the installed `celetis` engine for its argv ("The argv of a press").

**The port** starts at `board.port` of the main `.celetis.yaml`, or 4403. With no effective `PORT`,
the board tries each port on `127.0.0.1` from there through 65535 and keeps the first that it can
bind. Only `EADDRINUSE` advances the search, and a free lower port is not tried. When no port is
free, the start of the daemon stops with exit 6. The port stays fixed until the daemon stops. A
successor after a restart ("Open work during updates") gets the port of the old daemon in `PORT`:
it tries that port first, then searches from `board.port`.

A nonzero `Number(PORT)` requests that exact port with no search. Zero or NaN, also an empty or
nonnumeric string, means no override. An occupied exact port stops the start with the port-in-use
error. An invalid value fails as Bun fails, and each other bind error stops the start. Use an exact
port when the origin must stay fixed:

```bash
PORT=4404 celetis daemon start
```

The daemon gives that `PORT` to its board only, not to a run or a landing.

**The start writes** the main checkout and the actual URL once to the daemon log, with the tag
`daemon`, after a successful bind. A failed candidate writes no line. The URL of `daemon start` and
`daemon status` is authoritative.

**A start that fails** stops the daemon before its takeover: it releases its lock `daemon`, and
`daemon start` prints a line with the exit code of the daemon and the path of its log, and exits 6.
The daemon log has the cause:

| Case | Cause in the daemon log | Exit of the daemon |
|---|---|---|
| The main `.celetis.yaml` cannot be read or has an error | the diagnostic of the config reader, with the file and the field | 2 |
| The exact `PORT` of a start is in use (a successor searches instead) | a line that says the board cannot listen on that port because it is in use | 6 |
| Every automatic candidate is occupied | a line that says the board cannot listen on the range from the start port through 65535 because all its ports are in use | 6 |
| The server cannot listen for another cause, for example `PORT=99999` | a line that says the board cannot listen on that port, with the message of Bun | 6 |

[The master daemon](../README.md#the-master-daemon) gives each other refusal of `daemon start` and
of the start of the daemon.

**The board runs in the main checkout only.** A lane worktree holds the files of a branch, which do
not have the trust of the trunk. `daemon start` starts the daemon in the main checkout from each
checkout, and removes each `node_modules/.bin` item from the `PATH` of the daemon. So the board
starts `git`, `gh`, `hc`, and `herdr-app` with no such item.

**Open work during updates.** The section `Updates` of Control has one update control. **Check for
updates** starts discovery. **Checking…** keeps the focus and ignores another press. **Up to date**
says that the installed engine, the registered plugins, and the Claude marketplace clone are at the
configured target of each part: the head of its branch, the newest release of its source for a
plugin that follows a release, or `dist-tags.latest` of npm for an engine that follows a release. It
does not say that an open agent session has reloaded new code. Press **Up to date** for a fresh
check. Progress and results go to the polite status region, with no success toast and no result
dialog. A check does not refresh issues and approves no installation: only the separate **Update and
restart** decision approves an offer. The dialog of an offer that moves an engine from npm names the
exact release in three labelled lines: the version, the full revision, and the integrity.

The daemon checks at its start and 10 minutes after each check that does not fail. A failed check,
also a manual one, sets no timer: the next check is a press of **Check again**. A check has a limit
of 120 seconds and does not wait for issue or terminal reads. A decision approves one exact offer
for one attempt, and the browser sends only the offer ID. A stale offer, a conflict, or a failure
needs a new check and decision. The native update locks and validation also apply.

The update dialog is nonmodal. It shows a title, a description, its actions, and, for an engine
offer from npm, the three release lines. The control and the polite status region carry each state.
Only a press of the control opens the dialog, and it stays open across changes of state until
Escape, **Later**, **Close**, or **Hide progress**. At **Up to date** it shows
`Celetis is up to date`, the line `Installed <the first 12 characters of the revision>.` when the answer names a
target, else `No update is available.`, and **Close**. **Hide progress** hides the dialog and does
not cancel the update; **Update in progress** opens it again. A background check failure shows a
quiet **Update check failed** control, which opens the error (one line for each part that failed, as
`<part>: <first line of its error>`; the daemon log holds the whole error) and **Check again**. A
refused check request or an unreadable status shows the same control. An old snapshot cannot erase
that request error, and the page never retries a check POST by itself. A failed update shows its
error line and its recovery line, and needs **Check again** before another attempt. **Update needs
attention** opens that recovery dialog or the reconnect-timeout instructions.

The page reads the update status every 5 seconds while visible, every 15 seconds while hidden, and
every second during an update or a reconnect, also hidden. These reads do no remote discovery. A
lost response, or a pending start that a reload restores, makes the page reconcile the status; it
never sends another start. During an `updating` answer for the same target and runtime instance, the
page waits with no deadline. Other pending states, a restart, or the first disconnect after a start
allow 60 seconds to reconnect. The page reloads once, only when the target revision answers from a
different runtime instance at the same URL. Queue actions persist without a full-board read, and the
accepted order survives a reload. The view, notification, and shortcut choices stay in local
storage. A timeout keeps the old page with the recovery line of the server: run `celetis daemon
status` from the main checkout, and `celetis daemon start` when no daemon runs. **Check again**
clears the pending start and requests a fresh check and decision. The update may have completed; the
page makes no installation retry.

After a successful approved update, the daemon sends the start response, then validates the
installed target: the link of the installed engine names the target, and the revision, source, and
clean state of its folder are those of the target. A failed validation leaves the daemon running,
and the dialog shows the failed update with the line of the validation. Else the daemon prints a
line with the first 12 characters of the target revision, stops as `celetis daemon stop` does, and
starts one successor process of the installed engine, which takes over the runs
([The master daemon](../README.md#the-master-daemon), "The restart"). The sessions stay in their
tabs, and the page reconnects at the same URL. A stop of the daemon (`celetis daemon stop` or a
signal) during the restart cancels the successor, so no daemon runs, and the page shows the timeout.
A failed start of the successor writes its line to the daemon log, and the page shows the timeout
with the recovery line, with no retry. A daemon that runs from a checkout does not restart: the
control shows **Update completed**, and the dialog **Celetis is updated** with **Close**.

Follow [Updates](../../plugins/celetis/README.md#updates) for an update from the terminal and its
affirmative terminal response. An update waits only for another update: sessions and daemons can
stay open.

**Restart needed.** A daemon that runs from a version folder of the installed engine reads the
installed engine at most once each 5 seconds. When the installed revision differs from the revision
of the daemon, and the last check result is **Up to date** or a failed check, the control shows
**Restart needed** within 10 seconds. A failed read keeps the last state. An update offer takes
precedence, because its update restarts the daemon too. A failed update keeps its state until
**Check again**. Only a press of the control opens the dialog. **Later** or Escape closes it and
keeps **Restart needed**: nothing restarts the daemon before a click. A click on **Restart** shows
**Restarting…** and sends one restart request. The daemon validates the installed engine as for an
approved update, answers with the revision that the new daemon runs, and restarts as above. The page
reloads once when that revision answers from a new runtime instance at the same URL. After 60
seconds it shows **Restart needs attention**, a line that says the daemon did not come back, and the
recovery line. A refused restart shows **Restart needs attention**, a line that says the daemon did
not restart, and the line of the refusal; the daemon keeps running, and **Check again** comes before
a new attempt. The page never sends a restart again by itself. A daemon that runs from a checkout
never shows **Restart needed** and refuses the restart request. The terminal restart
(`celetis daemon stop`, then `celetis daemon start`) stays available.

The server reads the page files at each request, but runs the server code and the issue read that
it loaded at its start. A native replacement can remove resources that open work still needs, so
reload or restart the affected work. Each Assist, Make visual, and New intake press reads the
installed engine again: after `celetis update`, the next such press runs the new engine with no
restart. A Run, Resume, Retry, or queue action goes to the daemon, which runs the engine of the
board, so a press never meets a daemon of another revision. A fresh session loads changed skills; an
open session does not. A change of `board.port` needs a restart of the daemon. A change of `gates`
in the main `.celetis.yaml` shows at the next read ("The data").

**Three values have no setting:**

- A lane worktree is `<main>/.claude/worktrees/<n>-<slug>`.
- The name of the space of the Herdr app is the folder name of the main checkout.
- The changed lines of a session come from
  `git --no-optional-locks -C <folder> diff --shortstat --merge-base origin/HEAD`.

## The data

The board reads its issue data in the process of the daemon. Each read validates the main
`.celetis.yaml` again and takes `gates` from it; the `CELETIS_AGENT` of the daemon selects no host.
The resolver gives each row its whole state. `starting`, `aside`, and `stuck` come from the issue
locks, the set-aside record, and the no-progress record of the daemon. The document holds the rows
as `issues`, and `tracker`, `agents`, `flow`, `history`, and `queue`.

Each `GET /api/board` reads the local agent order, the usage records, and the usage-limit recovery
records again. Its reply adds these fields:

- `picker`: the order, the usage blocks, the hosts of live sessions, the live usage-limit waits, and
  a read error.
- `next`: the decision of a new default start. `starts`: the same decision for each step of
  `flow.steps`, with the preferred agent of the step.
- `registry`: each agent with its long name and its menu label, in the order `claude`, `codex`,
  `opencode`. The page builds the agent picker, the queue agent control, and the agent marks from
  it, and keeps no list of agents of its own. The order with no record is `claude`, `codex`, so
  OpenCode starts excluded from default work.
- `daemon`: `{pid, auto}`, the PID of the daemon and its auto mode (`on`, `off`, or `stopping`),
  from one read of the status of the daemon at each placement.
- `trends`: `live` holds `needs` and `working`, 24 hourly points each (the clock hours of the time
  zone of the board, the highest sample of an hour, `null` for an hour with no sample). `delivery`
  holds `windows`: 8 windows of 7 days that end now, each with the number of landings and the median
  days from issue creation to landing, or `null` with no landing. Each part has `readAt` and
  `error`.
- `revisions`: for a local project, each key with the sorted object names of its refs joined with
  `,`, from the last good ref poll; for a GitHub project, each key of `issues` with its `updatedAt`.

While the board runs, also with no page open, it writes one line `{at, needs, working}` every 5
minutes to `<git common dir>/celetis/trend-samples.jsonl`. The counts are the lengths of the Needs
you and Running columns, and both are `null` before the first document or after a failed full read.
The board removes samples older than 7 days at its start and every 24 hours. The delivery read
starts at the board start, at a new trunk head, and when the last good read is more than 1 hour old
(after a failed read, the hour counts from its start). One delivery read runs at a time, and a new
head during a read starts one more read at its end. A read ends at 60 seconds with `the trend read
did not end in 60 seconds`, and at the board stop. A failed read sets `delivery.error` and keeps the
last `windows`; it does not change `source.error`. No request waits for a delivery read, so
`windows` and `error` are `null` until the first read ends. These reads do not wait for GitHub.

With the local tracker, the board polls the issue refs once each second, also before the first full
read: `git --no-optional-locks for-each-ref --format=%(refname) %(objectname) refs/bugs/` in the
main checkout, with a limit of 10 seconds. Each good poll after the first selects for a target read
each issue whose refs changed, are new, or are gone. A failed poll keeps the last good result and
writes `board: the ref poll failed: <first line>` once for a run of failures. A write to a local
issue reaches the page in about 7 seconds: at most 1 second to the poll, the target read, and at
most 5 seconds of the page poll.

`GET /api/issue?key=<key>` reads one issue for the page, with a limit of 60 seconds; a closed
request stops the read. A request whose `Sec-Fetch-Site` is there and is not `same-origin` gets 403
`the request is not from this page` before any read. A `key` that the grammar of the tracker does
not accept gets 400 `the key is not an issue of this tracker`. An issue that the tracker does not
find, an issue that the GitHub tracker refuses for its author, and a GitHub pull request get 404 `no
such issue`. The answer has `number`, `title`, `url`, `state`, `labels`, `body` (`''` for no body),
`updatedAt`, `closedAt`, `items`, and `images`:

- `items` holds the comments and the label changes in the order of the history. With the GitHub
  tracker, it holds only the comments of trusted authors (`plugins/celetis/docs/issue-tracker.md`,
  "Trusted authors"). The `author` of a comment is the name, else the email,
  of the local identity, or the GitHub login.
- `images` maps a blob hash to a `data:image/<png|jpeg|gif|webp>;base64,` URL. The files of a local
  issue are the blobs that its create, comment, and comment-edit operations name, each a full hash
  of 40 or 64 lowercase hex digits. The read reads only an object of the type `blob` of at most 10
  MiB, while the blobs that it reads hold at most 32 MiB in total. A blob becomes an image only when
  it starts with the signature of PNG, JPEG, GIF, or WebP, while the images of the answer hold at
  most 32 MiB. Each other object or blob gets no entry, and a blob that is not an image counts
  against the budget too. A GitHub issue has no files, so its `images` is `{}`.

The tables below give the value of each field and the rule that gives each row its state.

A full read reads the open issues, the open PRs, the timelines, and the reviews and checks of the
open lane PRs. A selected read reads only the selected issues and their PRs, and each parent of an
open selected issue in the same repository; a 404 of a parent gives no epic. Both reads use the same
row rules. A selected read replaces or removes only the selected rows, and keeps the other rows in
the key order of the tracker. Closed issues, PRs, and missing issues have no active row. Only an
explicit 404 of the issue request means missing; another request failure fails the batch.

A read loads no file of the plugin, takes no plugin read lock, and checks no update policy, as the
board start does not ("Start"). Update checks validate the native update policy. Each Run and Resume
goes to the daemon, whose run makes its own check. Assist checks the policy before it starts the
native host.

One read runs at a time. A full request joins an active full read, or queues one full read after an
active selected read, before the next selected batch. Before the first good document, targets cause
only full reads. A failed full read keeps its targets for the next read; a failed selected read
waits for another cause. A read has a limit of 60 seconds, and the stop of the board stops a read
that runs; in each case its `gh` process ends. When a read fails, the cards and the history of the
last good read stay, and the tracker read of the section `Board status` of Control shows
`cannot read:` with one line:

| Cause | Line |
|---|---|
| The main `.celetis.yaml` has an error | The first line of the diagnostic of the config reader |
| The resolver cannot read GitHub | The first line of the stderr of the resolver, else a line that says the issues cannot be read from GitHub |
| The read does not end in 60 seconds | A line that says the read did not end in 60 seconds |
| Another failure | The first line of its message, else a line that says the read failed |

A selected-read error shows before a full-read error. A good selected read clears only its own
error; a good full read clears both. Selected reads do not count as a full read for the 30-second
Assist detection period.

The queue view holds the schema-4 record (null with no saved queue), the live owner, the fresh next
decision, the error, and the Add/Edit/Continue/Retry permissions. Each queue access upgrades valid
storage of schema 1, 2, or 3: it keeps the unfinished order and the recorded host, archives the old
bytes, and starts no work. A live owner causes a refusal until it exits. Invalid or unsupported
storage stays an error, never an empty queue. A full read sends `POST /queue/reconcile` to the
master daemon, with a limit of 30 seconds inside the 60 seconds of the read: the daemon reconciles
the terminal members, starts a queue run that is due, and answers with the queue of the document.
With a refusal (for example during the takeover at the start of the daemon) or no answer in time,
the read uses the read view, writes nothing, and sends the request again at the next read. A
selected read sends it only when a selected issue is in the queue. The live-owner checks and the
wake authorization still apply in the daemon. Recovery stays disabled until the current decision is
fresh. A failed full read disables the queue actions until a full read succeeds; a selected-read
error alone does not, and each queue restriction still applies. A failed read keeps the last good
list.

The board puts these values in the fields of its document:

| Field | Value |
|---|---|
| `tracker` | `GitHub` for a GitHub project and `the local tracker` for a local project. |
| `grammar` | The tracker kind of `.celetis.yaml`, `github` or `local`. The page parses the issue keys with its grammar. |
| `flow.lanes` | The four lanes with their own steps: `feature` (specify, plan, implement), `bug` (bug, plan, implement), `chore` (chore), and `hotfix` (hotfix). No lane lists `triage`. |
| `flow.stages` | Triage (`triage`), Define (specify, bug, chore, hotfix), Plan (`plan`), and Implement (`implement`). |
| `flow.gates.<lane>.<step>` | The gate of each own step of each of the four lanes, by the rule of "Gates". It has no `triage` key. |
| `flow.gates.triage.triage` | The gate of the `triage` step, for an issue with no lane and for an issue with a lane that is at `triage`. |
| `flow.steps.<step>.agent` | The preferred agent of the step (`agents.<step>` of `.celetis.yaml`), or `null`. |
| `flow.steps.<step>.hint` | For `implement`, `chore`, and `hotfix` only: a hint that says the step lands the change when the build is done. |
| `noRun` | Read at each response, not in the refresh: while the main checkout is dirty, a text that names the dirty path and tells to commit or stash first, else `null`. |
| `daemon` | Read at each response, not in the refresh: `{pid, auto}` of the daemon that serves the board, with `auto` `on`, `off`, or `stopping`. |
| `agents` | One entry for each agent of the registry: `available: true` and `cause: null` when its executable is on the `PATH` of the board, else `available: false` and a `cause` that says the agent is not on `PATH`. Sign-in, trust, and plugin discovery are not checked. |
| `history` | The remote trunk name, history URL, captured full head SHA, and up to 20 distinct landed issues ("Landed history"). |
| `queue` | The queue view (above). |
| `issues` | One row for each open issue. An issue whose line of the resolver is the epic line or the `wontfix` line has no row. |

A row gets its `state` by the first rule that matches:

| # | The issue | `state` | Fields of that state |
|---|---|---|---|
| 2 | has a lock that a live script holds | `starting` | |
| 3 | has the stop `held` or `released` of the resolver, and no dirty lane worktree | `held` | `reason`: `held` or `released`. `act`: `Land or discard it on the board.` or `Press Land on the board again.` `held`: `{state, head, patch, subject, tip}` of the latest records of the engine login. `tip` is the commit of the one lane branch, else `null`. The read computes no patch ID |
| 4 | is in the set-aside record | `aside` | `path`: the lane worktree, when it is dirty. `act`: `celetis --agent <host> run resume <n>` |
| 5 | has a dirty lane worktree | `dirty` | `path`: the lane worktree |
| 6 | has a newest attempt that failed in the step of its `run` line, or a row in the record for its `run` line: no progress, or a refused skip | `stuck` | `act`: `celetis --agent <host> run resume <n>`. `failure`: `{cause, detail, host, work, error}` of that failed attempt, else `null` |
| 7 | has `deferred`, `needs-info`, or `ready-for-human`, two or more lane labels, an open human step, or a hotfix to land by hand | `blocked` | `reason`, from the first match in the order of the resolver (`docs/issue-tracker.md`, "Resolving an issue's state"): `deferred by you` for `deferred`; `needs info` for `needs-info`; for `ready-for-human`, `landing refused` while a landing refusal is current, else the text of its hold (`blockers not read`, `waits for #<n>`, `blockers closed: #<n>`, the first sentence of the newest hold comment of the engine login, or `no reason recorded`); `several lane labels` for two or more lane labels; `human step open` for a `## Before landing` comment with no completion evidence; `land by hand` for a hotfix whose stop is cleared. `act`: the act that the `stop` line of the issue names, except for `deferred` and a hold of `ready-for-human` with no landing refusal, where `act` is the act of the hold |
| 8 | has a `run` line | `ready` | |

`picker` holds the version of the local order beside `order`. Its `usage` is the confirmed usage
block of each host with its reason and reset time, and `null` once the reset time has passed. Its
`waits` holds `{number, waitId, nextResetAt}` for each issue whose live run waits because every
included agent is limited. `next` is `start` with its host, or `wait` with the blocks and the
earliest future reset, from the local order with no step preference. `starts.<step>` has the same
shape: the preferred agent of the step goes first when the local order includes it, only the agents
that can run the step stay, and the first with no active usage limit starts. `starts` is `null`
while the agent state cannot be read. A press uses only `next`.

Each row also has `number`, `title`, `url`, `updatedAt` and these fields:

- `type`: the lane of the one lane label of the issue: `feature` (the label `enhancement`), `bug`,
  `chore`, or `hotfix`. It is `null` for an issue with no lane label, with two or more lane labels,
  or with `epic`, also in the row of an issue that stops.
- `step`: the step of the `run` line of the issue ("Gates"), else `null`.
- `effort`: the start pair of that step (`docs/issue-tracker.md`, "What lives on the issue",
  "Effort"), with the `sessions` pin of the main `.celetis.yaml`: `model`, `level`, and `source`
  with the source of each value, `decided`, `pinned`, or `default`. For a `decided` value,
  `decision` is `{ by, reason }`, with `by` the step before in the lane; else `decision` is `null`.
  The default is `opus` and `medium`. It is `null` for a row whose line is not `run`.
- `started`: `true` when the step comes after the define step of its lane (`plan` or `implement`).
- `urgent`: `true` for the type `hotfix`.
- `epic`: `{ number, title }` of the parent issue when the `parent_issue_url` of the issue is the
  API URL of an open issue of the same repository with the label `epic`, else `null`.
- `pr`: the open pull request whose branch name holds `/<n>-`, with its number, URL, draft state, CI
  result (`pass`, `fail`, `pending`, or `null`), and review state (`approved`, `changes`,
  `required`, or `null`); else `null`. The CI result comes from the buckets of `gh pr checks`:
  `null` with no check run and no status, else `fail` for a `fail` or `cancel` bucket, else
  `pending` for a `pending` bucket, else `pass`. So a `stale` check and an unknown value are
  `pending`. The last review of each reviewer that approves, requests changes, or is dismissed
  counts: the state is `changes` when one requests changes, else `approved` when one approves, else
  `required` when a requested reviewer or team has not answered, else `null`.
- `held`: the object `{state, head, patch, subject, tip}` of a row in the state `held`, else `null`.
- `holdable`: `true` for a `feature` or `bug` row with the landing `merge` and no active hold, else
  `false`.

## Landed history

History is the tab History of the work views in Board. A press on the tab, the `d` shortcut, and the
Search command open it. A second `d` shows the tab Agents again. The tab has no close button and no
`landed` chip, and the landed count shows nowhere else. A load opens the last tab of the browser
storage again; a refresh keeps the scroll and the focused control of the same row. Card details open
as a modal sheet over the right side of the tabs and do not close the tab; Escape closes them and
shows the tab Agents with the focus on the card. The number and the title of a row are one button
(`data-history-key="<n>"`): a press opens the details of that issue on the tab Conversation, and the
tab History stays. Escape or Close then puts the focus back on that button. Search finds landed
issue numbers and titles. On a phone the tab History is in Board, between the top bar and the bottom
bar, and the More menu has no History row.

A full read, or a selected read that finds a closed issue, reads History once; other selected reads
keep it. The read walks back from the head of the remote default branch until it finds 20 distinct
issues or reaches the end. It keeps the traversal order and the newest occurrence of each issue,
with no closure-time cutoff. History and the delivery read share a commit-to-issue cache,
`<git common dir>/celetis/trend-cache.jsonl`, and ask GitHub only for the commits that it does not
hold. A cache line that does not parse counts as absent. A direct Celetis Conventional Commit has an
issue suffix. For a PR landing, the commit must match a merged lane PR's merge SHA, base branch, and
repository identities, and the lane issue number must agree with its `Closes #<n>` body reference.
A nonempty PR association never falls back to the subject's suffix. Ambiguous or unsupported
associations are omitted; request and malformed-data failures fail the entire read. Issue responses
that represent PRs cannot become history entries.

The delivery read walks the commits of the remote default branch whose `committedDate` is in the
last 56 days. It maps them to issues as History does, and counts each issue once, at its newest
commit. A number that is not an issue drops that landing; a number that does not exist fails the
delivery read, which keeps the last good trends and does not fail the board document. The result is
8 windows of 7 days that end now, oldest first. Each window holds the count of its landings and the
median of their intent to landing time (landing commit time minus issue creation time) in days, or
null with no landing.

A project with the local tracker reads History and delivery from git, with no network call. Its
trunk comes from `refs/remotes/origin/HEAD` of the main checkout, else from the branch of the main
checkout, else `trunk`. Its tip is `refs/remotes/origin/<trunk>` when that ref resolves to a commit,
else `HEAD`. History walks `git log` of the tip and keeps only the commits whose message has a line
that ends with an issue key in parentheses, until it holds 20 entries or reaches the end. A commit
whose subject has an issue key that the tracker holds, open or closed, makes an entry for the first
commit of that key in log order; any other commit is skipped. The title comes from the tracker.
`History` is `{trunk, url: '', head: <full sha of the tip>, entries}`, and each entry has `url:
null` and `commitUrl: null`. The delivery read takes the same filtered log of the last 56 days, and
the newest commit of each key as its landing. A card of an issue whose URL is not `http:` or
`https:` has `url: null`, so the page shows its key with no link.

`History` contains `trunk`, its history `url`, the captured full `head`, and `entries`. Each entry
contains `number`, issue `title` and `url`, full commit `sha`, `commitUrl`, and `committedAt`. The
history is null until the first good document. It follows the refresh, timeout, and failure behavior
of the active work, with no poller of its own. Display links allow only absolute HTTP(S) URLs with
no credentials and no control characters. Titles and branch names stay text.

A row shows the button that opens the issue, a commit link (text when `commitUrl` is null), a short
SHA with its full accessible identity, and the commit time with its full accessible timestamp. The
time is neither the close time of the issue nor the push time. Before the first result, History
shows loading; an initial failure shows an error. An empty good history shows
`No landed issues found on <trunk>.` with each tracker. History shows `View <trunk>` only when `history.url` is not
empty. A failed refresh keeps the rows and shows the read error until recovery. History has no Run
or Resume action. Each row has one icon control on its right side, 28 px wide (44 px below 720 px),
with one text as its accessible name and its `title`. The issue number is Ink Faint in Geist Mono. A
row with no page has Make visual (`Make the visual of #<n>`); a press sends only the issue number,
and the control reads `Starting the visual of #<n>` (with `aria-busy`) while the press runs. While
its `#<n> visual` tab is open, the row shows a turning icon in Current Blue
(`The visual of #<n> is in the making`). A row with a page has the link `Open the visual of #<n>` to `/visual/<sha>`, in a
new browser tab. A refused press gives the toast `Make visual failed` with the line of the server,
and the row then shows its server state. The focus stays on the control of its row. The note above
the rows is `Latest 20 issues.`

The list covers landings through both `merge` and `pr`. A closure alone proves no landing; an open
issue can be in both active work and history. Absence from 20 entries proves nothing about older
landings. A later revert does not remove the earlier event. `View <trunk>` opens older history.

## The cards

The placement has four columns, Needs you, Waiting, Running, and Idle. The page shows three columns,
Needs you, Running, and Idle, and `waiting` shows as a row of Needs you. The page also has a strip
of human sessions above the columns, and a landed-history panel.

**The sessions.** A session is a live terminal of herdr-core with all of these facts:

- Its folder is the main checkout folder itself, or a lane worktree or a folder in it: the folder of
  its foreground process, else the start folder of the terminal. A terminal of another folder, also
  a subfolder of the main checkout, has no card.
- Its host reports a status (OSC 7501), and the `app` of that status is the app name of a registry
  agent (`claude-code` for `claude`, `codex` for `codex`, `opencode` for `opencode`). A terminal
  with no status has no card.
- Its foreground process is one of these, by the file name of its first item with no `.exe`:
  - that host;
  - Bun with the engine's launch arguments and its exact `engine/intake.ts`, `engine/assist.ts`,
    or `engine/visual.ts` entry;
  - Bun with the engine's launch arguments, an entry `engine/celetis` of any engine version, an
    optional `--agent <agent>`, and `intake`, `assist`, or `visual` (the Windows board tabs);
  - while the terminal has a link label, a process with an item of the file name `daemon.ts`, or
    with an item `engine/celetis` of any engine version followed by `daemon` (the Windows
    session tabs).

  In a session tab of a run, that process is the start barrier ([The session
  tab](../README.md#the-session-tab)). On Windows, the board reads the program argv inside the tab
  wrapper, so a tab of an older wrapper keeps its card. The foreground stays that argv until the tab
  closes. A shell whose host exited has no card, also when Codex left a `done` status in it. On
  Windows, a tab that holds after its program exits reports the status `idle` of the app
  `celetis-hold`, which is no host, so it has no card.

The link label of the terminal, `celetis.link`, links a session to an issue: `#<n> <step>` gives the
issue `<n>` and the step, `#<n>` alone gives the issue only, and another label gives no issue. The
step word counts only when `flow.steps` names that step. The daemon gives each session tab, also a
resume tab, the link label `#<n> <step>`, and the tab of an assist run (`run assist <n>`) the link
label `#<n> assist`: its card is the live card of the issue, with Go. A press that opens a tab (New
intake, Assist, Make visual, and Open shell) sets the link label to the tab name. Assist uses
`#<n> assist` and Make visual uses `#<n> visual`: each links the issue but gives no workflow step. A
tab that you rename by hand links no session. A session with no link label, for example a resume
that you start by hand, takes the name of its tab as its title: the part of the `where` label of
herdr-core after the first ` / `, else empty. The time of a session state is the time when the
server first saw that state; `idle`, `done`, and `error` count as one state.

A session makes one card, from the status that its host reports. The main button of a session card
is Go. A session with no issue is a human session: a tab that you started yourself. It has no card
in a column: the strip Human sessions shows it with the same state ("The layout"). The first row
that matches gives the column of a session of an issue:

| Status | Column | State on the card |
|---|---|---|
| Any status: the run row of the session has the state `stopping` | Running | `stopping` |
| `working` | Running | `works` |
| `blocked`: the host waits for an approval or an answer | Needs you | `waits for your answer` |
| `idle`, `done`, or `error`: a live daemon checks or closes this turn | Running | `checks step` |
| `idle`, `done`, or `error`: the agent is ready for the next prompt | Needs you | `turn ended` |

Each board request, also a local one, reads the private step-end record of the daemon from the
common Git directory, with no GitHub request. The record counts only for a live daemon, and only for
the recorded terminal and its hc `turn`; a later turn starts with no verdict, even when the board
missed its working state. Missing, invalid,
unreadable, or stale evidence keeps the ordinary wait. A dialog always wins. A resume session has no
completion watcher. The daemon loads updated server code only at a restart ("Versions").

**The coordinator session.** The terminal that the coordinator record of the daemon names
([The coordinator session](../README.md#the-coordinator-session)) has no card and is no item of the
strip Human sessions. Another tab with the link label `Coordinator` stays a human session. The host
of the coordinator session still counts as in use in the agent order. Each `GET /api/board`, also a
local one, gives `coordinator`, the view of the session, from the `hc` terminal list of the same
request. The first row that matches gives the state:

| State | Rule | `actions` |
|---|---|---|
| `none` | The daemon holds no coordinator record, or a good list does not hold the terminal of the record and `hc get` of it says that it finished or is gone | `open` |
| `starting` | The terminal reports no status | `go` |
| `dialog` | The status is `blocked`; `kind` is the kind that the host reported, else `null` | `key`, `go` |
| `works` | The status is `working` | `say`, `interrupt`, `go` |
| `turn-ended` | The status is `idle`, `done`, or `error` | `say`, `end`, `go` |

The view also gives `keys` (`up`, `down`, `enter`, `esc`, `1`, `2`, and `3` in `dialog`, else
none), `since` (the time when the server first saw the state with its kind), `turn` (the hc turn),
`sessionId` (the terminal of the record while a session is live, which the page sends to
`POST /api/go` as for a session card), and `readAt` (the time of the last good read). A failed
`hc ls`, or a record terminal that the list does not hold while `hc get` does not say that it is
gone, keeps the last view and sets `error` to the cause. With no good read yet, for example after a
restart of the daemon, the page keeps the state that it shows, marked not current ("The layout, the
keys, and the errors"). No read sees a live session with no record during the takeover
([The start](../README.md#the-master-daemon)). The daemon checks the same table before each act.

The state of a session wins over the state of its issue, and an issue with a session has no card of
its own. Two sessions of one issue make two cards. A session card shows the title, the type, the
link, and the pull request of the row of its issue. A human session, and a session whose issue has
no row, show the link label, else the tab name, as the title, with no link and no type.

**The issues.** Each row with no session makes one card, from its `state`:

| `state` | Column | State on the card | Act line | Main button |
|---|---|---|---|---|
| `starting` | Running | `Starting` | none | none |
| `aside` | Idle | `set-aside` | none: the details show `act` | Resume, and Run; Open shell when `path` is set |
| `dirty` | Needs you | `dirty tree` | `path` | Open shell, and Set aside |
| `stuck` with `failure` | Needs you | `failed` | none: the cause line | The actions of the cause, and a quiet Run again, and Set aside |
| `stuck` | Needs you | `no progress` | none: the details show `act` | Resume, and a quiet Run again, and Set aside |
| `blocked` | Needs you, or Waiting when `rowHold.place` is `waiting` | `reason` | `act` | Open agent |
| `held` | Needs you | `held` | `act` | none: the held line has Land and Discard |
| `ready` | Needs you when `started` or `urgent`, else Idle | none: the card shows `next <step>` | none | Run |

A row whose live run waits because every included agent is limited makes a card in Needs you, in the
group `Paused by usage limits`, with the state `waits for a usage limit`. Its main button, Agent
order, opens the agent order, which has its Retry. A recovery record whose run no longer runs adds a
warning to the card of its row, and Run starts the step again.

- A `held` card shows `head <short> · patch <short>` in mono, with Land and Discard at its right;
  the line wraps at a narrow width. The short head is a button, `Copy the full head SHA <short>`,
  that copies the full SHA. The two buttons have no toolbar role. While a Land press runs, or while
  the daemon runs or queues the landing of the issue, both buttons are `aria-disabled`, Land reads
  and announces `Landing…`, and an open discard confirmation closes. While a Discard press runs,
  both buttons are `aria-disabled`, and Discard reads and announces `Discarding…`. A disabled button
  sends nothing. When the `tip` of the row differs from its `head`, or is `null`, Land is
  `aria-disabled` and names a warning in `aria-describedby`: the lane branch moved, with the
  commands `git diff <head>..<tip>` and `celetis --agent <host> land <n> '<subject>'` (which records
  the current tip) on their own rows, or the board cannot read the tip. A `released` row keeps Land
  enabled, because the daemon checks the content.
- Land sends `POST /api/held/land` with the head and the patch that the card shows. The daemon
  refuses a mismatch, and a refusal shows in the toast `Land failed`. On a `released` card, the line
  of the refusal also stays below the buttons until the next Land press, so a released change with
  new lane content shows its cause and the land command. Discard opens the modal
  alert dialog `Discard #<n>?` with the text
  `The issue closes as wontfix and the worktree goes. The commits stay on the origin branch.` The
  focus starts on Cancel. Escape and Cancel send nothing. `Discard change` sends
  `POST /api/held/discard` and shows the toast `Discarded #<n>`; a refusal shows in the toast
  `Discard failed`.
- The card menu has **Hold landing** when the issue is a `feature` or `bug`, the landing is `merge`,
  and no hold is active (`holdable`), also on a session card and with a dirty main checkout. It
  sends `POST /api/hold` (`issue <n> hold`) and shows the toast `Holding the landing of #<n>`.
- A `failed` card shows the name of the cause, its detail, its fix, its retry, and its actions:
  Resume for `resume` and Start fresh for `fresh`; a `codex` attempt has no Start fresh. A session
  card whose run row has `failure` is `failed` too, also while its session works, with the cause and
  the retry of the live run, and no actions while a retry waits. It keeps its Stop button. An issue
  card has no actions while a press of its issue is open or `noRun` is set. The card shows
  `Failed · #<n> · <step> · <agent>` with the alert icon and Details, the title, and `<cause> · <detail>` on
  one line with no tooltip. Under it, a `role="status"` region holds only
  `Automatic retry <i> of 2 at <HH:MM>` while a retry waits. The action buttons follow, under that line on a narrow card. Go
  is secondary on a live failed card with actions. The details show the cause, the full detail in a
  scroll box of at most `12rem` and `80ch` (a Tab reaches it only where the browser makes a scroller
  focusable, as Chromium does), the fix, the retry, and the actions. The help of Start fresh says
  that it closes the failed session; on a phone each help sits under its button. A new failed card
  or a new cause goes only to the polite announcement region, as `#<n> failed: <cause>`, and for a
  new card with a waiting retry as `#<n> failed: <cause>. Automatic retry <i> of 2 at <HH:MM>`,
  because many screen readers do not read a status region at its first render. A later change of the
  retry goes only to the status region of the card.
- Set aside shows on a `no progress`, `failed`, or `dirty tree` card while its issue press is open.
  Stop shows on a session card only while the run row of its issue has its terminal, the row state
  is `running`, `waiting`, `checking`, or `stopping`, and the issue has no landing row. Stop is
  disabled with the Codex line of the daemon for a `codex` run, and with
  `The daemon ends the session. The card moves to Idle when the session has ended.` while the row
  state is `stopping`. A session card whose row `line` ends with the line of a Stop that did not
  close the tab shows that line as its warning.
- A `starting` card shows a warning when a run row of its issue has the `outcome` `stopped`, and the
  reason ends with the act of a Stop that the daemon cannot prove. The warning is that reason, from
  the last such row. The issue lock stays after that Stop, so the card stays in Running.
- A `ready` card shows `auto` when `flow.gates` gives `auto` for its lane and its step and auto mode
  is on, and `auto off` when auto mode is off or stopping. The label follows the mode at the next
  read, also when no card changed.
- A `ready` card shows the `effort` of its row in one label after `next <step>` and before `auto`,
  with two segments: the model, with the stronger fill, and then the level. A segment of a pinned
  value starts with a pin icon, a decided value has a plain fill, and a default value has a dashed
  outline and no fill. The label is an image with no focus stop. Its title and accessible name are
  `model <model>, <source>; effort <level>, <source>`, where `<source>` is `decided by <by>`,
  `pinned by the config`, or `default`, and `<by>` is the step before the started step in the lane
  of the issue, or `triage` for the first step of the lane ("The data").
- On a `ready` card, the accessible name of Run is `Run <step> on <model> at <level>, #<n>`. The
  title of Run is `Start the <step> step on <model> (<source>) at <level> (<source>)`, then `. ` and
  the `hint` of that step when it has one, then ` (Enter)`.
- Open agent sends no agent choice. It is the main action in Agents, Pipeline, details, the card
  menu, and search. Open issue stays secondary, and `o` opens the issue. When the first eligible
  agent of the local order is not available, or every included agent is limited, Open agent is
  disabled with its cause.
- In Pipeline, the main button of a card shows its label, and a card in Needs you has a 3px Beacon
  Orange inside left edge.
- With a `noRun` text, the page shows that text above the columns and permits no Run, Resume, or
  Assist. A card that would have Run or Open agent shows it disabled with that text.
- The lane track of a card is the list of `flow.lanes` for its `type`. A card whose step is not in
  that list, for example at `triage`, has no track.

**The order.** Needs you has the urgent cards first, then the dialogs, then the longest wait first.
Waiting has the lowest issue number first, grouped by `rowHold.group`: the group of the lowest open
blocker first and `deferred` last. A `dirty`, `stuck`, `aside`, or `starting` card keeps its place,
also when its row is deferred. Running has the newest first. Idle has the newest created issue first
with the local tracker, and the highest number first with GitHub. In Idle, and in each Pipeline
stage for its Idle cards, the cards of one epic (`epic` of the card) take one group row at the place
of their first card; Needs you, Running, and Not in a step never group. History follows the
traversal order of the remote trunk (the log order of the tip with the local tracker). Human
sessions has the order of their titles, with numbers in numeric order, and two sessions with one
title in the order of their terminal ids.

**During a press** of Run, Resume, or Assist, the page moves the card to Running at once. The card
shows `Starting` with a turning status icon while the board sends the request to the master daemon
or opens the tab. It keeps its step in Pipeline; Assist keeps a null step and stays in Not in a
step. While the request runs, the page sends no second press for that issue. Run, Resume, and
Assist share one reservation for the issue in the server, so a second press
from any browser client gets 409. The reservation of Assist ends when its tab starts or the
operation fails. The reservation of Run and Resume ends at a session of the issue, at a `failed`
feedback, or at a refusal.

After the daemon accepts a Run or Resume, the board follows the run ID of the answer at each
placement. After the hc session list and the one daemon read of the placement, the first case that
applies gives the card:

| Case | Card | Reservation |
|---|---|---|
| The hc list has a session of the issue | The session card | Ends |
| The status of the daemon has no row with the run ID | `failed`: a line that names the daemon PID and the first 8 characters of the run ID, and says that the daemon has no such run | Ends |
| The row has a session (`session` is not null) | The feedback clears | Ends |
| The row has an `outcome` | `failed`: its reason, else the last `line` of the run, else a line that names the first 8 characters of the run ID and the exit code of a run that ended before a session. Each outcome counts, also `closed` or `gate` with code 0. | Ends |
| Else | `Starting`, with no warning | Stays |

Each `failed` feedback also selects a read of the issue, so the card leaves `Starting` at that read.
A daemon read that started before the answer, or before the last read that counted, does not count.
The daemon keeps the row of each run while it runs. A new daemon process has no row of an old run,
except a run that it takes over with the same run ID.

A refusal of the daemon is 409 with its line: the page shows `Run failed` or `Resume failed` above
the line, the card ends `Starting`, and no reservation stays. A press has no unknown outcome: the
daemon gives each error of its own as a refusal with its line. A session or a changed issue decision
clears visible feedback, but the reservation stays until its end. A newer press cannot receive the
feedback of an older press. No automatic launch retry occurs.

Assist keeps its 30-second detection period. When it ends, the next nonlocal request reads the
issues again. With no session, Assist shows a line that tells you to check the terminal before you
start again. A blocked row matches Assist feedback only with a null step. A session always wins: its
card shows its state and Go. The page uses no read that started before the request ended, and an
older read never replaces a newer one. A press that fails ends the `Starting` card at once, and the
next read gives the card its buttons.

## The commands of the board

| Press or read | What the server does |
|---|---|
| The data of the issues | The read of "The data", in the process of the daemon, with a limit of 60 seconds. |
| Run | One request `POST /run` of the master daemon ("The requests of Run and Resume"). The daemon opens the session tab `#<n> <step>` in the background. A `Run at <level>` entry sends the level. |
| Resume | One request `POST /resume` of the master daemon. The daemon checks the saved session and opens the session tab as for Run. |
| A queue action | One request `POST /queue/action` of the master daemon ("The presses"), for every action. The answer is the persisted QueueView. For a new wake, the daemon starts the queue run in the same request and opens the session tab of each step as for Run. |
| Retry | One request `POST /retry` of the master daemon ("Retry of a usage-limit wait"). |
| Set aside | One request `POST /aside` of the master daemon, with the issue number. It opens no tab. |
| Stop | One request `POST /halt` of the master daemon, with the issue number and the terminal of the session. The daemon ends the session and sets the issue aside. |
| Land | One request `POST /held-land` of the master daemon, with the issue number, the head, and the patch of the card. The daemon writes `## Released` and runs the landing ([the daemon document](../README.md#the-master-daemon), "The requests"). |
| Discard | One request `POST /held-discard` of the master daemon, with the issue number. The daemon pushes the lane branch, closes the issue as `wontfix`, and removes the worktree. |
| Hold landing | The fixed command `issue <n> hold` of the installed engine, in the main checkout, with no agent in its environment. |
| New intake | A focused `Intake` tab in the main checkout. The current default host asks for the request, then enters `celetis:intake` with the answer. The button creates no issue and starts no run. |
| Assist | A focused tab `#<n> assist` in the main checkout, with the Assist argv. |
| Make visual | A focused tab `#<n> visual` in the main checkout, with the Make visual argv, for a History row with no page. The command makes the page `docs/superpowers/visuals/<sha>.html` of the main checkout. |
| Open shell | A focused tab `#<n> shell` in the `path` of a `dirty` row, with no argv: herdr-core starts the shell of the machine. |
| Go | `herdr-app do pane.focus --terminal <id>`, then a change to the Herdr app window. Go also takes the terminal of the coordinator record in each state of the session, also in `starting`, when that terminal is no session of the list. |
| Coordinator, with the state `none` | An open of the coordinator session by the master daemon ("The acts of the coordinator session"), with the default agent order, in a quiet tab. |
| A message, a key, Interrupt, End session | One act of the master daemon for the terminal of the coordinator record. |
| The chat of the coordinator session | `GET /api/coordinator` ("The reads"). |
| One issue | `GET /api/issue` ("The data"). |

**The requests of Run and Resume.** The fixed adapter gives each press as one request, with only
these fixed fields, to the master daemon that serves the board, in the same process. The daemon
parses and answers it as a socket request ([The master daemon](../README.md#the-master-daemon),
"The requests"):

```text
POST /run {"number":<n>,"selection":<selection>,"effort":<level>|null,"model":null}
POST /resume {"number":<n>,"selection":{}}
```

The value `<n>` is the issue key as a JSON string, for example `"12"`.

The selection is `{"explicit":"<host>"}` for an explicit agent choice of Run, else `{}`. The
board sends no `environment` and no model, so the model of the start keeps its source. The daemon
selects the saved session of Resume, and it checks `hc` and the Herdr app before it answers. A refusal of the daemon gives 409 with its line, also before the
takeover of its start ends. The page and the server wait for the answer with no timeout. An accepted answer gives the run ID; an accepted answer with no run
ID gives 409 with a line that says the daemon sent no run ID. The board starts no `celetis` command
and no terminal for Run and Resume.

**The acts of the coordinator session.** The fixed adapter calls the daemon in the same process,
with no path of the socket ([The coordinator session](../README.md#the-coordinator-session), "The
board acts"). It reads the record, opens the session, or sends one act: `say` with a text, `key`
with a key, `interrupt`, or `end`. No act takes a terminal. The adapter parses each answer as
external input. A refusal of the daemon gives 409 with each line of its text: a refused open can
have more than one line, for example one line for each blocked agent. The server removes the
control characters and the empty lines, and it cuts no line of the daemon (the bound of both is
4096 characters). Run and each other press keep only the first line, at most 200 characters. A
call that ends with no valid answer gives 409 with the line of an unknown outcome, never a success:
for a message
`coordinator: the outcome of the message is unknown; read the log of the panel before you send again`,
the same line of the daemon for a key, an interrupt, and an end, and for an open
`coordinator: the outcome of the open is unknown; press Coordinator again to open or show the session`.
One act of the coordinator runs at a time for one board: a second open or act during one in flight
gets 409 `another act of the coordinator is in flight`. The server keeps the request open until the
daemon answers; a message can wait up to 90 seconds for a draft of the tab.

**The argv of a press.** At each press of New intake, Assist, or Make visual, and at each queue
wake, the adapter reads the installed `celetis` engine. Its command is `<base>/.local/bin/celetis`,
or `<base>\.local\bin\celetis.cmd` on Windows, where `<base>` is `CELETIS_HOME` or the home folder.
On Windows, the read checks that command, but the argv does not run it. The read refuses an entry
that is not the file `engine/celetis` of a version folder, and a command path with a control
character. After `celetis update`, the next press starts the new engine.

Each argv has fixed items: the command of the engine (on Windows, as below), then `assist` and the
number for Assist; `visual`, the number, and the full commit hash of the History row of that number
for Make visual; or `intake`, with no issue number, for New intake. The number is the issue key.
These commands select from the local order, and the engine supplies Bun and its isolation flags.
Each item is one argument: no shell reads the argv as a line. On macOS and Linux, for the issue 12:

```text
<base>/.local/bin/celetis assist 12
<base>/.local/bin/celetis visual 12 <sha>
<base>/.local/bin/celetis intake
```

The adapter also runs one fixed control command for the agent order, with the engine entry, Bun
and its isolation flags, a 30-second limit, and no `CELETIS_AGENT` in its environment:
`agents replace '<{"order", "expectedVersion"}>'`. It parses its output as external input.

On macOS and Linux, the new terminal starts the argv in a login shell of `$SHELL` (else `/bin/sh`),
with `hc run --rm`. New intake, Assist, and Make visual use this start form:

```text
<shell> -lic '"$@" || exec "$0" -li' <shell> <argv>
```

The shell gets each item as one item of `"$@"`. A program that exits 0 closes the tab. A program
that fails leaves the tab open with its message and an interactive shell.

On Windows, the argv starts with the Bun of the board, its isolation flags, and the engine entry
of the read, in place of the command: `<bun> <flags> <entry> intake`. The new terminal starts no
shell: a tab wrapper, started with `bun -e` and the isolation flags, starts the argv. The wrapper
sets `BUN_RUNTIME_TRANSPILER_CACHE_PATH=0` and `DO_NOT_TRACK=1` in the environment of the program.
`hc run --rm` applies as on macOS. A program that exits 0 closes the tab. A program that fails, or
that cannot start, keeps its output and the line
`<program> exited <code>. Press Enter to close this tab.` until Enter; then the tab closes.

**The agent order.** The section `Agents` of Control shows and edits the local agent order ("The
layout, the keys, and the errors"). New default work uses the first included agent with no
confirmed usage block. The `CELETIS_AGENT` of the daemon selects no host for the board reads and
does not pin a default start. The command palette entry `Change the agent order` opens Control with
the focus on the first handle of the list.

To use another available agent for one independent Run, use the agent choices of the card. An
independent Run with no choice sends no agent, and the daemon run selects from the effective order
of each step: the preferred agent of the step in `agents` when the local order includes it, then the
local order ([Agent selection and model setup](../../plugins/celetis/docs/configuration.md#agent-selection-and-model-setup)).
Run on the current issue of a queue paused at a `manual` gate uses Continue with the saved queue
choice. An absent or null choice keeps that choice. An explicit host is refused when the saved
choice is default or names another host. A choice for one Run does not change the order. An
explicit choice pins that start, also when the agent is limited. Resume sends only the issue
number, and the daemon run selects the host and the exact ID of the saved record, also after the
local order changes. Assist also sends only the issue number and offers no agent choice.

To start one step of a `ready` card at another effort level, use a `Run at <level>` entry of its
run menu ("The layout, the keys, and the errors"). The entry sends no agent, as Run does, and sends
the level as `effort`. The daemon run starts that step at that level once
([The start of a step](../README.md#the-start-of-a-step), "The model and the effort level"). The
entry writes no decision on the issue, and a later step uses its own decision. The current issue of
a queue paused at a `manual` gate takes no level: the queue starts its step at the start pair, with
no override.

**New intake is independent of issue reads.** `POST /api/intake` accepts exactly `{}`. A non-object
or an extra field returns 400 before any terminal starts. Each press reads the local order and the
usage records, and checks the executable of the first eligible host and the current engine before
it opens a focused `Intake` tab. Its argv has no `--agent`. When every included host is limited, it
returns 409 with the blocks. A preflight failure returns 409; a failed `hc` or `herdr-app` call
returns 502. It does not wait for or start an issue read, and it uses no queue or issue locks. One
pending reservation in the daemon refuses concurrent intake requests with 409, and it clears on
success or failure, so a later press opens a fresh session. A lost response has no exactly-once
guarantee. Success means that the terminal started, not that the host is ready. Startup errors stay in that tab. The Human sessions strip shows the session.

The run of a press lives in the daemon: `celetis daemon status` shows it. With the default
`manual` gates, the run of a Run press ends with its one session. No control of the board and no
command stops a run. `celetis daemon stop` stops the daemon and detaches every run, and a session
whose start barrier the daemon released stays open ([A stop of a run](../README.md#a-stop-of-a-run)).

New intake, Assist, Make visual, and Open shell start their terminal with
`hc run --bg --no-parent --no-notify --rm`, with the link label `celetis.link=<name>`. Before that,
Assist and Open shell read the sessions as a request that is not local does
("The reads"). Make visual reads only the terminal list: `hc ls --json`, then `hc get <id> --json`
for each live terminal. When `herdr-app ls` fails, for example when the Herdr app does not run, the
press gets 502 with the first line of the error, and no terminal starts.

The new terminal opens in a new tab of the first local space whose name is the folder name of the
main checkout, and the current tab keeps the focus. When no space has that name, the Herdr app
makes a new space with the id `celetis-<UUID>` in the background. When that space shows within 10 seconds,
the board names it with the folder name of the main checkout; else it keeps the name that the
Herdr app gives it. The board starts one press at a time, so two presses at once make one space,
unless the new space does not show within 10 seconds. The board then waits up to 5 seconds for the
tab of the new terminal, and renames it. A tab that does not show in that time keeps its name; the
link label still links the session. A focused press then runs `herdr-app do pane.focus --terminal <id>`, which
also brings a space that is not active to the front. `--no-parent` keeps the session alive when the board itself runs in an hc
terminal that ends. Run, Resume, Retry, and a queue action open no tab and start no terminal: the
daemon opens the session tab. Each press keeps its folder, its focus, and its name, also when it
makes the space:

| Press | Folder | Focus | Tab name and link label | Argv |
|---|---|---|---|---|
| Run | none: a request to the daemon | none: the session tab opens in the background | none | none: `POST /run` |
| A queue action | none: a request to the daemon | none: the session tab opens in the background | none | none: `POST /queue/action` |
| Resume | none: a request to the daemon | none: the session tab opens in the background | none | none: `POST /resume` |
| Assist | the main checkout | the new tab | `#<n> assist` | the Assist argv |
| Make visual | the main checkout | the new tab | `#<n> visual` | the Make visual argv |
| New intake | the main checkout | the new tab | `Intake` | the New intake argv |
| Open shell | the `path` of the row | the new tab | `#<n> shell` | none |

So an Open shell press with no space makes the space of the repository with its first terminal in
the lane worktree, and the next tab of the repository joins that space.

**The reads.** While the page is in view, it asks the server each 5 seconds. While its tab is
hidden, it asks each 15 seconds with `?local=1`, so the tab title, the tab icon, and the
notifications stay true. Each second, also with no page open, the server checks the local refresh
hints, and for a local project it polls the issue refs ("The data"). At startup it takes the
existing hints and the first ref poll as its baseline, then starts a full read. A new valid hint
selects its issue for the next batch. Each board consumes hints independently. A missing hint
folder is empty, and a failed listing gives no diagnostic. Hints contain no issue data and
authorize no action.

A session card that disappears selects its known issue, also at a local request. A session with no
issue causes a full read only at a request that is not local. The other causes of a full read are
the server timer; a request that is not local more than 5 minutes after the last full-read start;
Run, Resume, or Assist; the end of the 30-second Assist detection period; local queue changes; and
Refresh. Assist waits for an active read, then starts a fresh full read. It refuses a failed fresh
read, also when the last good document still has the blocked issue.

The five-minute timer counts from full-read starts, and selected reads do not postpone it. A full read
recovers each GitHub edit that has no local hint. Each issue write of the engine gives a hint:
each `celetis issue` act that writes, `issue create` and `issue <n> comment` included, the `epic`
act for each child, and a landing. An edit on the GitHub website or from a shell outside a session,
and a `feedback` write to another repository, give no hint. Requests can serve the last good
document while a selected read runs. The last-read timestamp changes only after a successful full
read. The stop of the board stops both timers and the active read.

The server also starts these read-only commands, with no shell:

- `hc ls --json`, at each request: the live terminals. Then `hc get <id> --json` for each live
  terminal, also one that reports no status;
- `hc read <id> --lines 0 --json`, at each request that is not local, for each session: the screen
  of its terminal;
- `hc get <id> --json` of the terminal of the coordinator record, at a request whose list does not
  hold that terminal: a terminal that finished or is gone gives `none`, and each other answer keeps
  the last view;
- `git --no-optional-locks -C <folder> diff --shortstat --merge-base origin/HEAD`, at most once each
  15 seconds for each folder, for the lines that a session changed. The folder is the lane worktree
  of the issue (`.claude/worktrees/<n>-<slug>`), else the folder of the session;
- `codex --disable plugins app-server --stdio`, one process in the main checkout, from the first
  read of a Codex coordinator record until the board closes ("The chat of the coordinator
  session"). It gets the clean environment of the board, pipes for its standard streams, and no
  other open file of the board. The server sends it only `initialize`, its `initialized`
  notification, and `thread/items/list`.

Each request, also a local one, gives each History row its `visual` state, for up to 20 page files
`docs/superpowers/visuals/<sha>.html` of the main checkout. A page that is a regular file gives
`ready`, also while its tab stays open. Else a Make visual press of that number in this board
process gives `starting`. Else a live terminal with the link label `#<n> visual`, in the main
checkout or in a lane worktree, gives `making`. Else the state is `none`. A partial page, a
symbolic link, and a terminal of another folder give no state. When `hc ls` fails, a row with no
page and no press is `none`. A row moves to `ready` at the first read after the host renames its
page.

**The chat of the coordinator session.** `GET /api/coordinator?since=<revision>` gives `{view, chat,
dialog, readAt, error}`. It is a read: it types, presses, starts, ends, resumes, and interrupts
nothing, and it never writes to the record of the host. One read runs at a time; a second request
waits for it and gets its answer, with its own `since`. A `since` that is not 1 to 80 characters of
`[A-Za-z0-9._:-]` counts as no `since`. The page sends no path and no session ID. The state of
`view` comes from one `hc get <id> --json` of the terminal of the coordinator record, as in "The
cards". Then:

- the read of the session record. The session ID comes only from the field `session` of the
  coordinator record of the daemon. While it is `null`, `chat` is `null`. An ID that is not a valid
  session ID of its host gives `chat: null` and an `error`, and the server builds no path and sends
  no request. A valid ID of an OpenCode record gives `chat: null` and the `error`
  `coordinator: OpenCode gives no chat record; read the tab Coordinator`, and the server reads no
  record of the host. For Claude Code, the server reads `<id>.jsonl` in the folders of `projects/`
  under the config home of the engine, and only its new full lines at each read. It follows no
  symbolic link and reads no file outside `projects/`. For Codex, the server reads the thread with
  `thread/items/list` from the `codex app-server` process of "The reads".
- in `dialog`, also `hc read <id> --lines 0 --json`: the visible screen, as `dialog.lines`. In each
  other state, `dialog` is `null`.

`chat` holds the `session`, a `revision`, and the `entries` of the conversation. A read that adds or changes an event, or a change into or
out of `dialog`, gives a new `revision`. A request whose `since` is the current revision gets
`entries: null`. In `dialog`, the last call with no result has the state `waits`, from hc, never
from the record. A new session ID starts a new conversation with no entry of the old one. A read
that finds rows of an unknown form prints, with a total for the session,
`board: coordinator chat: skipped <n> unknown rows of the record`.

The dialog lines are cleaned as the screen of a session card is: no control character, no rule
line, and no box border. They differ in three points: they have no line limit, each run of empty
lines is one empty line, and each line keeps its leading white space and its tabs. A box border in
the leading white space goes, and so does the white space at the end of a line.

`readAt` is the time of the last good read of the record. A failed read of the record keeps the
last entries and that `readAt`, and `error` gives the cause; it is no end of the session. A failed
screen read keeps the last dialog lines with their `dialog.readAt`, and `dialog.error` gives the
cause. A failed `hc get` keeps the last view with its `error`. With no coordinator record, `view` is
`none`, and `chat` and `dialog` are `null`.

**The presses.** The page sends a press as a POST with a JSON body. Each `<n>` is the issue key as a
JSON string, for example `"12"`:

- `{"number": <n>}` to `/api/run`, `/api/resume`, `/api/assist`, `/api/visual`, `/api/shell`,
  `/api/aside`, `/api/held/discard`, and `/api/hold`;
- `{"sessionId": "<id>"}` to `/api/go`;
- `{"number": <n>, "sessionId": "<id>"}` to `/api/stop`;
- `{"number": <n>, "sessionId": "<id>" | null}` to `/api/continue` and `/api/fresh`;
- `{"number": <n>, "head": "<sha>", "patch": "<sha>"}` to `/api/held/land`;
- `{}` to `/api/refresh`, `/api/coordinator/open`, `/api/coordinator/interrupt`, and
  `/api/coordinator/end`;
- `{"text": "<text>"}` to `/api/coordinator/say`, and `{"key": "<key>"}` to `/api/coordinator/key`.

A Run body can also have `"agent": "<name>"` and `"effort": "<level>"`, and no other field. A Retry
of a usage-limit wait sends exactly `{"number": <n>, "waitId": "<uuid>"}` to `/api/run`; the server
checks only its shape, and the daemon refuses a stale or finished wait or a run that no longer
runs, which the server returns as 409 with the line of the daemon. Before any read, the server
refuses an `effort` that is not `low`, `medium`, `high`, `xhigh`, or `max` with 400 and a line that
lists the five levels. The server refuses a press with 409, sends no request, and starts no
terminal, unless each condition holds:

| Press | Conditions | Cause of the refusal |
|---|---|---|
| `POST /api/run` | A fresh issue and queue read succeeds. The issue has a card of its own, with no session. Its row is `ready`, `stuck`, or `aside`. `noRun` is `null`. No press on that issue is active. A current paused queue issue has no `effort` in the body and meets the Continue conditions below. | The read or queue cause; for an `effort` on a current paused queue issue, that the queue starts this step at the start pair, with no override; otherwise that the issue has no step to start now. |
| `POST /api/resume` | The issue has a card of its own, with no session. Its row is `stuck` or `aside`. `noRun` is `null`. No press on that issue is active. | The issue has no session to resume now. |
| `POST /api/assist` | A fresh issue read succeeds. The issue has a card of its own, with no session. Its row is `blocked`, with `assist` true and `noRun` null. A current `hc` terminal list succeeds. A fresh read of the local order and the usage records gives a first eligible agent, and it is on `PATH`. No Run, Resume, or Assist press on that issue is active. | The current read, `noRun`, agent, session, or state cause; otherwise that the issue has no blocked state to assist now. |
| `POST /api/visual` | The issue has a History row in the last good read. The page of its commit does not exist. No live terminal with the link label `#<n> visual` is in the main checkout or a lane worktree. No Make visual press of that number is in flight. A fresh read of the local order and the usage records gives a first eligible agent, and it is on `PATH`. | The issue has no row in History; its visual exists already (use Open visual); its `visual` tab is still open; a Make visual press of the issue is in flight; otherwise the agent cause. |
| `POST /api/shell` | The issue has a card of its own, with no session. Its row is `dirty`, or `aside` with a `path`. Its `path` is a lane worktree of the main checkout. | The issue has no dirty worktree. |
| `POST /api/aside` | The issue has a card of its own, with no session. Its row is `stuck` or `dirty`, with `aside` true. No press on that issue is active. The daemon accepts the request. | A press of the issue is in flight; the issue is not stuck; otherwise the line of the daemon. |
| `POST /api/stop` | `sessionId` is a session of the repository with that issue. No press on that issue is active. The daemon accepts the request. | A press of the issue is in flight, or the line of the daemon (404 when the session is no session of that issue). |
| `POST /api/continue` | The board has a `failed` card of the issue with that `sessionId` (`null`: the card with no session), and its `failure.actions` has `resume`. No press on that issue is active. The daemon accepts `/continue` with `{number, terminal}`. | A press of the issue is in flight; the issue has no failed card with Resume now; otherwise the line of the daemon. |
| `POST /api/fresh` | The same conditions with `fresh` in `failure.actions`. The daemon accepts `/fresh`. | The same causes, with Start fresh. |
| `POST /api/held/land` | The issue has a card of its own, with no session, and its row is `held`. No press on that issue is active. The daemon accepts the request. | A press of the issue is in flight; the issue is not held; otherwise the line of the daemon. |
| `POST /api/held/discard` | The same conditions as `POST /api/held/land`. | The same causes. |
| `POST /api/hold` | The issue has a card, also with a session, and `hold` of that card is true. No press on that issue is active. `issue <n> hold` ends with 0. | A press of the issue is in flight; the issue has no landing to hold now; otherwise the first line of the error of the command. |

`POST /api/queue` accepts exactly `{"action": <QueueAction>}`, or for Add with one host
`{"action": <QueueAction>, "agent": <a registry agent>}`. An Add with no agent records the default
order. Another action uses the choice of the saved record. The engine validates the action. Host,
Origin, JSON, and the 1024-byte body limit stay in force.

The fixed adapter gives `POST /queue/action` with the fixed body `{action, selection}` to the daemon,
waits at most 120 seconds, and parses the answer as external input. Add sends `{}` for the default
order or `{explicit: <host>}`; other actions send `{}`, and the daemon uses the saved choice. Retry
with null step resolves terminal work and authorizes no session. The HTTP response is the persisted
QueueView of the answer, and it does not wait for History or a session. The board writes no queue
record. For a newly issued wake, the daemon starts the queue run in the same request. A refusal
returns 409 with its line, and the board does not send the queue action again. The page waits up to
150 seconds for the response.

The browser supplies no executable or path. When the daemon refuses the wake of an admitted action,
it saves the failure in the queue record, and the queue panel shows it with Try again. A stop of
the daemon during the request leaves the pending launch, which Try again recovers.

Run on the current paused issue uses Continue with the fresh displayed step ("The agent order").
Waiting edits stay available during runs and stops. The current run never transfers explicit
authorization to another issue.

`GET /api/queue` reads the authoritative state with no full read of the board. After a stale or lost
response, the browser reads the state before another deliberate attempt, and it keeps the last good
list on a failed read. Pending admission, saved/starting, and verified running are separate states.
Only existing session observations prove running. A refresh carries no wake: its reconcile request
starts a due queue run in the daemon.

An Assist body must be an object with exactly one field, `number`. An extra field, including
`agent`, a prompt, or execution text, gives 400. The number must be a JSON string that is an issue
key; another value gives 400 with the line `the number of the issue is not an issue key`. Assist
accepts every resolver reason whose card is `blocked`. It opens assistance for the human action and
starts no workflow step. A 200 response means that the tab opened, not that the host resolved the
block. A later CLI refusal can stay in that tab.

A Make visual body must be an object with exactly one field, `number`. An extra field, including
`sha` or `agent`, gives 400 with a line that says that making a visual takes only the issue number.
The number follows the rule of Assist. The server takes the full commit hash only from the History
row of that number in the last good read. It makes no fresh read and checks no `noRun`. A failed `hc ls` gives 502. A second press of a number while its Make visual press runs gets
409; this mark is separate from the Run, Resume, and Assist reservation. The tab check also holds
after a start of the server. A 200 response means that the tab opened, not that the page exists. A
later refusal of the command, for example a commit that is not on the remote trunk, stays in that
tab.

These checks of Run, Resume, Assist, and Make visual also refuse with 409. Read-only `hc` calls
can come before the refusal:

- **The engine** of Assist and Make visual, before any terminal starts. No installed engine gives a
  line that points to [First install](../../plugins/celetis/README.md#first-install). A read that
  fails gives the first line of its error, for example for an entry that is not a file of the
  `celetis` engine, or for a `CELETIS_HOME` that is not an absolute path. A command path with a
  control character gives a line that names it.
- **The saved session of Resume.** The daemon refuses a Resume with a missing or invalid saved
  record, or a record with no verified session ID, with the first line of its error.
- **The agent of Run, Assist, or Make visual.** An explicit Run choice must be a registry agent;
  another choice gives a line that names the issue and the unknown agent. A queue continuation follows
  "The agent order". With no choice, the server reads the
  local order and the usage records again at the press; it never uses a host that the page showed.
  An agent that is not on `PATH` gives a line that names it, and no other host is tried. When every
  included agent is limited, Assist and Make visual refuse with the blocks; a default Run is
  accepted, and its run waits.

`POST /api/agent` replaces the local agent order. After the Host, Origin, JSON content-type, and
body checks, its body must be exactly `{"order": [...], "expectedVersion": "<64 hex>"}`, with a
nonempty, unique list of registry agents; another shape, including a path, a command, or usage
data, gives 400 and starts nothing. The server then runs `agents replace` through the fixed adapter.
Success gives 200 with `{"order": <AgentOrder>}`; a replacement that is already saved gives 200 with
the same version. A stale version gives 409 with `{"error": "<one line>", "latest": <AgentOrder>}`
and writes nothing. Another failure of the command gives 409 with its first line. The order is in
the Git common directory, so the request changes no working-tree file.

The answer to a press that the server did is 200 with `{"ok": true}`. Each other answer is
`{"error": "<one line>"}`, and the page shows the line in a toast:

| Status | Case |
|---|---|
| 400 | The body is not JSON, the body has more than 1024 bytes (32 768 for `/api/coordinator/say`), the body of a coordinator act is not its exact object, the `number` is not a JSON string that is an issue key (the line `the number of the issue is not an issue key`), the `effort` of Run is not one of the five levels, a Run or Retry body has another field, the body of Set aside or Stop is not its exact object or its session ID is not a terminal ID, the queue request is invalid, the order request has another shape, or the body of Assist or Make visual is not an object or has an unexpected field. |
| 403 | The `Host`, the `Origin`, or the content type is not good, or the `Origin` is `null` ("The trust boundary"). |
| 404 | The path is not a path of the board, a `/visual/` path names no page, Go names an id that is no session of the repository and not the terminal of the coordinator record, or Stop names an id that is no session of that issue. |
| 409 | A condition of the table of the presses or a check above does not hold: the queue request is stale or unavailable, the engine read, the fresh issue read of Assist, or the agent fails, the commit of Make visual is not 40 lowercase hex digits, the order replacement is stale or fails, a Retry names no live wait, or a restart request finds no restart to do or an engine that fails its validation. Or the daemon refuses Run, Resume, Set aside, Stop, or an act of the coordinator, gives an act no valid answer, or another act of the coordinator is in flight. |
| 503 | A restart request arrives during a stop or a restart of the daemon, with a line that tells the sender to start the daemon again, then send the request. |
| 502 | An `hc` or `herdr-app` call failed, also the terminal list of Make visual: the first line of its error. An answer with no list of terminals, no list of spaces, or no safe terminal id also gives 502. |
| 500 | The server failed for another cause: the first line of the error, or a line that says the server failed. |

Each 500 answer, each 502 answer, a failed queue launch, and a failed update or restart also add an
entry to the event record of the user ([The event record](../README.md#the-event-record)).

The update API is independent of issue and terminal reads. Each success apart from the restart
returns `{runtime: {revision, instance}, update: <snapshot>}`. `revision` is the full revision of
the engine that started this board. `instance` is a random ID for this startup.

| Request | Body | Result |
|---|---|---|
| `GET /api/update` | none | The current update snapshot and runtime. |
| `POST /api/update/check` | An empty object, `{}`. | Starts or joins a check and returns the current snapshot immediately. |
| `POST /api/update/start` | Exactly `{"offerId": "<opaque ID>"}`. | Consumes an available offer before mutation and returns 202 with the current snapshot. |
| `POST /api/update/restart` | Exactly `{}`. | When the snapshot says `restart-needed`, validates the installed engine and returns 202 with `{runtime, target}`; `target` is the full revision that the new daemon runs. Then the daemon restarts. |

The POST routes use the same Host, Origin, JSON content-type, body limit, CSP, and JSON responses
as the other board actions. A non-object or an unexpected field gives 400. An unavailable or
consumed offer gives 409. The restart reads the installed engine again before it answers. It gives
409 with a line that tells the sender to check again in another phase, also for a daemon that runs
from a checkout, and 409 with the line of the validation when the installed engine fails it; the
daemon then keeps running. It gives 503 with the stop line during a stop or a restart, so two
restart requests start one restart. The start and the restart responses finish before this board
closes for activation.

A body of a coordinator act must be that exact object: another field, a field of another type, a
key that is not one of `up`, `down`, `enter`, `esc`, `1`, `2`, and `3`, or a body that is not an
object gives 400, and nothing reaches the daemon. The server checks only the shape of a text. The
daemon refuses an empty text, a text of more than 4096 characters, a lone surrogate, and a control
character other than a newline or a tab, and the server returns that as 409 with the line of the
daemon. The body limit of `/api/coordinator/say` is 32 768 bytes, so a text of 4096 UTF-16 units,
each written as a `\u` escape, passes; each other path keeps 1024 bytes. A GET of a path of a
coordinator act gives 404.

**Retry of a usage-limit wait.** The daemon wakes the live run that owns that wait for one bounded
attempt cycle and starts no run. The board does not send a Retry again, and a repeated Retry of a
pending wake changes nothing.

## The trust boundary

A Run press is one request with fixed fields to the master daemon that serves the board, in its
process. Twelve rules hold for the server and the page:

1. The server listens on `127.0.0.1` only.
2. It refuses, with 403, a request whose `Host` is not `127.0.0.1:<port>` or `localhost:<port>`.
3. It refuses, with 403, a POST whose `Origin` is not `http://` and that `Host`, or whose content
   type is not `application/json`. It refuses, with 403, a `GET /api/issue` whose `Sec-Fetch-Site`
   is there and is not `same-origin`, before it reads data. A navigation, an image GET, and a no-cors GET of
   another page carry no `Origin`, but carry `Sec-Fetch-Site: cross-site`. So in a browser that sends
   `Sec-Fetch-Site`, another page cannot make the issue read spend the `gh` quota or read the blobs.
   A browser that sends no `Sec-Fetch-Site` gets the answer, which another page cannot read, but the
   read of such a GET runs and can spend the `gh` quota.
4. It refuses, with 403, each request whose `Origin` is `null`, on every path and method, before it
   reads a file or data. The board page never sends that value; a sandboxed page or a `file://` page
   sends it on a cors request and on a POST.
5. It accepts only a JSON string that the grammar of the tracker accepts as the number of an issue,
   only such a `key` parameter as the issue of `GET /api/issue`, only the terminal id of a session of
   the repository ("The cards") or the terminal of the coordinator record as the id of a session,
   only `low`, `medium`, `high`, `xhigh`, or `max` as the effort level of a Run, and only 40
   lowercase hex digits as the head and the patch of a Land. The board checks only the shape: the
   daemon compares the head and the patch with the latest `## Held` or `## Released` record of the
   engine login and with the lane branch, and it refuses a mismatch before it writes. The page
   parses a key of a board document with the grammar of the tracker in the field `grammar` of that
   document.
6. The page sends an issue key, a session id, a selected Run agent, a selected Run effort level, a
   strict queue action, an agent order with the version that it read, a usage-limit wait ID, the
   issue key and the session ID of a Stop, the issue key and the session ID or `null` of a Resume or
   a Start fresh of a failed card, an opaque update offer ID, or the issue key with the head and the
   patch of a Land. It never sends a command, an installation path, or a usage observation. For the
   coordinator session it sends what the coordinator rules below permit. New intake and
   **Restart** send only an empty object; the daemon reads the installed engine itself. Resume,
   Assist, Make visual, Set aside, Discard, and Hold landing take only the issue key.
7. An id of an answer of `hc` or `herdr-app` (a terminal, a space, a tab) goes into a command only
   when it has only letters, digits, `_`, `:`, `.`, and `-`, and does not start with `-`. An absent id
   goes into no command.
8. The server starts `hc`, `herdr-app`, `git`, and the `codex` app-server of the coordinator read
   with no shell. The issue read starts `gh` (only for a GitHub project), `git`, and, on macOS and
   Linux, `ps`. The status read of a placement starts `ps`. The ref poll of a local project starts
   one fixed `git for-each-ref` argv. The issue view of `GET /api/issue` starts `gh` (only for a
   GitHub project) and `git`, also one `git cat-file --batch-check` with the full hashes that the
   operations of that issue name, and `git cat-file blob` for each such blob. None of them uses a
   shell.
9. For issue and session data, it runs `git` only in the main checkout or in a lane worktree. The
   `git diff` of a session, the ref poll, and the `git cat-file` of the issue view run with
   `--no-optional-locks`, so they write nothing. The ref poll and the issue view run in the main
   checkout. Update workers also validate the native plugin and engine installations. For an engine
   that follows a release, they read the npm registry and check the package document, the tarball,
   and the release tag of the fixed source before any write (ADR-0138).
10. Open shell refuses a path that is not under `.claude/worktrees/` of the main checkout.
11. The server writes nothing in a product working tree. The trend sampler and the delivery read
    write only `trend-samples.jsonl` and `trend-cache.jsonl` in `<git common dir>/celetis/`. An
    approved update changes only the validated native plugin and engine installations. For an
    engine that follows a release, it writes only after the checks of rule 9: it unpacks the package
    into a staging folder in `versions/` of the engine, runs the frozen install with
    `--ignore-scripts` there, writes the record `.celetis-package.json`, renames the folder to
    `versions/<revision>`, and then points the launcher at it. For a part that follows a release, the
    update also moves the source of the plugin to the new release tag: it writes only the `ref` of
    `extraKnownMarketplaces.celetis.source` in the Claude user settings, and it removes and adds the
    `celetis` marketplace record of Codex with the same source. The
    `claude plugin marketplace add` of that move then writes the user settings again, and the record
    `celetis` of `plugins/known_marketplaces.json`, with the same source and that ref.
12. The page writes each text of the data, of a terminal screen, and of an error as text, never as
    HTML. It renders the body and the comments of an issue with `react-markdown` as React elements:
    HTML of the data is skipped, a link keeps only an `http:` or `https:` URL, and an image renders
    only from a `data:` URL of the issue answer. Its Content-Security-Policy allows only its own
    files (the page, `theme.js`, `board.js`, its stylesheet, and its two fonts) and `data:` images
    (the tab icon and the images of an issue). `GET /api/issue` embeds as `data:` URLs only the blobs
    that the operations of that issue name, only for an object of the type `blob` within the size
    limits, and only after the signature check of "The data". It serves no other blob or file of
    the repository, and rules 3 and 4 guard it. A visual page at `/visual/<sha>` is model-written
    HTML. The server sends it only when `<sha>` is 40 lowercase hex digits and
    `docs/superpowers/visuals/<sha>.html` of the main checkout is a regular file, not a symbolic
    link. Its response has `Content-Security-Policy: sandbox allow-scripts allow-popups
    allow-popups-to-escape-sandbox` and `X-Content-Type-Options: nosniff`, with no
    `allow-same-origin`. So the page has an opaque origin and cannot read a board response. Its cors
    requests and its POSTs have `Origin: null` and get 403 (rule 4). A navigation, a popup, and a
    no-cors GET have no `Origin` and get the normal answer, which the page cannot read (rule 3). No
    GET of the board is a press. A `GET /api/board` can start the full read of the data, as the
    timer of the server does, and that read can update the queue record and start a due queue run
    in the master daemon. ADR-0065 records this route.

Five rules hold for the start, the argvs, and the data:

1. **Each press that starts a command reads the engine.** Each press of New intake, Assist,
   Make visual, or Hold landing reads the installed `celetis` engine. The read accepts only the
   own entry of the engine in `<base>/.local/bin/`, which starts the engine in its version folder,
   and the command path holds no control character. The page, the data, and a lane cannot supply a
   command path.
2. **A press starts a fixed argv or sends a fixed request.** Run and Resume send the fixed fields of
   "The requests of Run and Resume". Retry sends `{number, waitId}`, Set aside sends `{number}`, Stop
   sends `{number, terminal}`, Land sends `{number, head, patch}`, Discard sends `{number}`, and a
   queue action sends `{action, selection}`. Land and Discard release content to the trunk or push
   the lane branch, in the daemon. Hold landing starts the fixed argv `issue <n> hold`. New intake,
   Assist, and Make visual start their interactive commands ("The argv of a press") and the
   selected native host. On macOS and Linux, the login shell of the new terminal gets the argv as
   `"$@"` and reads no item as shell text; the engine starts the first `bun` on the `PATH` of that
   login shell, through its `env -S` shebang. On Windows, the board starts its own Bun with the
   engine entry, with no shim and no `PATH` lookup of `bun`. The server and the reads start the
   programs of rule 8, and the `codex` app-server as the fixed argv
   `codex --disable plugins app-server --stdio` in the main checkout. Update workers have their own
   fixed update protocol. The daemon requests `/continue` and `/fresh` take `{number, terminal}`,
   where `terminal` is a safe id (rule 7) or `null`. The daemon types only the fixed text
   `Continue.` with `hc send`, only into the terminal of its own run of that issue, and only when
   that terminal is the request terminal and the cause of the failure of the run has Resume. Start
   fresh ends only that session, with the proof of a Stop, and starts only the step of the failed
   attempt.
3. **Only validated values go into an argv.** The number is an issue key that the grammar of the
   tracker accepts. The agent of an explicit Run is a registry agent. Default Run, New intake,
   Assist, and Make visual keep default mode, and admission reads the current order and usage
   blocks. The effort level of Run is one of the five levels, and goes as `effort` of the Run
   request. The commit of Make visual is the full hash of the History row of that number in the
   last good read; the adapter refuses a value that is not 40 lowercase hex digits, and the page
   never sends it. Resume takes no agent. The engine validates the exact shape of the queue fields:
   its step is an engine-defined value, its ID is a UUID, its revision is a positive safe integer,
   its issue numbers are issue keys, and its choice is default mode or an explicit registry agent.
   No title, reason, act, or data path goes into an argv.
4. **The data comes from the engine, in the process of the daemon.** No other program gives the
   document. The adapter parses each answer of the daemon, also the queue view of its reconcile
   answer, as external input, as a client of the socket does; the status object comes from the
   daemon in the same process. The lane keys and the step names come from the workflow definition
   of the engine, and the states come from the resolver and from the locks and the record of the
   daemon. The page writes each text as text (rule 12), and the Content-Security-Policy stops a
   `javascript:` URL in the page.
5. **The board runs in the main checkout only, with a clean `PATH`.** `daemon start` removes each
   `node_modules/.bin` item from the `PATH` of the daemon, so a planted `git`, `gh`, `hc`,
   `herdr-app`, or `codex` in such a folder does not run. "Start" gives the reason.

Eight rules hold for the coordinator session. They are a guard against a confused agent, not a
security boundary: a program of the same user can send the requests of the page, and it can run
`hc send` and `hc keys` itself.

1. For the coordinator session, the page sends an empty object, one text, or one name of a key of
   the fixed table (`up`, `down`, `enter`, `esc`, `1`, `2`, `3`). It never sends a terminal id, a
   command, or a path for these acts.
2. The server and the daemon each check the exact shape of the body. The daemon checks the text
   (at most 4096 characters, well-formed, no control character other than a newline or a tab), and
   it takes a key only from the fixed table.
3. The one target is the terminal of the coordinator record of the daemon. Its id goes into a
   command only when it is a safe id (rule 7).
4. The text goes into `hc send` as one argument after `--`, with no shell, with no `--force`, and
   with no `HC_TERMINAL_ID`. The key goes into `hc keys` as one argument.
5. The daemon reads the hc status directly before each act, and it acts only by the table of the
   states ("The cards").
6. The socket of the daemon serves none of the four write requests: only the board in the daemon
   process calls them.
7. The text of the session is data, also each text of its session record. The server reads only
   the record of the session ID of the coordinator record, after it checks that ID. The page writes
   each text as text, and no part of it goes into a command.
8. No GET types, presses, starts, or ends something. `GET /api/coordinator` and `GET /api/board`
   only read, and a GET of a path of a coordinator act gives 404.

These files enforce the rules. They are the trust files of the board:

| Rule | Files that enforce it |
| --- | --- |
| 1 (listen on `127.0.0.1`) | `engine/board/start.ts` |
| 2, 3, 4 (the `Host`, the POST `Origin` and content type, the `Sec-Fetch-Site` of the issue view, `Origin: null` first) | `engine/board/perimeter.ts` |
| 5 (issue keys, a session of the repository, five levels, the head and the patch of a Land) | `engine/board/requests.ts`, `engine/lib/tracker/key.ts`, `engine/lib/tracker/grammar.ts`, `engine/board/presses.ts` (Go, Stop, Land, Discard, Hold landing), `engine/lib/workflow/effort.ts`, `engine/lib/state/fields.ts`, `engine/lib/landing/press.ts` (the comparison with the record and the branch) |
| 6 (what the page sends) | `engine/board/requests.ts`, the page modules of `engine/board/page/` |
| 7 (safe ids) | `engine/lib/terminal/terminal.ts` |
| 8 (no shell) | `engine/board/perimeter.ts`, `engine/lib/process/process.ts` (the issue and status reads), `engine/lib/host/codex/app-server.ts` |
| 9 (`git` only in the repository, `--no-optional-locks`; update workers validate the installations) | `engine/lib/board-read/board-read.ts`, `engine/lib/local/format.ts`, `engine/lib/local/local.ts`, `engine/board/update/worker.ts`, `engine/lib/update/updater.ts`, `engine/lib/update/offer.ts`, `engine/lib/update/types.ts`, `engine/lib/update/target.ts` (the ref of a target), `engine/lib/release/release.ts` (the release form), `engine/lib/install/dependencies.ts`, `engine/lib/package/registry.ts`, `engine/lib/package/archive.ts`, `engine/lib/package/package.ts` |
| 10 (Open shell under `.claude/worktrees/`) | `engine/board/presses.ts`, `engine/lib/board-read/board-read.ts` |
| 11 (no write in a product working tree; the trend files only in the git common dir) | No one file: each module of the board. The read model only reads; only `engine/board/trends.ts` through `engine/lib/board-read/trends.ts`, and the History read through the trend cache, write, in `<git common dir>/celetis/` |
| 12 (text as text, the Content-Security-Policies, the visual page, the images of an issue) | `engine/board/perimeter.ts`, `engine/lib/state/fields.ts`, `engine/lib/board-read/board-read.ts`, `engine/lib/local/format.ts`, `engine/lib/local/local.ts`, `engine/lib/workflow/visual.ts`, the page modules |
| Start rule 1 (the engine read) | `engine/board/adapter.ts`, `engine/lib/install/installation.ts` |
| Start rule 2 (fixed argvs and requests) | `engine/board/adapter.ts`, `engine/lib/daemon/types.ts` and `engine/lib/daemon/server.ts` (`/continue`, `/fresh`), `engine/lib/run/engine.ts`, `engine/lib/run/activities.ts`, `engine/lib/landing/press.ts` (Land and Discard in the daemon), `engine/lib/terminal/terminal.ts`, `engine/lib/host/codex/app-server.ts` |
| Start rule 3 (only validated values) | `engine/board/requests.ts`, `engine/lib/landing/press.ts`, `engine/lib/tracker/key.ts`, `engine/lib/tracker/grammar.ts`, `engine/lib/state/fields.ts`, `engine/lib/host/names.ts`, `engine/board/adapter.ts`, `engine/lib/queue/queue.ts`, `engine/lib/queue/types.ts`, `engine/lib/state/schemas.ts` |
| Start rule 4 (the data comes from the engine) | `engine/lib/board-read/board-read.ts`, `engine/board/adapter.ts`, `engine/lib/daemon/types.ts` |
| Start rule 5 (a clean `PATH`) | `engine/lib/process/process.ts` |
| Coordinator rules 1, 2 (what the page sends, the exact shapes) | `engine/board/requests.ts`, `engine/board/perimeter.ts` (the body limit), `engine/lib/coordinator/types.ts`, `engine/lib/coordinator/coordinator.ts` (the check of an act), the page modules |
| Coordinator rules 3, 4, 5 (the one target, the argvs, the state first) | `engine/lib/coordinator/coordinator.ts`, `engine/lib/terminal/terminal.ts` |
| Coordinator rule 6 (no socket path) | `engine/lib/daemon/server.ts`, `engine/board/adapter.ts` |
| Coordinator rules 7, 8 (text as data, the one record, no GET acts) | `engine/board/perimeter.ts`, `engine/board/coordinator.ts`, `engine/board/chat/chat.ts`, `engine/board/chat/claude.ts`, `engine/board/chat/codex.ts`, `engine/lib/state/fields.ts`, the page modules |

A Run press types a run form in the repository of the board, and the daemon run follows the
`.celetis.yaml` of its main checkout. Do not start the daemon in a repository that you do not trust.

## The layout, the keys, and the errors

**The layout.** The page holds nothing of one repository. It uses neutral colours and follows the
light or dark theme of the OS until the maintainer picks Light or Dark. The sidebar shows the folder
name of the main checkout. The page carries its fonts, Geist and Geist Mono, in
`engine/board/fonts/` with their licence (`OFL.txt`, the SIL Open Font License 1.1), and it loads
nothing from the network.

- The page is one shell. Its regions, in DOM and visual order: the sidebar, the work area, and, in
  Board, the work views and the details. The sidebar is a `nav` named `Agent board`. It holds the
  logo and the folder name; New intake and Search, apart from the destinations; the five
  destinations Home, Board, Coordinator, Control, and Throughput, each a button with an icon and a
  one-word label; and at its foot the key hints. In a short window the destinations scroll in their
  own box down to Home and Board, and the foot keeps its place; below that height the sidebar
  scrolls. Exactly one destination is current (`aria-current="page"`). A press on a destination
  shows its area and sends nothing. The work area is `main`, named `Work area`, with the containers
  `area-home`, `area-board`, `area-coordinator`, `area-control`, and `area-throughput`. Throughput
  says only that the area is not built yet and what it will hold. The page has no header row and no
  status bar. The title of the browser tab is `(<n>) <folder> · Agent board` while `<n>` cards or
  sessions need you, and the tab icon has an orange dot then. The icon has a blue dot while an agent
  of an issue works and nothing needs you.
- Home is the screen that a load shows. Its title is `Home`. It shows the trend tiles
  (`home-tiles`), then the panel `Needs you` beside the panels `Agents now` and `System`. `Needs
  you` has one row for each card of the column Needs you, in its order: the title, the line
  `#<n> · <state>` (the reason when the card has no state; no `#<n> · ` with no number), and the
  button `Open`, named `Open #<n> <title>`, which shows the details of the card in Board. `Agents
  now` has one row for each card of Running: the button `#<n> <title>`, which shows the details, over
  the step, the agent name, and the state. An empty list shows `No issue needs you.` or
  `No agent works now.`. With waiting cards, a line under `Needs you` says
  `<n> issues wait. No act from you now.` (`1 issue waits. No act from you now.` for one). `System`
  shows four facts and sends nothing: `Auto mode` (`on`, `off`, or `stopping`), `Queue` (`empty` or
  `<n> issues`), `Agents` (the names of the available agents, or `none`), and `Herdr` (`up`,
  `down`, or `checking`). Home has no control. The tiles are 4 columns from 1200 px, 2 below that,
  and 1 below 720 px. Below 1100 px the panels stack. Below 720 px the order, also the Tab order, is
  the title, Needs you, the tiles, Agents now, and System. The Home item has a badge with the length
  of Needs you, hidden at 0.
- In Agents, the Waiting row follows the groups of Needs you. It is one native `details`, closed at
  each load and not stored, and absent with no waiting card. When the last waiting card leaves, the
  row forgets its open state. Its `summary` shows `Waiting`, the count, and `No act from you now`.
  Each wait group has an `h3` head: the `ref` and the title of one blocker (the `ref` alone with an
  empty title), the `ref` values of several blockers, or `Deferred by you`, then the count. A
  waiting card is compact (level `h4`), with no Beacon Orange, fill, or shadow, also in Pipeline.
  With no Act now card, `No issue needs you` shows above the row. `j` and `k` skip the cards of a
  closed row and visit the cards of an open row; from the `summary` they go to the next or the
  previous card. A search or a details open of a waiting card opens the row. The details show
  `Reason` when the hold has one, and `Waits for` or `Blockers closed` with the `ref` values.
- Control holds each control of the product. Its title is `Control`. It has five sections in this
  order, each with a heading, one line that says what it does, and its body: `Agents` (the agent
  order), `Automation` (the state of auto mode and the command that changes it), `Updates` (the
  Celetis update control), `Notifications, keys, and theme` (the rows `Notify`,
  `Single-key shortcuts`, and `Theme`), and `Board status` (the tracker read, `herdr`, `Daemon`,
  and Refresh). Automation only reads: `Auto mode is on.`, `Auto mode is off.`, or
  `Auto mode is stopping.`, then `Change it in a terminal: celetis daemon auto off` (or `auto on`).
  While the board server does not answer, it says
  `No daemon answers. Start it in a terminal: celetis daemon start`; before the first data,
  `The daemon state is not read yet.`. A poll with the same state changes no text. The Control item of the sidebar and of the bottom bar has
  the mark of the controls: a dot while an item needs you, Caution Amber when the tracker read or
  `herdr` failed, else Beacon Orange for **Update available** or **Restart needed**. Its name is
  `Control, <name>: <words>` for each failed item; while none failed, its name is its label.
- Three skip links come first: `Skip to the sidebar`, `Skip to the work area`, and
  `Skip to the work views` (the tabs of Board). The third shows only in Board, and not while the
  details show (the pane is inert then). While the details show in Board, the second reads
  `Skip to the details` and moves the focus to the details.
- Below 720 px the sidebar is a slim top bar with the logo, the folder name, and Search. A bottom
  bar, a `nav` named `Panes` fixed to the bottom edge, holds Home, Coordinator, Board, New intake,
  Control, and More, each with an icon and its label. Board always shows its tabs, and the details
  cover the Board area. A load shows Home. More is current in Throughput. Coordinator has the
  coordinator mark, Board a badge with the `need you` count of Board (hidden at 0), and Control the
  mark of the controls. The bottom bar does not hide on scroll, and the details and the Coordinator
  keep the top bar and the bottom bar visible.
- After a good Refresh, the Refresh icon is Go Green and its title reads
  `Read <tracker> again: done` for 2 seconds. The page announces `<tracker> read again`
  (`Issues read again` before the first good read) at each good Refresh. A failed Refresh keeps the
  toast `Refresh failed`.
- New intake is a ghost button in the sidebar before Search, in each area. Below 720 px it is an
  item of the bottom bar, between Board and Control; a resize across 720 px keeps its focus. The
  folder name cuts with an ellipsis, and its title holds the full name. During a request, New intake
  reads `Opening…`, announces progress, and rejects further activation without a focus move. A known
  unavailable host shows its reason beside the control and in its title. Only a successful issue
  snapshot no more than 60 seconds old can disable the control for host availability; missing,
  failed, or older data permits a fresh endpoint check. Polls and the clock update this state also
  when the cards do not change. A reconnect prevents launches until the
  board connects again.
- A successful intake request announces `Intake tab opened`. A rejected request shows
  `New intake failed` with the server cause. A server failure or a lost response also says that the
  launch outcome is unknown, and tells the person to check Human sessions or herdr before a new
  press. No launch retries automatically. The button becomes available again, and a completion
  never takes the focus from another control.
- The section `Agents` of Control holds the agent order as a list that is always open; a press outside
  changes nothing. Before the first read it shows `The agent order is not read yet.` and no list. Each row has a drag handle,
  its rank, the icon, the name, a detail line, and `First` on the first included agent. The detail
  line shows `In use` for an agent of a live session, `Limit reached · resets <time>` or
  `reset unknown` with the reason, `Available`, or `Excluded from default work`. A drag shows the
  row under the pointer and an insertion line. A press of a handle with no drag opens its menu below
  the handle, or above it when the space below is too small: Move first, Move up, Move down, Move to
  bottom, and Exclude from default work or Include in default work. The last included agent cannot
  be excluded; inclusion puts the agent last. On a handle, Up and Down move the focus, Alt+Up and
  Alt+Down move the agent, and Enter or Space opens the menu. Escape cancels a drag, else closes the
  menu and returns the focus to the handle. A change to another area closes an open menu.
- Each change is one replacement with the version that the list read, and the list shows the new
  order at once. During a save, the list takes no other change. A failed save restores the confirmed
  order and shows the cause. A stale change shows the current order and asks for the change again. A
  refresh with another order during a drag stops the drag. The focus stays on the handle of the same
  agent. While a run waits because every included agent is limited, the list names the issue, the
  cause, and its next reset or `No reset time is known`, with `Retry #<n>` for each waiting issue.
  When every included agent is limited and no run waits, the list says that new default work waits.
  Changes and Retry results go to a polite live region. Below 720 px, the handles, the menu items,
  and Retry are at least 44 px high, and the handles are 44 px wide.
- The section `Updates` of Control keeps the Celetis update control at each width, also while its
  nonmodal dialog is open. A change to another area closes the dialog. The button shows **Check for
  updates**, **Checking…**, **Up to date**, **Update available**, **Restart needed**, **Update
  check failed**, **Update in progress**, **Restarting…**, **Update completed**, **Update needs
  attention**, or **Restart needs attention**. Only **Update available** and **Restart needed**,
  the two states that need an action, have the accent look. Its accessible name and tooltip are
  `<label>, Celetis`. Each state change goes to the polite status region, also when the label stays.
  From 720 px the dialog sits below the control, or above it when the space below is too small;
  below 720 px it sits at the right, above the bottom bar. Checks keep the cards and the other
  controls usable. A press of the control opens the dialog ("Open work during updates") and moves the
  focus to its title; a change of state moves no focus. Escape closes the open dialog also when the
  focus is outside it, but not in a form field. An open menu, Search, or the keyboard shortcuts close
  before the dialog, and the dialog closes before the card details. Escape, **Later**, **Close**, or
  **Hide progress** returns the focus to the control only when the focus was in the dialog. A background close takes
  no focus from other board work.
- Human sessions is a slim strip at the top of the tab panel of Agents and Pipeline, hidden while no
  human session runs. Each human session is one item: the agent mark, the title, the state with its
  age, and Go. A session with an empty title shows `A session` on its item and as the title of its
  details. A press on an item opens its details. A human session needs you in two cases. In the
  first, its host reports `blocked`: its item is orange. In the second, its host reports `idle`,
  `done`, or `error` and you have not seen that ended turn: its item shows `your turn` and an orange
  dot. A new tab at its first prompt is such a turn. The `need you` count (the badge on Board and on
  the tab Agents, which both leave out the coordinator dialog), the title of the browser tab, the dot
  of the tab icon, and Notify count both cases. The column Needs you holds only issue work, so the
  `need you` count can be more than the column, and an empty Needs you reads `No issue needs you`.
  `works` needs nothing from you. You see a turn when you open the details of the session (a press
  on its item, `Space`, a press on a notification, or `#<n>` of the search) or press its Go. The
  item then shows the grey dot and `turn ended`, and the counts drop. A new ended turn of the same
  terminal (a new hc `turn`) is unseen again. A screen reader hears
  `Human session "<label>": your turn` once when the turn ends. The first good read after a load
  counts and marks, but announces and notifies nothing.
- Board holds the region `Work views` with a `tablist` of the same name and the tabs Agents,
  Pipeline, Queue, and History. The tabs follow the WAI-ARIA tabs pattern: one tab stop on the
  selected tab (`aria-selected="true"`); Left and Right Arrow (they wrap), Home, and End move the focus; a tab shows its panel
  when it gets the focus. A change of the tab sends nothing.
- The page holds one shell state: the area, the tab of Board, and the details of one card or none,
  with their tab. So the details, Queue, and History cannot open over each other. A change that hides
  the focused element, also a resize across 720 px, moves the focus to the selected tab when it
  shows, else to the work area.
- Coordinator is a destination between Board and Control. Its area holds the chat, the region
  `Coordinator` of the coordinator session, with no Close. The item Coordinator of the sidebar and of
  the bottom bar shows the state of the session with a mark: `no session` (an empty ring), `starts`
  (a blue ring), `works` (a blue dot), `turn ended` (a grey dot), and `waits for your answer` (an
  orange diamond). Its accessible name is `Coordinator, coordinator <state>`. While an ended turn has
  text that the chat did not show, the item has a second dot and the name ends with `, new text`.
  The dot goes when the chat shows that turn; the page keeps that turn in the storage of the browser.
  After a failed read the mark dims, the name ends with `, not current`, and the title gives the
  cause and the time of the last good read. An error with no good read yet changes no state of the
  page: the items, the chat, the counts, and the conversation stay, not current, until the next good
  read. A press of Coordinator shows the area and sends nothing; while the session waits for your
  answer, it also moves the focus into the dialog group of the chat. With no session the chat shows
  its start button. Only a press of that button, or the search command
  `Start the coordinator session` while no session runs, sends the open. The chat then shows
  `starts` at once, and the focus goes to the message field, else to the start button. A load, an
  area change, a tab change, and a resize send no open.
- Only the state `waits for your answer` of the coordinator session needs you. It counts in the
  `need you` count of the title of the browser tab and in the dot of the tab icon, not in the badge
  of Board. An ended turn does not count; it gives the dot of new text.
- The head of the chat holds `Coordinator`, the host, the state with its age, Interrupt (only in
  `works`), End session (only at an ended turn), and Go (it shows the tab of the session in the
  Herdr app). Below 720 px each target of the chat is 44 px or more. The page shows and enables each
  act only from `actions` of the view. When the conversation can be out of date, a line under the
  head gives the cause and the time of the last good read of the record. In
  `waits for your answer`, a failed read of the dialog lines gives the same line for the lines.
- The log is the chat: a column of at most 72 characters, with no horizontal scroll. It has
  `role="log"` and the name `Conversation with the coordinator`, it is in the tab order, and a
  screen reader hears each new entry politely. A message of the maintainer is a bubble at the right
  with its line breaks. A message of the coordinator takes the full width with its Markdown parts
  (paragraphs, headings, lists, quotes, code, and links; a link has an address only for `http:` and
  `https:`). The parts nest at most 8 levels; the server gives deeper content at level 8 and drops
  no text. A note of the daemon is a small line with its time, for example
  `Interrupted · 14:02`. A run of calls is one button, `Ran 3 steps, 1 failed · 5s` (with the
  failed count and the time when there are), or `Running 2 steps` with a spinning mark. Its press
  opens the list of calls. Each call is a button: `Used <tool> <summary>`, `Failed …`,
  `Running …`, or `Waiting …`. Its press shows the input, then `Result:` or `Error:` and the
  result, with `(<n> characters left out)` when the read cut it. A run that runs or waits is open,
  and a finished run is closed, until the person presses it; then the choice of the person stays for
  that run and that call. Each of these buttons has `aria-expanded`, and Enter and Space press it.
  The scroll position stays when a run or a call opens or closes.
  `The coordinator works` with a spinning mark ends the chat in `works`. With no entry the chat
  shows `The session starts` and
  `The conversation shows here when the session writes its first message.` while the session
  starts, or `No coordinator session` and `Start a session to steer the runs from here.` with no
  session. Under reduced motion no mark moves. The chat writes each text of the record as text,
  never as markup. A read replaces only the entries that changed, and the focus stays.
- The log follows new entries while the view is at the end, the last 70 px of the log. An upward
  scroll stops the follow. A scroll back into the last 70 px, or `Go to the end`, which shows only
  above the end, starts it again. An opened run that leaves the view in the end zone keeps the
  follow; one that leaves the view above it stops the follow. A change of the size of the log keeps
  the follow. A new session replaces the log. After its first read the log is at its end and follows
  when the log followed its end before (also after an opened run or at the start of a hold at the
  end). When the person had scrolled up, the view is at the top of the log, `Go to the end` shows,
  and the log does not follow. While the person holds a text selection in the log, the chat shows
  each change and the view does not move. A scroll up during the hold stops the follow until the
  view returns to the end. When the selection ends, the view moves to the end only when the log
  followed its end at the start of the hold, or the view came back to the end during the hold with
  no upward scroll after that. The selection stays while its entries do not change. While the chat
  shows and the page is in view, the page reads `GET /api/coordinator?since=<revision>` each 2
  seconds, and at no other time.
- The foot of the chat holds the message field, the hint, and Send. Enter sends and Shift+Enter adds
  a line. Enter does nothing during IME composition or while Send is disabled. The field grows to
  168 px. Send is disabled while the field is empty, in `starts` and in `waits for your answer`,
  above 4096 characters, and while an act is in flight; its title gives the cause. The hint also
  gives the cause in each case except the empty field; above 4096 characters the field is invalid.
  The field stays usable. During a send, Send reads `Sending` and the hint says that the message
  waits until the tab holds no unsent text. In `works` the hint says that a message goes into the
  tab now. An accepted send empties the field. After a refusal, a failure, or an unknown outcome,
  the text stays, the field is invalid, and the hint shows the line of the server as an alert; a
  request with no answer shows the unknown-outcome line of the daemon for its act. During the
  reconnect after an update, a press of Send, a key, Interrupt, End session, or the open sends
  nothing, the text stays, and the hint (for the open, the line above the start button) says that
  the board reconnects and that the press did nothing.
- In `waits for your answer` the chat ends with a group `Waiting on you: <tool>` (the tool of the
  waiting call, else `Waiting on you`), the summary of the call, the dialog lines as text, and the
  key controls Up, Down, Enter, Esc, 1, 2, and 3. The group is not modal and takes no focus. A press
  sends its key at once and keeps the focus on the key. When the state leaves
  `waits for your answer`, the group becomes a line with no control: `Answered with <key>` with the
  last key that the page sent in that dialog, else `The dialog closed`. A failed press, a press with
  an unknown outcome, and a second press while a key is in flight (it sends nothing) keep that
  receipt. A reload drops these lines. After an accepted key, Interrupt, or End session, the hint
  says that the key, the stop key, or the exit request is in the session. During an act in flight
  each other act is disabled, with the act in flight in its title. Go stays enabled: the maintainer
  needs the tab while a message waits for a draft there (a decision of the maintainer of
  2026-11-13, #288).
- When the session ends while the chat shows, the chat keeps the last conversation, dimmed, under
  the line `The coordinator session ended. This is its last conversation.`, and offers
  `Start a new session`. Only a good read with the state `none` ends the chat; a failed read does
  not. After the page has seen `works`, `dialog`, or `turn-ended` for a session, a later `starting`
  read of the same `sessionId` is the exit of the host, not a new start (Claude Code prints a resume
  line when it exits). For 5 seconds from the first such read, the chat keeps the state, the
  conversation, and its look. After that, while the read stays `starting`, the chat shows `starts`
  with its acts, and the last live conversation dimmed as not current. A new `sessionId` drops the
  conversation, the open runs, and the dialog lines of the old session, and shows its own
  conversation and `starting`; a focus in the old chat goes to the message field. A refused open
  shows each line of its refusal above the start button, and the hint shows each line of a refused
  act. Each change of the state goes to the polite announcement region, for example
  `Coordinator: waits for your answer`.
- The tab Agents shows Human sessions, then the columns Needs you, Running, and Idle. From a pane
  width of 780px they are three columns; the three are equal while Needs you has no card. The head of
  each column stays at the top and its body scrolls; the tab panel does not scroll. Left and Right
  Arrow move the focus to the next column that has cards. Below 780px they are one scroll list, with
  a sticky head for each column. Needs you groups its cards by reason, in this order: Waits for your
  answer, Stuck (failed, no progress, a dirty tree), Your input on the issue (the `blocked` cards),
  Paused by usage limits, and Ready to run. The Waiting row follows the groups. The first two groups
  show full cards, and the other groups show one row for each card, as Idle does. The label of a
  group stays in view while the column scrolls. When cards are below the fold, a line at the foot of
  the column names them, for example `3 more below: 1 need your input on the issue, 2 ready to run`;
  a press scrolls to the first of them. A card that is partly below the line counts as below. Each
  column of Agents and each stage of Pipeline keeps its scroll position during a data refresh; a
  change between the tabs Agents and Pipeline starts each column at the top. A group row in Idle
  holds a chevron, the epic number, the epic title, and the count of its cards. A press shows or
  hides the children, and a group starts closed.
- Queue is a tab of Board, with no `Back to board` button. Its label holds the count (`Queue 3`, or `Queue` when the queue is
  empty). A change to the tab Queue moves no focus. History is a tab too: the landed issues of the
  trunk, with no close button. Current work shows above Up next. The picker sits beside waiting work on desktop and below
  it on a phone. Add persists at once and starts an empty queue. Only waiting rows have Up, Down, and
  Remove, also during runs and stops. The picker sentence is `Add puts the issue at the end of the
  queue, and starts the queue when it is empty.` Each picker row shows `next <step> · <state>`
  under its title, with `ready` for an issue that is not stuck. An empty queue shows
  `No issue is running.` for the current issue, `No issue waits.` for Up next, and
  `Add issues at any time. Finished issues leave automatically.` once.
- The count includes only current and waiting work. Finished rows leave with the same update.
  Continue authorizes one displayed step; Try again recovers a permitted stop. The agent choice is a
  segmented control: Default order, then each agent of the registry. The pressed segment has
  `aria-pressed="true"`, and an unavailable agent is disabled. The choice stays fixed while the queue is not empty: each segment is `aria-disabled="true"`
  and dimmed. A default choice uses the effective order of each new step ("The agent order"). The
  accepted order survives a reload and a restart of the daemon, with no batch reset.
- Queue keeps pending admission, saved/starting, and verified running distinct. A stale press reads
  the authoritative state and needs another press. Status uses the polite announcement region. The
  focus returns to a queue control only when that control had the focus. The card shortcuts do
  nothing while the tab Queue or History shows, or outside Board.

- A card shows the type, the number, the title, the lane track, the state with its age, and its
  buttons. A working card shows the lines that it changed. A card whose row has `pr` shows the
  number, the CI result, and the review state. An act line that is a command or a path has a Copy
  button. The mark at the left of a session card identifies its host: Codex and Claude Code have the
  selected [agent icons](agent-icons.md), OpenCode a letter mark "O" in a box, and an agent outside
  the registry its initial letter. The same marks show in Human sessions and the details. An issue
  card shows the icon of its type: the lane keys `bug`, `feature`, `chore`, and `hotfix` have an icon
  of their own, and another key gets the neutral icon. The main button of a card in Needs you is
  filled.
- A card in one row (Idle, the last two groups of Needs you, and Pipeline) has its title beside its
  buttons, or above them in a card narrower than 282 px, with the number, the type, and the state
  under both. The title shows at most two lines, and a narrow card hides the type. The step name, the
  start label, and the gate of a `ready` card stay whole, on a second line when one line has no room.
- The chevron beside Run opens the run menu: Run with each agent, with its icon. The row of the
  agent that the details name for the card has the tag `Default`; no other row has it, and a card
  with no named agent has none. On a `ready` card, `Run at low`, `Run at medium`, `Run at high`,
  `Run at xhigh`, and `Run at max` follow. The current level has a check mark and the suffix of its
  source: `(decided by <by>)`, `(pinned by the config)`, or `(default)`. Its title is
  `Start the <step> step on <model> at <level>, <source>`; the title of another level is
  `Start the <step> step on <model> at <level>, this start only`. The entry sends no model, so the
  start keeps the model of the pair. Each level entry is disabled with the `noRun` text when there is
  one; on the current issue of a queue paused at a `manual` gate, with a text that says that the
  queue starts this step at the start pair, with no override; else with the cause that disables Run.
  The `m` menu of the card lists the same entries after its actions. Search and the actions of the
  details have no level entries.
- The lane track at the right of a card shows where the issue is in its lane. The current step has
  the colour of the state, and it moves while an agent works. In the Lane section of the details, the
  list of steps has the accessible name `Steps of the lane <type>`, the current step has
  `aria-current="step"`, and each later step has the hidden text `not started`.
- The head of a card has one act button before More. Its label opens on hover and on keyboard
  focus, and it always shows on a device with no hover. On a `no progress` or `dirty tree` card with
  `aside` true it is Set aside (the name `Set aside #<n>`). On a session card with `stop` it is Stop
  (the name `Stop the <step> session of #<n>`). With a `reason` in `stop`, the button is
  `aria-disabled` and the reason is its title. In the state `stopping` its label is `Stopping`,
  always open. The More menu and the details list the same act, and `s` on a focused card presses
  it. A card with neither has no act button: a session that a person started in a terminal has no
  `stop` and no Stop. When an open label leaves no room for the lane type in a narrow card, the head
  hides the separator and the type.
- A Set aside press sends `POST /api/aside` with the issue number. While it waits, the label reads
  `Setting aside`, a second press does nothing, and the page announces `Setting aside #<n>`. An
  accepted press shows the toast `Set #<n> aside` with `It shows in Idle. Run or Resume starts it
  again.`, announces `Set #<n> aside`, and reads the board again.
- A Stop press opens the modal dialog `Stop the <step> session of #<n>?` with the text `The agent
  ends and its tab closes. The issue moves to Idle as set aside, and auto mode skips it. Resume
  opens the saved session again.` The focus starts on Cancel. Escape and Cancel close it and send
  nothing. `Stop session` closes it, sends `POST /api/stop` with the issue number and the session
  ID, and puts the focus on the card. The press then waits as Set aside does: `Stopping`, no second
  press, the toast `Stopping the <step> session of #<n>` with
  `The card moves to Idle when the session has ended.`, and an announcement. While the dialog is
  open, the single-key shortcuts do nothing.
- A Resume or a Start fresh press of a `failed` card sends `POST /api/continue` or
  `POST /api/fresh` with the issue key and the session ID of the card (`null` with no session). While
  it waits, the button is `aria-disabled` and `aria-busy` with the label `Resuming` or `Starting`,
  a second press does nothing, and a redraw keeps the button and its focus. An accepted press shows
  the toast `Resume: #<n>` or `Start fresh: #<n>`, announces it, and reads the board again.
- A refused Set aside, Stop, Resume, or Start fresh shows its line in an error toast, in the status
  region, and as a warning line on the card, until a read shows the card with another session or
  another state. A refused press changes nothing else.
- A `no progress` card shows no command line; the details keep the command and its copy. A
  `set-aside` card is a compact card in Idle. Its meta line holds a dashed pill with the pause icon,
  `set aside`, and the step. Resume is its main button; Run again and, with `path`, Open shell are
  in the `m` menu and the details. With a `path`, it shows the line
  `The lane worktree has uncommitted changes: <short path>`. The tab count, the notices, and the
  `need you` count do not count it.
- A press on a card, or `Space`, opens its details as a modal sheet over the right side of the tabs
  of Board, after the tabs in the focus order, at the full height of the pane; below 720 px the sheet
  covers the Board area. A dim layer covers the pane, and the pane is `inert`. Only the pane is
  modal: the sidebar, the bottom bar, New intake, and Search stay usable, and `Ctrl K` opens Search
  above the sheet. The sheet takes the focus when it opens. It has the role `dialog` and the name of
  its title, and no `aria-modal`, because the sidebar stays usable. While it shows, the card keys,
  `j`, `k`, `h`, `l`, and the arrow keys do nothing; `d` and `v` close the sheet and then show the
  tab History or Pipeline; `r`, `?`, and `/` leave it open. No list hides while the details show. The details show:
  - for a session, the last 16 lines of its terminal screen, with no empty line, rule, or box border;
  - the lane steps, with `auto` on a step whose gate in the lane of the card is `auto` while auto
    mode is on, and `auto off` while it is off or stopping;
  - the pull request, the folder, and the lines changed;
  - for a `ready` card, `Model` and `Effort` (`<value> · decided by <by>`,
    `<value> · pinned by the config`, or `<value> · default`), and `Why` before `Updated`. `Why`
    is the reason of the decision when a value of the pair is decided, or `No reason given.` for a
    decision with no reason; then `The config pins the model of this step.`,
    `The config pins the level of this step.`, or
    `The config pins the model and the level of this step.` when the config pins a value; or
    `No decision on the issue; the default applies.` with no decided and no pinned value.

  The main Run of the details of a `ready` card is `Run with <agent>` with the agent that a default
  start picks (`starts.<step>`: the preferred agent of the step, then the agents that can run it,
  then the first with no limit). The other agents follow as quiet `Run with <agent>` buttons under
  `Other agents`. When the queue stops at its manual gate on the card with a recorded agent, the main
  button names that agent: the press continues the queue with it. When `starts.<step>` is `wait` or
  absent, the main button stays `Run`. A `stuck` card shows `Resume` with
  `Opens the same session again.` and `Run again with <agent>` with
  `Starts a new session of the step.`, then the other agents under `Other agents`. The card and its
  menu keep `Run` and `Run again`. A waiting session shows its lines at the top, beside Go, except a
  human session whose turn ended. `Esc`, Close, or a press on the dim layer closes the details, and
  the focus goes to the card. The details stay open when you go to another area, and show again on
  the return to Board; `Esc` closes them only where the sheet shows. A press on Board with details
  open moves the focus into the sheet. Details that opened while the tab was Queue or History (from
  `#<n>` of the search) return to the tab Agents. A resize keeps the details open and the focus in
  place. A read that no longer lists the card closes its details and keeps the tab; a focus in the
  details goes to the selected tab when it shows, else to the work area.
- The details of an issue card have a `tablist` `Card details` under the title and the state line,
  with the tabs Status and Conversation. A session card with no issue has no tabs. The details open
  on Status, which holds the sections above. A board read keeps the selected tab while the details
  stay open on the same card; another card opens on Status. Left and Right Arrow move the focus
  between the two tabs and wrap, and Enter or Space selects the focused tab; only the selected tab
  is in the Tab order. Conversation reads `GET /api/issue` when it opens and again when the revision
  of the issue changes in a board read. It shows a state badge `Open` or `Closed`, the labels, and
  one list, oldest first: the body under `Description` (`No description.` when it is empty), each
  comment with its author (`unknown` when it has none) and its time, and each label change as one
  line `Added` or `Removed` with the label and the time. The tab label shows the number of comments.
  The tab shows `Loading the issue…` until its first read ends; during a later read, the last content
  stays. A failed read shows `Cannot read the issue: <cause>`, under the labels when there is
  content to keep. After a later read, each new item gets the badge `New`, and a hidden status line
  announces `1 new item` or `<N> new items`.
- A card that changed since you last looked at the board has a dot, until you point at it or focus
  it. The board takes the cards as seen when its window loses the focus. A closed group row shows the
  dot while one of its hidden cards has it.
- The section `Board status` of Control shows, at each width, when the board last read the data, with
  the name of the tracker (`Issues` before the first good read; `<tracker>: cannot read: <line>` in
  Caution Amber), whether herdr-core answers (the item `herdr`), the state of the master daemon (the
  item `Daemon`), and Refresh. The banner of a failed read still shows above the board. The board
  menu More on a phone has the row `Throughput`, and no row for the queue, History, Home,
  Coordinator, or Control: the tabs of Board and the bottom bar hold them. Search has, at each
  width, `Go to Home`, `Go to Board`, `Go to Coordinator`, `Go to Control`, and
  `Go to Throughput`; the queue, History, and theme commands; and `Start the coordinator session`
  while no session lives. The foot of the sidebar shows the keys of the focused card from 1100 px,
  and not below that width. The item `Daemon` shows `daemon` of each placement ("The data"):

  | Auto mode | Text | Tone | Title |
  |---|---|---|---|
  | on | `auto on` | ok | `The daemon PID <pid> runs. Auto mode starts each auto step.` |
  | off | `auto off` | off | `The daemon PID <pid> runs. Auto mode is off: auto steps wait.` |
  | stops | `auto stopping` | off | `The daemon PID <pid> runs. Auto mode stops after its current work.` |
  | before the first data | `checking` | wait | none |
  | the board server does not answer | `not running` | fail | `The board server does not answer.` |

  The board runs in its daemon, so the page shows a board server that does not answer as a daemon
  that does not run. The item has no state for a daemon that runs another program.
- The theme control is an icon button at the end of the row `Theme` of Control, after the word of
  the current choice, with the name and title `Theme: <Choice>. Press to change`, where `<Choice>` is
  `System`, `Light`, or `Dark`. A press sets the next choice (System, Light, Dark, then System),
  applies it at once, and keeps the focus on the button. System follows the theme of the OS, also
  when the OS changes it. The Search command `Theme: <Choice>` does the same.
- Notify: the first press asks the browser for permission; a press during that request does nothing,
  and the button has `aria-busy="true"` until it ends. Then, while the board is not in front, each
  card that enters Needs you shows a system notification with the title of the issue:
  `#<n> waits for your answer`, `#<n> ended its turn`, `#<n> made no progress`,
  `#<n> failed: <cause>`, `#<n> has a dirty worktree`, `#<n> <reason>` for a `blocked` card, and
  `#<n> is ready to run <step>`. A human session that starts to wait for your answer shows
  `Human session "<label>" waits for your answer`, or `A human session waits for your answer` with an
  empty title. A human session that ends a turn that you have not seen shows
  `Human session "<label>" ended its turn`, or `A human session ended its turn` with an empty title.
  A press on the notification opens the details of the card. A change of the coordinator session to
  `waits for your answer` or `turn ended` shows `The coordinator waits for your answer` or
  `The coordinator ended its turn`; a press on it shows the Coordinator area. A screen reader hears
  each card that enters Needs you, each card that starts, and the session or the warning that ends a
  start.
- Pipeline has one column for each item of `flow.stages`, in order, and shows each issue at its
  step. A strip at the top, Not in a step, holds the issues whose step is in no stage. The Idle cards
  of a stage group as in Idle.
- When a request of the page fails, the cards of the last good read stay at full contrast, under a
  message that says that the board read failed and that the cards and history show the last good
  read.
- A card that changes its column moves to its new place, with no motion when the OS asks for reduced
  motion.
- The page keeps six choices in the storage of the browser: the area, the tab of Board, the Notify
  switch, the switch of the single-key shortcuts, the open epic groups, and the theme (Light or Dark;
  System stores nothing). A load restores the area and the tab: a missing or unknown area gives Home,
  and a missing or unknown tab gives Agents. A load shows no details, unless its fragment names an
  issue. The page also keeps the last ended turn of the coordinator session that the chat showed, and
  the last ended turn of each human session that you saw, by terminal and hc `turn`. An entry leaves
  the storage at the next good read that lists no such session; a failed read removes none. The open
  epic groups, the theme, and the seen turns of human sessions follow a change in another tab of the
  same board. A board on another port has its own choices.

**The clock.** Each time of day on the page is a 24-hour local time, `14:05` (`00:05` after
midnight): in the facts, the tooltip of `#fresh` (`<tracker> was read at 14:05`), the reset time of
the agent order, and the read time of the coordinator. A time with a date has the form
`Nov 12 14:05` with an English month, in the History rows and in each tooltip of an age. The form
does not follow the language of the browser. An age shows seconds (`3m 05s`, `1h 05m`) only where it
ticks live: on a card or a session that `works` or `waits`, and on the coordinator pill while the
coordinator starts, works, or shows a dialog. Each other age shows its largest unit (`3m`, `1h`).

**The keys.** `⌘K` (`Ctrl K` off macOS) or `/` opens the search. It lists the issue work that needs
you first, then the running cards, the steps that can start, the human sessions (a waiting one too),
the landed issues, and the commands of the board. `#<n>` lists `Go to #<n>` first; `Enter` on it
opens its epic group and its details and focuses the card (when the open details hide the idle
column, the focus stays in the details). The actions of the card follow under `Actions for #<n>`,
and `Enter` runs no action unless you move to one. The number of an epic lists `Go to epic #<n>`,
which opens the group and focuses its row; it first shows the tab Agents, or stays in Pipeline when
its row shows there. An empty search lists no `Go to` row. `<n>` alone also finds a human session
whose title is `<n>`.

`j` and `k` (and `↓` and `↑`) move to the next or the previous card, `h` and `l` (and `←` and `→`)
to the column on the left or the right. On a card, `Enter` presses the main button (Go, Run, Resume,
Open agent, Open shell, or Open issue), `Space` opens its details, `m` opens all its actions, `o`
opens the issue, `c` copies the command or the path, and `s` sets a stuck card aside or opens the
Stop dialog of a session card. `v` changes between the tabs Agents and Pipeline, `d` opens or closes
the tab History (each first goes to Board), `r` reads the issues again, and `?` shows the list. The
keys `v`, `d`, `r`, `?`, and `/` work in each area; the keys of a card do nothing where no card
shows: outside Board, and in the tabs Queue and History. A press on Coordinator while the coordinator
waits for your answer focuses the dialog group of the chat. A press on the badge of Board focuses,
in this order, the first human session in a dialog, else the first human session at an unseen ended
turn, else the first card of Needs you. With no badge, the press only shows Board. `j`, `k`, `h`,
`l`, and the arrows stop at the row of an epic group and skip the issues of a closed group; `Enter`
and `Space` on a row show or hide its issues. The search has `Expand all epic groups` and
`Collapse all epic groups`. `#<n>` in the search, a notification press, and the return from the
details open the group of a hidden issue and store that open. The list and the row
`Single-key shortcuts` of Control each have a switch that turns the single-key shortcuts off, with
the same state. The keys of a focused card or epic group always work, and the arrow keys move from
it as `h`, `j`, `k`, and `l` do. `Tab` reaches one card or epic group in each column: the one that
last had the focus, else the first. A press on a count of 0 focuses the empty state of its column.
After a Run, Resume, or Open agent press, the focus stays on the card of the issue in Running. A
press in the details keeps the focus in the details: on the same button, or on Close when that button
goes.

**The details of an issue.** The details open from a card, from a History row, or from the URL. A
card gives the details of its card. An issue with no card and a History entry gives the details of a
closed issue: the head has the number, `Open the issue on <tracker>` when the entry has an HTTP(S)
URL, and Close; under the title one line reads `Landed on <trunk> in <short sha>, <time>`; the tab
Status holds only `This issue is closed. No run belongs to it.`. A card that lands while its details
show keeps them open as these details, on the same tab. An issue with no card and no History entry,
named by the URL, shows `Issue #<n>` until its view loads, then its title and its state, with no
Landed line. Its head has `Open the issue on <tracker>` when the view has an HTTP(S) URL. Its tab
Status holds `This issue has no card on the board. No run belongs to it.` for an open issue and the
line of a closed issue for a closed one. An answer of 404 or 400 closes the details. Any other issue
with no card closes the details. Escape or Close puts the focus back on what opened the details: the
card, the History row button, or else the selected tab of Board.

**The URL.** While details of an issue show, the fragment of the page URL is
`#issue=<key>&tab=<status|conversation>`, with no new history entry. Details of a session with no
issue, and no details, give no fragment. At the first good read, the page reads the fragment once: a
key that the key grammar of the tracker refuses clears the fragment; a known key opens its card, else
its details as above. A missing or other `tab` gives Status for a card and Conversation for an issue
with no card.

After the first good read, the texts name the tracker: `Open the issue on <tracker>` and
`Read <tracker> again`. Before that read, and in the list of keys, they are `Open the issue` and
`Read the issues again`.

**The errors.**

- When a press fails, a toast names the press (`Go failed`, `Run failed`, `Resume failed`,
  `Open agent failed`, `Open shell failed`, `Set aside failed`, `Stop failed`, `Refresh failed`,
  `Queue action failed`, `Make visual failed`) above the line of the server. An error toast stays
  until Close, Escape on the toast, or a newer toast; a success toast hides after 6 s. A pointer over
  a toast, or the focus inside it, pauses its timer; a window with no focus does not. A swipe
  dismisses it. F6 moves the focus to the region `Notifications`, which holds the toast. When a toast
  closes with the focus inside it, the focus returns to the element that had it before; a close with
  the focus elsewhere moves no focus. A newer toast takes a focus inside the old toast on its Close
  control. After Go, Open shell, or Refresh, the card keeps its button. A failed Run, Resume, or Open
  agent ends its `Starting` card and permits a retry after the next read. It also leaves
  `Last start failed: <line>` on its card, with the line of the toast, until the next such press of
  the issue or a session of the issue shows; a reload clears it. A press waits for the answer of the
  daemon with no page limit; after 5 s the card shows `The daemon still checks the start` with the
  age of the press. This covers a herdr-core server or a Herdr app that does not run, an `hc` or a
  `herdr-app` that is not on `PATH`, and a press that the server or the master daemon refuses. For
  Run and Resume, the daemon checks `hc` and the Herdr app, and the toast shows the line of its
  refusal.
- The section `Board status` of Control shows `herdr down` when `hc ls` fails, with the error in its
  title, and the Control item has a Caution Amber dot. The board then shows no session card, and the
  issue cards stay.
- The section `Board status` of Control shows `cannot read:` with one line when the last read of the
  issues failed ("The data"), and the Control item has a Caution Amber dot. The cards of the last good
  read stay.
- When a request of the page fails, the section `Board status` of Control says that the board server
  does not answer, the item `Daemon` shows `not running`, and Automation says that no daemon answers.
  A press then gives a toast with that text and a line that tells the person to start the daemon again
  in a terminal with `celetis daemon start`.
- Queue disables execution controls during a request or an unavailable authoritative read. A failed
  press keeps the accepted queue and shows the server reason. Recovery controls follow the current
  engine action flags, also for an interrupted run.
- Agent-state read, order-save, and usage-limit Retry errors show a public cause with no local
  filesystem paths. A stale order replacement still returns the latest validated order.
- The `noRun` text, the message of a server that does not answer, and each toast are alerts for a
  screen reader.

## Versions

- **The board shares the engine revision of its daemon.** A board-approved update restarts the
  daemon on that installed revision. A terminal-started `celetis update` needs a restart of the
  daemon ("Start"). Each start has a distinct runtime instance.
- **The document has no version.** The board and the engine are one package, and the compiler
  checks the `Document` type between them.

The browser sources are the files of `page/`. They also import `view.ts` and `types.ts`, which
server code shares, so those two stay free of the DOM. `scripts/build.ts`, on the pinned Bun 1.4.4,
bundles `page/main.tsx` into `board.js` and `page/theme/theme.ts` into the classic script
`theme.js`, which `index.html` loads in `<head>` before the style sheet. It refuses a bundle input
outside `engine/board/`, except `engine/lib/tracker/key.ts`, `engine/lib/tracker/grammar.ts`, and
the packages of `engine/bun.lock`. It writes the style sheet `app.css` from `page/app.css` with the
Tailwind CLI of the lockfile; the global rules are in `page/app.css`, and each other rule is
utilities of its owner component. It also writes `THIRD-PARTY-NOTICES.md`, the license text of each
package of the bundle, of `tailwindcss`, and of shadcn/ui. It compiles every target before it writes
any output. Plugin users run no build.

`index.html` holds the head and an empty `<body>`. `page/main.tsx` renders one React root into the
body: the frame of "The layout, the keys, and the errors", each screen, the dialogs, the toast, and
the live region. Each other folder of `page/` holds one surface; `theme/` holds the theme choice and
its early script, and `ui/` holds the shared components and view helpers.

## Limits

Of the distribution:

- Issue reads check no plugin update policy. A conflict can show in the independent update check, or
  in the tab of the next New intake or Assist. A startup stop of the run of a Run or Resume shows in
  the card warning area, from the outcome of that run in the status of the daemon.
- The board follows the run of a Run or Resume only at a placement, so only while a page asks.

Of the sessions, herdr-core, and the Herdr app:

- A session outside herdr-core, for example in a desktop app or in another terminal program, has no
  card.
- An agent in a subfolder of the main checkout has no card, although the board starts in such a
  folder. The issue of its link label then keeps a card of its own, with Run.
- The state comes only from the status that the host reports (OSC 7501). A host that reports no
  status, for example Claude Code before 2.1.295, has no card. The card does not show the kind of a
  `blocked` status (`permission`, `question`, or `auth`).
- The card of a waiting session does not say what the agent asks: the details show the lines of its
  terminal screen. Of the private files of an agent, the board reads only the session record of the
  coordinator session.
- The time of a session state starts when the server first sees that state. The server sees nothing
  while no page asks, and each start of the server starts the times again. The same holds for the
  state of the coordinator session.
- A tab that you rename by hand links no session: only the link label `celetis.link` links a session
  to an issue ("The sessions").
- The board needs a herdr-core server that runs and an open Herdr app window ("The commands of the
  board" and "The errors" give each failure).
- A Go press focuses the pane of the session in the Herdr app (`pane.focus`). The board does not
  bring the window to the front.
- The API of herdr-core and the commands of the Herdr app are previews (version 0.x). The board uses
  herdr-core 0.1.19 and the Herdr app 0.1.18; a later 0.x release can break it.
- Two repositories whose main checkout has the same folder name share one space of the Herdr app.
- The tab of a new terminal can show up to about 3 seconds after its start. The board waits 5 seconds
  for it; after that, the tab keeps the name that the Herdr app gives it.
- On macOS and Linux, the login shell is `$SHELL`, else `/bin/sh`. It must read the POSIX start form
  `"$@" || exec "$0" -li`; with a `$SHELL` such as fish, the argv does not start.
- Run/Resume ownership and warnings live only in the daemon process. A restart of the daemon does not
  recover them; the next daemon takes over the run. A queue action keeps its persisted queue-state
  authority.
- The board does not answer between the stop of the old daemon and the takeover of its successor
  ([The master daemon](../README.md#the-master-daemon), "The restart", gives the gap with no
  daemon). A successor that finds the old port in use serves another port: the page cannot reconnect
  at its URL and shows the timeout, and `celetis daemon status` prints the new URL.
- A New intake, Assist, or Make visual program that exits 0 closes its tab (`hc run --rm`), on each
  platform. On macOS and Linux, the first press that makes the space of the repository starts its
  argv through the start form of the Herdr app, `"$@"; exec "$0" -li`, so that one tab keeps a shell
  after its program ends.
- On Windows, a tab has no shell after its program ends. A session tab keeps the line
  `<program> exited <code>. Press Enter to close this tab.` after each exit, also after exit 0. The
  wrapper argv holds the variables of the tab, so a process of the same user can read them while the
  tab is open, for example the token of the coordinator. The board removes them from the screen that
  it reads.
- Two shapes of the REST reads of the board data for each open PR are not checked against a live
  GitHub: a commit status list that is not empty, and a review list that is not empty.
- A `#<n> visual` tab whose command fails keeps its message and a shell, and its History row shows the
  turning icon (`The visual of #<n> is in the making`) until you close the tab.
- A `#<n> visual` session of an issue that is still open takes the place of the card of that issue
  while it runs: the state of a session wins ("The cards").

Of the coordinator session (each case needs the Herdr tab `Coordinator`, which Go shows):

- A picker of the host that is no dialog, for example the picker of `/model`: the host reports no
  `blocked` status, so the view has no keys.
- A dialog that needs a free text or a sign-in.
- A host that reports no status: at the folder-trust dialog of Claude Code, at a start that hangs, or
  with a host version that reports none. The view stays `starting`, with no keys and no `end`, for as
  long as that lasts.
- A Codex dialog shows only when its approvals reviewer is `user`: with the default `auto_review`,
  Codex approves itself and never reports `blocked`. A Claude session in auto mode shows no
  permission dialog. The Codex choice `2` (persist a rule) is not checked in a lab.
- The dialog lines have the line breaks of the terminal and no colors. They hold the lines of the
  host itself around the dialog, and of a long dialog only its visible part.
- A Codex call shows only when its item completes, so a long command shows no running call.
- The format of the Claude Code session record is no public contract and can change in any release.
  The server skips each row of an unknown form and logs the count, so a release that changes the
  known fields gives an empty or partial chat.
- Claude Code takes a tab of a sent message as 4 spaces. The daemon passes the tab to hc unchanged,
  and Codex keeps it (a decision of the maintainer of 2026-11-13, #288).
- After Interrupt, Codex can keep a running command as a background terminal. hc then reports
  `working`, so the panel shows `works` until that command ends, and a second Interrupt changes
  nothing; the turn itself is aborted (a decision of the maintainer of 2026-11-13, #288).

Of the cards and the page:

- The board does not show the `step` of a `blocked` row: such a card is in Not in a step of Pipeline
  and has no lane track.
- Before the first good read, Pipeline has no stage column: the strip Not in a step holds each
  session of an issue.
- A start of the server forgets the times of the Run, Resume, and Assist presses.
- The count of changed lines is against `origin/HEAD`. A clone with no `origin/HEAD` shows no count.
- A notification shows only while the page is open in a tab. A browser that throttles a hidden tab
  can delay it by up to a minute.
- The page has no login. Each program on the machine can ask the server.
- A visual page at `/visual/<sha>` has no `localStorage` under its sandbox: an access throws
  `SecurityError`, so a page script that needs storage can break.
- The lane icons are the one place where the page knows four names of a flow. They change no rule.
- With a gate that is `auto` in the main YAML, the run of a Run press goes on with that step in a new
  tab. Between two sessions the card is in Running with `Starting`.
