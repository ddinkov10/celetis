# The board

The agent board is one local web page for one git repository. It shows each live agent session of
the repository and each issue of its flow, and it starts a step of an issue with one press. No card
moves by hand.

**Terms.**

- **Flow:** the rules of the work on an issue: its lanes and the steps of each lane. The document of
  each read gives the lanes, the steps, the stages, and the gates to the page ("The data").
- **Lane:** one type of issue, for example `feature` or `bug`, with the list of its steps in order.
- **Step:** one part of the work on an issue, which one agent session does, for example `plan`. `triage` is a step that stands before the lanes, so no lane lists it.
- **Stage:** one column of Pipeline, the view of the page that shows each issue at its step. A stage
  holds steps: Triage holds `triage`, and each other stage holds steps of the lanes.
- **Gate:** the rule of a pair of a lane and a step that says who starts it. `triage` of an issue with no lane has one gate. `manual` is your press of Run, and `auto` is auto
  mode of the daemon. The board shows `auto` on such a step while auto mode is on, and `auto off` while auto mode is off or stopping. The board starts no step by itself.
- **Daemon:** `engine/daemon.ts` of the engine. Its runs start the sessions of the steps and know how
  each one ended. Auto mode of the daemon starts each step with the gate `auto` by itself, in the
  lanes that `autoLanes` of the main `.celetis.yaml` names, where `triage` stands for an issue with
  no lane (with no `autoLanes`: each lane and each issue with no lane). The states
  `starting`, `aside`, and `stuck` come from the locks, the set-aside record, and the no-progress
  record of the daemon. The daemon serves the
  board in its own process, and the field `daemon` comes from its status (the item `Daemon`).
- **Trunk:** the default branch of the repository. The count of the changed lines of a session is
  against it (`origin/HEAD`). The board takes the main checkout as the checkout of the trunk: its
  files have the trust of the trunk, and the branch of an issue is in a lane worktree.

The board has two inputs:

- **The sessions** come from herdr-core (`hc`), which keeps the terminals in which the agents run.
  The Herdr app shows these terminals as tabs. A repository sets nothing for them.
- **The issues** come from one typed document that the board reads in the process of the daemon,
  with the resolver and the locks of the engine ("The data"). The page and the placement of the cards take
  the lanes, the steps, the stages, the reasons, and the tracker name from that document, and they
  hold none of their own.

The board is the folder `engine/board/` of the engine, and the
master daemon of the repository serves it in its own process (`celetis daemon start`). Its server
is Bun code with no dependency of its own. Its page bundles React and the other packages of
`engine/bun.lock` into `board.js` at build time, so the running board reads no package.
The engine carries generated browser JavaScript. A product repository needs no build or install step.
It runs from the installed `celetis` engine, so the repository that it shows needs no file of the
board.

The board came from commit `95144d3` of its old repository
([ADR-0020](../../docs/adr/0020-the-board-is-a-part-of-the-plugin.md) of the plugin `celetis`).
[ADR-0035](../../docs/adr/0035-the-board-is-a-part-of-the-engine.md) of the plugin `celetis` gives
the reasons why it reads its data in its own process and starts fixed commands.
[ADR-0058](../../docs/adr/0058-herdr-core-hosts-the-agent-terminals.md) of the plugin `celetis`
gives the reasons why its sessions come from herdr-core and its tabs from the Herdr app.

**Requirements.**

- macOS, Linux, or Windows.
- Bun 1.4.4 or later. The entry exits 3 on an older Bun.
- git 2.31 or later.
- The installed `celetis` engine for New intake, Run, Resume, Assist, Make visual, and queue actions (the README of the plugin, "First install").
- herdr-core 0.1.19, with `hc` on `PATH` and its server that runs, for the session cards and for
  each button.
- The Herdr app 0.1.18, with `herdr-app` on `PATH` and its window open, for New intake, Run,
  Resume, Assist, Make visual, Open shell, and Go.
- `gh` on `PATH`, logged in, for the issue data of a GitHub project. The board needs no GitHub
  credentials of its own. A project with the local tracker needs no `gh`.
  The read also needs `ps` on macOS and Linux.
- The lane worktree of the issue `<n>` at `<main>/.claude/worktrees/<n>-<slug>`, where `<main>` is
  the main checkout. This layout has no setting: an agent in a worktree at another place has no
  card.
- A Chromium browser. The page is checked in Chromium browsers only.

