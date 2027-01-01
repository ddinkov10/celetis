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
- **Gate:** the rule of a pair of a lane and a step that says who starts it. `manual` is your press
  of Run, and `auto` is auto mode of the daemon. `triage` of an issue with no lane has one gate. The
  board starts no step by itself ([Gates](../../plugins/celetis/docs/workflow.md#gates)).
- **Daemon:** `engine/daemon.ts` of the engine. Its runs start the sessions of the steps and know
  how each one ended. The daemon serves the board in its own process, and the item `Daemon` shows
  its status (the field `daemon`).
- **Trunk:** the branch that the field `trunk` of `.celetis.yaml` names, else the default branch
  of the repository (`origin/HEAD`). The changed lines of a session
  count against the lane base of the session, or against the trunk when it names no base. The main
  checkout has the trust of the trunk; the branch of an issue is in a lane worktree.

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
- The installed `celetis` engine for New intake, Run, Resume, Assist, Accept, Make visual, and queue actions
  (the README of the plugin, "First install").
- herdr-core 0.1.19, with `hc` on `PATH` and its server that runs, for the session cards and each
  button.
- The Herdr app 0.1.18, with `herdr-app` on `PATH` and its window open, for New intake, Run, Resume,
  Assist, Accept, Make visual, Open shell, and Go.
- `gh` on `PATH`, logged in, for the issue data of a GitHub project. The board needs no GitHub
  credentials of its own. A project with the local tracker or the Plane tracker needs no `gh`. The read also needs `ps`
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
project.

**The port** starts at `board.port` of the main `.celetis.yaml`, or 4403. With no effective `PORT`,
the board tries each port on `127.0.0.1` from there through 65535 and keeps the first that it can
bind. Only `EADDRINUSE` advances the search, and a free lower port is not tried. When no port is
free, the start of the daemon stops with exit 6. The port stays fixed until the daemon stops. A
successor after a restart ("Open work during updates") gets the port of the old daemon in `PORT`:
it tries that port first, then searches from `board.port`.

A nonzero `Number(PORT)` requests that exact port with no search. Zero or NaN, also an empty or
nonnumeric string, means no override. An occupied exact port stops the start with the port-in-use
error, and each other bind error stops the start. Use an exact port when the origin must stay fixed:

```bash
PORT=4404 celetis daemon start
```

The daemon gives that `PORT` to its board only, not to a run or a landing.

**The start writes** the main checkout and the actual URL once to the daemon log, with the tag
`daemon`, after a successful bind. The URL of `daemon start` and `daemon status` is authoritative.

**A start that fails** stops the daemon before its takeover: it releases its lock `daemon`, and
`daemon start` prints the exit code of the daemon and the path of its log, and exits 6. The daemon
log has the cause. Before the spawn, `daemon start` refuses an error in the main `.celetis.yaml`
with exit 3. A port that cannot bind gives exit 6: the exact `PORT` of a start is in use (a
successor searches instead), every
automatic candidate is occupied, or the server cannot listen for another cause, for example
`PORT=99999`. [The master daemon](../README.md#the-master-daemon) gives each other refusal of
`daemon start`.

**The board runs in the main checkout only.** A lane worktree holds the files of a branch, which do
not have the trust of the trunk. `daemon start` starts the daemon in the main checkout from each
checkout, and removes each `node_modules/.bin` item from the `PATH` of the daemon. So the board
starts `git`, `gh`, `hc`, and `herdr-app` with no such item.

**Open work during updates.** The section `Updates` of Control has one update control. The states,
the labels, and the dialog are in `engine/board/page/update/state.ts` and `engine/board/update/`.

- **Check for updates** starts discovery. **Up to date** is the text of the row beside the button. It says that the installed engine, the
  registered plugins, and the Claude marketplace clone are at the configured target of each part.
  That target is the head of its branch for a part on a branch. For a plugin that follows a release,
  it is the newest release of the installed major. For the engine, it is `dist-tags.latest` of npm
  when that version has the installed major, else the newest published version with it. The board
  shows no notice of a new major, and its offer never crosses a major.
  A machine on two majors gives a failed check with the line of the stop. With a daemon on a trunk
  copy of a Celetis source, it also says that the daemon runs the checked remote trunk tip. It
  does not say that an open agent session has reloaded new code.
- **The trunk offer.** In a Celetis source checkout, a daemon on a trunk copy reads the remote trunk
  tip first in each check. When the daemon revision is a strict ancestor of the tip, the offer has
  one part, **Celetis engine**, from the daemon revision to the tip. The check of the installations
  then does not run. A tip that does not contain the daemon revision, or a failed read, gives a
  failed check with its line. When the tip equals the daemon revision, the check of the
  installations runs and decides. **Update and restart** on the trunk offer reads the remote
  trunk tip again. It installs the trunk copy of the offer only when the offer is still the tip.
  Else the click is refused with its line, and the next check offers the new tip. The control
  shows the update while the copy installs and waits for a running landing. Then the daemon
  restarts on it as a successor. A click while a landing runs is refused, because that landing
  restarts the daemon on its own tip, and the offer stays. When a landing lands a newer tip during
  the install, the daemon restarts on that tip. The page of the click then shows its recovery line
  after 60 seconds.
- The page reads the update status with `GET /api/update` (every 5 seconds while visible, every 15
  while hidden, every second during an update or a reconnect). That read answers the update view that
  the daemon holds in memory and does no remote discovery.
- A check approves no installation and does not refresh issues. The dialog is modal. It closes by
  the person or when the screen leaves Control, and a backdrop press does not close it. **Hide
  progress** does not cancel the update.
  Only the separate **Update and restart** decision approves an offer: one exact offer for one
  attempt, and the browser sends only the offer ID. A stale offer, a conflict, or a failure needs a
  new check and decision. The native update locks and validation also apply. The dialog of an offer
  that moves an engine from npm names the exact release: the version, the full revision, and the
  integrity.
- The daemon checks at its start and 10 minutes after each check that does not fail. A failed check,
  also a manual one, sets no timer. A check has a limit of 120 seconds and does not wait for issue
  or terminal reads. The page never retries a check or a start by itself.
- After an approved update, the daemon sends the start response, then validates the installed
  target: the link of the installed engine names the target, and the revision, source, and clean
  state of its folder are those of the target. A failed validation leaves the daemon running. Else
  the daemon stops as `celetis daemon stop` does and starts one successor process of the installed
  engine, which takes over the runs ([The master daemon](../README.md#the-master-daemon), "The
  restart"). The sessions stay in their tabs, and the page reconnects at the same URL and reloads
  once, when the target revision answers from a different runtime instance. A daemon that runs from
  a checkout does not restart.
- **Recovery.** The page allows 60 seconds to reconnect. A timeout keeps the old page with the
  recovery line of the server: run `celetis daemon status` from the main checkout, and
  `celetis daemon start` when no daemon runs. A page that loads after those 60 seconds drops the
  pending update, reads the board, and shows the server state in the update control. A stop of the
  daemon during the restart cancels the successor, and a failed start of the successor writes its line to the daemon log. **Check again**
  clears the pending start and requests a fresh check and decision. The update may have completed;
  the page makes no installation retry.
- Follow [Updates](../../plugins/celetis/README.md#updates) for an update from the terminal. An
  update waits only for another update: sessions and daemons can stay open.

**Restart needed.** A daemon that runs from a version folder of the installed engine reads the
installed engine at most once each 5 seconds, and a failed read keeps the last state. When the
installed revision differs from the revision of the daemon, and the last check result is
**Up to date** or a failed check, the control shows **Restart needed** within 10 seconds. An update
offer takes precedence, because its update restarts the daemon too. Nothing restarts the daemon
before a click on **Restart**, which sends one restart request. The daemon validates the installed
engine as for an approved update, answers with the revision that the new daemon runs, and restarts
as above. After 60 seconds without that revision the page shows **Restart needs attention** with the
recovery line. A refused restart leaves the daemon running, and **Check again** comes before a new
attempt. The page never sends a restart again by itself. A daemon that runs from a checkout never
shows **Restart needed** and refuses the restart request. The terminal restart
(`celetis daemon stop`, then `celetis daemon start`) stays available.

The server reads the page files at each request, but runs the server code and the issue read that
it loaded at its start. A native replacement can remove resources that open work still needs, so
reload or restart the affected work. Each Assist, Accept, Make visual, and New intake press reads the
installed engine again. After `celetis update`, the next such press runs the new engine with no
restart. A Run, Resume, Try again, or queue action goes to the daemon, which runs the engine of the
board. So a press never meets a daemon of another revision. A fresh session loads changed skills; an
open session does not. A change of `board.port` needs a restart of the daemon. A change of `gates`
in the main `.celetis.yaml` shows at the next read ("The data").

**Three values have no setting:**

- A lane worktree is `<main>/.claude/worktrees/<n>-<slug>`.
- The name of the space of the Herdr app is the folder name of the main checkout.
- The changed lines come from
  `git -C <folder> diff --shortstat --merge-base <base>`. It uses no optional locks (`engine/lib/process/git.ts`).
  `<base>` is `refs/remotes/origin/<lane base>` of a lane with a recorded base. With no record, it is
  `refs/remotes/origin/<trunk>` when the field `trunk` is set, else `origin/HEAD`.

**A prototype board with live data** runs the dev server of the board in the prototype checkout.
That checkout first runs the install command of [`AGENTS.md`](../../AGENTS.md#verify-gate), "Verify gate",
`scripts/worktree-setup.ts "$PWD"`. Then run this command from the root of that checkout:

```sh
BUN_RUNTIME_TRANSPILER_CACHE_PATH=0 DO_NOT_TRACK=1 bun --no-env-file --no-install --config=/dev/null --no-macros engine/board/dev.ts --board http://127.0.0.1:<port> [--port <n>]
```

`--board` is the URL of a running board. An example is the board of the master daemon. It accepts
only `http://127.0.0.1:<port>` or `http://localhost:<port>`, with no path. `--port` is the port of
the dev server, and the default `0` selects a free port. A bad argument prints one usage line and
exits 2. The server prints `board dev: http://127.0.0.1:<port>` when it listens.

The dev server bundles `engine/board/dev.html` and the page modules of that checkout, with hot
module replacement. An edit of a module that exports only components keeps the page state. An edit
of another module can reload the page. The server starts the Tailwind CLI of the lockfile in watch
mode, and it writes the stylesheet into `engine/board/dev/`, which Git ignores. It sends only a
`GET` or a `HEAD` under `/api/` to the board, and it refuses each other method with 405. So the
page shows the live issues and sessions, and a press changes nothing. A History row can link to
`/visual/<sha>`. The dev server answers 404 there, because it sends only `/api/` paths to the
board. The dev server serves no landing: `scripts/build.ts` still writes `engine/board/board.js`
and `engine/board/app.css` (ADR-0123).

## The data

The board reads its issue data in the process of the daemon. Each read validates the main
`.celetis.yaml` again and takes `gates` from it; the `CELETIS_AGENT` of the daemon selects no host.
The resolver gives each row its whole state. `Document` of `engine/lib/board-read/types.ts` holds
the document, `IssueRow` of `engine/lib/resolver/types.ts` holds a row, and `Board` of
`engine/board/types.ts` holds the reply of `GET /api/board`. The sources and their trust:

- **The workflow and the config.** The lanes, the steps, the stages, and the gates come from the
  workflow definition of the engine and the main `.celetis.yaml`. The page holds none of them.
- **The resolver, the locks, and the records of the daemon.** They give the state of each row:
  `starting` comes from the issue locks, `aside` from the set-aside record, and `stuck` from the
  no-progress record and the attempt record.
- **The tracker.** `gh` gives a GitHub project, git refs give a local project, and the Plane server of `plane.url` gives a Plane project. An issue whose
  line of the resolver is the epic line or the `wontfix` line has no row.
- **The agent state.** Each `GET /api/board` reads the effective agent order, the usage records, the
  usage-limit recovery records, and the wired hosts of `.celetis.yaml` again. The field `next` is the
  decision of a new default start, and a press uses only `next`. The field `starts` is the same
  decision for each step. The field `agents` says that the executable of an agent is on the `PATH` of the board. It also
  says that `agents.order` of the main `.celetis.yaml` lists the agent. It checks no sign-in, trust, plugin discovery, or host file, and
  starts no Git process. An agent that the project is not wired for has `available: false` and the
  cause `the project is not wired for <host>; to wire it, run /celetis:setup with <host> in an agent session of the main checkout`.
  The field `next` skips such an agent when the project is wired for another agent of the order. Else it names
  the first agent of the order, so a press refuses with its cause and does not wait. The field `starts` skips it when
  another agent can run the step and is wired. Else it names the first agent of the effective order. It never skips a preferred
  agent of `agents.steps.<step>` that the effective order includes, so the start of that step refuses.
- **The domains.** `domains` of the main `.celetis.yaml` gives the names, in the order of the file.
  `Document.domains` and `Board.domains` hold the names only. Each is `[]` with no list.
  `IssueRow.domains` holds the names of the list that the labels of the issue match.
  The match uses the case rule of the tracker.
  `Card.domains` copies it. It is null for a session with no issue, or with an issue that the board could not read.
  No domain field of a row, a card, or a History entry holds a name outside the list.
  The history items of an issue panel send each label name. The page gets no description text of the list.
- **Read at each response, not in the refresh:** `noRun` and `daemon`.
- **`noRun`:** a text while the main checkout is dirty or Git cannot read it, else `null`.
- **The trend files.** While the board runs, also with no page open, it writes one line every 5
  minutes to `<git common dir>/celetis/trend-samples.jsonl` and removes samples older than 7 days.
  The delivery read has a limit of 60 seconds, runs one at a time, and does not block a request. A
  failed read keeps the last `windows` and does not change `source.error`.
- **The Plane tracker.** The board takes the revisions of the issues from the field `updatedAt` of the full read, as with GitHub, and polls no ref. The read sends HTTP requests to the Plane server with the key of `PLANE_API_KEY` in the environment of the daemon, and starts no `gh`. A daemon that starts with no key in a Plane project exits 3. A change of the key reaches the daemon only when it restarts ([The Plane tracker](../../plugins/celetis/docs/issue-tracker.md#the-plane-tracker)).
- **The local tracker.** The board polls the issue refs once each second, with no optional locks (`git
  for-each-ref` on `refs/bugs/` in the main checkout). Each poll has a limit of 10 seconds. It selects the
  issues whose refs changed for a target read. A failed poll keeps the last good result. A write to
  a local issue reaches the page in about 7 seconds.

**One issue.** `GET /api/issue?key=<key>` reads one issue for the page, with a limit of 60 seconds. A
request whose `Sec-Fetch-Site` is there and is not `same-origin` is refused before any read (rule 3
of "The trust boundary"). The refusals of a bad key, and of an issue that is missing, refused for
its author, or a pull request, are in `engine/board/requests.ts` and `engine/board/perimeter.ts`.
The answer is `IssueView` of `engine/lib/board-read/types.ts`.

- With the GitHub tracker or the Plane tracker, `items` holds only the comments of trusted authors
  (`plugins/celetis/docs/issue-tracker.md`, "Trusted authors" and "The Plane tracker").
- `images` maps a blob hash to a `data:image/...;base64,` URL. The files of a local issue are the
  blobs that its create, comment, and comment-edit operations name, each a full hash of 40 or 64
  lowercase hex digits. The read reads only an object of the type `blob` of at most 10 MiB, and the
  blobs that it reads hold at most 32 MiB in total. A blob becomes an image only when it starts
  with the signature of PNG, JPEG, GIF, or WebP, and the images of the answer hold at most 32 MiB.
  A blob that is not an image counts against the budget too. A GitHub issue and a Plane issue have no files.

**The timelines.** `GET /api/timelines` reads the attempt records and the run records of
`<git common dir>/celetis/`. It starts no process. The answer is `Timelines` of
`engine/lib/board-read/types.ts`, and it has two forms:

- With no parameter, it holds three kinds of attempt, with no child agents. An attempt with no end
  is in it when a run record holds it. An ended attempt is in it when it ended in the last 7 days.
  An attempt with no end and no
  run record is in it when it started in the last 7 days. An issue with none of them is not in the
  answer.
- With `?issue=<key>`, it holds each attempt of that issue, of each age, with its child agents. An
  issue with no attempt gives `issues: []`.

Neither form holds a `not-started` attempt. An attempt with no end is `running` when a run record
holds it, else `unknown`. A record that is not valid is left out. A title comes from the last
issue read of the board, else it is `null`.

**The reads.** A full read reads the open issues, the open PRs, the timelines, and the reviews and
checks of the open lane PRs. It reads the children of each open epic with no open child in the list.
It reads the snapshot of an epic only when each of its children is closed. A selected read reads
only the selected issues and their PRs, and the parent of each selected issue. A 404 of a parent
gives no epic. It reads the parent of each selected issue with its timeline, and gives an open
epic parent its row. Both use the same row rules. A selected read replaces or removes the selected
rows. It also replaces the row of each parent that is an epic, is closed, or gives a 404. It keeps
the row of an open parent that is not an epic. A failed read of an epic, of its children, or of its
snapshot gives that epic no row. The other rows stay, and the daemon writes the line
`board: cannot read epic #<n>: <cause>` to its error output. Only an explicit 404 of the issue
request means missing; another request failure fails the batch.

- A read loads no file of the plugin, takes no plugin read lock, and checks no update policy, as the
  board start does not ("Start"). Each Run and Resume goes to the daemon, whose run makes its own
  check. Assist checks the policy before it starts the native host.
- One read runs at a time, with a limit of 60 seconds; the stop of the board stops it, and its `gh`
  process ends. A full request joins an active full read, or queues one after an active selected
  read. Before the first good document, targets cause only full reads. A failed full read keeps its
  targets; a failed selected read waits for another cause.
- When a read fails, the cards and the history of the last good read stay. The section `Board
  status` of Control shows `Cannot read:` with one line. That line is the first line of the config
  diagnostic, of the resolver `stderr`, or of the message. It can also be a line for a read that did
  not end in 60 seconds. With Plane, that line adds `: the Plane server limits the requests (HTTP 429); set a higher API_KEY_RATE_LIMIT on it` when a request still waits for the limit of the server at the 60th second.
  A selected-read error shows before a full-read error. A good selected read clears only its own
  error; a good full read clears both. Selected reads do not count as a full read for the 30-second
  Assist detection period.

**The queue view** holds the schema-5 record (null with no saved queue), the error of the queue
read, and the Add and Edit permissions. It has one item for each started issue, with its live owner,
its fresh next decision, its error, and its Continue and Retry permissions. With a live owner, a
dirty working tree or a landing is no error, because the live run can cause it. Each queue access
upgrades valid storage of schema 1 to 4 and keeps the unfinished order and the recorded host. It
archives the old bytes and starts no work. A live owner causes a refusal until it exits. Invalid or
unsupported storage stays an error, never an empty queue. A full read sends `POST /queue/reconcile`
to the master daemon. The request has a limit of 30 seconds inside the 60 seconds of the read. The
daemon reconciles the terminal members and starts each queue run that is due. It answers with the
queue of the document. With a refusal (for example during the takeover at the start of the daemon) or no answer
in time, the read uses the read view, writes nothing, and sends the request again at the next read.
A selected read sends it only when a selected issue is in the queue. A failed full read disables the
queue actions until a full read succeeds; a selected-read error alone does not. A failed read keeps
the last good list. The accepted order survives a reload and a restart of the daemon: the queue is a
saved record that each queue access reads.

**A row gets its `state`** by the first rule that matches. The stops of the resolver are in
[Resolving an issue's state](../../plugins/celetis/docs/issue-tracker.md#resolving-an-issues-state).

| # | The issue | `state` |
|---|---|---|
| 1 | has a lock that a live script holds | `starting` |
| 2 | has the stop `held` or `released` of the resolver, and no lane worktree that is dirty or that Git cannot read | `held` |
| 3 | is in the set-aside record | `aside` |
| 4 | has a lane worktree that Git cannot read | `blocked` |
| 5 | has a dirty lane worktree | `dirty` |
| 6 | has a newest attempt that failed in the step of its `run` line, or a row in the record for its `run` line (no progress, or a refused skip) | `stuck` |
| 7 | has `deferred`, `needs-info`, or `ready-for-human`, several lane labels, an open human step, a hotfix to land by hand, or the stop `epic-waits` | `blocked` |
| 8 | has a `run` line | `ready` |

`held` keeps the latest records of the engine login, and its `tip` is the commit of the one lane
branch, else `null`. The read computes no patch ID.

`blocked` takes its `reason` from the first match.
The order is that of the resolver. `type` is `null` with no lane label, with
two or more, or with `epic`. A row of rule 4 has the `reason` `cannot read the working tree`. Its act is
`Repair or remove the worktree <path>: <cause>`. It has no `path`, `step`, or effort.

`holdable` is true for a `feature` or `bug` row with the landing `merge`
and no active hold. The CI result and the review state of `pr` derive from the checks of the pull
request and the last review of each reviewer (`bucket` of `engine/lib/code-host/code-host.ts`,
`branchPull` of `engine/lib/resolver/resolver.ts`). A row of the stop `epic-waits` has `epicWait`: the
why, the count of closed children, and the count of all children. Each other row has a null
`epicWait`. The card of such a row shows a track with one segment for each child, the count
`<closed>/<total> closed`, and the sentence `Waits for its acceptance.` with the why. Its main act is
Accept, and the details sheet shows the why and the Accept button.

## Landed history

The tab History of the work views in Board shows the landed issues of the trunk. A full read, or a
selected read that finds a closed issue, reads History once; other selected reads keep it. With
GitHub, a full read starts History after the answer of the issue list, beside the timelines. So an
issue that lands during the read is in at least one of the two. A failed issue read stops the History
read. History is null until the first good document, and it follows the refresh, timeout, and failure
behavior of the active work, with no poller of its own.

- Each History entry has `domains`, with the same rule as a row. A GitHub project reads `labels(first: 100)` in the query that already reads the title. The count of requests does not change. The cache lines hold no label. A local or Plane project takes the labels from the issue that it already reads. A selected read that keeps History keeps the domains of its entries.
- The read walks back from the head of the remote trunk until it finds 20 distinct issues,
  reads 500 commits, or reaches the end. It keeps the traversal order and the newest occurrence of each issue, with no
  closure-time cutoff. History and the delivery read share a commit-to-issue cache,
  `<git common dir>/celetis/trend-cache.jsonl`, and ask GitHub only for the commits that it does not
  hold. A cache line that does not parse counts as absent.
- A direct Celetis Conventional Commit has an issue suffix. For a PR landing, the commit must match
  a merged lane PR's merge SHA, base branch, and repository identities. The lane issue number
  must agree with its `Closes #<n>` or `Refs #<n>` body reference. A nonempty PR association never falls back to
  the subject's suffix. Ambiguous or unsupported associations are omitted; request and
  malformed-data failures fail the entire read.
- The delivery read walks the commits of the remote trunk of the last 56 days and maps them to
  issues as History does. It counts each issue once, at its newest commit. A number that does not
  exist gives no History entry and no delivery count. Each other failure still fails the read, and
  a failed delivery read keeps the last good trends and does not fail the board document. The result is 8 windows of 7 days that end now, each with the count of its landings and
  the median days from issue creation to the landing commit.
- A project with the local tracker or the Plane tracker reads History and delivery from git and from its tracker, with no GitHub request. Its
  trunk is the field `trunk`, else it comes from `refs/remotes/origin/HEAD` of the main checkout, else from the branch of the
  main checkout, else `trunk`. Its tip is `refs/remotes/origin/<trunk>` when that ref resolves to a
  commit, else `HEAD`. History keeps only the commits whose message has a line that ends with an
  issue key in parentheses, and a key that the tracker holds, open or closed, makes an entry for the
  first commit of that key in log order. Its entries have no URL, except with Plane, where the URL of an entry is the URL of the issue.
- Display links allow only absolute HTTP(S) URLs with no credentials and no control characters.
  Titles and branch names stay text.

The list covers landings through both `merge` and `pr`. A closure alone proves no landing; an open
issue can be in both active work and history. Absence from 20 entries proves nothing about older
landings. A later revert does not remove the earlier event. A History row has no Run or Resume
action; Make visual and Open visual are in "The commands of the board".

## The cards

The placement has four columns: Needs you, Waiting, Running, and Idle. The page shows three columns,
Needs you, Running, and Idle, and `waiting` shows as a row of Needs you. The page also has a strip
of human sessions above the columns, and a landed-history panel. `place` of `engine/board/place.ts`
holds the rules of this section. The groups, the order, and the labels of the page are in
`engine/board/view.ts` and `engine/board/page/board/`.

**The slots.** A step session has a run row. It stays in Running while `classify` of
`engine/lib/slot/slot.ts` gives `works`. The host status can be idle, done, or error for less than
15 seconds. A session with no step (Assist or Intake) holds no slot. `place` adds the line of the
daemon to the board as `slots`. Each start has its `reasonOf` text.

**The sessions.** A session is a live terminal of herdr-core with all of these facts:

- Its folder is the main checkout folder itself, or a lane worktree or a folder in it: the folder of
  its foreground process, else the start folder of the terminal. A terminal of another folder, also
  a subfolder of the main checkout, has no card.
- Its host reports a status (OSC 7501), and the `app` of that status is the app name of a registry
  agent (`claude-code` for `claude`, else the agent name). A terminal with no status has no card.
- Its foreground process is that host, or Bun with the launch arguments of the engine and an entry
  `engine/intake.ts`, `engine/assist.ts`, `engine/visual.ts`, or `engine/celetis` of any engine
  version with `intake`, `assist`, or `visual` (the Windows board tabs), or, while the terminal has a
  link label, a process of `daemon.ts` or of `engine/celetis` with `daemon` (the Windows session
  tabs). In a session tab of a run, that process is the start barrier
  ([The session tab](../README.md#the-session-tab)). On Windows, the board reads the program argv
  inside the tab wrapper, so a tab of an older wrapper keeps its card. The foreground stays that argv
  until the tab closes. A shell whose host exited has no card, also when Codex left a `done` status
  in it. On Windows, a tab that holds after its program exits reports the status `idle` of the app
  `celetis-hold`, which is no host, so it has no card. The entry `engine/accept-epic.ts` and the command
  `accept-epic` count as `engine/assist.ts` and `assist` do.

The link label of the terminal, `celetis.link`, links a session to an issue: `#<n> <step>` gives the
issue `<n>` and the step, `#<n>` alone gives the issue only, and another label gives no issue. The
step word counts only when `flow.steps` names that step. The daemon gives each session tab, also a
resume tab, the link label `#<n> <step>`, and the tab of an assist run the link label `#<n> assist`.
A press that opens a tab sets the link label to the tab name (`#<n> assist`, `#<n> visual`): each
links the issue but gives no workflow step. A tab that you rename by hand links no session. A
session with no link label takes the name of its tab as its title. The time of a session state is
the time when the server first saw that state; `idle`, `done`, and `error` count as one state.

A session makes one card, from the status that its host reports. A session with no issue is a human
session, a tab that you started yourself: it has no card in a column, and the strip Human sessions
shows it. The first row that matches gives the column of a session of an issue:

| Status | Column | State on the card |
|---|---|---|
| Any status: the run row of the session has the state `stopping` | Running | `stopping` |
| `working` | Running | `works` |
| `blocked`: the host waits for an approval or an answer | Needs you | `waits for your answer` |
| `idle`, `done`, or `error`: the daemon checks or closes this turn | Running | `checks step` |
| `idle`, `done`, or `error`: the agent is ready for the next prompt | Needs you | `turn ended` |

A run row can have a `failure`, in a state other than `stopping`. Its session then makes a `failed`
card in Needs you only while the failure stops the session. Else the failure does not count: the card is the
one of the same session with no `failure` in its row. As each session with a
run row, it shows `works` in the first 15 seconds of an ended turn or a dialog. A `checks step` card
stays. The first row that matches decides:

| Status | The failure |
|---|---|
| `working` | Does not count |
| `blocked` for an approval (`permission`) or an answer (`question`) | Does not count |
| `error`, or `blocked` for a sign-in (`auth`) or for an unknown dialog | Stops the session |
| `idle` or `done` for less than 15 seconds | Does not count |
| `idle` or `done` for 15 seconds or more, or with no known time | Stops the session |

Each board request, also a local one, reads the private step-end record of the daemon from the
common Git directory, with no GitHub request. The record does not count after a definite end of its
daemon. It counts only for the recorded terminal and its hc `turn`. A later turn starts with no
verdict, even when the board missed its working state. Missing, invalid, unreadable, or stale
evidence keeps the ordinary wait. A dialog always wins. A resume session has no completion watcher.

The state of a session wins over the state of its issue, and an issue with a session has no card of
its own. Two sessions of one issue make two cards.

**The coordinator session.** The terminal that the coordinator record of the daemon names
([The coordinator session](../README.md#the-coordinator-session)) has no card and is no item of the
strip Human sessions. Another tab with the link label `Coordinator` stays a human session. The host
of the coordinator session still counts as in use in the agent order. Each `GET /api/board`, also a
local one, gives `coordinator` (`CoordinatorView` of `engine/board/types.ts`) from the `hc` terminal
list of the same request. The first row that matches gives the state:

| State | Rule | `actions` |
|---|---|---|
| `none` | The daemon holds no coordinator record, or a good list does not hold the terminal of the record and `hc get` of it says that it finished or is gone | `open` |
| `starting` | The terminal reports no status | `go` |
| `dialog` | The status is `blocked` | `key`, `go` |
| `works` | The status is `working` | `say`, `interrupt`, `go` |
| `turn-ended` | The status is `idle`, `done`, or `error` | `say`, `end`, `go` |

The type `CoordinatorView` ties `actions` to `state`, so the compiler refuses another combination in
typed code and in typed tests. It does not check a `Pick` of the view,
`Object.assign`, untyped JSON, or a value with a cast.

A failed `hc ls`, or a record terminal that the list does not hold while `hc get` does not say that
it is gone, keeps the last view and sets `error` to the cause. With no good read yet, for example
after a restart of the daemon, the page keeps the state that it shows, marked not current. No read
sees a live session with no record during the takeover
([The start](../README.md#the-master-daemon)). The daemon checks the same table before each act.

**The issues.** Each row with no session makes one card, from its `state`:

| `state` | Column | State on the card |
|---|---|---|
| `starting` | Running | `Starting` |
| `aside` | Idle | `set-aside` |
| `dirty` | Needs you | `dirty tree` |
| `stuck` with `failure` | Needs you | `failed` |
| `stuck` | Needs you | `no progress` |
| `blocked` | Needs you, or Waiting when `rowHold.place` is `waiting` | the `reason` |
| `held` | Needs you | `held` |
| `ready` | Needs you when `started` or `urgent`, else Idle | `next <step>` |

- A row whose live run waits because every included agent is limited makes a card in Needs you, in
  the group `Paused by usage limits`. Its main button opens the agent order, which has its `Try again`
  button. A recovery record whose daemon definitely ended adds a warning to the card of its row.
  Run then starts the step again. A failed read of the daemon keeps the wait.
- Land of a `held` card sends the head and the patch that the card shows, and the daemon refuses a
  mismatch. Land is disabled when the `tip` of a `held` row is `null`, because the board cannot read
  the tip. A `tip` that differs from the `head` gives a warning and keeps Land enabled, because the
  daemon checks the content. Discard asks a question first. Both buttons send
  nothing while a Land or Discard press runs, or while the daemon runs or queues the landing.
- The card menu has Hold landing when the row is `holdable`, also on a session card and with a dirty
  main checkout.
- A `failed` card offers Resume or Start fresh by `failure.actions`; a `codex` attempt has no Start
  fresh. A session card is `failed` too while the `failure` of its run row stops its session. It then has
  no actions while a retry waits. An issue card has no actions while a press of its issue is
  open or `noRun` is set.
- A `failed` card states `failure.summary`, one plain sentence for the cause, and keeps `failure.detail`
  as its tooltip and in the details sheet. It shows at most one button and the menu: the first act. The
  order is the failure acts, then Go, then Run again. It has no run menu and no Set aside or Stop
  button: those acts are in the menu. While a menu act waits, its status line shows the
  busy word of the act, such as `Starting`, `Focusing`, `Setting aside`, or `Stopping`.
- Set aside shows on a `no progress`, `failed`, or `dirty tree` card while its issue press is open.
  Stop shows on a session card only while the run row of its issue has its terminal, the row state
  is `running`, `waiting`, `checking`, or `stopping`, and the issue has no landing row. It is
  disabled for a `codex` run and while the row state is `stopping`. A session that a person started
  in a terminal has no Stop. A card whose run row ends with the line of a Stop that did not close
  the tab shows that line as its warning. A `starting` card shows the same warning when a run row of
  its issue has the `outcome` `stopped` and its reason ends with the act of a Stop that the daemon
  cannot prove: the issue lock stays after that Stop, so the card stays in Running.
- The `effort` of a `ready` row is its model and its level, each with a source: `decided`,
  `pinned` (by the config), or `default`. The step before the started step in the lane decides a
  `decided` value. For the first step, `triage` decides it.
- Open agent sends no agent choice. It is disabled with its cause when the agent that `next` names is
  not available (not on `PATH`, or the project is not wired for it), or every included agent that the project is
  wired for is limited. With a `noRun` text, the page shows that text above the columns and permits no Run,
  Resume, or Assist.
- The step bar of the details sheet shows the list of `flow.lanes` for the `type` of the card. A card
  whose step is not in that list, for example at `triage`, has none.

The type `Card` ties `run`, `resume`, `assist`, `go`, and `aside` to `state`, so the compiler refuses
another combination in typed code and in typed tests. It does not check:

- raw JSON, a value with a cast, `Object.assign`, or a probe outside the compile;
- `undefined` in a patch, or a write through a type with no `readonly`;
- the other fields of a card, and its column;
- the relation between two permitted fields;
- the mock answers and the views other than `Card` and `CoordinatorView`.

**The card.** A card shows, from the top:

- the title, on at most two lines, with a dot for an unread change;
- the sentence of the cause and the retry time of a `failed` card;
- the track of an epic with `Waits for its acceptance.`, a start note, and the PR chips;
- the act line;
- the warnings, and the panel of a `held` row;
- one line with the facts at the left, and the buttons and `⋯` at the right.

`cardFacts` of `engine/board/facts.ts` gives the facts, in this order:

- The state with its mark. A card with no state shows `Next: <step>` or `No step`. A card in a group
  whose heading says its state shows none: a wait for a dialog, and a blocked row of Waiting. A
  Waiting card shows its state in the neutral tone.
- The step, when the card has a state.
- `#<n>`.
- The age, except on a `Starting` card.

One fact is an exception: a card with `Next: <step>` says `waits for your Run` when auto mode is on and the
gate of that step is not `auto`.

The act line follows the kind of the act (`actKind`):

| Kind | The card shows |
|---|---|
| `path` | The path, with `Copy the path` |
| `land` | `Its change waits for a landing by hand. Open the details for the command.`, with no command |
| `sentence` | The text of the act, but not in Waiting and not on a `held` card |
| Any other | Nothing |

The buttons are the failure buttons, then the main button of a card that has one. Only the first
button of a card of Needs you is filled. The button `⋯` (`m`) opens the card menu. The menu holds
each act of the card, also Set aside, Stop, and a run with another agent. It also holds Hold
landing, Show the details, Open the issue, and Copy the path. The details sheet shows the agent,
the changes, and the folder of a session, and the step bar of the lane. With no session, it shows
the model and the effort with the reason for them. The card shows none of these.

**The order.** Needs you has the urgent cards first, then the dialogs, then the longest wait first.
Waiting has the lowest issue number first, grouped by `rowHold.group`: the group of the lowest open
blocker first and `deferred` last. A `dirty`, `stuck`, `aside`, or `starting` card keeps its place,
also when its row is deferred. Running has the newest first. Idle has the newest created issue first
with the local tracker, and the highest number first with GitHub or Plane. In Idle, and in each Pipeline
stage for its Idle cards, the cards of one epic take one group row; Needs you, Running, and Not in
a step never group.

**During a press** of Run, Resume, or Assist, the page moves the card to Running at once, with the
state `Starting`, while the board sends the request or opens the tab. It keeps its step in Pipeline;
Assist keeps a null step and stays in Not in a step. Run, Resume, and Assist share one reservation
for the issue in the server, so a second press from any browser client gets 409. The reservation of
Assist ends when its tab starts or the operation fails. The reservation of Run and Resume ends at a
session of the issue, at a `failed` feedback, or at a refusal. A refusal of the daemon is 409 with
its line: the card ends `Starting`, and no reservation stays. A press has no unknown outcome, and no
automatic launch retry occurs. A newer press cannot receive the feedback of an older press.

After the daemon accepts a Run or Resume, the board follows the run ID of the answer at each
placement (`launchMatches` and `place` of `engine/board/place.ts`). A session of the issue in the hc
list gives the session card and ends the reservation. A status of the daemon with no row for the run
ID, or with an `outcome` (each outcome counts, also `closed` or `gate` with code 0), gives a `failed`
card with its reason, else the last `line` of the run, and ends the reservation. A row with a
session clears the feedback. Else the card stays `Starting` with no warning. Each `failed` feedback
also selects a read of the issue, so the card leaves `Starting` at that read. A daemon read that
started before the answer, or before the last read that counted, does not count. A new daemon process
has no row of an old run, except a run that it takes over with the same run ID.

Assist keeps its 30-second detection period. When it ends, the next nonlocal request reads the
issues again. With no session, Assist shows a line that tells you to check the terminal before you
start again. A blocked row matches Assist feedback only with a null step. A session always wins. The
page uses no read that started before the request ended, and an older read never replaces a newer
one.

## The commands of the board

One row for each press or read. The request bodies are the Zod schemas of
`engine/board/requests.ts`, and the conditions and the refusals of each press are in
`engine/board/presses.ts`. Run, Resume, Try again, Set aside, Stop, Land, Discard, and each queue
action are requests of the master daemon. The board opens no tab and starts no terminal for them,
and the daemon opens any session tab.

| Press or read | What the server does |
|---|---|
| The data of the issues | The read of "The data", in the process of the daemon, with a limit of 60 seconds. |
| The Timeline tab of an issue | `GET /api/timelines?issue=<key>` ("The timelines") each 5 seconds while the tab shows and the page is not hidden. It changes nothing. |
| The chart of Throughput | `GET /api/timelines` ("The timelines") each 5 seconds while Throughput shows and the page is not hidden. It changes nothing. |
| Run | One `POST /run`. The daemon opens the session tab `#<n> <step>` in the background. A `Run at <level>` entry sends the level. |
| Resume | One `POST /resume`. The daemon checks the saved session and opens the session tab as for Run. |
| A queue action | One `POST /queue/action`. The answer is the persisted `QueueView`. For a new wake, the daemon starts each due queue run in the same request. |
| Try again in Control | One `POST /retry` ("Retry of a usage-limit wait"). |
| Set aside | One `POST /aside` with the issue number. It opens no tab. |
| Stop | One `POST /halt` with the issue number and the terminal of the session. The daemon ends the session and sets the issue aside. |
| Land | One `POST /held-land` with the issue number, the head, and the patch of the card. The daemon writes `## Released` and runs the landing ([The master daemon](../README.md#the-master-daemon), "The requests"). |
| Discard | One `POST /held-discard` with the issue number. The daemon pushes the lane branch, closes the issue as `wontfix`, and removes the worktree. |
| Hold landing | The fixed command `issue <n> hold` of the installed engine, in the main checkout, with no agent in its environment. |
| Bring back | The fixed command `issue <n> undefer` of the installed engine, in the main checkout, with no agent in its environment. The server accepts it only for an issue in the group `deferred`. |
| New intake | A focused tab `Intake` in the main checkout. The current default host asks for the request, then enters `celetis:intake` with the answer. The button creates no issue and starts no run. |
| Assist | A focused tab `#<n> assist` in the main checkout, with the Assist argv. |
| Accept | A focused tab `#<n> accept-epic` in the main checkout, with the Accept argv, for a blocked card that holds `epicWait`. The argv is the command of the engine, then `accept-epic` and the number. The session runs `/celetis:accept-epic #<n>`. |
| Make visual | A focused tab `#<n> visual` in the main checkout, with the Make visual argv, for a History row with no page. The command makes `.celetis/scratch/visuals/<sha>.html` of the main checkout. |
| Open shell | A focused tab `#<n> shell` in the `path` of a `dirty` row, with no argv: herdr-core starts the shell of the machine. |
| Go | `herdr-app do pane.focus --terminal <id>`, then a change to the Herdr app window. Go also takes the terminal of the coordinator record in each state of the session, when that terminal is no session of the list. |
| Coordinator, state `none` | An open of the coordinator session by the master daemon, with the default agent order, in a quiet tab. |
| A message, a key, Interrupt, End session | One act of the master daemon for the terminal of the coordinator record. |
| The chat of the coordinator session | `GET /api/coordinator` ("The chat of the coordinator session"). |
| One issue | `GET /api/issue` ("The data"). |

**The requests of Run and Resume.** The fixed adapter gives each press as one request, with fixed
fields only, to the master daemon in the same process. The daemon parses and answers it as a socket
request ([The master daemon](../README.md#the-master-daemon), "The requests"). The board sends no
environment and no model, so the model of the start keeps its source. The daemon checks `hc` and the
Herdr app before it answers. A refusal of the daemon gives 409 with its line, also before the
takeover of its start ends. The page and the server wait for the answer with no timeout.

**The acts of the coordinator session.** The fixed adapter calls the daemon in the same process, with
no path of the socket ([The coordinator session](../README.md#the-coordinator-session), "The board
acts"), and takes no terminal for an act. It parses each answer as external input. A refusal of the
daemon gives 409 with each line of its text, cleaned by `cleanLines` of `engine/board/requests.ts`. A
call that ends with no valid answer gives 409 with the line of an unknown outcome, never a success.
One act of the coordinator runs at a time for one board. The server checks only the shape of a text;
the daemon checks the text (rule 2 of the coordinator rules in "The trust boundary").

**The argv of a press.** The adapter reads the installed `celetis` engine at each press of New intake, Assist,
Accept, Make visual, Hold landing, or Bring back. It also reads it at each replacement of the agent order. Its command
is `<base>/.local/bin/celetis`, or `<base>\.local\bin\celetis.cmd` on Windows, where `<base>` is
`CELETIS_HOME` or the home folder. The read refuses an entry that is not the file `engine/celetis`
of a version folder, and a command path with a control character. After `celetis update`, the next
press starts the new engine. Each argv has fixed items, and no shell reads it as a line. Its first
item is the command of the engine. Assist and Accept add `assist` or `accept-epic` and the number.
Make visual adds `visual`, the number, and the full commit hash of the History row of that number.
New intake adds `intake`. The engine supplies Bun and its isolation flags. The agent
order uses one fixed control command, `agents replace`, with no `CELETIS_AGENT` in its environment;
the adapter parses its output as external input.

On macOS and Linux, the new terminal starts the argv in a login shell of `$SHELL` (else `/bin/sh`)
with `hc run --rm`, in this form:

```text
<shell> -lic '"$@" || exec "$0" -li' <shell> <argv>
```

A program that exits 0 closes the tab. A program that fails leaves the tab open with its message and
an interactive shell. On Windows, the argv starts with the Bun of the board, its isolation flags,
and the engine entry of the read, in place of the command, and the board does not run the `.cmd`
file. A tab wrapper, started with `bun -e` and the isolation flags, starts the argv with no shell,
and sets `BUN_RUNTIME_TRANSPILER_CACHE_PATH=0` and `DO_NOT_TRACK=1` in the environment of the
program. Before that, it records its incoming `DO_NOT_TRACK` in `CELETIS_PERSON_DO_NOT_TRACK`, as `=`
and the value. The pairs of the tab request apply after these values. A program that exits 0 closes
the tab. A program that fails, or that cannot start, keeps its output and a line that asks for Enter
until Enter; then the tab closes.

**The agent order.** The section `Agents` of Control shows the effective agent order. It writes
each edit to the local order of `.celetis.local.yaml` ([Agent selection and model
setup](../../plugins/celetis/docs/configuration.md#agent-selection-and-model-setup)). New
default work uses the first included agent that the project is wired for, with no confirmed usage block.

- An independent Run with no choice sends no agent, and the daemon run selects from the effective
  order of the step. It puts the preferred agent of the step in `agents.steps` first when the effective
  order includes it ([Agent selection and model
  setup](../../plugins/celetis/docs/configuration.md#agent-selection-and-model-setup)). An explicit
  choice of the card pins that start, also when the agent is limited, and does not change the order.
- Run on a started issue of a queue paused at a `manual` gate uses Continue for that issue, with the
  saved queue choice. An explicit host is refused when the saved choice is default or names another host.
- Resume sends only the issue number. The daemon run selects the host and the exact ID of the
  saved record, also after the agent order changes. Assist also sends only the issue number.
- A `Run at <level>` entry sends no agent and sends the level as `effort`. The daemon run starts that
  step at that level once ([The start of a step](../README.md#the-start-of-a-step), "The model and
  the effort level"). The entry writes no decision on the issue. A started issue of a queue paused
  at a `manual` gate takes no level: the queue starts its step at the start pair.

**New intake is independent of issue reads.** Each press reads the effective order and the usage
records. It checks the executable and the wiring of the first eligible host and the current engine. Then it opens
a focused `Intake` tab with no `--agent`. It does not wait for or start an issue read, and it uses no
queue or issue locks. One pending reservation in the daemon refuses concurrent intake requests. A
lost response has no exactly-once guarantee. Success means that the terminal started, not that the
host is ready.

The run of a press lives in the daemon: `celetis daemon status` shows it. With the default `manual`
gates, the run of a Run press ends with its one session. No control of the board and no command
stops a run. `celetis daemon stop` stops the daemon and detaches every run, and a session whose
start barrier the daemon released stays open ([A stop of a run](../README.md#a-stop-of-a-run)).

**The new terminal.** New intake, Assist, Accept, Make visual, and Open shell start their terminal with
`hc run --bg --no-parent --no-notify --rm`. The terminal has the link label `celetis.link=<name>`. `--no-parent`
keeps the session alive when the board itself runs in an hc terminal that ends. Assist, Accept, and Open
shell first read the sessions as a request that is not local does; Make visual reads only the
terminal list. When `herdr-app ls` fails, for example when the Herdr app does not run, the press is
refused and no terminal starts. The terminal opens in a new tab of the first local space whose name
is the folder name of the main checkout, and the current tab keeps the focus. When no space has that
name, the Herdr app makes a space `celetis-<UUID>` in the background, and the board names it with
the folder name when it shows within 10 seconds. The board waits up to 5 seconds for the tab of the
new terminal and renames it; the link label still links a tab that does not show in that time. The
board starts one press at a time, so two presses make one space. A focused press then runs
`herdr-app do pane.focus --terminal <id>`, which also brings a space that is not active to the
front.

**The reads.** While the page is in view, it asks the server each 5 seconds. While its tab is
hidden, it asks each 15 seconds with `?local=1`, so the tab title, the tab icon, and the
notifications stay true. Hidden tabs share one answer: the server uses the answer to `?local=1` again
for 10 seconds. Each second, also with no page open, the server checks the local refresh
hints, and for a local project it polls the issue refs ("The data"). A new valid hint selects its
issue for the next batch. A hint holds no issue data and authorizes no action.

- A session card that disappears selects its known issue. The causes of a full read are in
  `engine/board/reads.ts`. Assist waits for an active read, then starts a fresh full read, and it
  refuses a failed fresh read, also when the last good document still has the blocked issue.
- The five-minute timer counts from full-read starts, and selected reads do not postpone it. A full
  read recovers each GitHub or Plane edit that has no local hint. Each issue write of the engine gives a
  hint: each `celetis issue` act that writes, the `epic` act for each child, and a landing. An edit
  on the GitHub website or from a shell outside a session, and a `feedback` write to another
  repository, give no hint.

The server also starts read-only `hc` commands with no shell: `hc ls --json` at each request, `hc get`
for each live terminal, and `hc read` of the screen of each session at each request that is not
local. It runs `hc get` of the terminal of the coordinator record when the list does not hold it: a
terminal that finished or is gone gives `none`, and each other answer keeps the last view.
`codex --disable plugins app-server --stdio` is one process in the main checkout from the first read
of a Codex coordinator record until the board closes, with the clean environment of the board, pipes
for its standard streams, and no other open file of the board. The server sends it only `initialize`,
its `initialized` notification, and `thread/items/list`.

Each request also gives each History row its `visual` state (`VisualState` of
`engine/board/types.ts`). The page file is `.celetis/scratch/visuals/<sha>.html` of the main checkout.
A regular file gives `ready`, and a Make visual press in this board process gives `starting`. A live
terminal with the link label `#<n> visual` gives `making`. A partial page, a symbolic
link, and a terminal of another folder give no state.

**The chat of the coordinator session.** `GET /api/coordinator?since=<revision>` gives the view, the
chat, and the dialog (`engine/board/chat/chat.ts`). It is a read: it types, presses, starts, ends,
resumes, and interrupts nothing, and it never writes to the record of the host. One read runs at a
time. The page sends no path and no session ID. The state of `view` comes from one `hc get` of the
terminal of the coordinator record, as in "The cards".

- The session ID comes only from the field `session` of the coordinator record of the daemon. An ID
  that is not a valid session ID of its host gives `chat: null` and an `error`, and the server builds
  no path and sends no request. A valid ID of an OpenCode record gives `chat: null`, and the server
  reads no record of the host. For Claude Code, the server reads `<id>.jsonl` in the folders of
  `projects/` under the config home of the engine, and only its new full lines at each read. It
  follows no symbolic link and reads no file outside `projects/`. For Codex, the server reads the
  thread with `thread/items/list` from the `codex app-server` process above.
- In `dialog`, `hc read` gives the visible screen as `dialog.lines`, cleaned as the screen of a
  session card is, but with no line limit, with each run of empty lines as one empty line, and with
  the leading white space and the tabs of each line. In each other state, `dialog` is `null`.
- A read that adds or changes an event, or a change into or out of `dialog`, gives a new `revision`,
  and a request whose `since` is the current revision gets `entries: null`. In `dialog`, the last call
  with no result has the state `waits`, from hc, never from the record. A new session ID starts a
  new conversation.
- With `tail=1`, a request whose `since` is one of the last 32 revisions gets `from` and the entries
  from that index. Each other request gets the full list and no `from`. The page adds a tail only to
  the revision that it asked with, and it reads the full list after a loss of that revision.
- A failed read of the record keeps the last entries and `readAt`, and `error` gives the cause; it is
  no end of the session. A failed screen read keeps the last dialog lines with their `dialog.error`.
  A failed `hc get` keeps the last view with its `error`.

**The presses.** The page sends each press as a POST with a JSON body of exact fields, which the Zod
schemas of `engine/board/requests.ts` check. The body limits and the status of each refusal are in
`engine/board/perimeter.ts` and `engine/board/presses.ts`. The server refuses a press, sends no
request, and starts no terminal, unless the card of its issue allows the press and no press of that
issue is active. A Retry of a usage-limit wait carries the wait ID: the server checks only its shape,
and the daemon refuses a stale or finished wait or a run that no longer runs. It also refuses a
Retry when it cannot read the daemon of the wait.

A queue action goes through the fixed adapter to the daemon, and the daemon validates it. The HTTP
response is the persisted `QueueView`, and it does not wait for History or a session. The board
writes no queue record. A refusal returns 409 with its line, and the board does not send the queue
action again. When a queue run ends before it starts its issue, the daemon saves the failure in the
entry of that issue. The queue panel shows it with Try again for that issue. A stop of the
daemon during the request leaves the entry in `starting`, and the next daemon starts it. A Continue
or a Retry acts only on its own issue. A refresh carries no wake: its reconcile request starts each
due queue run in the daemon. The live owner of an entry proves that a queued issue runs.

Assist accepts every resolver reason whose card is `blocked`, opens assistance for the human action,
and starts no workflow step. Accept follows the same path through `POST /api/accept-epic` with the issue number. It accepts only a blocked card with `epicWait` and refuses another card with `#<n> has no epic that waits for its acceptance`; Assist refuses a card with `epicWait`. The command `accept-epic <n>` reads no issue state. For Make visual, the server takes the full commit hash only from the
History row of that number in the last good read, makes no fresh read, and checks no `noRun`. A
second press of a number while its Make visual press runs is refused; this mark is separate from the
Run, Resume, and Assist reservation. A 200 response means that the tab opened, not that the host
resolved the block or the page exists. A later refusal of the command stays in that tab.

Run, Resume, Assist, and Make visual also refuse when a check fails; read-only `hc` calls can come
before the refusal. **The engine** of Assist and Make visual: no installed engine gives a line that
points to [First install](../../plugins/celetis/README.md#first-install). **The saved session of
Resume:** the daemon refuses a missing or invalid record, or a record with no verified session ID.
**The agent:** an explicit Run choice must be a registry agent. With no choice, the server reads the
effective order and the usage records again at the press. It never uses a host that the page showed. An
agent that is not on `PATH`, or that the project is not wired for, gives a line that names it, and no other host is tried. When every
included agent that the project is wired for is limited, Assist and Make visual refuse with the blocks; a
default Run is accepted, and its run waits. When the project is wired for no included agent, a press with no
agent choice refuses with the cause of the first one and does not wait.

The agent order is replaced through the fixed adapter with the version that the page read. A stale
version returns the latest order and writes nothing. The request writes only `.celetis.local.yaml`
of the main checkout, which is not committed, so it changes no tracked file.

Each refusal of the server is a one-line error that the page shows in a toast. Each 500 answer, each
502 answer, a failed queue launch, and a failed update or restart also add an entry to the event
record of the user ([The event record](../README.md#the-event-record)).

The update routes (`engine/board/types.ts`, `UpdateResponse`) are independent of issue and terminal
reads. The start route consumes an available offer before any change. The restart route validates the
installed engine, then the daemon restarts. It refuses a daemon that runs from a checkout and an
engine that fails the validation (the daemon then keeps running), and it refuses during a stop or a
restart, so two restart requests start one restart. The POST routes use the same Host, Origin, JSON
content-type, body limit, CSP, and JSON responses as the other board actions. The start and the
restart responses finish before this board closes for activation.

**Retry of a usage-limit wait.** The daemon wakes the live run that owns that wait for one bounded
attempt cycle and starts no run. The board does not send a Retry again, and a repeated Retry of a
pending wake changes nothing.

## The trust boundary

A Run press is one request with fixed fields to the master daemon that serves the board, in its
process. Twelve rules hold for the server and the page:

1. The server listens on `127.0.0.1` only.
2. It refuses, with 403, a request whose `Host` is not `127.0.0.1:<port>` or `localhost:<port>`.
3. It refuses, with 403, a POST whose `Origin` is not `http://` and that `Host`, or whose content
   type is not `application/json`. It refuses, with 403, a `GET /api/issue` or a
   `GET /api/timelines` whose `Sec-Fetch-Site` is there and is not `same-origin`, before it reads
   data. A navigation, an image GET, and a
   no-cors GET of another page carry no `Origin`, but carry `Sec-Fetch-Site: cross-site`. So in a
   browser that sends `Sec-Fetch-Site`, another page cannot make the issue read spend the `gh` quota
   or read the blobs. A browser that sends no `Sec-Fetch-Site` gets the answer, which another page
   cannot read, but the read of such a GET runs and can spend the `gh` quota.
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
   parses a key of a board document. It uses the grammar of the tracker in the field `grammar` of
   that document. `GET /api/timelines` takes at most one `issue` parameter. It accepts that parameter
   only when the grammar of the tracker accepts it.
6. The page sends an issue key, a session id, a selected Run agent, a selected Run effort level, a
   strict queue action, an agent order with the version that it read, a usage-limit wait ID, the
   issue key and the session ID of a Stop, the issue key and the session ID or `null` of a Resume or
   a Start fresh of a failed card, an opaque update offer ID, or the issue key with the head and the
   patch of a Land. It never sends a command, an installation path, or a usage observation. For the
   coordinator session it sends what the coordinator rules below permit. New intake and
   **Restart** send only an empty object; the daemon reads the installed engine itself. Resume,
   Assist, Accept, Make visual, Set aside, Discard, Hold landing, and Bring back take only the issue key.
7. An id of an answer of `hc` or `herdr-app` (a terminal, a space, a tab) goes into a command only
   when it has only letters, digits, `_`, `:`, `.`, and `-`, and does not start with `-`. An absent id
   goes into no command.
8. The server starts `hc`, `herdr-app`, `git`, and the `codex` app-server of the coordinator read
   with no shell. The issue read starts `gh` (only for a GitHub project), `git`, and, on macOS and
   Linux, `ps`. The status read of a placement starts `ps`. The ref poll of a local project starts
   one fixed `git for-each-ref` argv. The issue view of `GET /api/issue` starts `gh` (only for a
   GitHub project) and `git`, also one `git cat-file --batch-check` with the full hashes that the
   operations of that issue name, and `git cat-file blob` for each such blob. None of them uses a
   shell. The read of `GET /api/timelines` starts no process.
9. For issue and session data, it runs `git` only in the main checkout or in a lane worktree. The
   `git diff` of a session, the ref poll, and the `git cat-file` of the issue view run with
   no optional locks (`engine/lib/process/git.ts`). They write nothing. The ref poll and the issue view run in the main
   checkout. Update workers also validate the native plugin and engine installations. For an engine
   that follows a release, they read the npm registry and check the package document, the tarball,
   and the release tag of the fixed source before any write (ADR-0138). The trunk read of a Celetis
   source runs `git fetch -q origin <branch>`, `git rev-parse`, and `git merge-base --is-ancestor`
   in the main checkout, where `<branch>` is the branch of the main checkout. Unlike the reads
   above, its fetch writes in the git dir: the fetched objects, `refs/remotes/origin/<branch>`,
   `FETCH_HEAD`, and the automatic maintenance of `git fetch`.
10. Open shell refuses a path that is not under `.claude/worktrees/` of the main checkout.
11. The server writes nothing in a product working tree, except the order replacement: its fixed
    `agents replace` command writes only `.celetis.local.yaml` of the main checkout. The trend sampler and the delivery read
    write only `trend-samples.jsonl` and `trend-cache.jsonl` in `<git common dir>/celetis/`. An
    approved update changes only the validated native plugin and engine installations. For an
    engine that follows a release, it writes only after the checks of rule 9: it unpacks the package
    into a staging folder in `versions/` of the engine, runs the frozen install with
    `--ignore-scripts` there, writes the record `.celetis-package.json`, renames the folder to
    `versions/<revision>`, and then points the launcher at it. For a part that follows a release, the
    update also moves the source of the plugin to the new release tag: it writes only the `ref` of
    `extraKnownMarketplaces.celetis.source` in the Claude user settings, and it removes and adds the
    `celetis` marketplace record of Codex with the same source. The `claude plugin marketplace add`
    of that move then writes the user settings again, and the record `celetis` of
    `plugins/known_marketplaces.json`, with the same source and that ref. An approved trunk offer
    installs the trunk copy of its exact revision into `<git common dir>/celetis/versions/` with the
    install of the trunk copy, then restarts the daemon.
12. The page writes each text of the data, of a terminal screen, and of an error as text, never as
    HTML. It renders the body and the comments of an issue with `react-markdown` as React elements:
    HTML of the data is skipped, a link keeps only an `http:` or `https:` URL, and an image renders
    only from a `data:` URL of the issue answer. Its Content-Security-Policy allows only its own
    files (the page, `theme.js`, `board.js`, its stylesheet, and its two fonts) and `data:` images
    (the tab icon and the images of an issue). `GET /api/issue` embeds as `data:` URLs only the blobs
    that the operations of that issue name, only for an object of the type `blob` within the size
    limits, and only after the signature check of "The data". It serves no other blob or file of
    the repository, and rules 3 and 4 guard it. A visual page at `/visual/<sha>` is model-written
    HTML. The server sends it only when `<sha>` is 40 lowercase hex digits. The file
    `.celetis/scratch/visuals/<sha>.html` of the main checkout must also be a regular file, not a
    symbolic link. Its response has `Content-Security-Policy: sandbox allow-scripts allow-popups
    allow-popups-to-escape-sandbox` and `X-Content-Type-Options: nosniff`, with no
    `allow-same-origin`. So the page has an opaque origin and cannot read a board response. Its cors
    requests and its POSTs have `Origin: null` and get 403 (rule 4). A navigation, a popup, and a
    no-cors GET have no `Origin` and get the normal answer, which the page cannot read (rule 3). No
    GET of the board is a press. A `GET /api/board` can start the full read of the data, as the
    timer of the server does, and that read can update the queue record and start a due queue run
    in the master daemon. ADR-0065 records this route.

Five rules hold for the start, the argvs, and the data:

1. **Each press that starts a command reads the engine.** Each press of New intake, Assist,
   Make visual, Hold landing, or Bring back reads the installed `celetis` engine. The read accepts only the
   own entry of the engine in `<base>/.local/bin/`, which starts the engine in its version folder,
   and the command path holds no control character. The page, the data, and a lane cannot supply a
   command path.
2. **A press starts a fixed argv or sends a fixed request.** Run and Resume send the fixed fields of
   "The requests of Run and Resume". Try again in Control sends `{number, waitId}`, and Set aside sends
   `{number}`. Stop sends `{number, terminal}`, and Land sends `{number, head, patch}`. Discard sends
   `{number}`, and a queue action sends `{action, selection}`. Land and Discard release content to the
   trunk or push the lane branch, in the daemon. Hold landing starts the fixed argv
   `issue <n> hold`, and Bring back starts `issue <n> undefer`. New intake, Assist, and Make visual
   start their interactive commands ("The argv of a press") and the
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
6. The socket of the daemon has no path for the four acts `say`, `key`, `interrupt`, and `end`:
   only the board in the daemon process calls them.
7. The text of the session is data, also each text of its session record. The server reads only
   the record of the session ID of the coordinator record, after it checks that ID. The page writes
   each text as text, and no part of it goes into a command.
8. No GET types, presses, starts, or ends something. `GET /api/coordinator` and `GET /api/board`
   only read, and a GET of a path of a coordinator act gives 404.

Five rules hold for the dev server of the board (`engine/board/dev.ts`; "Start" above). It serves no
landing, and the board behind it keeps each rule above:

1. The dev server listens on `127.0.0.1` only.
2. It refuses, with 403, a request whose `Host` is not `127.0.0.1:<port>` or `localhost:<port>`
   with its own port. Bun refuses such a request for the page and its bundled files.
3. It refuses, with 403, a request whose `Origin` is `null`, on each path outside the page and its
   bundled files.
4. It refuses, with 405, each method other than `GET` and `HEAD`. It refuses, with 404, each other
   path outside `/api/`.
5. It sends each other request to the board of `--board`, with the `Host` of that board and with no
   redirect. It never sets or changes `Origin` or `Sec-Fetch-Site`, so the board applies rule 3 to
   the request.

The dev page sends no Content-Security-Policy, unlike the board page (rule 12). The page modules
still write each text as text. A request through the dev server changes nothing on the board.
Rule 4 refuses each method other than `GET` and `HEAD` with 405. No GET of the board changes
something (rule 8 of the coordinator rules above).

These files enforce the rules. They are the trust files of the board:

| Rule | Files that enforce it |
| --- | --- |
| 1 (listen on `127.0.0.1`) | `engine/board/start.ts` |
| 2, 3, 4 (the `Host`, the POST `Origin` and content type, the `Sec-Fetch-Site` of the issue view and the timelines, `Origin: null` first) | `engine/board/perimeter.ts` |
| 5 (issue keys, a session of the repository, five levels, the head and the patch of a Land) | `engine/board/requests.ts`, `engine/lib/tracker/key.ts`, `engine/lib/tracker/grammar.ts`, `engine/board/presses.ts` (Go, Stop, Land, Discard, Hold landing, Bring back), `engine/lib/workflow/effort.ts`, `engine/lib/state/fields.ts`, `engine/lib/landing/press.ts` (the comparison with the record and the branch) |
| 6 (what the page sends) | `engine/board/requests.ts`, the page modules of `engine/board/page/` |
| 7 (safe ids) | `engine/lib/terminal/terminal.ts` |
| 8 (no shell) | `engine/board/perimeter.ts`, `engine/lib/process/process.ts` (the issue and status reads), `engine/lib/host/codex/app-server.ts`, `engine/lib/board-read/timelines.ts` and `engine/lib/run/record.ts` (the timelines start no process) |
| 9 (`git` only in the repository, no optional locks; update workers validate the installations) | `engine/lib/board-read/board-read.ts`, `engine/lib/process/git.ts`, `engine/lib/local/format.ts`, `engine/lib/local/local.ts`, `engine/board/update/worker.ts`, `engine/lib/update/updater.ts`, `engine/lib/update/offer.ts`, `engine/lib/update/majors.ts`, `engine/lib/update/types.ts`, `engine/lib/update/target.ts` (the ref of a target), `engine/lib/release/release.ts` (the release form), `engine/lib/install/dependencies.ts`, `engine/lib/package/registry.ts`, `engine/lib/package/archive.ts`, `engine/lib/package/package.ts` |
| 9 (the trunk read of a Celetis source) | `engine/lib/source/tip.ts`, `engine/lib/source/move.ts`, `engine/lib/source/trunk.ts` |
| 10 (Open shell under `.claude/worktrees/`) | `engine/board/presses.ts`, `engine/lib/board-read/board-read.ts` |
| 11 (no write in a product working tree, except `.celetis.local.yaml`; the trend files only in the git common dir) | No one file: each module of the board. Only `engine/lib/agent/order.ts`, through the `agents replace` command of `engine/board/adapter.ts`, writes `.celetis.local.yaml`. Only `engine/lib/source/trunk.ts` writes the trunk copy of an approved trunk offer, through `engine/lib/install/installation.ts`. Then `engine/lib/daemon/server/successor.ts` moves `current` to that copy at the successor start. When a stop cancels that successor, `cancelHandover` of `engine/lib/daemon/handover.ts` moves it back through `moveTrunkCopy`. The read model only reads. Only `engine/board/trends.ts` through `engine/lib/board-read/trends.ts`, and the History read through the trend cache, write, in `<git common dir>/celetis/`. |
| 12 (text as text, the Content-Security-Policies, the visual page, the images of an issue) | `engine/board/perimeter.ts`, `engine/lib/state/fields.ts`, `engine/lib/board-read/board-read.ts`, `engine/lib/local/format.ts`, `engine/lib/local/local.ts`, `engine/lib/workflow/visual.ts`, the page modules |
| Start rule 1 (the engine read) | `engine/board/adapter.ts`, `engine/lib/install/installation.ts` |
| Start rule 2 (fixed argvs and requests) | `engine/board/adapter.ts`, `engine/lib/daemon/types.ts`, `engine/lib/daemon/server/requests.ts`, and `engine/lib/daemon/server/presses.ts` (`/continue`, `/fresh`), `engine/lib/run/engine.ts`, `engine/lib/run/activities/prepare.ts`, `engine/lib/run/io/session.ts`, `engine/lib/run/io/retry.ts`, `engine/lib/run/io/watch.ts`, `engine/lib/run/io/status.ts`, `engine/lib/landing/press.ts` (Land and Discard in the daemon), `engine/lib/terminal/terminal.ts`, `engine/lib/host/codex/app-server.ts` |
| Start rule 3 (only validated values) | `engine/board/requests.ts`, `engine/lib/landing/press.ts`, `engine/lib/tracker/key.ts`, `engine/lib/tracker/grammar.ts`, `engine/lib/state/fields.ts`, `engine/lib/host/names.ts`, `engine/board/adapter.ts`, `engine/lib/queue/queue.ts`, `engine/lib/queue/types.ts`, `engine/lib/state/schemas.ts` |
| Start rule 4 (the data comes from the engine) | `engine/lib/board-read/board-read.ts`, `engine/board/adapter.ts`, `engine/lib/daemon/types.ts` |
| Start rule 5 (a clean `PATH`) | `engine/lib/process/process.ts` |
| Coordinator rules 1, 2 (what the page sends, the exact shapes) | `engine/board/requests.ts`, `engine/board/perimeter.ts` (the body limit), `engine/lib/coordinator/types.ts`, `engine/lib/coordinator/coordinator.ts` (the check of an act), the page modules |
| Coordinator rules 3, 4, 5 (the one target, the argvs, the state first) | `engine/lib/coordinator/coordinator.ts`, `engine/lib/terminal/terminal.ts` |
| Coordinator rule 6 (no socket path) | `engine/lib/daemon/server/requests.ts`, `engine/board/adapter.ts` |
| Coordinator rules 7, 8 (text as data, the one record, no GET acts) | `engine/board/perimeter.ts`, `engine/board/coordinator.ts`, `engine/board/chat/chat.ts`, `engine/board/chat/claude.ts`, `engine/board/chat/codex.ts`, `engine/lib/state/fields.ts`, the page modules |
| Dev server rules 1 to 5 (`127.0.0.1`, the `Host`, `Origin: null`, `GET` and `HEAD` only, no change of `Origin`) | `engine/board/dev.ts` |

A Run press types a run form in the repository of the board, and the daemon run follows the
`.celetis.yaml` of its main checkout. Do not start the daemon in a repository that you do not trust.

## The layout, the keys, and the errors

The page holds nothing of one repository. It uses neutral colours and follows the light or dark
theme of the OS until the maintainer picks Light or Dark. Geist sets the interface text, and Geist Mono
sets only preformatted blocks. It carries its fonts, Geist and Geist Mono,
in `engine/board/fonts/` with their licence (`OFL.txt`, the SIL Open Font License 1.1), and it loads
nothing from the network. The labels, the DOM order, the ARIA names, the focus rules, and the copy of
each screen are in `engine/board/page/`, and the marks of the agents are the
[agent icons](agent-icons.md). A UI change is checked in Chromium at 1440×900 only. The phone checks are deferred (`AGENTS.md`, "The board").
A person acts on the keys and the errors below.

**The layout.** The page is one shell with five areas, Home, Board, Coordinator, Control, and
Throughput. Below 720 px the sidebar is a top bar with the logo, the folder name, New intake, and Search. The reason that New intake is unavailable shows as a small label. The label sits in the flow of the work area, right aligned, above its banners. From 720 px the label stays in the sidebar. A bottom bar holds the five areas in the order of the sidebar.

- Home has three frames, in this order: Needs you, a side column, and Done since you looked. From
  1100 px the side column is at the right. It holds Agents, the curve of the last 24 hours (how many
  issues waited for you), and the Engine facts. Needs you holds the rows that need you and the failed
  runs. Its header shows `You looked at <time>` and `Got it`. Done on a row, and Got it on all
  rows, hand the rows over and give an Undo toast of 10 seconds. In the details of an issue of
  Home, the head has the button `<i> of <n> on Home`. It opens the next one. The action row has
  `Done, next`, or `Done` on the last one. The sheet opens over Board. When a Home row opens
  it, its close returns to Home. When the details open from Throughput, also through the search, their
  close returns to Throughput. A link or any other area closes to Board. The announcement of the
  Undo toast holds only its visible text and ends with `Actions available.`, and a separate polite
  status line announces each change of the count of Home.
- The tab All shows the three frames, and hides Done when it is empty. Running shows only Agents.
  Needs you and Failed show only the first frame, with the rows of that kind; on Failed its heading is
  `Failed`. Done shows only the Done frame, with the time of the last look and `Got it`. The curve
  and the Engine facts show only on All.
- The header of Agents has the button `<working> of <max> slots in use`. A press opens, under the
  header, a text that names `maxAgents` of `.celetis.yaml`. The text covers nothing and has no number
  control. The text opens in 0.2 s and closes in 0.15 s, and the chevron turns in 0.15 s. With reduced
  motion, the change shows at once. The button turns to the Needs-you color when `working` is more
  than `max`. With no `max`, the header shows `<working> work`, with no button. Under it there is one
  segment for each slot, up to 12 slots.
- Agents lists each step session that holds a slot, and each working Assist or Intake session with
  `holds no slot`. A step session that waits for you shows in Needs you. It leaves the list 15 seconds
  after its status turns to idle, done, or error. An issue card of a run in `slot-wait` is no session,
  so it is not in the list and not in the Running count.
- The starts of the daemon that wait follow the sessions, in line order, with the step, the reason,
  and the age. The first has `Starts next`; each other has `Waits for a slot`. The title is the title
  of the issue, from any column.
- Agents shows `slots.error` under its header, in the destructive color.
- A change of the count, of `max`, of the line, or of `slots.error` announces through the polite
  status line, on each tab. The read joins this text with the other notices of that read.
- Throughput holds the two delivery tiles, Landed per week and Intent to landing. A tile has three
  parts. The large text is the change against the 7 days before. When a week has no value, it is the
  value of the last 7 days, or `–`. Below it are the values of the two weeks. Below them are bars for
  the last eight weeks. One line names the sample, the span, and the source.
- Below the tiles, the chart `What ran when` shows the agent runs of all issues. Each issue that ran in
  the hours in view has one row. A row holds the number, the title, one bar for each part of a
  run, and the cost of the runs in view. The color of a bar names the group of its step, as the key shows. A dashed bar is a wait for
  you, and a red outline marks a failed run. A press on the row opens the tab Timeline of the issue.
  A hover on a bar shows the facts of its run. The name of the button of the row gives the facts of each run
  to a screen reader.
- The chart shows 3, 6, or 12 hours, and it starts with the last 6 hours
  (3 hours below 720 px). Earlier and Later move the
  view by half of its hours, and Now returns to the current time. The strip above the rows shows the work of
  the last 7 days, hour by hour. It is a slider that moves the hours in view. The choice stays while the
  page is open, and the browser does not store it.
- Board has four tabs. Agents holds Needs you, Running, and Idle, with the strip Human sessions
  above. Pipeline holds one column for each item of `flow.stages`, and the fold Not in a step for an
  issue whose step is in no stage. The other tabs are Queue and History. The details of a card open as
  a modal sheet over the tabs. The sheet opens with the focus on its title, and the next Tab goes to
  the control after it.
  Under the title stand the state and the age, and the step only for a card with no step bar.
  One row above the tabs holds the actions, with one primary button. A menu beside Run holds a run
  with each other agent and at each other level.
  Status shows its parts in this order. First come the failure and the sentence of a waiting
  session. A dialog that waits shows its terminal block in the question block. Then come the command
  or the sentence of the act, and the reason of a hold. The reason of a hold does not show there when the
  state under the title already is that reason. Then come the PR chips, the step bar, and the
  facts. Then come the last terminal lines of each session, except a session that waits for your answer to a dialog. Each terminal block stays closed until a
  press opens it. It opens in 0.2 s and closes in 0.15 s, and at once with reduced motion. With auto
  mode on, a line under the step bar names each step that waits for your Run. A part with no content
  does not show.
  The details of an epic, of a landed issue, and of an issue with no card keep their own content.
  Conversation hides the first heading of the issue body when its text equals the issue title. It also
  accepts the title without `Intent: `, and a heading after the line `Spec: <date>`. The page cuts the
  prefix `Intent: ` from each title at its read of the board. The page holds one
  shell state: the area, the tab of Board, and the details of one card or none, so the details, Queue,
  and History never open over each other.
- Each screen has one header row: the title, then its views, then its acts. The title of Board is
  `Board`, and its tabs stand beside it. The page has no status bar. Queue has no `Back to board`
  button. History has no close button and no `landed` chip. The two buttons of a held card have no
  toolbar role.
- The control Domain sits at the right end of the header of Board. At the phone width it is a 44 px
  icon button with the names hidden from sight. With a filter it has the accent fill. It shows
  nothing while `Board.domains` is empty or the page has no read. Its popup holds one checkbox for
  each name of the list, then `No domain`. Each label shows the count of open issues of the whole
  board. A change applies at once and the popup stays open. It announces
  `<n> open issues in <names>` or `The filter is off`. `Clear` shows only with a filter, and it moves
  the focus to the button.
- Below 720 px, Pipeline shows one stage at a time. The strip `Stages` sits above Human sessions.
  It has one tab for each stage in flow order, with the name and the count. `Not in a step` comes
  last, only while it holds a card. With no press, the first stage with a card shows. A press shows
  that stage, also when it is empty. Nothing stores the choice: it is page state, and it is gone at
  a change of tab. When the shown stage goes, the first stage with a card shows. When a card leaves
  the shown stage, the focus goes to the stop of the shown stage, else to the selected tab. From
  720 px, Pipeline shows each stage and no strip.
- From 720 px, Not in a step is a fold above the stages, with a chevron, its name, and the count. It
  starts closed at each load. Open, its cards are in a grid that wraps, at most 40% of the window
  high, with its own scroll. It opens before the focus goes to a card inside it: for a search result,
  `Go to #<n>`, and the close of the details. The keys `j` and `k` skip its cards while it is closed.
  It closes when its last card leaves. Below 720 px it is a stage of the strip and has no fold.
- A stage with cards is at least 190 px wide. An empty stage says `No issues` and is at least 108 px
  wide. When the stages do not fit, it narrows to 30 px at least. Below 108 px, its name, count, and
  text are vertical text. The head of a stage has its name and then its count.
- The filter hides cards of Agents and Pipeline, rows of Queue, and entries of History that match no chosen
  name. An issue with no domain matches only `No domain`. Home, the counts of the tabs, the title of the
  browser tab, the search, and the Human sessions strip ignore it. An empty column says `No issue matches
  the filter` in one line, so the column does not grow.
- With a filter, the button `<n> hidden issue needs you` shows beside Domain. Below 1100 px
  its text is `<n> hidden`. A press clears the filter and moves the focus to the Domain button.
- With a filter, the move buttons of Queue are off, with the title `Clear the filter to move an issue`.
  Remove and Add stay on, and the size of the queue, such as `2 issues`, counts the whole queue.
- In Queue, the list `Add from the board` is closed at each load. It keeps its open or closed state
  at a change of tab. An issue in the queue does not show there. The agent choice is in that list.
- The Move up, Move down, and Remove buttons of a waiting issue show on hover and on focus. On a
  device with no hover, they always show.
- From 780 px of pane width, Agents shows three equal columns. Each has a frame, a head with the name and
  the count, and its own scroll. Below 780 px the columns stack and the page scrolls.
- Each group of Needs you has a label and its count. Waiting cards are in one closed fold at the end of
  the Needs you list. It shows a chevron, `Waiting`, and the count.
- An open fold has one group for each set of blockers, labeled `Blocked by <refs>`, and a group
  labeled `Deferred by you`. With one blocker, its title shows as the `title` of the label. The cards
  of the fold are muted. The column Needs you holds only issue work, so the count of what needs you
  can be more than the column.
- An epic row of Idle is one line: a chevron, the title cut with an ellipsis, the number, and the count.
  The number hides when the row is narrower than 260 px. The open children are indented, with no line.
- From 780 px, a row under the Needs you list says `<n> more below` while a card is out of sight. A
  press scrolls to the first such card and focuses it. Below 780 px the row does not show.
- Control holds the sections `Agents` (the agent order), `Automation`, `Updates` (the update control
  of "Start"), `Notifications, keys, and theme`, and `Board status` (the tracker read, `Herdr`, and
  `Daemon`). Each section is a list of rows. Refresh sits in the row of the tracker read. The section of the keys and the theme has the
  switches `Notifications` and `Single-key shortcuts`, the row `All shortcuts`, and the choice of the
  theme. A device with no hover hides the two key rows. Automation only reads: the mode of the daemon changes in a terminal with
  `celetis daemon auto on` or `celetis daemon auto off`. The item `Daemon` shows `daemon` of each
  placement ("The data"). When the board server does not answer, `Auto mode` and `Daemon` show
  `The board server does not answer`. The item has no state for a daemon that runs another program.
- A human session needs you when its host reports `blocked`, or when its host reports `idle`,
  `done`, or `error` and you have not seen that ended turn. You see a turn when you open the details
  of the session or press its Go; a new hc `turn` is unseen again. The count of what needs you holds
  both cases. It sets the badge of Board and of the tab Agents, the browser tab title, the tab icon
  dot, and the system notifications. It leaves out an issue that you handled in the Inbox until that
  issue changes again. The state `waits for your answer` of the coordinator session counts in the
  title and the dot, not in the badge of Board.
- The Coordinator area holds the chat of the coordinator session: a log of the entries of `chat`, a
  message field, and the acts that `actions` of the view allows. The page reads
  `GET /api/coordinator?since=<revision>&tail=1` each 2 seconds, only while the chat shows and the page is in
  view. With no conversation, one centered block holds the start button and the
  error of a failed start. When `actions` allows no start, the block has no button. With a
  conversation, the button stands under the log. Only a press of the start button, or the search command
  `Start the coordinator session` while no session runs, sends the open. A load, an area change, a tab change, and a resize send no
  open. Go stays enabled while an act is in flight, because the maintainer needs the tab while a
  message waits for a draft there (a decision of the maintainer of 2026-11-13, #288). The page can see
  `works`, `dialog`, or `turn-ended` for a session, and then `starting` for the same `sessionId`. That
  is the exit of the host. For 5 seconds the chat keeps its state, and then it shows `starts`. The Ink
  text of the last conversation is then Ink Muted, as not current. Only a good read with the state
  `none` ends the chat.
- A page keeps seven choices in the storage of the browser. They are the area, the tab of Board, the
  switch `Notifications`, and the switch of the single-key shortcuts. They are also the open epic groups, the
  domain filter, and the theme (System stores nothing). It also keeps the last ended turn of the coordinator session that the chat
  showed and of each human session that you saw. It also keeps the Inbox of the repository: for each
  issue, the counters of its changes, of its handling, and of its reading. A board on another port
  has its own choices and starts with an empty Inbox. The dot of an issue card is the unread state
  of the Inbox: it stays through hover, focus, a blur of the window, a hidden page, and a reload,
  and it goes when you open the details of the card. A change of the stored Inbox in another tab
  shows at once in the rows and the counts. A read that fails or has no history keeps each stored
  issue. The Inbox keeps each issue on the board, and at most the 500 newest of the issues that left
  it. A landing while no tab was open shows at the next open; at the first open with no stored Inbox,
  only a landing of the last 24 hours shows.
  That first open ends at the first read with a history. Until then, a new issue gives no notification.

**The URL.** While details of an issue show, the fragment of the page URL is
`#issue=<key>&tab=<status|timeline|conversation>`, with no new history entry. The page reads it once at the
first good read: a key that the key grammar of the tracker refuses clears the fragment, and a known
key opens its card, else the details of the issue from `GET /api/issue`. Details of a session with
no issue give no fragment.

**The keys.** The code is `engine/board/page/shortcuts/shortcuts.tsx` and
`engine/board/page/app/keys.ts`.

| Key | Act |
|---|---|
| `⌘K` (`Ctrl K` off macOS), `/` | Opens the search: issue work that needs you, running cards, the steps that can start, human sessions, landed issues, and the commands of the board. A word query shows one row for each issue, with its main action at the right. Another action shows only for a word that the main action lacks. A query with a letter and no `#` can also be a key of the local tracker, such as `add`. Its key rows come first, then the word rows. `#<n>` lists a group `#<n> <title>`. It holds `Go to #<n>` first and highlighted, then the other actions of the card. Each issue whose number only starts with `<n>` follows with one row, its `Go to`. A landed issue has no `Go to`, so its row opens the issue. `Enter` on a full or a partial number starts no act. Type the full number to get the actions of a card. With no hover, the foot of key hints is gone. |
| `j`, `k`, `↓`, `↑` | The next or the previous card. |
| `h`, `l`, `←`, `→` | The column on the left or on the right. |
| `Enter` | The main button of the card (Bring back, Go, Run, Resume, Start fresh, Open agent, Open shell, or Open issue). On a `failed` card, a failure act comes before Go. A card with no main button opens its details. |
| `Space` | The details of the card. |
| `m` | All actions of the card, with the `Run at <level>` entries of a `ready` card. |
| `o`, `c` | Opens the issue; copies the path. |
| `s` | Sets a stuck card aside, or opens the stop question of a session card. |
| `v`, `d` | Switches between the tabs Agents and Pipeline; opens or closes the tab History. |
| `r`, `?` | Reads the issues again; shows the list of keys. |

The keys `v`, `d`, `r`, `?`, and `/` work in each area. The keys of a card do nothing where no card
shows: outside Board, and in the tabs Queue and History. The switch `Single-key shortcuts` of Control
turns the single-key shortcuts off; the keys of a focused card or epic group always work. While the
details show, the card keys do nothing. While a question is open (Stop or Discard), the single-key shortcuts do
nothing. Each question, the list of keys, and the search use one dialog frame with one layer. The
questions ignore a press on the backdrop. The dialog that opens last is on top. The list of keys has two groups, `On the board` and `On a focused card or epic group`, and the switch `Single-key shortcuts` in its foot. Times follow `clock` and `age` of `engine/board/view.ts`: a 24-hour local time, and an
English month in a time with a date.

**The errors.**

- A failed press shows a toast that names the press and holds the line of the server. An error toast
  stays until the person closes it or a newer toast comes; a success toast hides after 6 seconds, and a toast with Undo after 10 seconds. A
  failed Run, Resume, or Open agent ends its `Starting` card, permits a retry after the next read,
  and leaves `Last start failed: <line>` on its card until the next such press of the issue or a
  session of the issue shows. A press waits for the answer of the daemon with no page limit; after 5
  seconds the card shows that the daemon still checks the start.
- `Herdr Down` in the section `Board status` of Control (with the error in its title) means that
  `hc ls` fails: start the herdr-core server. The board then shows no session
  card, and the issue cards stay.
- `Cannot read:` with one line in `Board status` means that the last read of the issues failed ("The
  data"). The cards of the last good read stay at full contrast under a message that says so.
- When a request of the page fails, `Board status` says that the board server does not answer. Then
  `Auto mode` and `Daemon` show `The board server does not answer`. A press gives a toast that
  tells the person to run `celetis daemon start` in a terminal.
- The `noRun` text above the columns tells the person to commit or stash the main checkout first.
  Run, Resume, and Assist stay disabled with that text until the checkout is clean.
- A server failure or a lost response of New intake or of a coordinator act says that the outcome is
  unknown. Check Human sessions or herdr, or read the log of the panel, before a new press. No launch
  retries by itself.
- Agent-state read, order-save, and usage-limit Retry errors show a public cause with no local
  filesystem path. A stale order replacement shows the current order and asks for the change again.
- The switch `Notifications` turns on a system notification. The notification shows only while the page is open in a tab.
  It covers an issue that the Inbox raises. It covers a human session that waits or ends an unseen
  turn. It covers a coordinator that waits or ends its turn.

## Versions

- **The board shares the engine revision of its daemon.** A board-approved update restarts the
  daemon on that installed revision. A terminal-started `celetis update` needs a restart of the
  daemon ("Start"). Each start has a distinct runtime instance.
- **The document has no version.** The board and the engine are one package, and the compiler
  checks the `Document` type between them.

The browser sources are the files of `page/`. They also import `view.ts` and `types.ts`, which server
code shares, so those two stay free of the DOM. `page/main.tsx` renders one React root; each other
folder of `page/` holds one surface, `theme/` holds the theme choice and its early script, and `ui/`
holds the shared components. `scripts/build.ts` bundles the page into `board.js`, `theme.js`, and
`app.css` ([`scripts/README.md`](../../scripts/README.md), "The build"). The global rules of the board
are in `page/app.css`, and each other rule is utilities of its owner component. Plugin users run no
build.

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
- The card of a waiting session does not say what the agent asks. The details show the lines of its
  terminal screen in a block that a press opens. Of the private files of an agent, the board reads only
  the session record of the coordinator session.
- The time of a session state starts when the server first sees that state. The server sees nothing
  while no page asks, and each start of the server starts the times again. The same holds for the
  state of the coordinator session.
- A tab that you rename by hand links no session: only the link label `celetis.link` links a session
  to an issue ("The cards").
- The board needs a herdr-core server that runs and an open Herdr app window ("The commands of the
  board").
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
- On Windows, a tab has no shell after its program ends. A session tab keeps a line that asks for
  Enter after each exit, also after exit 0. The wrapper argv holds the variables of the tab, so a
  process of the same user can read them while the tab is open, for example the token of the
  coordinator. The board removes them from the screen that it reads.
- Two shapes of the REST reads of the board data for each open PR are not checked against a live
  GitHub: a commit status list that is not empty, and a review list that is not empty.
- A `#<n> visual` tab whose command fails keeps its message and a shell, and its History row shows
  the making state until you close the tab. A `#<n> visual` session of an issue that is still open
  takes the place of the card of that issue while it runs ("The cards").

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

- The board does not show the `step` of a `blocked` row. Such a card is in Not in a step of
  Pipeline, and its details sheet shows no step bar.
- Before the first good read, Pipeline has no stage column: the fold Not in a step holds each
  session of an issue.
- A start of the server forgets the times of the Run, Resume, and Assist presses.
- The count of changed lines is against the lane base of a lane that names one, else the trunk.
  With no field `trunk`, a clone with no `origin/HEAD` shows no count.
- A notification shows only while the page is open in a tab. A browser that throttles a hidden tab
  can delay it by up to a minute.
- The page has no login. Each program on the machine can ask the server.
- A visual page at `/visual/<sha>` has no `localStorage` under its sandbox: an access throws
  `SecurityError`, so a page script that needs storage can break.
- The lane icons are the one place where the page knows five names of a flow. They change no rule.
- With a gate that is `auto` in the main YAML, the run of a Run press goes on with that step in a new
  tab. Between two sessions the card is in Running with `Starting`.