The master daemon serves the board, so the requirements of the daemon apply to it
([Requirements](../README.md#requirements), [The master daemon](../README.md#the-master-daemon)).

## Start

Run `celetis daemon start` in a checkout of the repository, and open the URL of its line
`daemon: board http://127.0.0.1:<port>`. `celetis daemon status` prints that line again. With no
daemon, nothing serves the board.

[The master daemon](../README.md#the-master-daemon), "The start", gives the order of the start
and the refusal of the requests of the board before the takeover. The board start
checks no update policy: each run checks the policy of its own host before it starts a session.
The board records the engine revision of the daemon and starts an independent update check after
it listens. At each New intake, Assist, or Make visual, the fixed adapter (`adapter.ts`) reads the
installed `celetis` engine and gives its argv ("The argv of a press").

**The port** starts at `board.port` of the main `.celetis.yaml`, or 4403. With no effective
`PORT` in the environment of the daemon, the board binds consecutive ports on `127.0.0.1` through
65535 and keeps the first successful listener. Only `EADDRINUSE` advances the search. A free lower
port is not considered. Exhaustion stops the start of the daemon with exit 6 and names the range in
the daemon log. Concurrent starts claim their ports with the actual listeners; there is no
separate probe or reservation. The stop of the daemon closes the listener, and the port stays fixed until then. A successor after a
restart ("Open work during updates") gets the actual port of the old daemon in `PORT`: it tries
that port first, and when it is in use, it searches from `board.port` as above.

A nonzero `Number(PORT)` requests that exact port and disables the search. Zero or NaN,
including an empty or nonnumeric string, means no override. An occupied exact port stops the start
of the daemon with the existing port-in-use error. Invalid effective values keep Bun's existing
failure, and other bind errors stop the start. Use an exact port when the origin must stay fixed:

```bash
PORT=4404 celetis daemon start
```

The daemon keeps that `PORT` for its board only, so no run or landing gets it.

**The start writes** the main checkout and the actual URL once to the daemon log, with the tag
`daemon`, after a successful bind. Failed candidates write no success lines. The URL of
`daemon start` and `daemon status` is authoritative.

**A start that fails** stops the daemon before its takeover: it releases its lock `daemon`, and
`daemon start` prints a line with the exit code of the daemon and the path of its log, and exits 6.
The daemon log has the cause:

| Case | Cause in the daemon log | Exit of the daemon |
|---|---|---|
| The main `.celetis.yaml` cannot be read or has an error | the diagnostic of the config reader, with the file and the field | 2 |
| The exact `PORT` of a start is in use (a successor searches instead) | a line that says the board cannot listen on that port because it is in use | 6 |
| Every automatic candidate is occupied | a line that says the board cannot listen on the range from the start port through 65535 because all its ports are in use | 6 |
| The server cannot listen for another cause, for example `PORT=99999` | a line that says the board cannot listen on that port, with the message of Bun | 6 |

[The master daemon](../README.md#the-master-daemon) gives each other refusal of
`daemon start` and of the start of the daemon.

**The board runs in the main checkout only.** A `node_modules/.bin` folder of the start folder or
of its parent folders can be on `PATH`. In the main checkout, those are files of the trunk. A lane
worktree holds the files of a branch, which do not have the trust of the trunk. `daemon start`
starts the daemon in the main checkout from each checkout of the repository, and it removes each
`node_modules/.bin` item from the `PATH` of the daemon, so the board starts `git`, `gh`, `hc`, or
`herdr-app` with no such item.

**Open work during updates.** The section `Updates` of Control keeps one update control.
**Check for updates** starts discovery in one press. **Checking…** retains focus and ignores
another press. **Up to date** reports that the installed engine and registered plugins match
the configured target of each part: the head of its branch, the newest release of its source for
a plugin that follows a release, or `dist-tags.latest` of npm for an engine that follows a release. The Claude marketplace clone is also at that target. It does not mean that an open agent session has reloaded new code.
**Restart needed** (below) shows a daemon that runs another engine than the installed one. Press
**Up to date** for a fresh check. Progress and results use the polite status region,
without a success toast or current-result dialog. A check does not refresh issues or approve
installation. Only the separate **Update and restart** decision approves an offer. The dialog of an
offer that moves an engine from npm names the exact release in three labelled lines: the version, the full
revision, and the integrity.

The daemon checks at its start and 10 minutes after each check that does not fail, in a worker child process.
A failed check, also a manual one, sets no timer; the next check is a press of **Check again**. Concurrent
checks share one worker, with a 120-second limit. These checks do not wait for issue or terminal
reads. A direct board decision approves one exact offer for one attempt. The browser sends only
the offer ID; the controller keeps its complete identity. A stale offer, conflict, or failure needs
a new check and decision. The native update locks and validation also apply to this path.

The nonmodal update dialog keeps the board usable. It shows a title,
a description, and its actions, and for an offer that moves an engine from npm also the three
release lines. The control and the polite status region carry each state; no change
of state opens the dialog. Only a press of the control opens it, and an open dialog stays open
across changes of state until Escape, **Later**, **Close**, or **Hide progress**. At **Up to date**
an open dialog shows `Celetis is up to date`, the line `Installed <the first 12 characters of the
revision>.` when the answer names a target, else `No update is available.`, and **Close**.
**Hide progress** hides the dialog without cancelling the update; **Update in progress** opens it
again.
A background check failure shows a quiet **Update check failed** control. Open it for the error
(one line for each part that failed, as `<part>: <first line of its error>`; the daemon log holds the whole error) and **Check again**. A failed update shows its error line and its recovery line, and requires
**Check again** before another attempt. After an approved update of a daemon that runs from a
checkout, the control shows **Update completed**, and the dialog **Celetis is updated**: the update completed, and that
daemon does not restart; **Close** closes the dialog. **Update needs attention** opens that
recovery dialog or the reconnect-timeout instructions. A refused check request or unreadable status also shows
**Update check failed** with explicit **Check again** recovery. An old current snapshot cannot
erase that request error, and the page never retries a check POST automatically.

The page reads update status every 5 seconds while visible and every 15 seconds while hidden,
and every second during update and reconnect, also hidden. These reads do no remote discovery. It retains the target and original
runtime instance before sending an approval. A lost response or a pending start restored after
reload starts status reconciliation and never sends another start. Only an `updating` response
with that target and original instance allows native progress without a reconnect deadline.
Other pending states, a restart, or the first disconnect after a start stop other polling and
allow 60 seconds to reconnect. Queue actions persist independently of a full-board read; accepted order survives reload. The page reloads once only after the target revision
and a different runtime instance answer at the same URL. Existing view, notification, and
shortcut choices remain in local storage. A timeout keeps the old page with the server-supplied
recovery line: it tells the person to run `celetis daemon status` from the main checkout, and
`celetis daemon start` when no daemon runs. **Check again** clears the pending
start and requests a fresh check and decision. The update may have completed; the page makes no
installation retry.

After a successful board-approved update, the daemon that serves the board restarts on the
approved installed engine. It drains the start response, then validates the installed target:
the link of the installed engine names the target, and the revision, source, and clean state of
its folder are those of the target. A failed validation leaves the daemon running, and the dialog
shows the failed update with the line of the validation. Else the daemon prints a line with the
first 12 characters of the target revision, stops as `celetis daemon stop` does, and starts one
successor process of the installed engine, which takes over the runs
([The master daemon](../README.md#the-master-daemon), "The restart"). The sessions stay in their tabs, and the
page reconnects at the same URL. A stop of the daemon (`celetis daemon stop` or a signal) during
the restart cancels the successor, so no daemon runs, and the page then shows the timeout. A daemon that runs from a checkout does not restart: the update
completes, and the dialog shows **Celetis is updated**. A failed start of the successor prints its
line to the daemon log, and the page then shows the timeout with the recovery line. It makes no
retry.

Follow [Updates](../../plugins/celetis/README.md#updates) for a terminal-started update and its affirmative
terminal response. Discovery releases its short read lock before foreground execution.
Only updaters serialize on the update mutex; sessions and daemons may stay open.

**Restart needed.** A daemon that runs from a version folder of the installed engine reads the
installed engine at most once each 5 seconds. When the installed revision differs from the
revision of the daemon, and the last check result is **Up to date** or a failed check, the control
shows **Restart needed** within 10 seconds. A failed read keeps the last state. An update offer takes precedence,
because its update restarts the daemon too. A failed update keeps its state until **Check again**.
The dialog opens only on a press of the control. **Later** or Escape closes the dialog
and keeps **Restart needed** on the control; nothing restarts the daemon before a click. A click on
**Restart** shows **Restarting…** at once and sends one restart request. The daemon validates the
installed engine as for an approved update. It answers with the revision that the new daemon
runs, then it restarts as above. The page waits for that revision of the answer, not for the
installed revision that it read. It reloads once when that revision answers from a new runtime instance
at the same URL. After 60 seconds it shows **Restart needs attention**, a line that says the
daemon did not come back, and the recovery line. A refused restart shows **Restart needs attention**, a
line that says the daemon did not restart, and the line of the refusal; the daemon keeps running, and **Check again** comes
before a new attempt. The page never sends a restart again by itself. A daemon that runs from a
checkout never shows **Restart needed**, and it refuses the restart request: a click never
replaces a checkout daemon with the installed engine. The terminal restart (`celetis daemon
stop`, then `celetis daemon start`) stays available.

The server reads page files on later requests. It runs the server code and the code of the issue
read that it loaded at its start. Native replacement can remove resources that open work still
needs, so a person may reload or restart affected work. Each Assist, Make visual, and New intake
press reads the installed engine again. After `celetis update`, the next such
press starts the command of the new engine with no restart. A Run, Resume, Retry, or queue
action goes to the daemon, which runs the engine of the board too, so a press never meets a
daemon of another revision. A fresh
session loads changed skills; an open session does not reload them automatically. A change of
`board.port` also needs a restart of the daemon. A change of `gates` in the main `.celetis.yaml`
shows at the next read ("The data").

**Three values have no setting:**

- A lane worktree is `<main>/.claude/worktrees/<n>-<slug>`.
- The name of the space of the Herdr app is the folder name of the main checkout.
- The changed lines of a session come from
  `git --no-optional-locks -C <folder> diff --shortstat --merge-base origin/HEAD`.

## The data

The board reads its issue data in the process of the daemon (`engine/lib/board-read/board-read.ts`). Each read
creates a fresh operation of the main checkout with no host selection, so the `CELETIS_AGENT` of the
daemon selects no host. So each read validates the main `.celetis.yaml` again, and it takes `gates`
from it. The read then gets the typed rows of the resolver (`nextBoard` of
`engine/lib/resolver/resolver.ts`). The resolver gives each row its whole state, `starting`, `aside`, and
`stuck` included, and reads for it the issue locks and the no-progress record of the daemon
(`engine/lib/state/locks.ts`, which the daemon also uses), and the set-aside record
(`engine/lib/queue/set-aside.ts`). It builds one typed document (`Document` of
`engine/lib/board-read/types.ts`) with the rows as `issues`, and it adds
`tracker`, `agents`, `flow`, `history`, and `queue`. Each `GET /api/board` also reads the local
agent order, the usage records, and the usage-limit recovery records again (`readAgentState` of
`engine/lib/board-read/board-read.ts`), and its reply adds `picker` (the order, the usage blocks, the hosts of
live sessions, the live usage-limit waits, and a read error), `next` (the decision of a new
default start), and `starts` (the same decision for each step of `flow.steps`, with the preferred
agent of the step). The reply also adds `registry`: the agent registry of `engine/lib/host/names.ts`,
with the long name and the menu label of each agent, in the registry order (`claude`, `codex`,
`opencode`). The order with no record is `claude`, `codex` (`readAgentOrder` of
`engine/lib/agent/order.ts`), so OpenCode starts excluded from default work. The page builds the agent
picker, the queue agent control, and the agent marks of the cards from it, and keeps no list of agents
of its own. Each placement also reads the status object of the daemon once through the adapter,
in the process, and the reply adds `daemon`: `{pid, auto}`, with the PID of the daemon and its auto
mode (`on`, `off`, or `stopping`). The reply also adds `trends` (`createTrends` of
`engine/board/trends.ts`): `live` holds `needs` and `working`, 24 hourly points each (the clock hours
of the board's time zone, the highest sample of an hour, `null` for an hour with no sample), with
`readAt` and `error`; `delivery` holds `windows` (8 windows of 7 days that end now, each with the
number of landings and the median days from issue creation to landing, or `null` with no landing),
with `readAt` and `error`. A sampler writes one line `{at, needs, working}` every 5 minutes to
`trend-samples.jsonl` in `<git common dir>/celetis/`, while the board runs, with no page open. The
counts are the lengths of the Needs you and Running columns of a local placement, and both are
`null` before the first document or after a failed full read. The board prunes samples older than 7
days at its start and every 24 hours. The delivery read (`readDelivery` of
`engine/lib/board-read/board-read.ts`) starts at the board start, when the trunk head of the document
differs from the head of the last started read, and when the last good read is more than 1 hour
old, so the windows end now also in a period with no landing. After a failed read, that hour
counts from its start, so a failing read starts at most once an hour from this cause. The sample
tick and `view()` check the head and the hour. One read runs at a time: a new head during a read
marks one more read for its end. A read ends at 60 seconds with `the trend read did not end in 60
seconds`, and at the board stop. A failed read sets `delivery.error` and keeps the last `windows`;
it does not change `source.error`. `view()` never waits for a read, so `windows` is `null` and
`error` is `null` until the first read ends. These reads do not wait for GitHub.
When the key grammar of the process is local, each tick of the one-second refresh-hint loop, also
the first tick before the first full read, then polls the issue refs (`readRevisions` of
`engine/lib/board-read/board-read.ts`):
`git --no-optional-locks for-each-ref --format=%(refname) %(objectname) refs/bugs/` in the main
checkout, with a limit of 10 seconds. The poll keeps each line `refs/bugs/<64 lowercase hex> <40 or 64
lowercase hex>`, takes the key from the first 7 characters of the ID, and maps the key to the sorted
object names of its refs joined with `,`. The loop is sequential, so at most one poll runs at a time and
at most one starts each second. The first good poll only records its map. Each later good poll
selects for a target read the keys whose value changed, is new, or is gone. A failed poll keeps the
last map and writes `board: the ref poll failed: <first line>` once for a run of failures; a good poll
ends the run. The reply adds `revisions`: for a local project the map of the last good poll, for a
GitHub project each key of `issues` with its `updatedAt`. A write to a local issue so reaches the
page in about 7 seconds: at most 1 second to the poll, the target read, and at most 5 seconds of the
page poll.
`GET /api/issue?key=<key>` reads one issue for the page (`readIssueView` of
`engine/lib/board-read/board-read.ts`), with a limit of 60 seconds; a closed request stops the read. A request whose `Sec-Fetch-Site`
is there and is not `same-origin` gets 403 `the request is not from this page` before any read. A `key` that the grammar of the
tracker does not accept (`parseIssueQuery` of `engine/board/requests.ts`) gets 400 `the key is not
an issue of this tracker`. The read makes the tracker of the main `.celetis.yaml` and reads the issue,
its history, and its files through the tracker port. An issue that the tracker does not find, an
issue that the GitHub tracker refuses for its author, and a GitHub pull request get 404 `no such
issue`. With the GitHub tracker, `items` holds only the comments of trusted authors
(`plugins/celetis/docs/issue-tracker.md`, "Trusted authors"). The answer is an `IssueView`
(`engine/lib/board-read/types.ts`): `number`, `title`, `url`, `state`, `labels`, `body` (`''` for
no body), `updatedAt`, `closedAt`, `items`, and `images`. `items` holds the comments and the label
changes in the order of the history. A comment has the id `comment:<id>` and an `author`: the name,
else the email, of the local identity, or the GitHub login. A label change has the id
`label:<at>:<change>:<name>:<i>`, with `i` the count of the earlier label changes with the same first
three parts. `images` maps a blob hash to a `data:image/<png|jpeg|gif|webp>;base64,` URL. The files
of a local issue are the blobs that its create, comment, and comment-edit operations name, each a
full hash of 40 or 64 lowercase hex digits. The read runs one
`git --no-optional-locks cat-file --batch-check=%(objectname) %(objecttype) %(objectsize)` for all of
them in the main checkout. Then it runs `git --no-optional-locks cat-file blob <hash>` only for an
object of the type `blob` of at most 10 MiB, and only while the sizes of the blobs that it reads add
up to at most 32 MiB. So a tag, a tree, or a commit with that hash is never read. A blob becomes an
image only when it starts with the signature of PNG, JPEG, GIF, or WebP, and while the images of one
answer hold at most 32 MiB. A missing object, an object that is not a blob, a larger blob, a blob past
the budget, and a blob of another type get no entry. A blob that is not an image counts against the
budget too. A GitHub issue has no files, so its `images` is `{}`.
The tables below give the value of each field and the rule that gives each row its state.

A full read lists the open issues and the open PRs with REST. It reads the timelines of the open
issues with comments in GraphQL batches of up to 50 issues, one call after another, and reads each
further page of a long timeline in series. It reads the reviews of the open lane PRs, and the
latest check runs of each check suite and the statuses of the head commit that the PR list names,
in GraphQL batches of up to 20 PRs. A selected-issue read fetches each selected issue once and
lists open PRs once.
It reads timelines and PR details only for those issues. It also reads once each distinct parent
of the open selected issues that is in the same repository, with `issues/<parent>` and no
timeline; a 404 of that read gives no epic. Both paths use the same row rules.
The selected read replaces or removes only selected rows, sorts in the key order of the tracker, and retains
other rows. Closed issues, PR objects, and missing issues have no active row. Only an explicit
404 from the initial issue request means missing; another request failure fails the batch.

Each module of the data path is a static import. So a read loads no file of the plugin, takes no
plugin read lock, and checks no update policy. The board start checks no update policy either.
Independent update checks validate the native update policy. Each Run and Resume goes to the
daemon, whose run makes its own check. Assist checks the policy before it starts the native host.

One read runs at a time. Full requests join an active full read or queue one full read after an
active selected read. That full read takes priority over the next selected batch. Each read
consumes the targets pending at its start; later hints remain pending, including the same issue.
A failed full read restores its consumed targets; a failed selected read waits for another cause.
Before the first good document, targets cause only full reads. A read has a limit of 60 seconds.
The stop of the board also stops a read that runs. In each case, the `gh` process of that read ends. When a read fails, the cards and history of the last good read stay, and the tracker read of the section `Board status` of Control shows
`cannot read:` with one line:

| Cause | Line |
|---|---|
| The main `.celetis.yaml` has an error | The first line of the diagnostic of the config reader |
| The resolver cannot read GitHub | The first line of the stderr of the resolver, else a line that says the issues cannot be read from GitHub |
| The read does not end in 60 seconds | A line that says the read did not end in 60 seconds |
| Another failure | The first line of its message, else a line that says the read failed |

A selected-read error takes display priority over a full-read error. A good selected read clears
only its own error; a good full read clears both. Selected reads do not change the last-full-read
time or the full-read evidence for the 30-second Assist detection period.

`Document.queue` and `Board.queue` use QueueView. A null record means no saved queue yet.
Queue access, including the first document, selected reads, local placement, and action preflight,
prepares valid schema-1, schema-2, and schema-3 storage through the same revision's finite daemon path.
Preparation holds queue and current-issue execution ownership before the write lock. It keeps
unfinished order and the recorded host, archives exact source bytes, and starts no work.
A live owner causes refusal; the next ordinary request can retry after it exits. Invalid or
unsupported storage remains an error, with no empty-success result or extra refresh loop.
The view carries the schema-4 record, live owner, fresh next decision, error, and Add/Edit/Continue/Retry
permissions. A full read sends the reconcile request `POST /queue/reconcile` to the master
daemon through the adapter. The daemon reconciles terminal members and starts a queue run that
is due, and the queue view of its answer is the queue of the document. The request has a limit of
30 seconds inside the 60 seconds of the read. With a refusal, for example during the takeover of
the start of the daemon, or with no answer in that limit, the read uses the read view
(`readQueueView`) and writes nothing; the next read sends the request again. A selected read sends that request only when a selected issue is in the
current queue. It retains the previous queue view otherwise. Remote row and History reads finish
before this request. Existing live-owner checks and wake authorization still apply in the daemon.
Each placement reads local storage and ownership, requests the existing refresh after changes,
and disables recovery until the current decision is fresh. A failed full read disables queue
actions until a full read succeeds. A selected-read error alone does not disable them; all
queue-specific restrictions still apply. Failed reads preserve the last good list.

The board puts these values in the fields of its document (`Document` of
`engine/lib/board-read/types.ts`):

| Field | Value |
|---|---|
| `tracker` | The name of the tracker of the project, `GitHub` for a GitHub project and `the local tracker` for a local project. |
| `grammar` | The tracker kind of `.celetis.yaml`, `github` or `local`. The page parses the issue keys with its grammar. |
| `flow.lanes` | The four lanes with their own steps: `feature` (specify, plan, implement), `bug` (bug, plan, implement), `chore` (chore), and `hotfix` (hotfix). No lane lists `triage`. |
| `flow.stages` | Triage (`triage`), Define (specify, bug, chore, hotfix), Plan (`plan`), and Implement (`implement`). |
| `flow.gates.<lane>.<step>` | The gate of each own step of each of the four lanes, by the rule of "Gates". It has no `triage` key. |
| `flow.gates.triage.triage` | The gate of the `triage` step, for an issue with no lane and for an issue with a lane that is at `triage`. |
| `flow.steps.<step>.agent` | The preferred agent of the step (`agents.<step>` of `.celetis.yaml`), or `null`. |
| `flow.steps.<step>.hint` | A hint that says the step lands the change when the build is done, for `implement`, `chore`, and `hotfix`. No other step has a hint. |
| `noRun` | Read at each response, not in the refresh (`mainNoRun` of `engine/lib/resolver/resolver.ts`, `git status --porcelain` of the main checkout): a text that names the dirty path and tells to commit or stash first, while the main checkout is dirty, else `null`. |
| `daemon` | Read at each response, not in the refresh: `{pid, auto}` of the status object of the daemon that serves the board, with `auto` `on`, `off`, or `stopping`. |
| `agents` | One entry for each agent of the registry (`engine/lib/host/names.ts`). Each has `available: true` and `cause: null` when its executable is on the `PATH` of the board, else `available: false` and a `cause` that says the agent is not on `PATH`. This checks only executable presence: sign-in, trust, and plugin discovery need their own checks. |
| `history` | The remote trunk name, history URL, captured full head SHA, and up to 20 distinct landed issues. Each entry holds the issue number/title/URL and commit SHA/URL/committer time. |
| `queue` | A `QueueView` with the schema-4 record, live owner, resolver result, error, and Add/Edit/Continue/Retry permissions. A null record means no saved queue yet. |
| `issues` | One row for each open issue. An issue whose line of the resolver is the epic line or the `wontfix` line has no row. |

A row gets its `state` by the first rule that matches:

| # | The issue | `state` | Fields of that state |
|---|---|---|---|
| 2 | has a lock that a live script holds | `starting` | |
| 3 | has the stop `held` or `released` of the resolver, and no dirty lane worktree | `held` | `reason`: `held` or `released`. `act`: `Land or discard it on the board.` or `Press Land on the board again.` `held`: `{state, head, patch, subject, tip}` of the latest records of the engine login. `tip` is the commit of the one lane branch, from `git for-each-ref` with `--no-optional-locks`, else `null`. The read computes no patch ID |
| 4 | is in the set-aside record | `aside` | `path`: the lane worktree, when it is dirty. `act`: `celetis --agent <host> run resume <n>` |
| 5 | has a dirty lane worktree | `dirty` | `path`: the lane worktree |
| 6 | has a newest attempt (`readFailedAttempt` of `engine/lib/attempt/attempt.ts`) that failed in the step of its `run` line, or a row in the record for its `run` line: no progress, or a refused skip | `stuck` | `act`: `celetis --agent <host> run resume <n>`. `failure`: `{cause, detail, host, work, error}` of that failed attempt, else `null` |
| 7 | has `deferred`, `needs-info`, or `ready-for-human`, two or more lane labels, an open human step, or a hotfix to land by hand | `blocked` | `reason`, from the first match in the order of the resolver (`docs/issue-tracker.md`, "Resolving an issue's state"): `deferred by you` for `deferred`; `needs info` for `needs-info`; for `ready-for-human`, `landing refused` while a landing refusal is current, else the text of its hold (`blockers not read`, `waits for #<n>`, `blockers closed: #<n>`, the first sentence of the newest hold comment of the engine login, or `no reason recorded`); `several lane labels` for two or more lane labels; `human step open` for a `## Before landing` comment with no completion evidence; `land by hand` for a hotfix whose stop is cleared. `act`: the act that the `stop` line of the issue names, except for a hold of `ready-for-human` with no landing refusal and for `deferred`, where `act` is the act of `rowHoldOf` of `engine/lib/resolver/hold.ts` |
| 8 | has a `run` line | `ready` | |

`picker` holds the version of the local order beside `order`. Its `usage` is the confirmed usage
block of each host with its reason and reset time, and it is `null` once the reset time has
passed. Its `waits` holds `{number, waitId, nextResetAt}` for each issue whose live run waits
because every included agent is limited. `next` is `start` with its host, or `wait` with the blocks
and the earliest future reset, from the local order and with no step preference. `starts.<step>` has
the same shape. It is the choice of the daemon for a fresh default start of that step: the preferred
agent of the step goes first when the local order includes it, only the agents that can run the step
stay, and the first of them with no active usage limit starts (`selectAgent` of
`engine/lib/agent/usage.ts` with `effectiveOrder` and `capableOrder`). The `starts` of the reply is
`null` while the agent state cannot be read. A press (`readAgentState` of `presses.ts`) needs only `next`
and passes no steps.

Each row also has `number`, `title`, `url`, `updatedAt` and these fields:

- `type`: the lane of the one lane label of the issue: `feature` (the label `enhancement`), `bug`,
  `chore`, or `hotfix`. It is `null` for an issue with no lane label, with two or more lane labels,
  or with `epic`, also in the row of an issue that stops.
- `step`: the step of the Run decision of the issue, the step of its `run` line ("Gates"), else
  `null`.
- `effort`: the start pair of that step, from the read of the resolver (`docs/issue-tracker.md`,
  "What lives on the issue", "Effort"), with the `sessions` pin of the main `.celetis.yaml`:
  `model`, `level`, and `source` with the `model` and the `level` of the source of each value,
  `decided`, `pinned`, or `default`. When a value is `decided`, `decision` is `{ by, reason }`, with
  `by` the step before in the lane; else `decision` is `null`. The default is `opus` and `medium`.
  It is `null` for a row whose line is not `run`.
- `started`: `true` when the step comes after the define step of its lane (`plan` or `implement`),
  because an earlier step of the lane ran.
- `urgent`: `true` for the type `hotfix`.
- `epic`: `{ number, title }` of the parent issue when the `parent_issue_url` of the issue is the API
  URL of an open issue of the same repository with the label `epic`, else `null`.
- `pr`: the open pull request whose branch name holds `/<n>-`, with its number, URL, draft state, CI
  result (`pass`, `fail`, `pending`, or `null`), and review state (`approved`, `changes`,
  `required`, or `null`); else `null`. The CI result comes from the buckets of `gh pr checks`: `null`
  when the commit has no check run and no status, else `fail` for a `fail` or `cancel` bucket, else
  `pending` for a `pending` bucket, else `pass`. So a `stale` check and a check with an unknown value
  are `pending`. For the review state, the last review of each reviewer that
  approves, requests changes, or is dismissed counts. The review state is `changes` when one of
  those reviews requests changes, else `approved` when one approves, else `required` when a
  requested reviewer or team has not answered, else `null`.
- `held`: the object `{state, head, patch, subject, tip}` of a row in the state `held`, else `null`.
- `holdable`: `true` for a `feature` or `bug` row with the landing `merge` and no active hold, else `false`.

## Landed history

History is the tab History of the work views in Board. A press on the tab, the `d` shortcut,
and the Search command open it. A second `d` shows the tab Agents again, and a press on another tab
shows that tab. The tab has no close button and no `landed` chip, and the landed count shows
nowhere else. The page keeps the last tab in the browser storage, so a load opens the tab History
again when it was the last tab; refresh keeps its scroll and the focused control of the same row. Card details open as a modal sheet over the
right side of the tabs and do not close the tab; Escape closes them and shows the tab Agents with the focus on the card. The number
and the title of a row are one button (`data-history-key="<n>"`): a press opens the details of that
issue on the tab Conversation, and the tab History stays. Escape or Close then puts the focus back on
that button. Search
finds landed issue numbers and titles. On a phone the tab History is in Board, which fills the
space between the top bar and the bottom bar, and the More menu has no History row.

A full read, or a selected read that finds at least one closed issue, calls `readHistory` of
`engine/lib/board-read/board-read.ts` once. Other selected reads retain History. `readHistory` reads the remote
repository metadata and captures the default branch head in GraphQL. It walks
100-commit pages pinned to that SHA, with no PR fields, until it finds 20 distinct issues or
exhausts history. It maps all commits of each page to issues with one call of `issuesOf`, the
commit-to-issue function that it shares with the delivery walk. `issuesOf` takes the issue of a
commit from the trend cache (`<git common dir>/celetis/trend-cache.jsonl`, `engine/lib/board-read/trends.ts`)
when the cache has its SHA. It reads the associated PRs of the other commits in chunks of at most
50, one GraphQL query of `object(oid:)` aliases per chunk, so one `gh` argument stays far below
the Windows command-line limit of 32,767 characters, and reads a further PR page of one commit by
its cursor. A commit with no PR whose issue suffix the cache does not hold as an issue gets its
cache line only when its number answers as an issue in the same read. When the number answers as
a PR, the cache gets neither the commit nor the number, so the next read asks both again: GitHub
can list no PR for a new merge commit for a short time. A commit whose number the read does not
ask stays out of the cache too. Apart from the issue batch, a cold page of 100 commits costs three
queries, and a cached page costs one. It reads the candidate issues of a page in one GraphQL batch
with `createdAt`, at most as many as the entries that are still missing. It keeps
traversal order and each issue's newest occurrence, with no closure-time cutoff. After each chunk,
and after the issue batch of a page, it appends the new commit and issue lines to the cache, so
an aborted walk keeps the chunks that it read; a failed request appends nothing of its chunk. A cache line that does not
parse counts as absent. A line holds its issue as the issue key in a JSON string, so a line from
before the issue key, with a JSON number, does not parse, and the walk reads its commit again. A direct
Celetis Conventional Commit has an issue suffix. For a PR landing, the commit must match a merged
lane PR's merge SHA, base branch, and repository identities. The lane issue number must agree
with its `Closes #<n>` body reference. A nonempty PR association never falls back to the subject's
suffix. Ambiguous or unsupported associations are omitted; request and malformed-data failures
fail the entire read. Issue responses that represent PRs cannot become history entries.

`readDelivery` of `engine/lib/board-read/board-read.ts` reads the delivery numbers. It captures the default
branch head and walks its 100-commit pages with `since` 56 days before now. It keeps each commit
whose `committedDate` is in those 56 days, because the boundary of `since` is not documented. It
maps the commits with `issuesOf`, in chunks of 50 for the commits that the cache does not hold,
and counts each issue once, at its newest commit of the walk. After each chunk it reads `createdAt`
of the issues of that chunk that the cache does not hold, in one batch; an answer that is not an
issue with the same number caches no time and drops that landing. A number of the walk that does
not exist fails the delivery read, which keeps the last good trends and does not fail the board
document. It appends the new cache lines after each chunk and its batch, so a failed or aborted
read keeps the chunks that it read; a failed request throws and appends nothing of its chunk. The
result is 8 windows of 7 days that end
now, oldest first. Each window holds the count of its landings and the median of their intent to
landing time (landing commit time minus issue creation time) in days, or null with no landing.

A project with the local tracker calls neither `readHistory` nor the GitHub walk of `readDelivery`. Its
trunk comes from `refs/remotes/origin/HEAD` of the main checkout, else from the branch of the main
checkout, else `trunk`. Its tip is `refs/remotes/origin/<trunk>` when that ref resolves to a commit,
else `HEAD`. History walks `git log` of the tip, with `--no-optional-locks`, and `-E --grep` keeps only the
commits whose message has a line that ends with an issue key in parentheses. It reads them in pages that
start at 500 commits and double in size, until it holds 20 entries or a page is short. A commit whose subject has an issue key (`subjectKey`) that
the tracker holds, open or closed, makes an entry for the first commit of that key in log order; any
other commit is skipped. The title comes from the tracker. `History` is `{trunk, url: '', head: <full
sha of the tip>, entries}`, and each entry has `url: null` and `commitUrl: null`. The delivery read
takes the same filtered log since 56 days before now, and takes the newest commit of each key as its landing. The read makes no network call.
A card of an issue whose URL is not `http:` or
`https:` has `url: null`, so the page shows its key with no link.

`History` contains `trunk`, its history `url`, the captured full `head`, and `entries`. Each
`LandedIssue` contains `number`, issue `title` and `url`, full commit `sha`, `commitUrl`, and
`committedAt`; a local project has `null` for `url` and `commitUrl`. The snapshot's history is null until the first successful document. It shares the
existing refresh, abort signal, timeout, and last-good-document failure behavior with active work.
No extra poller or workflow state exists for History (the trend sampler and the delivery read of
`trends` have their own schedule). Display links allow only absolute HTTP(S) URLs without
credentials or control characters. Titles and branch names remain text.

Rows expose the button that opens the issue, a commit link (text when `commitUrl` is null), a short SHA with its full accessible identity, and commit
time with its full accessible timestamp. The time is neither issue-close nor push time. Before
the first result, History shows loading; an initial failure shows an error. Successful empty
history shows `No landed issues found on <trunk>.` for each tracker. A local project has no history
`url`, so History draws `View <trunk>` only when `history.url` is not empty. A failed refresh retains the rows and shows
the read error; recovery clears it. History has no Run or Resume action.
Each row has one icon control on its right side, 28 px wide (44 px below 720 px). Its accessible
name and its `title` are one text. The issue number is Ink Faint in Geist Mono. A row with no page
has Make visual (`Make the visual of #<n>`); a press sends only the issue number, and the control
reads `Starting the visual of #<n>` (with `aria-busy`) while the press runs. While its `#<n> visual`
tab is open, the row shows a turning icon in Current Blue (`The visual of #<n> is in the making`).
A row with a page has the link `Open the visual of #<n>` to `/visual/<sha>`, in a new browser tab. A
refused press gives the toast `Make visual failed` with the line of the server, and the row then
shows its server state. The focus stays on the control of its row through these states. The note
above the rows is `Latest 20 issues.`

The list covers recent landings through both `merge` and `pr`. A closure alone proves no landing;
an open issue can appear in both active work and history. Absence from 20 entries proves nothing
about older landings. A later revert does not remove the earlier event. `View <trunk>` opens
older history for inspection.

## The cards

The placement has four columns, Needs you, Waiting, Running, and Idle. The page shows three columns, Needs you,
Running, and Idle (`COLUMNS` of `engine/board/view.ts`), and `waiting` shows as a row of Needs you. The page also has a
strip of human sessions above the columns, and a landed-history panel.

**The sessions.** A session is a live terminal of herdr-core with all of these facts:

- Its folder is the main checkout folder itself, or a lane worktree or a folder in it. That folder
  is the folder of its foreground process, else the start folder of the terminal. A terminal of
  another folder has no card, and this includes a subfolder of the main checkout.
- Its host reports a status (OSC 7501), and the `app` of that status is the app name of the host
  adapter of a registry agent (`claude-code` for `claude`, `codex` for `codex`, `opencode` for
  `opencode`).
  A terminal with no status has no card.
- Its foreground process is one of these, with the file name of its first item and no `.exe`:
  - that host;
  - Bun with the engine's launch arguments and its exact `engine/intake.ts`, `engine/assist.ts`,
    or `engine/visual.ts` entry;
  - Bun with the engine's launch arguments, an entry `engine/celetis` of any engine version, an
    optional `--agent <agent>`, and `intake`, `assist`, or `visual` (the Windows board tabs);
  - while the terminal has a link label, a process with an item of the file name `daemon.ts`, or
    with an item `engine/celetis` of any engine version followed by `daemon` (the Windows
    session tabs).

  In a session tab of a run, that process is the start barrier, the leader of the foreground
  process group ([The session tab](../README.md#the-session-tab)). On Windows, the board reads the
  program argv after the form of the tab wrapper (the isolation flags, `-e`, a script, `keep` or
  `close`, and a count), so a tab of an older wrapper text keeps its card, and the foreground stays
  that argv until the tab closes. A shell whose host exited has no card, also when Codex left a `done` status in it.
  On Windows, a tab that holds after its program exits reports the status `idle` of the app
  `celetis-hold`, which is no host, so it has no card.

The link label of the terminal, `celetis.link`, links a session to an issue: `#<n> <step>` gives
the issue `<n>` and the step, `#<n>` alone gives the issue only, and another label gives no issue.
The step word counts only when `flow.steps` of the document names that step. The daemon gives
each session tab, also a resume tab, the link label `#<n> <step>`, and the tab of an assist run
(`run assist <n>`) the link label `#<n> assist`: its card is the live card of the issue, with Go.
A press that opens a tab
(New intake, Assist, Make visual, and Open shell) sets the link label to the tab name. Assist uses
`#<n> assist`, and Make visual uses `#<n> visual`: each links the issue but gives no workflow step.
A tab that you rename by hand links no session. A session with no link label, for example a resume that
you start by hand, takes the name of its tab as its title: the part of the `where` label of
herdr-core after the first ` / `. With no tab name, its title is empty. The time of a session state
is the time when the server first saw that state; `idle`, `done`, and `error` count as one state.

A session makes one card, from the status that its host reports. The main button of a session
card is Go. A session with no issue is a human session: a tab that you started yourself. It has no
card in a column: the strip Human sessions shows it with the same state ("The layout"). The table
gives the column of a session of an issue. The first row that matches gives the column.

| Status | Column | State on the card |
|---|---|---|
| Any status: the run row of the session has the state `stopping` | Running | `stopping` |
| `working` | Running | `works` |
| `blocked`: the host waits for an approval or an answer | Needs you | `waits for your answer` |
| `idle`, `done`, or `error`: a live daemon checks or closes this turn | Running | `checks step` |
| `idle`, `done`, or `error`: the agent is ready for the next prompt | Needs you | `turn ended` |

Each board request, including a local request, reads the private step-end record of the daemon from
the common Git directory. Its PID, process start, terminal, and host must identify a live daemon.
A retained verdict applies only to the recorded terminal and the hc `turn` of that terminal.
A later turn starts with no retained verdict, even when the board misses its working state.
Missing, invalid, unreadable, or stale evidence keeps the ordinary wait. A dialog always wins.
A resume session has no completion watcher. The daemon keeps an exiting verdict
until the foreground exits, then removes it. This local read adds no GitHub request.
A board-approved update restarts the daemon on the new engine by itself. After a
terminal-started update, restart the daemon to load updated server code.

**The coordinator session.** The terminal that the coordinator record of the daemon names
([The coordinator session](../README.md#the-coordinator-session)) has no card and is no item of
the strip Human sessions. Another tab with the link label `Coordinator` stays a human session. The
host of the coordinator session still counts as in use in the agent order. Each `GET /api/board`,
also a local one, gives `coordinator`, the view of the session, from the `hc` terminal list of the
same request. The first row that matches gives the state:

| State | Rule | `actions` |
|---|---|---|
| `none` | The daemon holds no coordinator record, or a good list does not hold the terminal of the record and `hc get` of it says that it finished or is gone | `open` |
| `starting` | The terminal reports no status | `go` |
| `dialog` | The status is `blocked`; `kind` is the kind that the host reported, else `null` | `key`, `go` |
| `works` | The status is `working` | `say`, `interrupt`, `go` |
| `turn-ended` | The status is `idle`, `done`, or `error` | `say`, `end`, `go` |

The view is `{state, kind, host, since, turn, actions, keys, sessionId, readAt, error}`. `keys` is
`up`, `down`, `enter`, `esc`, `1`, `2`, and `3` in `dialog`, else empty. `since` is the time when
the server first saw the state with its kind, and `turn` is the hc turn of the terminal.
`sessionId` is the terminal of the coordinator record while a session is live, else `null`: the
page sends it to `POST /api/go`, as for a session card. `readAt` is the time of the last good read
of the state, `null` before the first one. A failed `hc ls`, or a record terminal that the list does
not hold while `hc get` of it does not say that it is gone, keeps the last view, with its times, its
`sessionId`, and its acts, and sets `error` to the cause. A view with an `error` and the `readAt`
`null` is no state: a board server that had no good read yet, for example after a restart of the
daemon, has no last view. The page then keeps the state that it shows, marked not current ("The
layout, the keys, and the errors"). The master daemon reads the coordinator record before it opens
the board ([The start](../README.md#the-master-daemon)), so no read sees a live session with no
record during the takeover. The daemon checks the same table before each act, so the view only
mirrors that check (`permittedActions` of `engine/lib/coordinator/types.ts`).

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

A row whose live run waits because every included agent is limited makes a card in Needs you,
in the group `Paused by usage limits`, with the state `waits for a usage limit`. Its main button,
Agent order, opens the agent order, which has its Retry. A recovery record whose run no longer runs adds a warning
to the card of its row, and Run starts the step again.

- A `held` card has the `held` object of its row and the field `landing` (`runs` or `waits` while the daemon runs or queues the landing of the issue, else `null`). Its line shows `head <short> · patch <short>` in mono, with Land and Discard at its right, and the line wraps at a narrow width. The short head is a button with the name `Copy the full head SHA <short>`, and it copies the full SHA. The two buttons have no toolbar role. Land is `aria-disabled` while its press runs or `landing` is set, and then its label and its announcement are `Landing…`. Discard is `aria-disabled` then, and an open discard confirmation closes when the landing starts. While a Discard press runs, both buttons are `aria-disabled`, and the label and the announcement of Discard are `Discarding…`. A press of either button then sends nothing. For a `held` row whose `tip` differs from its `head`, Land is `aria-disabled` too, and Land names a warning in `aria-describedby`. The warning says that the lane branch moved, and it shows the command `git diff <head>..<tip>` and the command `celetis --agent <host> land <n> '<subject>'`, which records the current tip, each on its own row. A `null` `tip` says that the board cannot read the tip, and Land names that warning too. A `released` row keeps Land enabled, because the daemon checks the content.
- A Land press sends `POST /api/held/land` with the head and the patch that the card shows. The daemon refuses a mismatch, and a refusal shows in the toast `Land failed`. On a `released` card, the line of the refused press also stays below the buttons until the next Land press. So a released change with new lane content shows its cause and the command `celetis --agent <host> land <n> '<subject>'`. A Discard press opens the modal alert dialog `Discard #<n>?` with the text `The issue closes as wontfix and the worktree goes. The commits stay on the origin branch.` The focus starts on Cancel. Escape and Cancel close it and send nothing. `Discard change` sends `POST /api/held/discard` and shows the toast `Discarded #<n>`. The line of a refused press shows in the toast `Discard failed`.
- A card has `hold` when its issue is a `feature` or `bug`, the landing is `merge`, and no hold is active (`holdable` of the row). A session card of such an issue has it too, so a running issue and a card with a dirty main checkout can be held. The menu of a card with `hold` has the entry **Hold landing**. It sends `POST /api/hold`, which runs `issue <n> hold`, and shows the toast `Holding the landing of #<n>`.
- A `failed` card has `failure`: `{cause, label, detail, fix, retry, actions}`. `label` is the name of the
  cause (`causeLabels`), `fix` is `fixOf` of the cause and the error, and `actions` is `actionsOf` of the
  cause and the host (`engine/lib/failure/failure.ts`): `resume` gives Resume, `fresh` gives Start
  fresh, and a `codex` attempt has no Start fresh. A session card whose run row has `failure` is `failed` too,
  also while its session works, with the cause and the `retry` of the live run; while
  `retry` is set, `actions` is empty. The card keeps its Stop button. An issue card has no actions while a press of its issue is
  open or `noRun` is set. The card shows the line `Failed · #<n> · <step> · <agent>` with the alert
  icon and Details, the title, and the line `<cause> · <detail>`, with the detail cut to one line and
  no tooltip. Under it, a `role="status"` region that the card always renders holds only
  `Automatic retry <i> of 2 at <HH:MM>` while `retry` is set, so the card announces a change of the
  retry. The action buttons follow that line, and they move under it on a narrow card. The Go button
  of a live failed card is secondary while `actions` is not empty. The details show the cause, the
  full detail, the fix, the retry, and the actions. The full detail sits in a box of at most `12rem`
  and `80ch` that scrolls; it has no `tabindex`, so a Tab reaches it only where the browser makes a
  scroller focusable (Chromium does). The help of Start fresh says that it closes the failed session,
  and on a phone each help sits under its button. A new failed card and a change of its cause go
  only to the polite announcement region of the page, as `#<n> failed: <cause>`. The line of a new
  card with a waiting retry also holds the retry text, as
  `#<n> failed: <cause>. Automatic retry <i> of 2 at <HH:MM>`, because many screen readers do not read
  a status region that holds its text at the first render. A later change of the retry goes only to
  the status region of the card.
- Each card has `aside`. It is true on a `no progress`, `failed`, or `dirty tree` card while its issue press
  is open, and it gives the Set aside button. A session card has `stop` (`{reason}`) only while the
  run row of its issue has that card's terminal, the row state is `running`, `waiting`, `checking`,
  or `stopping`, and no landing row of the issue exists. It gives the Stop button. `reason` is the
  Codex line of the daemon for a `codex` run, `The daemon ends the session. The card moves to Idle
  when the session has ended.` while the row state is `stopping`, else `null`; a non-null `reason`
  disables Stop. A session card whose row state is `stopping` has the state `stopping`, in Running.
  A session card whose row `line` ends with the line of a Stop that did not close the tab shows
  that line as its warning.
- A `starting` card shows a warning when a run row of its issue has the `outcome` `stopped`, and
  the reason ends with the act of a Stop that the daemon cannot prove. The warning is that reason,
  from the last such row. The issue lock stays after that Stop, so the card stays in Running.
- A `ready` card shows `auto` when `flow.gates` gives `auto` for its lane and its step and auto mode is on, and `auto off` when auto mode is off or stopping. The label follows the mode at the next read, also when no card changed.
- A `ready` card shows the start pair of its step, the `effort` of its row, in one label after
  `next <step>` and before `auto`. The label has two segments, the model and then the level. The
  model segment has the stronger fill. A segment of a pinned value starts with a pin icon, a
  segment of a decided value has a plain fill, and a segment of a default value has a dashed outline
  and no fill. The label is an image with no focus stop. Its title and accessible name are
  `model <model>, <source>; effort <level>, <source>`, where `<source>` is `decided by <by>`,
  `pinned by the config`, or `default`, and `<by>` is the step before the started step in the lane
  of the issue, or `triage` for the first step of the lane ("The data").
- On a `ready` card, the accessible name of Run is `Run <step> on <model> at <level>, #<n>`. The
  title of Run is `Start the <step> step on <model> (<source>) at <level> (<source>)`, then `. ` and
  the `hint` of that step when it has one, then ` (Enter)`.
- Open agent sends no agent choice. It is the main action in Agents, Pipeline, details, the card menu,
  and search. Open issue remains secondary, and `o` opens the issue. When the first eligible agent
  of the local order is not available, or every included agent is limited, Open agent is disabled
  with its cause.
- In Pipeline, the main button of a card shows its label, and a card in Needs you has a 3px Beacon
  Orange inside left edge.
- With a `noRun` text, the page shows that text above the columns and permits no Run, Resume, or Assist.
  A card that would have Run or Open agent shows it disabled with that text.
- The lane track of a card is the list of `flow.lanes` for its `type`. A card whose step is not in
  that list has no track, so a card at `triage` has no track.

**The order.** Needs you has the urgent cards first, then the dialogs, then the longest wait first.
Waiting has the lowest issue number first, and `waitGroups` groups its cards by `rowHold.group`, the group of the lowest open blocker first and `deferred` last. A `dirty`, `stuck`, `aside`, or `starting` card keeps its place, also when its row is deferred. Running has the newest first. Idle has the newest created issue first with the local tracker, and the highest number first with GitHub. In Idle, and in each Pipeline stage for its Idle cards, the cards of one epic (`epic` of the card) take one group row at the place of their first card; Needs you, Running, and Not in a step never group. History follows remote trunk traversal order (the log order of the tip with the local tracker).
Human sessions has the order of their titles, with numbers in numeric order, and two sessions
with one title in the order of their terminal ids.

**During a press** of Run, Resume, or Assist, the page moves the card to Running at once. The card shows
`Starting` with a turning status icon while the board sends the request to the master daemon or
opens the tab. It keeps its
step, so Pipeline shows it at that step. Assist keeps a null step and remains in Not in a step.
While the request runs, no control of the page sends a second press for that issue. Run, Resume,
and Assist share one reservation in the server, from before the asynchronous eligibility read. The
reservation of Assist ends when its tab starts or the operation fails. The reservation of Run and
Resume ends at a session of the issue, at a `failed` feedback, or at a refusal. A competing press
from any browser client gets 409.

After the daemon accepts a Run or Resume, the board keeps the run ID of the answer and follows that
run at each placement. After the hc session list and the one daemon read of the placement, the
first case that applies gives the card:

| Case | Card | Reservation |
|---|---|---|
| The hc list has a session of the issue | The session card | Ends |
| The status of the daemon has no row with the run ID | `failed`: a line that names the daemon PID and the first 8 characters of the run ID, and says that the daemon has no such run | Ends |
| The row has a session (`session` is not null) | The feedback clears | Ends |
| The row has an `outcome` | `failed`: its reason, else the last `line` of the run, else a line that names the first 8 characters of the run ID and the exit code of a run that ended before a session. Each outcome counts, also `closed` or `gate` with code 0. | Ends |
| Else | `Starting`, with no warning | Stays |

Each `failed` feedback also selects a read of the issue, so a card whose last read showed the lock
of the run leaves `Starting` at that read. A daemon read that started before the answer does not
count for that press, nor a read that started before the last read that counted. The daemon keeps the
row of each run while it runs, and a new daemon process has no row of an old one, except a run that
it takes over with the same run ID.

A refusal of the daemon is 409 with its line: the page shows `Run failed` or `Resume failed`
above the line, the card ends `Starting`, and no reservation stays. A press has no unknown
outcome: the daemon answers each request of the board in its process, and it gives an error of its
own as a refusal with its line.
A session or a changed issue decision clears visible feedback, but the reservation stays until its
end. A newer explicit press cannot receive an older press's feedback. No automatic launch retry occurs.

Assist keeps its 30-second detection period. When it ends, the next nonlocal request reads the
issues again. Without a session, Assist shows a line that tells you to check the terminal before starting again. A blocked row matches Assist
feedback only with a null step. A session wins at each time: its card shows its state and Go.
The page uses no read that started before the request ended, and an older read never replaces a newer one.
A press that fails ends the `Starting` card at once, and the next read gives the card its buttons.

## The commands of the board

| Press or read | What the server does |
|---|---|
| The data of the issues | The read of "The data", in the process of the daemon, with a limit of 60 seconds. |
| Run | One request `POST /run` of the master daemon ("The requests of Run and Resume"). The daemon opens the session tab `#<n> <step>` in the background. A `Run at <level>` entry sends the level. For the current issue of a queue paused at a `manual` gate, use the queue Continue action below. |
| Resume | One request `POST /resume` of the master daemon. The daemon checks the saved session and opens the session tab `#<n> <step>` in the background. |
| A queue action | One request `POST /queue/action` of the master daemon ("The presses"), for every action. The answer is the persisted QueueView. For a new wake, the daemon starts the queue run in the same request; for each step it opens the session tab `#<n> <step>` with that link label in the background, so the session cards and Go stay. |
| Retry | One request `POST /retry` of the master daemon, with the issue number and the wait ID. It starts no run. |
| Set aside | One request `POST /aside` of the master daemon, with the issue number. It opens no tab. |
| Stop | One request `POST /halt` of the master daemon, with the issue number and the terminal of the session. The daemon ends the session and sets the issue aside. |
| Land | One request `POST /held-land` of the master daemon, with the issue number, the head, and the patch of the card. The daemon writes `## Released` and runs the landing ([the daemon document](../README.md#the-master-daemon), "The requests"). |
| Discard | One request `POST /held-discard` of the master daemon, with the issue number. The daemon pushes the lane branch, closes the issue as `wontfix`, and removes the worktree. |
| Hold landing | The fixed command `issue <n> hold` of the installed engine, in the main checkout, with no agent in its environment. |
| New intake | A focused `Intake` tab in the main checkout. The current default host asks for the request, then enters `celetis:intake` with the answer. The button creates no issue and starts no run. |
| Assist | A focused tab `#<n> assist` in the main checkout, with the Assist argv. |
| Make visual | A focused tab `#<n> visual` in the main checkout, with the Make visual argv, for a History row with no page. The command in the tab makes the page `docs/superpowers/visuals/<sha>.html` of the main checkout. |
| Open shell | A focused tab `#<n> shell` in the `path` of a `dirty` row, with no argv: herdr-core starts the shell of the machine. |
| Go | `herdr-app do pane.focus --terminal <id>`; then change to the Herdr app window. Go also takes the terminal of the coordinator record, in each state of the session, also in `starting`, where the terminal is no session of the list. |
| Coordinator, with the state `none` | `open` of the dispatcher of the master daemon ("The acts of the coordinator session"): the open of the coordinator session with the default agent order, in a quiet tab. |
| A message, a key, Interrupt, End session | `act` of the dispatcher with one act for the terminal of the coordinator record. |
| The chat of the coordinator session | `GET /api/coordinator` ("The reads"). |
| One issue | `GET /api/issue` ("The data"). |

**The requests of Run and Resume.** The fixed adapter gives each press as one request to the
dispatcher of the master daemon that serves the board, in the same process, with only these fixed
fields. The dispatcher runs the parser and the answers of a socket request
([The master daemon](../README.md#the-master-daemon), "The requests"), and the adapter parses the answer
(`parseAnswer`):

```text
POST /run {"number":<n>,"selection":<selection>,"effort":<level>|null,"model":null}
POST /resume {"number":<n>,"selection":{}}
```

The value `<n>` is the issue key as a JSON string, for example `"12"`.

The selection is `{"explicit":"<host>"}` for an explicit agent choice of Run, else `{}`. The
board sends no `environment`, so the `CELETIS_AGENT` of the daemon selects no host. A `Run at
<level>` entry sends the level as `effort`. The board sends no model: `model` is always `null`, so
the model of the start keeps its source. The daemon opens each session tab in the background. The
daemon selects the saved session of Resume itself, and it checks `hc` and the Herdr app before
its answer. A refusal of the daemon gives 409 with its line, also before the end of the takeover
of its start. The page sends Run and Resume with no timeout, and the board server
keeps the request open until the answer. An accepted answer gives the run ID; an accepted answer
with no run ID gives 409 with a line that says the daemon sent no run ID. The board starts no `celetis`
command and no terminal for Run and Resume.

**The acts of the coordinator session.** The fixed adapter calls the in-process methods of the
dispatcher, with no path of the socket
([The coordinator session](../README.md#the-coordinator-session), "The board acts"): `facts` for the
record, `open` for an open, and `act` with `{kind: 'say', text}`, `{kind: 'key', key}`,
`{kind: 'interrupt'}`, or `{kind: 'end'}`. No act takes a terminal. The adapter parses each answer
as external input (`parseCoordinatorAnswer` for an open, `parseAnswer` for an act). A refusal of the
daemon gives 409 with each line of its text: a refused open can have more than one line, for example
one line for each blocked agent. The server removes the control characters and the empty lines, and
it cuts no line that the daemon gives (the bound of both is 4096 characters). Run and each other
press keep the first line, at most 200 characters. A call that ends with no valid answer (the call
fails, or the answer is not valid) gives 409 with the line of an unknown outcome, never a success:
for a message
`coordinator: the outcome of the message is unknown; read the log of the panel before you send again`,
the same line of the daemon for a key, an interrupt, and an end, and for an open
`coordinator: the outcome of the open is unknown; press Coordinator again to open or show the session`.
One act of the coordinator runs at a time for one board: a second open or act during one in flight
gets 409 `another act of the coordinator is in flight`. The server keeps the request open until the
answer of the daemon; a message can wait up to 90 seconds for a draft of the tab.

**The argv of a press.** At each press of New intake, Assist, or Make visual, and at each queue
wake, the adapter reads the installed `celetis` engine
(`readEngine` of `engine/lib/install/installation.ts`). Its command is `<base>/.local/bin/celetis`, or
`<base>\.local\bin\celetis.cmd` on Windows, where `<base>` is `CELETIS_HOME` or the home folder.
On Windows, the read checks that command, but the argv does not run it (see below).
The read refuses an entry that is not the file `engine/celetis` of a version folder, so the
command always starts the engine in its version folder. The command path has no control
character. The adapter keeps no engine path between presses, so after `celetis update` the next
press starts the new engine.

The adapter makes each argv from fixed items: the command of the engine (on Windows, the Bun of
the board with its isolation flags and the entry of the read, as below), then, for Assist,
`assist`; for Make visual, `visual`, the number, and the full commit hash of the History row of
that number; or for New intake, `intake`, with no issue number. These commands select from the
local order. The engine supplies Bun and its isolation flags. The number is the issue key. Each
item is one argument: no shell reads the argv as a line, so an item cannot add a second command.
On macOS and Linux, for the issue 12:

```text
<base>/.local/bin/celetis assist 12
<base>/.local/bin/celetis visual 12 <sha>
<base>/.local/bin/celetis intake
```

The adapter also runs one fixed control command with the engine entry, Bun and its isolation
flags, and a 30-second limit, with no `CELETIS_AGENT` in their environment:
`agents replace '<{"order", "expectedVersion"}>'` for the agent order. It parses its output as
external input.

On macOS and Linux, the new terminal starts the argv in a login shell of `$SHELL` (else `/bin/sh`),
with `hc run --rm`. New intake, Assist, and Make visual use this start form:

```text
<shell> -lic '"$@" || exec "$0" -li' <shell> <argv>
```

The shell gets each item as one item of `"$@"`. A program that exits 0 closes the tab: herdr-core removes its terminal. A
program that fails leaves the tab open with its message and an interactive shell.

On Windows, the argv starts with the Bun of the board, its isolation flags, and the engine entry
of the read, in place of the command: `<bun> <flags> <entry> intake`. The new terminal starts
no shell. It starts the tab wrapper `tabWrapper` of `engine/lib/terminal/terminal.ts` with `bun -e` and
the isolation flags, and the wrapper starts the argv with no shell. The wrapper sets
`BUN_RUNTIME_TRANSPILER_CACHE_PATH=0` and `DO_NOT_TRACK=1` in the environment of the program.
`hc run --rm` follows the rule of macOS. A program that exits 0 closes the tab. A program that
fails, or that cannot start, keeps its output and the line
`<program> exited <code>. Press Enter to close this tab.` until Enter; then the tab closes. The
board reads the program argv after the form of the wrapper, not its exact text.

The adapter sends each queue action as `POST /queue/action` to the master daemon with the fixed
body `{action, selection}`, and waits at most 120 seconds. It parses the answer as
external input.

Add supplies the default order (`selection` `{}`) or one host (`{explicit: <host>}`). Other actions send `{}`, and the daemon uses the saved choice. Retry with null step resolves
terminal work without authorizing a session. No batch Start or Reset command remains.

**The agent order.** The section `Agents` of Control shows the local agent order (`picker.order`) and edits it
("The layout, the keys, and the errors"). New default work uses the first included agent with no
confirmed usage block. The `CELETIS_AGENT` of the daemon selects no host for the board reads and
does not pin a default start. The command palette entry `Change the agent order`
opens Control with the focus on the first handle of the list.

To use another available agent for one independent Run, use the card's agent choices. An independent
Run without a choice sends no agent, and the daemon run selects from the effective order of each step:
the preferred agent of the step in `agents` when the local order includes it, then the local
order ([Agent selection and model setup](../../plugins/celetis/docs/configuration.md#agent-selection-and-model-setup)). Run on the current issue of a queue paused at a `manual` gate uses Continue with the saved queue choice. An
absent or null choice keeps that choice. An explicit host is refused when the saved choice is
default or names another host.
A choice for one Run does not change the order. An explicit choice pins that start, also when
the agent is limited. Resume sends only the issue number, and the daemon run selects the host and
the exact ID of the saved record, also after the local order changes. Assist also sends only the issue number and offers no agent choice.

To start one step of a `ready` card at another effort level, use a `Run at <level>` entry of its
run menu ("The layout, the keys, and the errors"). An entry sends no agent, as Run does, and sends
the level. The request then has the level as `effort`, so the
daemon run starts that step at that level once
([The start of a step](../README.md#the-start-of-a-step), "The model and the effort level"). The entry writes no decision on the issue, and a later step uses
its own decision. The current issue of a queue paused at a `manual` gate takes no level: the queue
starts its step at the start pair, with no override: a pinned value wins over a decided value, and
the default fills a value with no decision and no pin.

**New intake is independent of issue reads.** `POST /api/intake` accepts exactly `{}`. A non-object
or an extra field returns 400 before any terminal starts. Each press reads the local order and the
usage records. It checks the executable of the first eligible host and the current engine before
opening a focused `Intake` tab, and its argv has no `--agent`. When every included host is limited,
it returns 409 with the blocks. A preflight failure returns 409; a failed
`hc` or `herdr-app` call returns 502. It neither waits for nor starts an issue read and does not use queue or issue
locks. One pending reservation in the daemon refuses concurrent intake requests with 409.
The reservation clears on success or failure, so a later deliberate press opens a fresh session.
A lost response has no exactly-once guarantee.
Success confirms that the terminal started with the argv, not readiness of the native host. Startup
errors remain in that tab. The existing Human sessions strip observes the session without an
issue number or a new session store.

The run of a press lives in the daemon: `celetis daemon status` shows it. With the default `manual`
gates, the run of a Run press ends with its one session. The board has no control that stops a
run, and no command stops one.
`celetis daemon stop` stops the daemon and detaches every run, and a session whose start barrier
the daemon released stays open ([A stop of a run](../README.md#a-stop-of-a-run)).

The terminal calls of New intake, Assist, Make visual, and Open shell. The second `herdr-app ls`
comes only for a new id, `space.rename` comes only for a new id whose space shows within 10
seconds, and `pane.focus` comes only for a focused press:

```text
herdr-app ls
hc run --bg --json --no-parent --no-notify --rm --cwd <folder> --label herdr.space=<space or new id> --label 'celetis.link=<name>' -- <the start form of the argv>
herdr-app ls
herdr-app do space.rename '{"id":"<new id>","name":"<folder name>"}'
herdr-app ls
herdr-app do tab.rename --id <tab> --name '<name>'
herdr-app do pane.focus --terminal <id>
```

Before these calls, Assist and Open shell read the sessions as a request that is not local does
("The reads"). Make visual reads only the terminal list: `hc ls --json`, then
`hc get <id> --json` for each live terminal.
When `herdr-app ls` fails, for example because the Herdr app does not run, the press gets 502 with
the first line of the error, and no terminal starts. The space is the first local space whose name
is the folder name of the main checkout. The label `herdr.space` puts the new terminal in a new
tab of that space, and the current tab keeps the focus. When no space has that name, the label
holds a new id `celetis-<UUID>`: the Herdr app makes a new space with that id in the background,
and the current tab keeps the focus. The board then reads `herdr-app ls`, for up to 10 seconds,
until that space shows, and names it with the folder name of the main checkout. A space that does
not show in that time keeps the name that the Herdr app gives it. One board process finds or makes
the space and starts the terminal for one press at a time, and it names a new space before the
next press reads the spaces, so two presses at once make one space, unless the new space does not
show within 10 seconds. The board then reads
`herdr-app ls` again, for up to 5 seconds, until the tab of the new terminal shows, and renames
that tab. A tab that does not show in that time keeps its name; the link label still links the
session. A focused press then runs `herdr-app do pane.focus --terminal <id>`, which also brings a
space that is not active to the front. `--no-parent` keeps the session alive when the board itself
runs in an hc terminal that ends. Each press keeps its folder, its focus, and its name, also when it
makes the space. Run, Resume, Retry, and a queue action open no tab and start no terminal: the
daemon opens the session tab.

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
the lane worktree. The rename gives that space the folder name of the main checkout, so the next
tab of the repository joins it.

**The reads.** While the page is in view, it asks the server each 5 seconds. While its tab is
hidden, it asks each 15 seconds with `?local=1`, so the tab title, the tab icon, and the
notifications stay true. The server checks local refresh hints each second, without overlapping
listings, even with no page open. For a local project the same tick polls the issue refs ("The
data"). At startup it first lists existing hints and seeds its seen names, takes the first ref
poll as its baseline, then starts a full read. New valid names select their issue numbers for the
next batch. Each board consumes hints independently. A missing folder is empty; a listing failure
keeps the prior seen names and pending targets without a diagnostic. Hints contain no issue data
and authorize no action.

A session card that disappears selects its known issue, including at a local request. A session
with no issue keeps the full-read cause only at a request that is not local. Other full-read
causes remain: the server timer; a nonlocal request more than 5 minutes after the last full-read
start; Run, Resume, or Assist; the end of the 30-second Assist detection period; local queue changes;
and Refresh. Assist waits for an active read, then starts a fresh full read. It refuses a failed
fresh read even when the last good document still has the blocked issue.

The five-minute timer is measured from full-read starts. Selected reads do not postpone it.
A due or manual full read waits for an active selected read, then runs before later target
batches. This full read recovers each GitHub edit that has no local hint. A hint comes from each
issue write of the engine: each `celetis issue` act that writes, `issue create` and
`issue <n> comment` included, the `epic` act for each child, and a landing. An edit on the GitHub
website or from a shell outside a session, and a `feedback` write to another repository, leave no
hint. Requests can serve
the last good document while a selected read runs. The last-read timestamp changes only after
a successful full read. The stop of the board stops both timers and the active read.
The server also starts these read-only commands, with no shell:

- `hc ls --json`, at each request: the live terminals. Then `hc get <id> --json` for each live
  terminal, also one that reports no status: its status, its turn, its labels, its folders, and its
  foreground process;
- `hc read <id> --lines 0 --json`, at each request that is not local, for each session: the screen
  of its terminal;
- `hc get <id> --json` of the terminal of the coordinator record, at a request whose list does not
  hold that terminal: a terminal that finished or is gone gives `none`, and each other answer keeps
  the last view;
- `git --no-optional-locks -C <folder> diff --shortstat --merge-base origin/HEAD`, at most once each
  15 seconds for each folder, for the lines that a session changed. The folder is the lane worktree
  of the issue (`.claude/worktrees/<n>-<slug>`), else the folder of the session;
- `codex --disable plugins app-server --stdio`, one long-lived process in the main checkout, at the
  first read of a Codex coordinator record, until the board closes ("The chat of the coordinator
  session"). It gets the environment of `childEnv`, its standard streams are pipes, and it gets no
  other open file of the board. The server sends it only `initialize`, its `initialized` notification, and
  `thread/items/list`.

Each request, also a local one, gives each History row its `visual` state. It checks up to 20 page
files `docs/superpowers/visuals/<sha>.html` of the main checkout with `lstat`, and it uses the
terminal list of that request. A page that is a regular file gives `ready`, also while its tab
stays open. Else a Make visual press of that number in this board process gives `starting`. Else
a live terminal with the link label `#<n> visual`, in the main checkout or in a lane worktree,
gives `making`. Else the state is `none`. A partial page, a symbolic link, and a terminal of
another folder give no state. When `hc ls` fails, the request has no tab fact, so a row with no
page and no press is `none`. A row moves to `ready` at the first read after the host renames its
page.

**The chat of the coordinator session.** `GET /api/coordinator?since=<revision>` gives `{view, chat,
dialog, readAt, error}`. It is a read, and it types, presses, starts, and ends nothing. It also
never resumes, starts, or interrupts a session of the host, and it never writes to the record of the
host. One read runs at a time; a second request waits for it and gets its answer, with its own
`since`. A `since` that is not 1 to 80 characters of `[A-Za-z0-9._:-]` counts as no `since`. The
page sends no path and no session ID. A read runs `hc get <id> --json` of the terminal of the
coordinator record once, and the state of `view` comes from it as in "The cards". Then:

- the read of the session record. The session ID comes only from the field `session` of the
  coordinator record of the daemon. While it is `null`, `chat` is `null`. An ID that fails
  `isSessionId` of its host gives `chat: null` and an `error`, and the server builds no path and
  sends no request. OpenCode gives no chat record, so a valid ID of an OpenCode record gives
  `chat: null` and the `error` `coordinator: OpenCode gives no chat record; read the tab Coordinator`,
  and the server reads no record of the host. For Claude Code, the server finds `<id>.jsonl` with one scan of the folders of
  `projects/` under the config home of the engine, keeps the found path, and reads only the bytes
  after the end of its last read, up to the last full line. It follows no symbolic link and reads no
  file outside `projects/`. For Codex, the server sends `thread/items/list` of the thread to one
  `codex app-server` process in the main checkout, and each read starts at the last page of the
  read before it. The server starts that process at the first Codex read and ends it with the board.
- in `dialog`, also `hc read <id> --lines 0 --json`: the visible screen, as `dialog.lines`. In each
  other state, `dialog` is `null`.

`chat` holds the `session`, a `revision`, and the `entries` of the conversation
(`engine/board/chat/chat.ts`). The server keeps each event of the record by its kind and ID, for one
session ID; an event with the same kind and ID replaces the kept one. A read that adds or changes
an event, or a change into or out of `dialog`, gives a new `revision`: a random prefix of the start
of the server, a dot, and a counter. A request whose `since` is the current revision gets
`entries: null`, so the page draws nothing again. In `dialog`, the last call with no result has the
state `waits`; that state comes from hc, never from the record. A new session ID starts a new
conversation with no entry of the old one. A read that finds rows of an unknown form adds their
count to a total for the session and prints `board: coordinator chat: skipped <n> unknown rows of
the record`.

The dialog lines are cleaned as the screen of a session card is: no control character, no rule line,
and no box border. They differ in three points: they have no line limit, each run of empty lines is
one empty line, and each line keeps its leading white space and its tabs, so the indentation of the
terminal stays. A box border in the leading white space goes, and the white space at the end of a
line goes.

`readAt` is the time of the last good read of the record. A failed read of the record keeps the
last entries and that `readAt`, and `error` gives the cause; it is no end of the session. A failed
screen read keeps the last dialog lines of that terminal with their `dialog.readAt`, and
`dialog.error` gives the cause; the read of the record goes on. A failed `hc get` keeps the last
view with its `error`. With no coordinator record, `view` is `none`, and `chat` and `dialog` are
`null`.

**The presses.** The page sends a press as a POST with a JSON body: `{"number": <n>}` to
`/api/run`, `/api/resume`, `/api/assist`, `/api/visual`, `/api/shell`, `/api/aside`, `/api/held/discard`, and `/api/hold`, `{"sessionId": "<id>"}` to `/api/go`,
`{"number": <n>, "sessionId": "<id>"}` to `/api/stop`, `{"number": <n>, "sessionId": "<id>" | null}` to `/api/continue` and `/api/fresh`, `{"number": <n>, "head": "<sha>", "patch": "<sha>"}` to `/api/held/land`, and `{}` to
`/api/refresh`, `{}` to `/api/coordinator/open`, `/api/coordinator/interrupt`, and
`/api/coordinator/end`, `{"text": "<text>"}` to `/api/coordinator/say`, and `{"key": "<key>"}` to
`/api/coordinator/key`. Each `<n>` is the issue key as a JSON string, for example `"12"`. A Run body can also have `"agent": "<name>"` and `"effort": "<level>"`, and no other
field. A Retry of a usage-limit wait sends exactly `{"number": <n>, "waitId": "<uuid>"}` to
`/api/run`; the server checks only its shape, and the daemon refuses a stale or
finished wait or a run that no longer runs, which the server returns as 409 with the line of the daemon. Before any
read, the server refuses an `effort` that is not `low`, `medium`, `high`, `xhigh`, or `max` with 400
and a line that lists the five levels. The server refuses a press with 409,
sends no request, and starts no terminal, unless each condition holds:

| Press | Conditions | Cause of the refusal |
|---|---|---|
| `POST /api/run` | A fresh issue and queue read succeeds. The issue has a card of its own, with no session. Its row is `ready`, `stuck`, or `aside`. `noRun` is `null`. No press on that issue is active. A current paused queue issue has no `effort` in the body and also meets the Continue conditions below. | The read or queue cause; for an `effort` on a current paused queue issue, that the queue starts this step at the start pair, with no override; otherwise that the issue has no step to start now. |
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
order. Another action uses the choice of the saved record. The shared engine validator enforces
the continuous-queue contract. Host, Origin, JSON, and the 1024-byte body limit stay in force.

The fixed adapter gives `POST /queue/action` `{action, selection}` to the dispatcher
of the daemon and parses the answer as external input (`parseQueueAnswer`). The HTTP response is the
persisted QueueView of the answer; it does not await History or a session. The board writes no
queue record. For a newly issued wake, the daemon starts the queue run in the same request. A
refusal returns 409 with its line, and the board never sends a queue action again; the page waits
up to 150 seconds for the response.

The browser supplies no executable or path. When the daemon refuses the wake of an admitted action,
it saves the failure in the queue record, and the queue panel shows it with Try again. A stop of
the daemon during the request leaves the pending launch, which Try again recovers.

Run on the current paused issue uses Continue with the saved agent choice and fresh displayed step.
An explicit conflicting host refuses. Waiting edits remain available during runs and stops.
The current run never transfers explicit authorization to another issue.

`GET /api/queue` reads authoritative state without a full-board refresh. After a stale or lost
response, the browser reads state before another deliberate attempt. It merges acknowledged
and polled queue revisions and keeps the last good list on a failed read. Pending admission,
saved/starting, and verified running are separate states. Only existing session observations
prove running. A refresh carries no wake: its reconcile request starts a due queue run in the
daemon. No second remote poller is added.

An Assist body must be an object with exactly one field, `number`. An extra field, including
`agent`, a prompt, or execution text, gives 400. The number must be a JSON string that is an
issue key; another value gives 400 with the line `the number of the issue is not an issue key`. Assist accepts every resolver reason whose card is `blocked`.
It opens assistance for the human action; it starts no workflow step. A 200 response means the
tab opened, not that the host resolved the block. A later CLI refusal can remain in that tab.

A Make visual body must be an object with exactly one field, `number`. An extra field, including
`sha` or `agent`, gives 400 with a line that says that making a visual takes only the issue number. The number follows
the rule of Assist. The server takes the full commit hash only from the History row of that number
in the last good read. It makes no fresh read and checks no `noRun`. It checks in this order: the
press in flight, the row, the terminal list, the page, the tab, the agent, and the engine. A
failed `hc ls` gives 502. Each Make visual press marks its number in the board process until it
ends, so a second press of that number gets 409. This mark is separate from the Run, Resume, and
Assist reservation. The tab check needs no state of the board, so it also holds after a start of
the server. A 200 response means that the tab opened, not that the page exists. A later refusal
of the command, for example a commit that is not on the remote trunk, stays in that tab.

These checks of Run, Resume, Assist, and Make visual also refuse with 409. Read-only `hc` calls
can precede the failure:

- **The engine** of Assist and Make visual, before any terminal starts. No installed engine gives a line
  that points to [First install](../../plugins/celetis/README.md#first-install). A read that fails
  gives the first line of its error, for example for an entry that is not a file of the `celetis`
  engine, or for a `CELETIS_HOME` that is not an absolute path. A command path with a control
  character gives a line that names it.
- **The saved session of Resume.** The daemon refuses a Resume with a missing or invalid saved
  record, or a record with no verified session ID, with the first line of its error.
- **The agent of Run, Assist, or Make visual.** An explicit Run choice must be a registry agent;
  another choice gives a line that names the issue and the unknown agent. A queue continuation uses its saved choice and
  refuses an explicit conflicting host. With no choice, the server reads the local order and the
  usage records again at the press; it never uses a host that the page showed. An agent that is not
  on `PATH` gives a line that names it, and no other host is tried. When every included
  agent is limited, Assist and Make visual refuse with the blocks; a default Run is accepted,
  and its run waits.

`POST /api/agent` replaces the local agent order. After the Host, Origin, JSON content-type, and
body checks, its body must be exactly `{"order": [...], "expectedVersion": "<64 hex>"}`, with a
nonempty, unique list of registry agents; another shape, including a path, a command, or usage
data, gives 400 and starts nothing. The server then runs `agents replace` through the fixed
adapter. Success gives 200 with `{"order": <AgentOrder>}`; a replacement that is already saved gives
200 with the same version. A stale version gives 409 with `{"error": "<one line>", "latest":
<AgentOrder>}` and writes nothing. Another failure of the command gives 409 with its first line.
The order is in the Git common directory, so the request changes no working-tree file.

The answer to a press that the server did is 200 with `{"ok": true}`. Each other answer is
`{"error": "<one line>"}`, and the page shows the line in a toast:

| Status | Case |
|---|---|
| 400 | The body is not JSON, the body has more than 1024 bytes (32 768 for `/api/coordinator/say`), the body of a coordinator act is not its exact object, the `number` is not a JSON string that is an issue key (the line `the number of the issue is not an issue key`), the `effort` of Run is not one of the five levels, a Run or Retry body has another field, the body of Set aside or Stop is not its exact object or its session ID is not a terminal ID, the queue request is invalid, the order request has another shape, or the body of Assist or Make visual is not an object or has an unexpected field. |
| 403 | The `Host`, the `Origin`, or the content type is not good, or the `Origin` is `null` ("The trust boundary"). |
| 404 | The path is not a path of the board, a `/visual/` path names no page, Go names an id that is no session of the repository and not the terminal of the coordinator record, or Stop names an id that is no session of that issue. |
| 409 | A condition of the table does not hold, the queue request is stale or unavailable, the read of the engine fails, the fresh issue read of Assist fails, the daemon refuses Run, Resume, Set aside, or Stop (for example a Resume with no valid saved session), the agent of Run, Assist, or Make visual is not good, the commit of Make visual is not 40 lowercase hex digits, the order replacement is stale or fails, a Retry names no live wait, the daemon refuses an act of the coordinator or gives it no valid answer, another act of the coordinator is in flight, or a restart request finds no restart to do or an installed engine that fails its validation. |
| 503 | A restart request arrives during a stop or a restart of the daemon, with a line that tells the sender to start the daemon again, then send the request. |
| 502 | An `hc` or `herdr-app` call failed, also the terminal list of Make visual: the first line of its error. An answer with no list of terminals, no list of spaces, or no safe terminal id also gives 502. |
| 500 | The server failed for another cause: the first line of the error, or a line that says the server failed. |

Each 500 answer, each 502 answer, a failed queue launch, and a failed update or restart also add an entry to the event record of the user ([The event record](../README.md#the-event-record)).

The update API is independent of issue and terminal reads. Each success apart from the restart
returns `{runtime: {revision, instance}, update: <snapshot>}`. `revision` is the full revision of
the engine that started this board. `instance` is a random ID for this startup.

| Request | Body | Result |
|---|---|---|
| `GET /api/update` | none | The current update snapshot and runtime. |
| `POST /api/update/check` | An empty object, `{}`. | Starts or joins a check and returns the current snapshot immediately. |
| `POST /api/update/start` | Exactly `{"offerId": "<opaque ID>"}`. | Consumes an available offer before mutation and returns 202 with the current snapshot. |
| `POST /api/update/restart` | Exactly `{}`. | When the snapshot says `restart-needed`, validates the installed engine and returns 202 with `{runtime, target}`; `target` is the full revision that the new daemon runs. Then the daemon restarts. |

The POST routes use the same Host, Origin, JSON content-type, body limit, CSP, and JSON response
paths as other board actions. A non-object or unexpected field gives 400. An unavailable or
consumed offer gives 409. The restart reads the installed engine again before it answers. It
gives 409 with a line that tells the sender to check again in another phase, also for a daemon that
runs from a checkout, and 409 with the line of the validation when the installed engine fails
it; the daemon then keeps running. It gives 503 with the stop line during a stop or a restart, so
two restart requests start one restart. The start and the restart responses finish before this
board closes for activation.

A body of a coordinator act must be that exact object: another field, a field of another type, a key
that is not one of `up`, `down`, `enter`, `esc`, `1`, `2`, and `3`, or a body that is not an object
gives 400, and nothing reaches the daemon. The server checks only the shape of a text: the daemon
refuses an empty text, a text of more than 4096 characters, a lone surrogate, and a control
character other than a newline or a tab, which the server returns as 409 with the line of the
daemon. The body limit of `/api/coordinator/say` is 32 768 bytes, so a text of 4096 UTF-16 units,
each written as a `\u` escape, passes; each other path keeps 1024 bytes. A GET of a path of a
coordinator act gives 404.

**Retry of a usage-limit wait.** The daemon wakes the live run that owns that wait for one bounded
attempt cycle and starts no run. The board never sends a Retry again, and a repeated Retry of a
pending wake changes nothing.

## The trust boundary

A Run press is one request with fixed fields of the master daemon that serves the board, in its
process. Twelve rules hold for the server and the page:

1. The server listens on `127.0.0.1` only.
2. It refuses, with 403, a request whose `Host` is not `127.0.0.1:<port>` or `localhost:<port>`.
3. It refuses, with 403, a POST whose `Origin` is not `http://` and that `Host`, or whose content
   type is not `application/json`. It refuses, with 403, a `GET /api/issue` whose `Sec-Fetch-Site`
   is there and is not `same-origin`, before it reads data. A navigation, an image GET, and a no-cors
   GET of another page carry no `Origin`, but they carry `Sec-Fetch-Site: cross-site`; so in a
   browser that sends `Sec-Fetch-Site`, another page cannot make the issue read spend the `gh` quota
   or read the blobs. A browser that sends no `Sec-Fetch-Site` gets the answer, which another page
   cannot read, but the read of such a GET runs and can spend the `gh` quota.
4. It refuses, with 403, each request whose `Origin` is `null`, on every path and method, before
   it reads a file or data. The board page never sends that value; a sandboxed page or a `file://`
   page sends it on a cors request and on a POST.
5. It accepts only a JSON string that the grammar of the tracker accepts (`isKey`) as the number of an issue, only
   a `key` parameter that `isKey` accepts as the issue of `GET /api/issue`, only the terminal
   id of a session of the repository ("The cards") or the terminal of the coordinator record of
   the daemon as the id of a session, and only `low`,
   `medium`, `high`, `xhigh`, or `max` as the effort level of a Run, and only 40 lowercase hex
   digits (`isCommit`) as the head and the patch of a Land. The board checks no more than the shape: the
   daemon compares both with the latest `## Held` or `## Released` record of the engine login and
   with the lane branch,
   and it refuses a mismatch before it writes (`engine/lib/landing/press.ts`). The page takes the grammar
   of the tracker from `grammar` of each board document (`useGrammar`) before it parses a key of
   that document.
6. The page sends an issue key, a session id, a selected Run agent, a selected Run effort level, a strict queue action, an
   agent order with the version that it read, a usage-limit wait ID, the issue key and the session ID of a Stop, the issue key and the session ID or `null` of a Resume or a Start fresh of a failed card, or an opaque update offer
   ID, the issue key with the head and the patch of a Land, never a command, an installation path, or a usage observation. For the coordinator session
   it sends what the rules of the coordinator session below permit.
   New intake and **Restart** send only an empty object; the daemon reads the installed engine
   itself. Resume, Assist, Make visual, Set aside, Discard, and Hold landing take only the issue key.
7. An id of an answer of `hc` or `herdr-app` (a terminal, a space, a tab) goes into a command only
   when it has letters, digits, `_`, `:`, `.`, and `-`, and does not start with `-` (`isSafeId` of
   `engine/lib/terminal/terminal.ts`). An id that is absent goes into no command.
8. The server starts `hc`, `herdr-app`, `git`, and the `codex` app-server of the coordinator read
   with no shell. The issue read starts `gh` (only for a GitHub project),
   `git`, and, on macOS and Linux, `ps`, the status read of a placement starts `ps`, the ref
   poll of a local project starts one fixed `git for-each-ref` argv, and the issue view of
   `GET /api/issue` starts `gh` (only for a GitHub project) and `git`, also one `git cat-file
   --batch-check` with the full hashes that the operations of that issue name on its stdin and
   `git cat-file blob` with each such hash of a blob, each with no shell.
9. For issue and session data, it runs `git` only in the main checkout or in a lane worktree.
   The `git diff` of a session, the ref poll, and the `git cat-file` of the issue view run with
   `--no-optional-locks`, so they write nothing. The ref poll and the issue view run in the main
   checkout. Update
   workers also validate the native plugin and engine installations. For an engine that follows a release, they read
   the npm registry and check the package document, the tarball, and the release tag of the fixed source before any
   write (ADR-0138).
10. Open shell refuses a path that is not under `.claude/worktrees/` of the main checkout.
11. The server writes nothing in a product working tree. The trend sampler and the delivery read write
    only `trend-samples.jsonl` and `trend-cache.jsonl` in `<git common dir>/celetis/`. An approved
    update changes only the validated native plugin and engine installations. For an engine that
    follows a release, it writes only after the checks of item 9: it unpacks the package into a
    staging folder in `versions/` of the engine, runs the frozen install with `--ignore-scripts`
    there, writes the record `.celetis-package.json`, renames the folder to `versions/<revision>`,
    and then points the launcher at it. For a part that
    follows a release, the update also moves the source record of the plugin to the new release tag:
    it writes only the `ref` of `extraKnownMarketplaces.celetis.source` in the Claude user settings,
    and it removes and adds the `celetis` marketplace record of Codex with the same source. The
    `claude plugin marketplace add` of that move then writes the user settings again, and the record
    `celetis` of `plugins/known_marketplaces.json`, with the same source and that ref.
12. The page writes each text of the data, of a terminal screen, and of an error as text, never as HTML. The
    page renders the body and the comments of an issue with `react-markdown` as React elements: HTML of the
    data is skipped, a link keeps only an `http:` or `https:` URL, and an image renders only from a
    `data:` URL of the issue answer. Its
    Content-Security-Policy allows its own files (the page, its two scripts, `theme.js` and `board.js`, its stylesheet, and
    its two fonts) and `data:` images (the tab icon and the images of an issue) only. The answer of
    `GET /api/issue` embeds the images of an issue as `data:` URLs. The server makes them only from the
    blobs that the operations of that issue name, only for an object of the type `blob` within the size
    limits, and after the signature check of "The data". So `GET /api/issue` serves only those image
    blobs, and no other blob or file of the repository. For `GET /api/issue`, the `Origin: null` refusal of rule 4 stops a
    cors fetch of an opaque origin. A navigation, an image GET, and a no-cors GET carry no `Origin`; each
    one that carries `Sec-Fetch-Site: cross-site` gets 403 (rule 3), and in a browser that sends no
    `Sec-Fetch-Site` it gets the JSON, which another origin cannot read. A visual page at `/visual/<sha>` is
    model-written HTML. The server sends it only when `<sha>` is 40 lowercase hex digits and
    `docs/superpowers/visuals/<sha>.html` of the main checkout is a regular file, not a symbolic
    link. Its response has `Content-Security-Policy: sandbox allow-scripts allow-popups
    allow-popups-to-escape-sandbox` and `X-Content-Type-Options: nosniff`, with no
    `allow-same-origin`. So the page has an opaque origin, and it cannot read a board response.
    Its cors requests and its POSTs have `Origin: null` and get 403 (rule 4). A navigation, a
    popup, and a no-cors GET (an image or a script) have no `Origin` and get the normal answer,
    which the page cannot read; a `GET /api/issue` with a `Sec-Fetch-Site` other than `same-origin`
    gets 403 (rule 3). No GET of the board is a press. A `GET /api/board` can start the
    full read of the data, which the timer of the server also starts. That read sends the
    reconcile request to the master daemon, which can update the queue record and start a queue
    run that is due. ADR-0065 records this route.

Five rules hold for the start, the argvs, and the data:

1. **Each press that starts a command reads the engine.** Each press of New intake, Assist,
   Make visual, or Hold landing reads the installed `celetis` engine. The read
   accepts only the own entry of the engine in `<base>/.local/bin/`, which starts the engine in
   its version folder, and the command path holds no control character. The page, the data, and a
   lane cannot supply a command path.
2. **A press starts a fixed argv or sends a fixed request.** Run and Resume send the fixed fields
   of "The requests of Run and Resume", Retry sends `{number, waitId}`, Set aside sends `{number}`, Stop sends `{number, terminal}`, Land sends `{number, head, patch}`, Discard sends `{number}`, and a queue action sends
   `{action, selection}`. Land and Discard release content to the trunk or push the lane branch, in the daemon (`engine/lib/landing/press.ts`). Hold landing starts the fixed argv `issue <n> hold`. New intake, Assist, and Make visual start their interactive commands ("The
   argv of a press"). On macOS and Linux, the login shell of the new terminal gets the argv as
   `"$@"`, so it reads no item as shell text. That engine starts the first `bun` on the `PATH` of
   that login shell, through its `env -S` shebang. On Windows, the board starts its own Bun with
   the engine entry, so no shim and no `PATH` lookup of `bun` apply. New intake,
   Assist, and Make visual start the selected native host. The server starts `hc`, `herdr-app`,
   `git`, and the fixed argv `codex --disable plugins app-server --stdio` of the coordinator read
   in the main checkout, and the issue read starts `gh`, `git`, and, on macOS and Linux, `ps`. Update workers have the separate fixed update
   protocol above. The daemon requests `/continue` and `/fresh` take `{number, terminal}`, where
   `terminal` passes `isSafeId` or is `null`. The daemon types only the fixed text `Continue.` with
   `hc send`, only into the terminal of its own run of that issue, and only when that terminal is the
   request terminal and the cause of the failure of the run has Resume. Start fresh ends only that
   session, with the proof of a Stop, and starts only the step of the failed attempt (`checkPress` of
   `engine/lib/run/engine.ts`).
3. **Only validated values go into an argv.** The number is an issue key that the grammar of the tracker accepts. The agent of
   an explicit Run is a registry agent. Default Run, New intake, Assist, and Make visual retain
   default mode; admission reads the current order and usage blocks. The effort level of Run is
   one of the five levels, and the adapter sends it as `effort` of the Run request.
   The commit of Make visual is the full hash of the History row of
   that number in the last good read, and the adapter refuses a value that is not 40 lowercase hex
   digits. The page never sends it. Resume takes no agent. Queue fields pass the shared exact-shape validator; its step is an engine-defined
   value, its ID is a UUID, its revision is a positive safe integer, its issue numbers are issue keys, and its
   choice is default mode or an explicit registry agent. No title, reason, act, or data path goes into an argv.
4. **The data comes from the engine, in the process of the daemon.** No other program gives the
   document. The adapter parses each answer of the dispatcher of the daemon (`parseAnswer`,
   `parseQueueAnswer`), also the queue view of its reconcile answer, as external input, as a client
   of the socket does; the status object comes from the daemon in the same process. The lane keys and the step
   names come from the workflow definition of the engine, and the states come from the typed rows
   of the resolver and from the locks and the record of the daemon. The page writes each text as text (rule 12), and the Content-Security-Policy stops
   a `javascript:` URL in the page.
5. **The board runs in the main checkout only, with a clean `PATH`.** `daemon start` starts the
   daemon in the main checkout from each checkout of the repository, and it removes each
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
   command only after `isSafeId`.
4. The text goes into `hc send` as one argument after `--`, with no shell, with no `--force`, and
   with no `HC_TERMINAL_ID`. The key goes into `hc keys` as one argument.
5. The daemon reads the hc status directly before each act, and it acts only by the table of the
   states ("The cards").
6. The socket of the daemon serves none of the four write requests: only the board in the daemon
   process calls them.
7. The text of the session is data, also each text of its session record. The server reads only
   the record of the session ID of the coordinator record, after `isSessionId`. The page writes
   each text as text, and no part of it goes into a command.
8. No GET types, presses, starts, or ends something. `GET /api/coordinator` and `GET /api/board`
   only read, and a GET of a path of a coordinator act gives 404.

These files enforce the rules. They are the trust files of the board:

| Rule | Files that enforce it |
| --- | --- |
| 1 (listen on `127.0.0.1`) | `engine/board/start.ts` |
| 2, 3, 4 (the `Host`, the POST `Origin` and content type, the `Sec-Fetch-Site` of the issue view, `Origin: null` first) | `engine/board/perimeter.ts` |
| 5 (issue keys, a session of the repository, five levels, the head and the patch of a Land) | `engine/board/requests.ts` (`parseIssueQuery`), `engine/lib/tracker/key.ts` (`isKey`), `engine/lib/tracker/grammar.ts`, `engine/board/presses.ts` (Go, Stop, Land, Discard, Hold landing), `engine/lib/workflow/effort.ts` (`isLevel`), `engine/lib/state/fields.ts` (`isCommit`), `engine/lib/landing/press.ts` (the comparison with the record and the branch) |
| 6 (what the page sends) | `engine/board/requests.ts`, the page modules of `engine/board/page/` |
| 7 (`isSafeId`) | `engine/lib/terminal/terminal.ts` |
| 8 (no shell) | `engine/board/perimeter.ts` (`run`), `engine/lib/process/process.ts` (`run` of the issue and status reads), `engine/lib/host/codex/app-server.ts` (`createCodexClient`) |
| 9 (`git` only in the repository, `--no-optional-locks`; update workers validate the installations) | `engine/lib/board-read/board-read.ts` (`isInside`, `readDiff`, `readRevisions`), `engine/lib/local/format.ts` (`blobHash`), `engine/lib/local/local.ts` (`blobSizes`, `blobOf`, `files`), `engine/board/update/worker.ts`, `engine/lib/update/updater.ts`, `engine/lib/update/offer.ts` (`preparedUpdate`, `updateCheck`, `updateResult`), `engine/lib/update/types.ts` (`part`, `updateStage`), `engine/lib/update/target.ts` (`resolveRef`, the ref of a target), `engine/lib/release/release.ts` (`releaseParts`, the release form), `engine/lib/install/dependencies.ts`, `engine/lib/package/registry.ts` (`parseDocument`, `download`), `engine/lib/package/archive.ts` (`readArchive`), `engine/lib/package/package.ts` (`checkReleaseTag`, `readTarget`) |
| 10 (Open shell under `.claude/worktrees/`) | `engine/board/presses.ts`, `engine/lib/board-read/board-read.ts` (`isInside`) |
| 11 (no write in a product working tree; the trend files only in the git common dir) | No one file: each module of the board; the read model reads, and only `engine/board/trends.ts` through `engine/lib/board-read/trends.ts` and the History read through the trend cache write, in `<git common dir>/celetis/` |
| 12 (text as text, the Content-Security-Policies, the visual page, the images of an issue) | `engine/board/perimeter.ts`, `engine/lib/state/fields.ts` (`isCommit`), `engine/lib/board-read/board-read.ts` (`readVisualPage`, `readIssueView`), `engine/lib/local/format.ts` (`blobHash`), `engine/lib/local/local.ts` (`blobSizes`, `files`), `engine/lib/workflow/visual.ts` (`hasPage`), the page modules |
| Start rule 1 (the engine read) | `engine/board/adapter.ts`, `engine/lib/install/installation.ts` (`readEngine`) |
| Start rule 2 (fixed argvs and requests) | `engine/board/adapter.ts`, `engine/lib/daemon/types.ts` and `engine/lib/daemon/server.ts` (`/continue`, `/fresh`), `engine/lib/run/engine.ts` (`checkPress`), `engine/lib/run/activities.ts` (`continueSession`), `engine/lib/landing/press.ts` (Land and Discard in the daemon), `engine/lib/terminal/terminal.ts` (`openTab`), `engine/lib/host/codex/app-server.ts` (`createCodexClient`) |
| Start rule 3 (only validated values) | `engine/board/requests.ts`, `engine/lib/landing/press.ts`, `engine/lib/tracker/key.ts` (`isKey`), `engine/lib/tracker/grammar.ts`, `engine/lib/state/fields.ts`, `engine/lib/host/names.ts` (`isHost`), `engine/board/adapter.ts`, `engine/lib/queue/queue.ts` (`parseQueueAction`), `engine/lib/queue/types.ts` (`queueAction`), `engine/lib/state/schemas.ts` |
| Start rule 4 (the data comes from the engine) | `engine/lib/board-read/board-read.ts`, `engine/board/adapter.ts`, `engine/lib/daemon/types.ts` (`parseAnswer`, `parseQueueAnswer`) |
| Start rule 5 (a clean `PATH`) | `engine/lib/process/process.ts` (`childEnv`) |
| Coordinator rules 1, 2 (what the page sends, the exact shapes) | `engine/board/requests.ts`, `engine/board/perimeter.ts` (the body limit), `engine/lib/coordinator/types.ts` (`coordinatorKeys`, `coordinatorAct`), `engine/lib/coordinator/coordinator.ts` (the check of an act), the page modules |
| Coordinator rules 3, 4, 5 (the one target, the argvs, the state first) | `engine/lib/coordinator/coordinator.ts`, `engine/lib/terminal/terminal.ts` (`isSafeId`, `sendText`, `pressKeys`) |
| Coordinator rule 6 (no socket path) | `engine/lib/daemon/server.ts`, `engine/board/adapter.ts` |
| Coordinator rules 7, 8 (text as data, the one record, no GET acts) | `engine/board/perimeter.ts`, `engine/board/coordinator.ts`, `engine/board/chat/chat.ts`, `engine/board/chat/claude.ts`, `engine/board/chat/codex.ts`, `engine/lib/state/fields.ts` (`isSessionId`), the page modules |

A Run press types a run form in the repository of the board, and the daemon run follows the
`.celetis.yaml` of its main checkout. Do not start the daemon in a repository that you do not trust.

## The layout, the keys, and the errors

**The layout.** The page holds nothing of one repository: it uses neutral colours, follows the light
or dark theme of the OS until the maintainer picks Light or Dark with the theme control, and shows
the folder name of the main checkout in the sidebar. It carries its two fonts, Geist and Geist
Mono, in `engine/board/fonts/` with their licence (`OFL.txt`, the SIL Open Font License 1.1), so it
loads nothing from the network.

- The page is one shell with its regions in this order, which is also the visual order: the
  sidebar, the work area, and, in the work area of Board, the work views and the details. The
  sidebar is a `nav` named `Agent board`. It holds the logo and the folder name; New intake and Search,
  above the destinations and apart from them; the five destinations Home, Board, Coordinator,
  Control, and Throughput, each a button with an icon and a one-word label; and at its foot the key hints.
  When the window is too short for all of them, the destinations scroll in their own box down to
  Home and Board, so the foot keeps its place; below that height the sidebar scrolls. Exactly
  one destination is current, and it has `aria-current="page"`. A press on a destination shows its
  area and sends nothing. The work area is `main`, named `Work area`, with one container for each
  area: `area-home`, `area-board`, `area-coordinator`, `area-control`, and `area-throughput`. Throughput shows a
  title and one line that say that the area is not built yet and what it will hold.
  The page has no header row and no status bar. The title of the browser tab is
  `(<n>) <folder> · Agent board` while `<n>` cards or sessions need you, and the tab icon has an orange dot
  then; it has a blue dot while an agent of an issue works and nothing needs you.
- Home is the screen that a load shows. Its title is `Home`. It shows in this order the row of
  the trend tiles (`home-tiles`), then the panel `Needs you` beside a column of the panels
  `Agents now` and `System`. Each panel is a card with a heading. `Needs you` has one row for each
  card of the column Needs you, in its order: the title, the line `#<n> · <state>` (the reason when
  the card has no state, and no `#<n> · ` when the card has no number), and the button `Open`, named
  `Open #<n> <title>`, which shows the details of the card in Board. `Agents now` has one row for
  each card of the column Running: the button `#<n> <title>` over the line of the step, the agent
  name, and the state, which shows the details in the same way. A list with no row shows
  `No issue needs you.` or `No agent works now.` in its place. Under the list of `Needs you`, with one or
  more waiting cards, one line says `<n> issues wait. No act from you now.` (`1 issue waits. No act from you now.` for one). `System` reads four facts from the
  document and sends nothing: `Auto mode` (`on`, `off`, or `stopping`), `Queue` (`empty` or
  `<n> issues`), `Agents` (the names of the available agents, or `none`), and `Herdr` (`up`,
  `down`, or `checking`). Home has no control. The tiles are at 4 columns from 1200 px, 2 columns
  below that, and 1 column below 720 px; below 1100 px the panels stack. Below 720 px the order is
  the title, Needs you, the tiles, Agents now, and System; the Tab order of its controls follows
  it. The Home item of the sidebar carries a badge with the length of the column Needs you, which
  hides at 0.
- In Agents, the Waiting row follows the groups of Needs you. It is one native `details`, closed at
  each load and not stored, and it does not render with no waiting card. When the last waiting card
  leaves, the row forgets its open state. Its `summary` shows `Waiting`, the count, and
  `No act from you now`. Each group of `waitGroups` has an `h3` head: the `ref` and the title of one
  blocker (the `ref` alone when the title is empty), the `ref` values of several blockers, or `Deferred by you`, then the count. A waiting card
  is compact, at level `h4`, and has no Beacon Orange, no fill, and no shadow, also in Pipeline. With
  no Act now card, `No issue needs you` shows above the row. `j` and `k` skip the cards of a closed
  row and visit the cards of an open row, and from the `summary` they go to the next or the previous
  card. A search or a details open of a waiting card opens the row. The details show `Reason` when
  the hold has one, and `Waits for` or `Blockers closed` with the `ref` values.
- Control holds each control of the product. Its title is `Control`, and it has five sections in
  this order, each with a heading, one line that says what the section does, and its body:
  `Agents` (the agent order), `Automation` (the state of auto mode and the command that changes
  it), `Updates` (the Celetis update control), `Notifications, keys, and theme` (the rows
  `Notify`, `Single-key shortcuts`, and `Theme`, each with a label, a help line, and its control
  at the end), and `Board status` (the tracker read, `herdr`, `Daemon`, and Refresh). Automation
  only reads: `Auto mode is on.`, `Auto mode is off.`, or `Auto mode is stopping.`, then
  `Change it in a terminal: celetis daemon auto off` (or `auto on`). While the board server
  does not answer, it says `No daemon answers. Start it in a terminal: celetis daemon start`, and
  before the first data `The daemon state is not read yet.`. A poll with the same state changes
  no text. The Control item of the sidebar (and of the bottom bar) carries the mark of the
  controls: a dot while an item needs you, Caution Amber when the tracker read or `herdr` failed,
  otherwise Beacon Orange for **Update available** or **Restart needed**. Its name is
  `Control, <name>: <words>` for each failed item; while none failed, its name is its label.
- Three skip links come first: `Skip to the sidebar`, `Skip to the work area` (it goes to the
  area), and `Skip to the work views` (the tabs of Board), which shows only in Board and not while the
  details show, because the pane is inert then. While the details show in Board, the second reads
  `Skip to the details` and moves the focus to the details.
- Below 720 px the sidebar is a slim top bar with the logo, the folder name, and Search, and the
  bottom bar follows the work area: a `nav` named `Panes`, fixed to the bottom edge, with Home,
  Coordinator, Board, New intake, Control, and More, each with an icon and its label. Board always
  shows its tabs, and the details cover the Board area. A load shows Home. Home, Coordinator, Board,
  and Control are each current in their area, and More is current in Throughput. More holds the row
  `Throughput`. Coordinator carries the coordinator mark, Board carries a badge with the
  `need you` count of Board, which hides at 0, and Control carries the mark of the controls.
  The bottom bar does not hide on scroll. The details and the Coordinator keep the top bar and the
  bottom bar visible.
- New intake is a ghost button (a Veil fill, a hairline, and Ink text), not an Ink-filled one.
  After a good Refresh the Refresh
  icon is Go Green and its title reads `Read <tracker> again: done` for 2 seconds, also across a
  redraw, and the page announces `<tracker> read again` (`Issues read again` before the first good
  read) at each good Refresh, also twice in a row. A failed Refresh keeps the toast `Refresh failed`.
- New intake sits in the sidebar before Search in each area. Below 720 px it is an item of the
  bottom bar, between Board and Control, and keeps its label there; a resize across 720 px moves it
  and keeps its focus. The folder name cuts with an ellipsis at the width of the sidebar, the
  rail, or the top bar, and its title holds the full name. During a request New intake reads `Opening…`, announces progress,
  and rejects further activation without moving keyboard focus. A known unavailable host shows
  its reason beside the unavailable control and in its title. Only a successful issue snapshot
  no more than 60 seconds old can disable the control for host availability; missing, failed,
  or older data permits a fresh endpoint check. Polls and the clock update this state even when
  cards do not change. Reconnect prevents launches until the board connects again.
- A successful intake request announces `Intake tab opened`. A rejected request shows
  `New intake failed` with the server cause. A server failure or lost response also states that the
  launch outcome is unknown, and tells the person to check Human sessions or herdr before a new
  press of New intake. No launch retries automatically. The button becomes available for deliberate recovery, and
  completion never takes focus back from another control.
- The section `Agents` of Control holds the agent order as a list that is always open. It has no
  pill and no list that opens, and a press outside changes nothing. Before the first read, the
  section shows `The agent order is not read yet.` and no list. Each row has a drag handle, its rank, the icon, the name, a
  detail line, and `First` on the first included agent. The detail line shows `In use` for an agent
  of a live session, `Limit reached · resets <time>` or `reset unknown` with the reason, `Available`,
  or `Excluded from default work`. A drag shows the row under the pointer and an insertion line. A
  press of a handle without a drag opens its menu below the handle, with its left edge at the handle,
  or above it when the space below is too small: Move first, Move up, Move down, Move to bottom,
  and Exclude from default work or Include in default work. The last included agent cannot be
  excluded; inclusion puts the agent last. On a handle, Up and Down move the focus, Alt+Up and
  Alt+Down move the agent, and Enter or Space opens the menu. Escape cancels a drag, else closes
  the menu and returns the focus to the handle. A change to another area closes an open menu.
- Each change is one replacement with the version that the list read, and the list shows the new
  order at once. During a save, the list takes no other change. A failed save restores the
  confirmed order and shows the cause. A stale change shows the current order and asks for the
  change again. A refresh that brings another order during a drag stops the drag. The focus stays
  on the handle of the same agent. While a run waits because every included agent is limited,
  the list names the issue, the cause, and its next reset or `No reset time is known`, with
  `Retry #<n>` for each waiting issue. When every included agent is limited and no run waits,
  the list says that new default work waits. A long agent list or wait list makes the screen of Control longer, and the
  screen scrolls. Changes and Retry results
  go to a polite live region. Below 720 px width, the handles, the menu items, and Retry are at
  least 44 px high, and the handles are 44 px wide.
- The section `Updates` of Control keeps the Celetis update control at each width, also while its
  nonmodal dialog is open. A change to another area closes the dialog. The same button shows **Check for
  updates**, **Checking…**, **Up to date**, **Update available**, **Restart needed**, **Update
  check failed**, **Update in progress**, **Restarting…**, **Update completed**, **Update needs
  attention**, or **Restart needs attention**. It uses the accent look only for **Update
  available** and **Restart needed**, the two states that need an action. Its accessible name and
  tooltip are `<label>, Celetis` in each state. Each state change goes to the polite status
  region, also when the label stays. From 720 px width the dialog sits below the update control,
  and above it when the space below is too small. Below 720 px it sits at the right, above the bottom
  bar. Checks
  keep the cards and other controls usable. The dialog opens only on a press of the control, which
  moves the focus to its title; a change of state moves no focus, and the polite status region
  gives the state. Escape closes the open dialog also
  when the focus is outside it, but not in a form field. An open menu, Search, or the keyboard
  shortcuts close before the dialog, and the dialog closes before the card details.
  Escape, **Later**, **Close**, or **Hide progress** returns the focus to the control when the
  focus was in the dialog, and leaves it in place when it was not; a background close does not
  take focus from other board work.
- Human sessions is a strip at the top of the tab panel of Agents and Pipeline, above the columns. Each human
  session is one item: the agent mark, the title, the state with its age, and
  Go. A session with an empty title shows `A session` on its item and as the title of its details.
  A press on an item opens its details. The strip is hidden while no human session runs. The strip
  is one slim band, about 36 px high at 1440 px. A human session needs you in two cases. In the
  first, its host reports `blocked`: its item is orange. In the second, its host reports `idle`,
  `done`, or `error` and you have not seen that ended turn: its item shows `your turn`, an
  orange dot, and its title at weight 600, with no tint and no pulse. A new tab at its first prompt
  is such a turn. The `need you` count (the badge on Board and the badge on the tab Agents, which
  both leave out the coordinator dialog), the title of
  the browser tab, the dot of the tab icon, and Notify count each of the two cases. The column Needs you
  and its count hold only issue work, so the `need you` count can be more than the column, and an empty
  Needs you reads `No issue needs you`. `works` needs nothing from you.
  You see a turn when you open the details of the session (a press on its item, `Space`, the press
  on a notification, or `#<n>` of the search) or press its Go. The item then keeps the grey dot and
  `turn ended`, and the counts drop. A new ended turn of the same terminal (a new hc `turn`, which
  each card of a human session carries) is unseen again. A screen reader hears
  `Human session "<label>": your turn` once when the turn ends; the first good read after a load
  counts and marks, but announces and notifies nothing.
- Board holds the region `Work views` with a `tablist` of the same name and the tabs Agents,
  Pipeline, Queue, and History, which fill the work area at each width. The tabs follow the WAI-ARIA tabs pattern: one tab stop on the selected tab
  (`aria-selected="true"`), Left and Right Arrow (they wrap), Home, and End move the focus, and a
  tab shows its panel when it gets the focus. Each tab names its panel with `aria-controls`, and
  each panel names its tab with `aria-labelledby`. A change of the tab sends nothing.
- The page holds one shell value: the area, the tab of Board, and the details of one card or
  none with their tab. Each change of the area, the tab, or the details is one change of that
  value, and the page draws each region from it. So the details, Queue, and History cannot open
  over each other: the details open as a modal sheet over the right side of the tabs (below 720 px
  over the whole Board area), after the tabs in the focus order, and Queue and History are tabs. A change that hides the focused element, also a resize across 720 px, moves the focus to
  the selected tab when it shows, else to the work area.
- Coordinator is a destination of its own, between Board and Control. Its container
  `area-coordinator` holds the chat, which fills the area: the region `Coordinator`, the
  coordinator session, with no Close. The chat shows while the area is Coordinator. The item
  Coordinator of the sidebar and of the bottom bar shows the state of the coordinator session with a
  7px mark: `no session` (an empty ring), `starts` (a blue ring), `works` (a blue dot),
  `turn ended` (a grey dot), and `waits for your answer` (an orange diamond). The mark is at the
  right end of the row in the sidebar, and at the top right of the icon in the rail and in the
  bottom bar. The accessible name of each item is `Coordinator, coordinator <state>`. While an
  ended turn has text that the chat did not show, the item has a second dot and the name ends with
  `, new text`; the dot goes when the chat shows that turn, and the page keeps that turn in the
  storage of the browser. After a failed read the mark dims, the name ends with `, not current`,
  and the title gives the cause and the time of the last good read. A view with an error and no
  time of a good read (a board server with no good read yet) changes no state of the page: the
  items, the chat, the counts, and the conversation stay as the page shows them, not current, until
  the next good read. A press of Coordinator shows the area and sends nothing; while the session
  waits for your answer, the press also moves the focus into the dialog group of the chat. With
  no session the chat shows its start button. Only a press of that button, or the search command
  `Start the coordinator session` while no session runs, sends the open; the chat then shows
  `starts` at once and the focus goes to the message field, else to the start button. A load, an
  area change, a tab change, and a resize send no open.
- Only the state `waits for your answer` of the coordinator session needs you: it counts in the
  `need you` count of the title of the browser tab and in the dot of the tab icon, not in the
  badge of Board. An ended turn does
  not count; it gives the dot of new text.
- The head of the chat holds `Coordinator`, the host, the state with its age, Interrupt (only in
  `works`), End session (only at an ended turn), and Go (it shows the tab of the session in the
  Herdr app). Below 720 px each target of the chat is 44 px or more. The page shows and enables each act only from `actions` of the view. A line
  under the head says when the conversation can be out of date: the cause and the time of the last
  good read of the record; in `waits for your answer`, a failed read of the dialog lines gives the
  same line for the lines. The log is the chat: a column of at most 72 characters of Geist at
  13px; long words wrap, and the log has no horizontal scroll. It has `role="log"` and the name
  `Conversation with the coordinator`, it is in the tab order, and a screen reader hears each new
  entry politely. A message of the maintainer is a bubble at the right, at most 80% wide (90% below
  720 px), with its line breaks. A message of the coordinator takes the full width with its
  Markdown parts (paragraphs, headings, lists, quotes, code, and links; a link has an address only
  for `http:` and `https:`). Lists and quotes nest at most 8 levels, and so do the bold, italic,
  code, and link parts; the server gives deeper content at level 8 and drops no text. A note of
  the daemon is a small centred line with its time, for example
  `Interrupted · 14:02`. A run of calls is one button, `Ran 3 steps, 1 failed · 5s` (the failed
  count and the time show when there are), or `Running 2 steps` with a spinning mark. Its press
  opens the list of calls. Each call is a button with a state icon and a word: `Used <tool>
  <summary>`, `Failed …`, `Running …`, or `Waiting …`; its press shows the input, then `Result:` or
  `Error:` and the result, with `(<n> characters left out)` when the read cut it. A run that runs
  or waits is open, and a finished run is closed, until the person presses it; then the choice of
  the person stays for that run and that call. Each of these buttons has `aria-expanded`, Enter and
  Space press it. The scroll position stays when it opens or closes. An opened run that leaves the view
  in the end zone keeps the follow, so the next new entry moves the view to the end. An opened run
  that leaves the view above that zone stops the follow, and `Go to the end` shows.
  `The coordinator works` with a spinning mark ends the chat in `works`. With no entry the chat shows `The session starts`
  and `The conversation shows here when the session writes its first message.` while the session
  starts, or `No coordinator session` and `Start a session to steer the runs from here.` with no
  session. Under reduced motion the chevrons and the spinning marks do not move. The chat writes
  each text of the record as text, never as markup. A read replaces only the entries that changed;
  an open run or call that a read replaces keeps its focus. The log starts at the end and follows
  new entries while the view is at the end. An upward scroll stops the follow, and a scroll back to
  the end or `Go to the end`, which shows only above the end, starts it again. The end is the last 70 px
  of the log. A new session replaces the log. After its first read the log is at its end, and it follows, when
  the log followed its end before the new session: at the end, after an opened run, or at the start of a hold at
  the end. When the person had scrolled up, with or without a held selection, the view is at the top of the log,
  `Go to the end` shows, and the log does not follow. Each new session in a row gives the same result.
  A change of the size of the log keeps the follow. While the person holds a text selection in the log,
  the chat shows each change, and the view does not move. A scroll up during a held selection stops the
  follow, and it stays stopped after the hold ends, until the view returns to the end. When the selection
  ends, the view moves to the end only when the log followed its end at the start of the hold, or the
  view came back to the end during the hold, and no upward scroll came after that. A downward scroll
  into the last 70 px counts as a return to the end. The selection stays while its
  entries do not change. While the chat shows and the page is in view, the page reads
  `GET /api/coordinator?since=<revision>` each 2 seconds, and at no other time; the page draws a
  new list only when the answer has entries.
- One raised shell at the foot holds the message field, the hint, and Send.
  Enter sends and Shift+Enter adds a line; Enter does nothing during IME composition or while Send
  is disabled, and Enter and Send use the same form submit. The field grows to 168 px. Send is
  disabled while the field is empty, in `starts` and in `waits for your answer`, above 4096
  characters, and while an act is in flight, and its title gives the cause. The hint also gives the
  cause in `starts`, in `waits for your answer`, above 4096 characters (then the field is invalid
  with the limit in the hint), and while an act is in flight. The field stays usable. During a send, Send reads `Sending`
  and the hint says that the message waits until the tab holds no unsent text. In `works` the hint
  says that a message goes into the tab now. The field is empty after an accepted send. After a
  refusal, a failure, or an outcome that is unknown, the text stays, the field is invalid, and the
  hint shows the line of the server as an alert; a request with no answer shows the unknown-outcome
  line of the daemon for its act. During the reconnect after an update, a press of Send, a key,
  Interrupt, End session, or the open sends nothing, the text stays, and the hint (for the open,
  the line above the start button) says that the board reconnects and that the press did nothing.
- In `waits for your answer` the chat ends with a group `Waiting on you: <tool>` (the tool of the
  waiting call, else `Waiting on you`), the summary of the call, the dialog lines as text, and the
  key controls Up, Down, Enter, Esc, 1, 2, and 3. The group is no modal and takes no focus. A
  press sends its key at once and keeps the focus on the key. When the state leaves
  `waits for your answer`, the group becomes a line with no control after the entry that was last
  while the dialog showed: `Answered with <key>` with the last key that the page sent in that
  dialog, else `The dialog closed`. A press that fails or has an unknown outcome, and a second
  press while a key is in flight, which sends nothing, keep that receipt.
  The page keeps these lines for the session in its memory; a reload drops them. After an accepted key, Interrupt, or
  End session, the hint says that the key, the stop key, or the exit request is in the session; the
  next read shows the effect. During an act in flight each other act is disabled, with the act in
  flight in its title. Go stays enabled: it only shows the tab, and the maintainer needs the tab
  while a message waits for a draft there. This is a decision of the maintainer of 2026-11-13
  (#288), for the sentence of the spec that each other act is disabled during an act in flight.
- When the session ends while the chat shows, the chat keeps the last conversation, dimmed,
  under the line `The coordinator session ended. This is its last conversation.`, and offers
  `Start a new session`.
  Only a good read with the state `none` ends the chat; a failed read does not. After the page has
  seen `works`, `dialog`, or `turn-ended` for a session, a later `starting` read of the same
  `sessionId` is the exit of the host, not a new start: the chat keeps the state, the
  conversation, and its look, whatever that read holds (Claude Code prints a resume line when it
  exits). That keeping lasts 5 seconds (`FOLD_BOUND`) from the first such read. After that, while
  the read stays `starting`, the chat shows `starts` with its acts, and the last live conversation
  dimmed as not current. A new `sessionId` drops the conversation, the open runs, and the dialog
  lines of the old session, and shows its own conversation and `starting`; when the focus was on a
  control of the old chat, it goes to the message field. A reload shows the state of its first
  read in the chat. A refused open shows each line of its refusal above that
  button, and the hint shows each line of a refused act. Each change of the state goes to the polite
  announcement region, for example `Coordinator: waits for your answer`.
- The tab Agents shows Human sessions, then Needs you, Running, and Idle. From a pane width of 780px
  (a container query on the pane, border box) they are three columns, 14px apart, at `minmax(380px, 1.3fr)`,
  `1fr`, and `0.95fr`; the three are equal while Needs you has no card. Each column is a box with a
  hairline and a 16px radius; its head stays at the top and its body scrolls, and the tab panel does not
  scroll. Left and Right Arrow move the focus to the next column that has cards. Below 780px they are one
  scroll list, with a sticky head for each column. Needs you groups its cards by reason, in this order: Waits for your
  answer, Stuck (failed, no progress, a dirty tree), Your input on the issue (the `blocked` cards), Paused by
  usage limits, and Ready to run. The Waiting row follows the groups. The first two groups show full cards, and the other groups show one row for each card,
  as Idle does. The label of a group stays in view while the column scrolls. When cards are below
  the fold, a line at the foot of the column names them, for example
  `3 more below: 1 need your input on the issue, 2 ready to run`; a press scrolls to the first of them.
  A card that is partly below the line counts as below.
  Each column of Agents and each stage of Pipeline keeps its current vertical position during a data
  refresh; the browser clamps it when the content shrinks, and a change between the tabs Agents and
  Pipeline starts each column at the top.
  A group row in Idle holds a chevron, the epic number, the epic title, and the count of its cards.
  A press shows or hides the children, and a group starts closed.
- Queue is a tab of Board, with no `Back to board` button. Its tab label holds the count
  (`Queue 3`, or `Queue` when the queue is empty). A change to the tab Queue moves no focus.
  History is a tab too: the landed issues of the trunk, with no close button. Current work appears
  above Up next. The picker
  sits beside waiting work on desktop and below it on a phone. Add persists immediately and starts
  an empty queue. Only waiting rows expose Up, Down, and Remove, including during runs and stops.
  The picker sentence is `Add puts the issue at the end of the queue, and starts the queue when it
  is empty.` Each picker row shows `next <step> · <state>` under its title, with `ready` for an
  issue that is not stuck. On desktop, the heads Up next and Add from the board sit on one line. An empty
  queue shows `No issue is running.` for the current issue, `No issue waits.` for Up next, and
  `Add issues at any time. Finished issues leave automatically.` once. The heading uses 16.5px.
- The count includes current and waiting work only. Finished rows leave with the same update.
  Continue authorizes one displayed step; Try again recovers a permitted stop. The agent choice is
  a segmented control (Default order, then each agent of the registry; the pressed segment has
  `aria-pressed="true"`, and an unavailable agent is disabled). It stays fixed while the queue is
  nonempty: every segment keeps `aria-disabled="true"` and is dimmed. A default choice uses the effective
  order of each new step: the preferred agent of the step in `agents` when the local order includes it, then
  the local order.
  Accepted order survives reload and a restart of the daemon, without a batch reset.
- Queue keeps pending admission, saved/starting, and verified running distinct. A stale press
  reads authoritative state and requires another press. Status uses the polite announcement region.
  Focus returns to a queue control only when that control owned focus; unrelated work keeps focus.
  The card shortcuts do nothing while the tab Queue or History shows, or outside Board.

- A card shows the type, the number, the title, the lane track, the state with its age, and its
  buttons. A working card shows the lines that it changed. A card whose row has `pr` shows the
  number, the CI result, and the review state. An act line that is a command or a path has a Copy
  button. The mark at the left of a session card identifies its host. Codex and Claude Code use
  the selected [agent icons](agent-icons.md). OpenCode uses a letter mark "O" made for the Board,
  in a box on a card. An agent outside the registry uses its initial letter. The same marks
  appear in Human sessions and details. An issue card shows the icon of its type. The lane
  keys `bug`, `feature`, `chore`, and `hotfix` have an icon of their own, and a lane with another
  key gets the neutral icon. The main button of a card in Needs you is filled.
- A card in one row (Idle, the last two groups of Needs you, and Pipeline) has its title beside its
  buttons, or under the title in a card narrower than 282 px, and under both the number, the type,
  and the state. The title shows at most two lines,
  and a narrow card hides the type. The step name, the start label, and the gate of a `ready` card stay
  whole; a card with no room for them in one line moves them together to a second line.
- The chevron beside Run opens the run menu: Run with each agent. Each agent row shows the icon of
  its agent, and the agent that the details name for the card has the tag `Default` after its label.
  No other row has the tag, and a card with no named agent has none.
  On a `ready` card, a rule and
  `Run at low`, `Run at medium`, `Run at high`, `Run at xhigh`, and `Run at max` follow. The current
  level has a check mark and the suffix `(decided by <by>)`, `(pinned by the config)`, or `(default)`
  of its source; the title of the current level is
  `Start the <step> step on <model> at <level>, <source>`, and the title of another level is
  `Start the <step> step on <model> at <level>, this start only`. The entry sends no model, so the
  start keeps the model of the pair. With a `noRun` text, each level entry is
  disabled with that text; on the current issue of a queue paused at a `manual` gate, with
  a text that says the queue starts this step at the start pair, with no override; else with the cause that disables Run. The `m`
  menu of the card lists the same entries after its actions. Search and the actions of the details
  have no level entries.
- The lane track at the right of a card shows where the issue is in its lane. The current step has
  the colour of the state, and it moves while an agent works. In the Lane section of the details, the
  list of steps has the accessible name `Steps of the lane <type>`, the current step has
  `aria-current="step"`, and the note of each step after it holds the hidden text `not started`.
  A card with no lane track keeps the More button at the right edge of its head.
- The head of a card has one act button before More, with a Veil Strong fill and a hairline on hover
  and on keyboard focus. Its label slides open then, and it always shows on a device with no hover.
  On a `no progress` or `dirty tree` card with `aside` true it is Set aside (a pause icon, the
  name `Set aside #<n>`). On a session card with `stop` it is Stop (a square icon, the name `Stop the
  <step> session of #<n>`). With a `reason` in `stop`, the button is `aria-disabled` and the reason
  is its title; in the state `stopping` its label is `Stopping`, with a steady open label. The More
  menu and the details list the same act, and `s` on a focused card presses it. A card with
  neither has no such button. A card with no `stop` (a session that a person started in a terminal)
  has no Stop. A label that stays open can leave no room for the lane type in the head: the
  `Setting aside` and `Stopping` labels on each device, and each label on a device with no hover.
  Then the head hides the separator and the type, so that the open label never cuts the type to a
  fragment. It hides them only when the card content is at or under this width, in px, which is
  the width at which the word `feature` (the longest lane word) does not fit: `Set aside` 340 (324),
  `Setting aside` 369 (353), `Stop` 304 (288), `Stopping` 333 (317). The first number is for a
  viewport up to 719px wide, the number in brackets for a wider one. A shorter lane word hides in
  the same range. The 0.2s slide of a label on hover or focus can still cut the type for that time.
- A Set aside press sends `POST /api/aside` with the issue number. While it waits, the label reads
  `Setting aside`, a second press does nothing, and the page announces `Setting aside #<n>`.
  An accepted press shows the toast `Set #<n> aside` with `It shows in Idle. Run or Resume starts it
  again.`, announces `Set #<n> aside`, and reads the board again.
- A Stop press opens the modal dialog `Stop the <step> session of #<n>?`. Its text is `The agent
  ends and its tab closes. The issue moves to Idle as set aside, and auto mode skips it. Resume
  opens the saved session again.` The focus starts on Cancel. Escape and Cancel close it and send
  nothing. `Stop session` closes it, sends `POST /api/stop` with the issue number and the
  session ID, and puts the focus on the card. The press waits like Set aside: `Stopping`, no second
  press, the toast `Stopping the <step> session of #<n>` with `The card moves to Idle when the
  session has ended.`, and an announcement. While the dialog is open, the single-key shortcuts of
  the board do nothing.
- A Resume or a Start fresh press of a `failed` card sends `POST /api/continue` or `POST /api/fresh`
  with the issue key and the session ID of the card, `null` for a card with no session. While it
  waits, the button is `aria-disabled` and `aria-busy` with the label `Resuming` or `Starting`, a
  second press does nothing, and a polled redraw keeps the button and its focus. An accepted press
  shows the toast `Resume: #<n>` or `Start fresh: #<n>`, announces it, and reads the board again.
- The line of a refused Set aside, Stop, Resume, or Start fresh shows in an error toast, in the status region, and as a
  warning line on the card. The line stays until a read shows the card with another session or
  another state. A refused press changes nothing else.
- A `no progress` card shows no command line; the details keep the command and its copy.
  A `set-aside` card is a compact card in Idle. Its meta line holds a dashed pill with the pause icon,
  `set aside` in bold, and the step in mono. Resume is its main button; Run again and, with `path`,
  Open shell are in the `m` menu and the details. A `set-aside` card with a `path` shows the line
  `The lane worktree has uncommitted changes: <short path>`. The tab count, the notices, and the
  `need you` count do not count it.
- A press on a card, or `Space`, opens its details as a modal sheet over the right side of the tabs
  of Board, after the tabs in the focus order: `clamp(360px, 30vw, 452px)` wide, the full height of
  the pane, at its right edge, with the elevation of a floating surface; below 720 px the sheet covers
  the Board area. A dim layer covers the pane while the sheet shows, and the pane is `inert`: no
  control under the layer takes the focus or a press. Only the pane is modal: the sidebar, the
  bottom bar, New intake, and Search stay usable, and `Ctrl K` opens Search above the sheet. The
  sheet takes the focus when it opens. It has the role `dialog` and the name of its title, and no
  `aria-modal`, because the sidebar stays usable. While it shows, the card keys, `j`, `k`, `h`, `l`, and
  the arrow keys do nothing, `d` and `v` close the sheet and then show the tab History or
  Pipeline, and `r`, `?`, and `/` leave it open. No list hides while the details show. The details show: for a session, the last 16
  lines of its terminal screen (with no empty line, rule, or box border), so you can read the dialog or the end
  of the answer; the lane steps, with `auto` on a step whose gate in the lane of the card is `auto` while auto mode is on, and
  `auto off` while it is off or stopping; the pull request, the
  folder, and the lines changed; for a `ready` card, `Model` and `Effort` (`<value> · decided by <by>`,
  `<value> · pinned by the config`, or `<value> · default`) and `Why` before `Updated`. `Why` is the
  reason of the decision when a value of the pair is decided, wrapped, or `No reason given.` for a
  decision with no reason; then `The config pins the model of this step.`, `The config pins the level of this step.`,
  or `The config pins the model and the level of this step.` when the config pins a value; or
  `No decision on the issue; the default applies.` with no decided and no pinned value. The main Run of
  the details of a `ready` card names the agent that a default start picks (`starts.<step>`: the
  preferred agent of the step, then the agents that can run it, then the first with no limit), as
  `Run with <agent>`. The other agents follow as quiet `Run with <agent>` buttons under `Other agents`.
  When the queue stops at its manual gate on the card with a recorded agent, the main button names
  that agent, because the press continues the queue with it.
  When `starts.<step>` is `wait` or absent, the main button stays `Run`. A `stuck` card shows
  `Resume` with `Opens the same session again.` and `Run again with <agent>` with
  `Starts a new session of the step.`, then the other agents under `Other agents`. The card and its
  menu keep `Run` and `Run again`. A waiting session shows its
  lines at the top, beside Go, except a human session whose turn ended. `Esc`, Close, or a press
  on the dim layer closes the details, and the focus goes to the card. The details stay open when
  you go to another area, and the sheet shows again on the return to Board; `Esc` closes the
  details only where the sheet shows. A press on Board with details open shows the sheet and moves
  the focus into it. Details
  that opened while the tab was Queue or History (from `#<n>` of the search) return to the tab
  Agents. A resize keeps the details open and the focus on its element. A read
  that no longer lists the card closes its details and keeps the tab; a focus in the
  details goes to the selected tab when it shows, else to the work area.
- The details of an issue card have a `tablist` `Card details` under the title and the state line,
  with the tabs Status and Conversation. A session card with no issue has no tabs. The details open
  on Status, which holds the sections above. A board read keeps the selected tab while the details
  stay open on the same card; another card opens on Status. Left and Right Arrow move the focus
  between the two tabs and wrap, and Enter or Space selects the focused tab; only the selected tab
  is in the Tab order. Conversation reads `GET /api/issue` when it opens and again when the
  revision of the issue changes in a board read. It shows a state badge `Open` or `Closed`, the
  labels, and one list, oldest first: the body under `Description` (`No description.` when it is
  empty), each comment with its author (`unknown` when it has none) and its time, and each label
  change as one line `Added` or `Removed` with the label and the time. The tab label shows the
  number of comments. The tab shows `Loading the issue…` until its first read ends; while a later
  read runs, the last content stays. A failed read shows `Cannot read the issue: <cause>`, under
  the labels when there is content to keep. After a later read, each item that the last content did
  not have gets the badge `New`, and a hidden status line announces `1 new item` or
  `<N> new items`.
- A card that changed since you last looked at the board has a dot, until you point at it or focus
  it. The board takes the cards as seen when its window loses the focus. A closed group row shows
  the dot while one of its hidden cards has it.
- The section `Board status` of Control shows when the board last read the data, with the name of
  the tracker (`Issues` before the first good read; `<tracker>: cannot read: <line>` in Caution
  Amber), whether herdr-core answers (the item `herdr`), the state of the master daemon (the item
  `Daemon`), and Refresh, at each width. The banner of a failed read still shows above the board.
  The board menu More on a phone has the row `Throughput`. It has no row for the queue
  or History, because the tabs of Board hold them, and no row for Home, Coordinator, or Control,
  because the bottom bar has their items. Search has, at each width, `Go to Home`, `Go to Board`,
  `Go to Coordinator`, `Go to Control`, and `Go to Throughput`; the queue, History, and theme
  commands; and `Start the coordinator session` while no session lives. The foot of the sidebar shows the keys of the focused card (from 1100 px;
  the rail hides them), and below 720 px it does not show. The item `Daemon` shows `daemon` of
  each placement ("The data"):

  | Auto mode | Text | Tone | Title |
  |---|---|---|---|
  | on | `auto on` | ok | `The daemon PID <pid> runs. Auto mode starts each auto step.` |
  | off | `auto off` | off | `The daemon PID <pid> runs. Auto mode is off: auto steps wait.` |
  | stops | `auto stopping` | off | `The daemon PID <pid> runs. Auto mode stops after its current work.` |
  | before the first data | `checking` | wait | none |
  | the board server does not answer | `not running` | fail | `The board server does not answer.` |

  The board runs in its daemon, so the page shows a board server that does not answer as a daemon
  that does not run; the item has no state for a daemon that runs another program.
- The theme control: an icon button at the end of the row `Theme` of Control, after the word of
  the current choice, with the name and title
  `Theme: <Choice>. Press to change`, where `<Choice>` is `System`, `Light`, or `Dark`. Its icon
  shows the current choice. A press sets the next choice: System, then Light, then Dark, then
  System, applies it at once, and keeps focus on the button. System follows the light or dark
  theme of the OS, also when the OS changes it. The Search command `Theme: <Choice>` does the
  same press.
- Notify: the first press asks the browser for permission; a press while that request runs does
  nothing, and the button has `aria-busy="true"` until it ends. Then each card that enters Needs you
  shows a system notification while the board is not in front: `#<n> waits for your answer`,
  `#<n> ended its turn`, `#<n> made no progress`, `#<n> failed: <cause>`, `#<n> has a dirty worktree`, `#<n> <reason>` for a
  `blocked` card, and `#<n> is ready to run <step>`, with the title of the issue. A human session
  that starts to wait for your answer shows `Human session "<label>" waits for your answer`, or
  `A human session waits for your answer` when its title is empty. A human session that ends a
  turn that you have not seen shows `Human session "<label>" ended its turn`, or
  `A human session ended its turn` when its title is empty. A press on the
  notification opens the details of the card. A change of the coordinator session to
  `waits for your answer` or to `turn ended` shows `The coordinator waits for your answer` or
  `The coordinator ended its turn`, and a press on it shows the Coordinator area. A screen reader hears each card that enters Needs you,
  each card that starts, and the session or the warning that ends a start.
- Pipeline is a tab of Board like the others. Pipeline has one column for
  each item of `flow.stages`, in order, and it shows each issue at its
  step. A strip at the top, Not in a step, holds the issues whose step is in no stage. The Idle
  cards of a stage group in the same way: the row has the chevron, the number, the title, and the
  count, a press shows or hides the children, and a group starts closed.
- When a request of the page fails, the cards of the last good read stay at full contrast, under a message
  that says the board read failed and that the cards and history show the last good read.
- A card that changes its column moves to its new place. The page shows no motion when the OS asks
  for reduced motion.
- The page keeps six choices in the storage of the browser: the area, the tab of Board,
  the Notify switch, the switch of the single-key shortcuts, the open epic groups, and the theme
  (Light or Dark; System stores nothing). A load restores the area and the tab: a missing or
  unknown area gives Home, and an unknown or missing tab gives Agents. A load shows no details, unless its fragment names an issue. It also keeps the last ended turn of the
  coordinator session that the chat showed, and the last ended turn of each human session that you
  saw, by terminal and hc `turn`; an entry leaves the storage at the next good read that lists no
  such session, and a failed read removes none. The open epic groups, the theme, and the seen turns of human sessions follow a
  change in another tab of the same board. A board on another port has its own choices.

**The clock.** Each time of day on the page is a 24-hour local time, `14:05` (`00:05` after
midnight), in the facts, the tooltip of `#fresh` (`<tracker> was read at 14:05`), the reset time of
the agent order, and the read time of the coordinator. A time with a date has the form `Nov 12 14:05`
with an English month, in the History rows and in each tooltip of an age. The form does not
follow the language of the browser. An age shows seconds (`3m 05s`, `1h 05m`) only where it ticks
live: on a card or a session that `works` or `waits`, and on the coordinator pill while the
coordinator starts, works, or shows a dialog. Each other age shows its largest unit (`3m`, `1h`).

**The keys.** `⌘K` (`Ctrl K` off macOS) or `/` opens the search: it lists the issue work that needs
you first, then the running cards, the steps that can start, the human sessions (a waiting one
too), the landed issues, and the commands of the board. `#<n>` lists `Go to #<n>` first, and `Enter`
on it opens its epic group and its details and focuses the card; when the open details hide the idle
column, the focus stays in the details. The actions of the card follow under
`Actions for #<n>`, and `Enter` runs no action unless you move to one. The number of an epic lists
`Go to epic #<n>`, which opens the group and focuses its row; it first shows the tab Agents, or stays
in the tab Pipeline when its row shows there. An empty search lists no `Go to` row.
`<n>` alone also finds a human session whose title is `<n>`. `j` and `k` (and `↓` and `↑`) move to the next or the previous card,
`h` and `l` (and `←` and `→`) to the column on the left or the right; `Enter` presses the main
button of the card (Go, Run, Resume, Open agent, Open shell, or Open issue),
`Space` opens its details, `m` opens all its actions, `o` opens the issue, `c` copies the
command or the path of the card, and `s` sets a stuck card aside or opens the Stop dialog of a
session card. `v` changes between the tabs Agents and Pipeline, `d` opens or closes the tab History
(each first goes to Board), `r` reads the issues again, and `?` shows the list. The keys `v`,
`d`, `r`, `?`, and `/` work in each area; the keys of a card do nothing where no card shows: outside Board, and in the tabs
Queue and History. The search has the commands `Go to Home`, `Go to Board`, `Go to Coordinator`,
`Go to Control`, and `Go to Throughput`. A press on Coordinator while the coordinator waits for
your answer focuses the dialog group of the chat. A press on the badge of Board focuses, in this
order, the first human session in a dialog, else the first human session at an ended turn you have not seen, else the first card of
Needs you. With no badge, the press only shows Board. `j`, `k`, `h`, `l`, and the arrows stop at the row of an
epic group and skip the issues of a closed group; `Enter` and `Space` on a row show or hide its
issues. The search has `Expand all epic groups` and `Collapse all epic groups`. `#<n>` in the
search, a notification press, and the return from the details open the group of a hidden issue and
store that open. The list and the row `Single-key shortcuts` of Control each have a switch that
turns the single-key shortcuts off, and both show the same state; the keys of a
focused card or epic group always work, and the arrow keys move from a focused card or epic group
as `h`, `j`, `k`, and `l` do. `Tab` reaches one card or epic group in each column: the one that last
had the focus, else the first. A press on a count of 0 focuses the empty state of its column. After a
Run, Resume, or Open agent press, the focus stays on the card of the issue in Running. A press in the details keeps the focus in the details: on the same button, or on
Close when that button goes.

**The details of an issue.** The details open from a card, from a History row, or from the URL. A
card gives the details of its card. An issue with no card and a History entry gives the details of a
closed issue: the head has the number, `Open the issue on <tracker>` when the entry has an HTTP(S)
URL, and Close; under the title one line reads `Landed on <trunk> in <short sha>, <time>`; the tab
Status holds only `This issue is closed. No run belongs to it.`. A card that lands while its details
show keeps them open as these details, on the same tab. An issue with no card and no History entry,
named by the URL, shows `Issue #<n>` until its view loads, then its title and its state, with no
Landed line; its head has `Open the issue on <tracker>` when the view has an HTTP(S) URL, and its tab Status holds `This issue has no card on the board. No run belongs to it.` for an
open issue and the line of a closed issue for a closed one; an answer of 404 or 400 closes the details. Any other issue with no card closes the
details. Escape or Close puts the focus back on what opened the details: the card, the History row
button, or else the selected tab of Board.

**The URL.** While details of an issue show, the fragment of the page URL is
`#issue=<key>&tab=<status|conversation>`; the page writes it with `history.replaceState`, so it adds
no history entry. Details of a session with no issue, and no details, give no fragment. At the first
good read, the page reads the fragment once, after it takes the key grammar of the tracker: a key
that the grammar refuses clears the fragment; a known key opens its card, else its details as above.
A missing or other `tab` gives Status for a card and Conversation for an issue with no card.

After the first good read, the page writes the name of the tracker in its texts:
`Open the issue on <tracker>` and `Read <tracker> again`. Before that read, and in the list of keys,
the texts are `Open the issue` and `Read the issues again`.

**The errors.**

- When a press fails, a toast names the press (`Go failed`, `Run failed`, `Resume failed`, `Open agent failed`,
  `Open shell failed`, `Set aside failed`, `Stop failed`, `Refresh failed`, `Queue action failed`, `Make visual failed`) above the line of the server. An error toast
  stays until Close, Escape on the toast, or a newer toast; a success toast hides after 6 s. A pointer over a toast, or the
  focus inside it, pauses its timer; a window with no focus does not. A swipe dismisses it. F6 moves the focus to the region `Notifications`, which holds the toast. When
  a toast closes with the focus inside it, the focus returns to the element that had it before it last went into the
  toast; a close with the focus elsewhere moves no focus. A newer toast takes a focus that was inside the old toast on
  its Close control. After Go, Open shell, or
  Refresh, the card keeps its button. A failed Run, Resume, or Open agent ends its `Starting` card
  and permits a retry after the next read. It also leaves `Last start failed: <line>` on its card,
  with the line of the toast, until the next such press of the issue or a session of the issue
  shows; a reload clears it. A press waits for the answer of the daemon with no limit of the
  page, and after 5 s the card shows `The daemon still checks the start` with the age of the
  press. This covers a herdr-core server or a Herdr app that does
  not run, an `hc` or a `herdr-app` that is not on `PATH`, and a press that the server or the
  master daemon refuses. For Run and Resume, the daemon checks `hc` and the Herdr app, and the
  toast shows the line of its refusal.
- The section `Board status` of Control shows `herdr down` when `hc ls` fails, with the error in its
  title, and the Control item has a Caution Amber dot.
  The board then shows no session card, and the issue cards stay.
- The section `Board status` of Control shows `cannot read:` with one line when the last read of the
  issues failed ("The data"), and the Control item has a Caution Amber dot. The cards of the last
  good read stay.
- The section `Board status` of Control says that the board server does not answer when a request
  of the page failed, the item `Daemon` shows `not running`, and Automation says that no daemon
  answers. A press at that time gives a toast with that text and a line that tells the person to
  start the daemon again in a terminal with `celetis daemon start`.
- Queue disables execution controls during a request or an unavailable authoritative read. A failed
  press retains the accepted queue and shows the server reason. Recovery controls
  follow the current engine action flags, including an interrupted run.
- Agent-state read, order-save, and usage-limit Retry errors show a public cause without local
  filesystem paths. A stale order replacement still returns the latest validated order.
- The `noRun` text, the message of a server that does not answer, and each toast are alerts for a
  screen reader.

## Versions

- **The board shares the engine revision of its daemon.** A board-approved update restarts the
  daemon on that installed revision. A terminal-started `celetis update` needs a restart of the
  daemon ("Start"). Each start has a distinct runtime instance.
- **The document has no version.** The board and the engine are one package, and the compiler
  checks the `Document` type between them.

The browser sources are the files of `page/`. They also import `view.ts` and `types.ts`, which server code shares,
so those two stay free of the DOM. The pinned Bun 1.4.4 build program, `scripts/build.ts`, bundles `page/main.tsx`
into `board.js` and `page/theme/theme.ts` into the classic script `theme.js`, which `index.html` loads in
`<head>` before the style sheet, and refuses a bundle input outside `engine/board/`, except
`engine/lib/tracker/key.ts` and `engine/lib/tracker/grammar.ts`, with which the page reads issue keys,
and the files of the packages of `engine/bun.lock`. It writes the style sheet `app.css` from
`page/app.css` with the Tailwind CLI of the lockfile; the global rules are in `page/app.css`, and each other rule is utilities of its owner component.
It also writes `THIRD-PARTY-NOTICES.md`, the license text of each package of the bundle, of `tailwindcss`, and of shadcn/ui. It compiles every target before it writes any output. Plugin users run no build.

`index.html` holds the head and an empty `<body>`. `page/main.tsx` renders one React root into the body.
The root renders the frame of "The layout, the keys, and the errors": the skip links, the sidebar, the
bottom bar, the work area with its banners, and the box of each area. It also renders each screen, the
dialogs, the toast, and the live region. Each node has one owner. A view renders from a store or from the
board read of `page/query.ts`, and a store renders no node.

A mount effect of `App` starts the board read one microtask after the first commit, so that a store emit of
the start commits before a listener reads the DOM. `page/read/read.ts` holds the start, the `QueryObserver`
of the board read, the redraw key, the notices, the title, and the favicon. It also writes `data-stale` on the
body. `page/intake/intake.ts` holds New intake. `page/app/keys.ts` holds the global `keydown` listener.

The other folders of `page/` hold one surface each: `board/` (the tabs, the issues of Agents and
Pipeline, the details, the card menus, and the Stop dialog), `coordinator/` (the panel and the coordinator mark),
`queue/`, `agents/`, `palette/`, `shortcuts/`, `toast/`, and `update/`. `theme/` holds the theme choice and its
early script, and `ui/` holds the shared components and view helpers.

## Limits

Of the distribution:

- Issue reads check no plugin update policy. A conflict can show in the independent update
  check, or in the tab of the next New intake or Assist. A startup stop of the run of a Run or
  Resume shows in the existing card warning area, from the outcome of that run in the status of
  the daemon.
- The board follows the run of a Run or Resume only at a placement, so only while a page asks.

Of the sessions, herdr-core, and the Herdr app:

- A session outside herdr-core, for example in a desktop app or in another terminal program, has
  no card.
- An agent in a subfolder of the main checkout has no card, although the board starts in such a
  folder. The issue of its link label then keeps a card of its own, with Run.
- The state comes only from the status that the host reports (OSC 7501). A host that reports no
  status, for example Claude Code before 2.1.295, has no card. The card does not show the kind of a
  `blocked` status (`permission`, `question`, or `auth`).
- The card of a waiting session does not say what the agent asks: the details show the lines of its
  terminal screen. Of the private files of an agent, the board reads only the session record of
  the coordinator session.
- The time of a session state starts when the server first sees that state. The server sees nothing
  while no page asks, and a start of the server starts each time again. The same holds for the
  state of the coordinator session.
- A tab that you rename by hand links no session: only the link label `celetis.link` of its
  terminal links a session to an issue. The new name shows only as the title of a session with no
  link label.
- The board needs a herdr-core server that runs and an open Herdr app window. When `herdr-app ls`
  fails, a press of New intake, Assist, Make visual, or Open shell gives a toast and starts no
  terminal, and the daemon refuses a Run or Resume with its line. When `hc ls` fails, the section `Board status` of Control shows `herdr down`.
- A Go press focuses the pane of the session in the Herdr app (`pane.focus`). The board makes no
  call that brings the window to the front.
- The API of herdr-core and the commands of the Herdr app are previews (version 0.x). The board
  uses herdr-core 0.1.19 and the Herdr app 0.1.18; a later 0.x release can break it.
- Two repositories whose main checkout has the same folder name share one space of the Herdr app.
- The tab of a new terminal can show up to about 3 seconds after its start. The board waits 5
  seconds for it; after that time, the tab keeps the name that the Herdr app gives it.
- On macOS and Linux, the login shell is `$SHELL`, else `/bin/sh`. It must read the POSIX start
  form `"$@" || exec "$0" -li`; a `$SHELL` such as fish cannot read them, and the
  argv does not start.
- Run/Resume ownership and warnings live only in the daemon process. A restart of the daemon does
  not recover them; the next daemon takes over the run. A queue action keeps its persisted
  queue-state authority.
- The board does not answer between the stop of the old daemon and the takeover of its successor
  ([The master daemon](../README.md#the-master-daemon), "The restart", gives the gap with no
  daemon). A successor that finds the old port in use serves another port: the page cannot
  reconnect at its URL and shows the timeout, and `celetis daemon status` prints the new URL.
- A New intake, Assist, or Make visual program that exits 0 closes its tab (`hc run --rm`), on
  each platform.
  On macOS and Linux, the first press that makes the space of the repository starts its argv through the start form
  of the Herdr app, `"$@"; exec "$0" -li`, so that one tab keeps a shell after its program ends.
- On Windows, a tab has no shell after its program ends. A session tab keeps the line
  `<program> exited <code>. Press Enter to close this tab.` after each exit, also after exit 0.
  The wrapper argv holds the variables of the tab, so a process of the same user can read them
  while the tab is open, for example the token of the coordinator; `readTerminal` removes them
  from the foreground that the board reads.
- Two shapes of the REST reads of the board data (`nextBoard`) for each open PR are not checked
  against a live GitHub: a commit status list that is not empty, and a review list that is not
  empty.
- A `#<n> visual` tab whose command fails keeps its message and a shell, and its History row shows
  the turning icon (`The visual of #<n> is in the making`) until you close the tab.
- A `#<n> visual` session of an issue that is still open takes the place of the card of that issue
  while it runs, because the state of a session wins ("The cards").

Of the coordinator session (each case needs the Herdr tab `Coordinator`, which Go shows):

- A picker of the host that is no dialog, for example the picker of `/model`. The host reports no
  `blocked` status, so the view has no keys.
- A dialog that needs a free text or a sign-in.
- A host that reports no status: at the folder-trust dialog of Claude Code, at a start that hangs,
  or with a host version that reports none. The view stays `starting`, with no keys and no `end`,
  for as long as that lasts.
- A Codex dialog shows only when its approvals reviewer is `user`: with the default `auto_review`,
  Codex approves itself and never reports `blocked`. A Claude session in auto mode shows no
  permission dialog. The Codex choice `2` (persist a rule) was not driven in a lab.
- The dialog lines have the line breaks of the terminal and no colors. They hold the lines of the
  host itself around the dialog, and of a long dialog only its visible part.
- A Codex call shows when its item completes: the item list of the thread holds a call only from
  its end, so a long command shows no running call.
- The format of the Claude Code session record is no public contract, and it can change in any
  release. The server skips each row of an unknown form and logs the count, so a release that
  changes the known fields gives an empty or partial chat.
- Claude Code takes a tab of a sent message as 4 spaces. The daemon passes the tab to hc unchanged
  (the hc argv holds `\t`), and Codex keeps it, so the change is in the input of Claude Code. This is a
  decision of the maintainer of 2026-11-13 (#288).
- After Interrupt, Codex can keep a running command as a background terminal. hc then reports
  `working`, so the panel shows `works` until that command ends, and a second Interrupt changes
  nothing; the turn itself is aborted (the rollout records `turn_aborted`). This is a decision of the
  maintainer of 2026-11-13 (#288).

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
- With a gate that is `auto` in the main YAML, the run of a Run press goes on with that step in a
  new tab. Between two sessions the card is in Running with `Starting`.
