# The Celetis workflow

`celetis --agent <host> run` and `celetis --agent <host> queue` send the requests of the Celetis
workflow from a terminal to the master daemon of the repository
([The master daemon](https://github.com/ddinkov10/celetis/blob/main/engine/README.md#the-master-daemon)), and return
at once. The daemon asks the resolver for the next step of an issue and starts that step in a new
Claude, Codex, or OpenCode session (OpenCode runs each step, the landing, the interactive sessions, the subagent dispatch, and setup). Each session starts in a
new tab of the Herdr app, in an hc terminal of herdr-core of its own, and the daemon steers that
tab from outside: it ends the session when the step is done, and starts the next step when its gate is `auto`. The issue stays the state store, on GitHub, in the local tracker, or in Plane (`docs/issue-tracker.md`). Every result of a step goes to the issue. The
master daemon also serves the board, a local web page that shows each agent session and the next
step of each issue. Its Run button gives the request for one issue to the daemon. The board is
`engine/board/` of the engine: a product project, a repository that uses the plugin `celetis`,
holds its config, and the engine holds the board, which reads its data in the daemon process.

These records hold the reasons:

- ADR-0002: the script. ADR-0003: the board. ADR-0020: the board (its home moved to the engine in ADR-0035).
- ADR-0035: the board reads its data with the engine and starts fixed commands.
- ADR-0005: the terminal program, not a mod, gives the session state and ends a step.
- ADR-0058: herdr-core and the Herdr app are that program. ADR-0062: each session runs in a tab of
  its own that the script steers.
- ADR-0007: `specify` is a step of the script. ADR-0008: the build step lands the change. ADR-0173: Verify and Land are the step
  `verify`.
- ADR-0011: a step session hands a stop to the issue.
- ADR-0033: the one definition of the workflow, and the skip rule. ADR-0038: a `bug` session hands
  on to `plan` in that rule.
- ADR-0072: the one master daemon of a repository.
  [ADR-0073](https://github.com/ddinkov10/celetis/blob/main/docs/adr/0073-the-runner-commands-are-clients-of-the-master-daemon.md):
  each `run` and `queue` command sends one request to it and returns.

`engine/lib/workflow/workflow.ts` of the engine is the one definition of the workflow: the lanes, with the
label, the branch prefix, and the steps in order of each lane; the stages; the command of each step;
the default gate `manual`; the decision of an issue; and the skip rule. A product project cannot change
it.

Each lane skill follows its steps in order ([lane-start.md](../references/procedures/lane-start.md), "The Iron
Law"), and a run refuses a skip between two steps
([The start of a step](https://github.com/ddinkov10/celetis/blob/main/engine/README.md#the-start-of-a-step), "A refused skip").

In this document, these names are files of the repository `celetis`, also when a session reads the
document inside a product project that has a `docs/` folder and an ADR store of its own: the three
documents `docs/workflow.md`, `docs/issue-tracker.md`, and `docs/capability.md`, the two procedure
modules `references/procedures/docs-lookup.md` and `references/procedures/prior-art.md`, and
`step-prompt.md` of the plugin folder; a runtime of `engine/` or a program of `scripts/` that the
text names by its file, which is
a file of the repository `celetis`; and each ADR number, which is a record of `docs/adr/` of the repository and
not of the product project. Each other path is a path
of the product project, apart from a path that starts with `~/` or `/`.

## Start the script

```bash
celetis daemon start                           # once: the master daemon of this repository
celetis --agent <host> run 373                 # one issue; its first step is explicit
celetis --agent <host> run 373 --effort xhigh  # the same, with its first session at xhigh
celetis --agent <host> run 373 --model sonnet  # the same, with its first session on sonnet
celetis --agent <host> run resume 373          # the session of a step with no progress, again
celetis --agent <host> queue status
celetis --agent <host> queue action '{"kind":"add","number":"12","step":"plan","expected":{"id":null}}'
celetis run retry 373 <wait id>               # one bounded attempt cycle of a quota wait
celetis daemon status                          # the runs of the daemon, with their progress
```

These human commands select their host as
[Agent selection and model setup](configuration.md#agent-selection-and-model-setup) says. Put
`--agent claude` or `--agent codex` before `run` or `queue` to override that choice.
An explicit host stays fixed. A default step selects its host again at each session start, from
the effective order of the step, and skips a host that the project is not wired for
([The agent of each start](https://github.com/ddinkov10/celetis/blob/main/engine/README.md#the-agent-of-each-start)),
so a usage-limit recovery can continue the step on another host
([Usage-limit recovery](https://github.com/ddinkov10/celetis/blob/main/engine/README.md#usage-limit-recovery)).
A start on an explicit host that the project is not wired for exits 3. It names each finding that
stops the start, and the act `/celetis:setup` ([Agent selection and model setup](configuration.md#agent-selection-and-model-setup)).
The command `run retry` needs no prefix: it only wakes the live waiter of a quota wait.

Start the master daemon once for each repository with `celetis daemon start`, from a shell with
the environment that the runs need
([The master daemon](https://github.com/ddinkov10/celetis/blob/main/engine/README.md#the-master-daemon)).

A start with an issue key, `celetis --agent <host> run <n>`, asks the daemon for the next step of
the issue and returns at the answer of the daemon. With the default gates, it runs one step of that
issue. When the outcome of the request is unknown, read `celetis daemon status` before you send the
request again: a second start can start a second step. [The start of a
step](https://github.com/ddinkov10/celetis/blob/main/engine/README.md#the-start-of-a-step) gives the
answer, the effort level, a refused skip, auto mode, the resume, and the locks.

The daemon starts a step session only while fewer step sessions work than `maxAgents` of the main
`.celetis.yaml` (default 3; [Fields and defaults](configuration.md#fields-and-defaults)). A
session that waits for you holds no slot. A start with no free slot waits in one line, and its
answer adds `waits for a free slot (<working> of <max> work)`. The next steps of runs in progress
start first. `celetis daemon status` shows the count and each start in the line.

Auto mode of the daemon starts the steps whose gate is `auto`, in the lanes that `autoLanes` names,
where `triage` stands for an issue with no lane ([Gates](#gates)). Turn it on with `celetis --agent
<host> daemon auto on` and off with `celetis daemon auto off`, at any time. With `autoLanes: []`,
auto mode starts nothing. With the default gates, no step is `auto`, so auto mode starts nothing. To
turn auto mode on together with the chief, see [Work while you are away](#work-while-you-are-away).
Auto mode starts the hotfixes first, then the other issues. Each of the two groups goes by
[priority](issue-tracker.md#the-priority). No priority counts as `medium`, and equal issues go by
number, or by age with the local tracker. It skips an issue with an open blocker, or with blockers
that it cannot read, and the daemon log names that issue. A start of one issue by hand has no such
test. Auto mode never starts the lane `quick`. Auto mode starts a run in each free slot, up to
`maxAgents`, and does not wait for a run to end. A Run press or a queue run in the line goes before
it. When a failure ends one run, auto mode starts no more runs, and the other runs continue.

`celetis --agent <host> run resume <n>` reopens the saved session of a step
([Sessions](https://github.com/ddinkov10/celetis/blob/main/engine/README.md#sessions)). It refuses with code 3
when the newest attempt of the issue is a broken session of the saved step, because Resume would replay its
error; use Start fresh.
`queue status` and `queue action` read and change the queue
([The continuous queue](https://github.com/ddinkov10/celetis/blob/main/engine/README.md#the-continuous-queue)),
and `celetis run retry <n> <wait id>` wakes a quota wait for one attempt cycle
([Exhaustion](https://github.com/ddinkov10/celetis/blob/main/engine/README.md#exhaustion)).

An argument is `<n>`, or `'#<n>'` in quotes. A shell can read an unquoted word that starts with `#`
as the start of a comment: the script then gets neither that word nor the words after it, and with
no key it prints its usage line and exits 2. Each line of `run`, `queue`, and the daemon starts
with the name of its command and a colon, apart from the usage line and the lines of the queue,
the recovery, the session, and the state, which keep their own prefix. A client prints the answer
of the daemon as it comes.

After the answer, the run lives in the daemon. `celetis daemon status` shows one line for each run,
with its state and its last line, then one line for each landing ("A landing"), and `<git common dir>/celetis/daemon/daemon.log` has each
line of the runs. `celetis --agent <host> daemon events [--after <id>]` prints the lifecycle log of the
daemon: one JSON line, in write order, for each change of the daemon, of a run, of a step, and of a landing
([The lifecycle log](https://github.com/ddinkov10/celetis/blob/main/engine/README.md#the-lifecycle-log)). Ctrl+C, a signal, or a closed terminal of the command stops no run.
`celetis daemon stop` stops the daemon and detaches every run; no command stops one run.

A line that tells you to start the run again means: send the request again. A line that tells you
to start the daemon again means: start the daemon when it does not run, then send the request
again.

The script asks for no confirmation. A start with the key of an issue runs its next step with no more act of yours. This applies to the steps
`implement`, `verify`, `chore`, `hotfix`, and `quick`. The step `implement` builds
the change. The steps `verify`, `chore`, `hotfix`, and `quick` land it with `celetis --agent <host> land` when its checks
are green. A `chore`, a `hotfix`, and a `quick` build it first. With an `auto` gate on a step, the daemon run
continues through that step by itself.

## How a step runs

A session is one selected host process in the foreground of a new tab of its own, in the main
checkout
([The session tab](https://github.com/ddinkov10/celetis/blob/main/engine/README.md#the-session-tab)).
[The start of a step](https://github.com/ddinkov10/celetis/blob/main/engine/README.md#the-start-of-a-step),
"The arguments of a session", gives its arguments. The step text is a facts header
(`stepHeader`), an empty line, and `step-prompt.md` of the plugin root of the header. For
`run /celetis:plan #402`, the header is:

```text
Celetis step session
- step session: yes
- issue: #402
- step: plan
- host: claude
- main checkout: <absolute main checkout>
- plugin root: <absolute plugin folder of the host>
- landing: merge
```

A step that starts while the [chief is on duty](#work-while-you-are-away) has the header line
`- chief: yes` after the landing line (and before `- recovery: yes`). A step of an issue that
`issue <n> channel <url>` linked has it too, with no chief. A step of `quick` never has it,
and keeps the question tool. A session that a person starts by hand and an assistance session get no
line. The session asks each question in the text of its message and ends its turn, so the chief can
read and answer it. On Claude Code, it has no question tool, and `specify` gets the step text. On
Codex and OpenCode, the engine closes no question tool, and `specify` on Codex gets no line. On
Claude Code, `celetis run resume` of such a session gives the line and the limit again. A resume
line that the daemon prints gives the limit but no step text, so that session has no header line.

The plugin root is the host-installed plugin folder that holds the loaded skills, not the version
folder of the engine: `requireContract` of `engine/lib/contract/check.ts` returns the resolved
`installedRoot` of the host. The step text compares it with the `<plugin>` of the skill entry, and a
difference after the resolution of both paths stops the step for setup. The header holds no custom
text (ADR-0032).

`step-prompt.md` holds the rules of a step session. It overrides no instruction of a skill: a skill
says what it does "In a step session". A step session is a session that the daemon starts with the
step text. The exit status of the host decides nothing: the resolver decides.

The session of `specify` can start without the step text, and then it is no step session. On
OpenCode, it gets the step text. On Claude Code, it gets the step text only in two cases. The chief is
on duty at the start of the step, or the issue has a link to a channel ([The channel](#the-channel)). On
Codex, it gets none. A start on Claude Code with no chief and no link runs
this command for `run /celetis:feature #402`:

```bash
claude --permission-mode auto --model opus --effort medium -n '#402 specify' '/celetis:feature #402'
```

Rule 2 of the step text tells a session to publish with no wait for a review. `specify` publishes
the spec only after you approve the design, and nothing checks the design again after the publish.
So that session asks and waits as a session that you start by hand does (ADR-0007).
Codex also omits the step text for specify. Its configured developer instructions remain.

With the chief on duty, a `specify` step on Claude Code gets the step text. It has the header line
`- chief: yes` and no question tool. It asks for the approval of the design in the text of its
message, and the chief can give it. The spec then says that the chief approved it.

### The step end

The script ends each step session by itself, from outside its tab
([ADR-0058](https://github.com/ddinkov10/celetis/blob/main/docs/adr/0058-herdr-core-hosts-the-agent-terminals.md),
[ADR-0062](https://github.com/ddinkov10/celetis/blob/main/docs/adr/0062-each-session-runs-in-a-tab-that-the-runner-steers.md)).
Before it releases the start barrier, the daemon starts a job in the background that ends the
session. `<terminal>` below is the hc terminal of the tab:

1. The job waits for the identity of the step: the new session ID (`--session-id`) of a Claude
   step, or the thread of a Codex step, which it finds with the app-server `thread/list`
   ([Sessions](https://github.com/ddinkov10/celetis/blob/main/engine/README.md#sessions)). It also
   waits for a saved turn in the correct checkout. It warns once after 60 seconds, goes on while
   the foreground runs, and saves the verified ID in the current session record
   ([ADR-0046](https://github.com/ddinkov10/celetis/blob/main/docs/adr/0046-pending-startup-keeps-the-completion-watcher.md)).
2. It waits until the host does not work: `hc wait <terminal> --timeout 60`. A timeout is only a
   check-in, because hc counts a terminal with no status as working. The daemon ends an `hc wait`
   that does not return 15 seconds after its timeout. A failed `hc wait` does not end the job: the
   job prints one line for a series of failures, and goes on with item 3.
3. It reads the current turn with `hc get <terminal>`. A turn is current when the status `app`
   names the host of the step, and the status changed at or after the start of the step
   (`status_ms`). The job verifies the host and a current `idle`, `done`, or `error` status, then
   reads the decision of the issue from the in-process resolver. A decision with a result other
   than the result that started the session permits an exit check: a Run of another step, or a
   stop of the issue. A stop from an observation (the dirty tree, a landing that runs, or a failed
   read) permits none. The job reads the resolver again, and that read must give the same result.
   It then makes a final session-state check. A `working`, `blocked`, or missing status gets no
   exit. The exit request and each send of the coordinator session share one sequence for each
   terminal, so a send and the exit request never mix in one composer. Inside the sequence, the
   job reads the turn again directly before the request; when that read fails, the session works,
   or the turn moved, it sends no exit request at this check. A job that the run stopped while it
   waited for the sequence publishes nothing and sends no exit request.
   For Codex, it requests exit with `hc keys <terminal> ctrl+c ctrl+c`, which clears unsent
   composer text and requests native quit without submitting a chat message. Completion can
   discard a draft. For Claude, it sends `hc send <terminal> /exit` through the composer, so text
   that you type at that moment can join the command; hc refuses to send to a blocked program.
   Claude Code can answer `/exit` with a dialog and keep running (below). A failed request leaves
   the session open and prints a recovery action.
4. Otherwise it pauses five seconds and checks again. `hc wait` returns at once while the host
   does not work, so this pause permits a new resolver check while the session remains idle. After a
   `waiting` verdict, the job reads the resolver for the same turn at most once each 60 seconds. It still
   reads the turn each five seconds, and a new turn gets its resolver check at once. An error
   that stops the job prints one line at once, and the session stays open.

Two decisions have the same result when both are a Run of the same step, or both are a stop with
the same reason, variant, and data. The state and the lane are not part of the result. So when
`implement` records `## Built`, the issue goes from planned to built, the result changes from a Run
of `implement` to a Run of `verify`, and the session ends at its next idle moment. The two variants of `ready-for-human` (`landing refused`
and `ready for your step`) print the same line, but they are two results. When the variant changes
between the two reads of one check, the job sends no exit input at that check, and it checks again
at the next idle moment.

The daemon waits for the foreground process to exit before it releases a lock or starts the next
step. Delivery of the exit input is not completion: when the session has running background work
(a shell, a monitor, a subagent) or an active worktree session, Claude Code answers `/exit` with a
dialog and keeps running. After a successful request, the job waits for the owned host process to
exit. If a Claude host still runs 10 seconds after the job sent the request, the job sends SIGTERM
once to the host process and keeps waiting. The 10 seconds count from the start of the request,
because `hc send` can return some seconds after the delivery, while it waits for a turn to start.
The target is the host process, the one child of the start barrier, not the barrier, which handles
only SIGINT and SIGBREAK. Claude Code ends on SIGTERM with status 143 and stops its background
work. Before the signal, the job writes the file `terminated` in the start folder, and the status
143 with that file is the requested exit: the step ends as after `/exit`, and the finished tab
closes. The job sends no SIGKILL, no second request, and no key to a dialog (ADR-0080).

The job sends no signal for Codex, which keeps `ctrl+c ctrl+c`. On Windows, which has no SIGTERM,
the job ends the host process, the one child of the barrier, with `TerminateProcess` and the
status 143, and the rest of this paragraph holds as on macOS. It sends none either when the
process read fails, when the barrier is gone or has another process start, when the barrier has no child or more than one, when the child is gone or
has another process start, when the job cannot write `terminated`, or when the job ends first.
Then it prints one recovery message and keeps waiting. A host that still runs 10 seconds after the
SIGTERM gets one recovery message too, and the job keeps waiting. If the session stays open, exit
it in its tab when ready.

Before it releases the start barrier, the daemon publishes its completion disposition in the
private file `<git common dir>/celetis/step-end/<issue>.json`. `checking` means that the current
turn has no retained verdict. A resolver read of a landing that runs also keeps `checking`, because
the decision is pending until the landing ends; the daemon reads again at the next check.
`waiting` records an idle turn that stays open after a complete decision. `exiting` lasts from the
successful exit check until the foreground exits. The board shows a `checking` or `exiting` idle
turn in Running as `checks step`, and a `waiting` turn in Needs you
([The cards](https://github.com/ddinkov10/celetis/blob/main/engine/board/README.md#the-cards)).
The daemon removes the record when the foreground exits or the run stops. A missing or invalid
record never authorizes `/exit`. The foreground stays open and keeps its issue lock until it exits.

In each other case the session stays open. These cases are:

- A decision with the same result.
- The stop of the dirty tree, or of a tree that Git cannot read.
- The stop of a landing that runs.
- The stop of a read that cannot reach the tracker.
- A resolver read that fails.

At an idle turn, each tree stop prints its line once in the daemon log, with the path and the act.
The daemon records the line as the event `step-end-dirty` of the issue. It prints the line again
only for another path, or after a check that read a clean tree.
So a session whose agent waits for an answer, waits for a background task, or
left an uncommitted file stays open, and a session that you start by hand never ends by itself. A
background shell that the session or one of its children started also keeps the status of Claude
Code at `working` after the turn ends, so each step session stops these processes before the act
that moves the line. The exit of the start barrier after the host exits is the only sign that the session ended: the script
then stops the job, and it reads no terminal status after the exit. When a session does not end and
its agent waits for nothing, leave it with `/exit` in its tab: the script then asks the resolver
again, and it prints the reason or starts the next step.

### A stop

A live question waits in the tab of the session; the board shows it in Needs you. You answer in the
tab or with Go, or the coordinator session answers it. You talk with that session in its tab or in the
Coordinator panel of the board, and it asks you in the text of its message
([The coordinator session](https://github.com/ddinkov10/celetis/blob/main/engine/README.md#the-coordinator-session)).
On your request, the coordinator session starts an assist session for a held issue, brings you its
question to allow the removal of the hold, and ends the assist session.
With a chief session (`celetis --agent <host> chief`), you talk with the chief in its place. The
coordinator passes each question to the chief. The chief answers each one for which no block holds.
It brings you the others and tells you what it decided
([The chief session](https://github.com/ddinkov10/celetis/blob/main/engine/README.md#the-chief-session)).
A step session hands a stop to the issue with the act `stopped`,
`ready-for-human`, or `before-landing` of `celetis --agent <host> issue`. The act table of
`docs/issue-tracker.md`, "Conventions", gives the effect of each act. After a hold, the resolver
gives a stop with `ready-for-human`, and the job ends the session. After `before-landing`, a failed
label write, or an interruption before it, can leave the comment with no `ready-for-human`. The
resolver then gives the `human-step` stop: the absence of the label is no evidence that the human
step is done, so no step starts. Do the act that the comment names. The precondition comment
preserves build completion even if a label write fails. A plain stop records no completion: after
its clearance, an unfinished plan resumes the build without requiring the agent label. A `specify`
session of Codex and a session that you start by hand have no step text. A `specify` session of Claude
Code has none either in one case. No chief is on duty at its start, and the issue has no link (ADR-0011).
For a linked issue, the question also reaches you on the work item ([The channel](#the-channel)).

In `implement` and `verify`, a session decides a small choice itself, unless an item of a closed list holds
([the rule](../references/procedures/stop/decide.md)). The comment `Decisions of the build of #<n>` on the issue holds each
decision with its reason, its cost, and its undo. To reject a decision, write a message in the session.
After the landing, open a new issue.

After a stop with `ready-for-human`, complete its current requests and evidence, then start the
normal step again. Assistance can perform permitted work and clear a verified hold through
`issue <n> assisted <file>` by [Assisted completion](../references/procedures/assisted-completion.md).
A `## Stopped` or `## Before landing` comment names the act. For a refused landing of
`/celetis:verify` or `/celetis:chore`, fix a cause outside the change (for example, run the
failed job again, or land a chore that removes the advisory of a dependency). For a Verify
scenario, the act is a run of the scenario with the source and running-target proof defined in
[Runtime verification](../references/procedures/runtime-verification.md), "Reports and deferred checks".
Label removal clears a workflow hold; it supplies no runtime proof. A comment that names an act of
"During the build", or a comment with no marker of its kind, also needs a `## Human steps done`
report of the act. Label absence alone does not clear the precondition: the resolver stops an
issue with no completion evidence with the `human-step` stop, and `docs/issue-tracker.md`,
"Completing a human precondition", gives that evidence.
After a FAIL, keep the label: put the result on the issue, run `/celetis:plan #<n>` in a session of
your own, and remove the label when the new plan is on the issue.

For a hotfix whose landing stopped, the checklist of step 7 of `skills/hotfix/SKILL.md` of the
plugin holds your acts: remove `ready-for-human` first, because the landing script refuses while
the label is on, then land with `celetis --agent <host> land` in your own shell. The step does not
run again. After the removal, and until the landing, the resolver gives the `land-by-hand` stop, so
no new hotfix session starts.

### The human acts of a plan

The plan names them in its first section, `### Your steps`, in three lists: "Answers before the
build", "During the build", and "After the landing". Before it publishes the plan, the plan step
asks you each consent that a Verify scenario or the landing needs: an act that disturbs your live
tools, changes an account or a shared resource, or sends data to a service beyond the normal use
of the session. An act on temporary data in the lane or in a scratch folder needs no consent.
In a product with an e2e runner, a change with a repeatable UI scenario gets an e2e task, which
adds the test to the product. The plan step asks you two questions of that task. The first is which
runner a platform uses, when two cover it and no line picks one. The second is which device a mobile
target uses, when its config names none. For a test account, "During the build" names each secret variable that you
set on your machine.
In a product with an e2e runner, a bug that shows in the UI gets a red e2e test in the `bug` step. For a mobile target with no `device`, that
step asks the device question itself. Its `## Root cause` report holds the test, and the fix task adds it to the product.
"Answers before the build" records each answer and its source (your message in the plan session,
or the message of the coordinator session that passes on your words with `authority: maintainer`,
with its date). An answer of the chief with `authority: chief` is a source too. The build uses that answer and does not ask again. "During the build" holds only
acts outside the session, never a consent. Do each act of "During the build" while the build runs,
and report the acts in one `## Human steps done` comment. Assistance can record verified work and
sourced human answers with that same heading; the heading denotes completed steps, not human
authorship. The act `before-landing` with `--during-the-build` gives its `## Before landing`
comment the marker of "During the build", so the engine needs both the report and the removal.
Post the report, then remove `ready-for-human`. A check of "After the landing" is no stop. The
last message of `/celetis:verify` quotes it after the landing.

### The lines of a specify session

A `specify` session starts with the run line of `/celetis:feature` for the issue. The paths of
`specify` give three lines that end it: the run line of `/celetis:plan` (the spec is on the issue),
the stop for an epic (the scope check made the issue an epic), and the stop for `wontfix`
(`specify` rejected the design). While you answer its questions, the line stays the same, and the
session stays open. A session that ends while the line is still the run line of
`/celetis:feature`, as after a spike, is "no progress". A lane change in step 1 of
`/celetis:feature` moves the line too, for example to the run line of `/celetis:bug`: the session
ends at its next idle moment, and a Run press starts that lane.

### The base of an issue

Name the base of an issue with `celetis --agent <host> issue <n> base <branch>`, or set the label
`base:<branch>` in the tracker. The same label on an epic names the base of each child that has no
label of its own. A child names the trunk to leave the base of its epic.

A new free-text request gets a proposed base from the first source that applies:

1. The branch that the request names for the work.
2. The base of the epic that the request names.
3. The folder, by `celetis base`. A lane worktree gives its lane base. Another branch that is on
   `origin` gives itself, except a `prototype/` branch. Another branch that is not on `origin` gives
   the trunk, with no line about the base.

When the proposal is not the trunk, the session shows it and asks before it creates the issue.
Confirm it, or name another branch. The session then creates the issue. It saves the base with the act
above when the issue does not get that base already.

- Name the base before the first commit of the lane. The next step then moves the lane to the branch.
- After the lane has a commit of its own, a changed name stops the step with exit 3. To use the new
  base, delete the lane and start again. With the landing `pr`, also close its PR and delete its branch.
- Give related issues the same base. A closed issue counts as done, also when its change is only on
  a long-lived branch. An issue on another base can then start before the work that it needs is there.
- Add the branch to each workflow of the product that runs for PRs. With the landing `pr`, `land`
  stops when no check ran on a PR to that branch.

### The trunk setting and the move

The trunk is the branch where a lane with no `base:` label starts and lands. It is the field `trunk` of
the `.celetis.yaml` of the main checkout, else the default branch of `origin`
(`docs/configuration.md`, "Fields and defaults"). The label `base:<branch>` of one issue keeps its rules.

**Wire a branch that is not the default branch.** Run setup in a main checkout that is on that branch,
for example `celetis-trial`. The default branch does not change.

- The branch must be on `origin`. Else setup stops before it writes:
  `<branch> is not on origin; push <branch> first, or switch to <default>`.
- The setup skill asks whether to wire Celetis on the branch. A yes writes `trunk: celetis-trial`. The
  commit and the push of setup go to that branch.
- A no stops setup with `the main checkout is on <branch>, not on <default>; switch to <default> first`.
  Nothing is written.
- A rerun of setup on the trunk of the field asks nothing again.

**What the trunk changes.** These parts use the trunk. The commands are `worktree <n>`, `celetis base`, `land <n>`, `land --branch`,
and `land --update`. The marks `also:<branch>` and the landing `pr` use it. `celetis-visual` and the
diff and the history of the board use it too. With no field, each of them keeps its behavior. The default branch stays for five things:

- The close by a closing keyword. Celetis closes the issue itself after a landing on a trunk that is not the default
  branch, and it completes the epic.
- A lane with no base record. Each new lane records its base, so this is an older lane.
- The line `worktree: #<n>: the base is <base>`. It prints only when the base is not the default branch.
- The trunk copy of a Celetis source.
- The check that the default branch did not change during a landing.

**The refusals of a start.** A new lane starts only from a branch that holds the wiring. A start by
`worktree <n>` and a start by the daemon refuse in two states. Each refusal is exit 3.

- The field names a trunk, and the main checkout is on another branch. The refusal says:
  `the main checkout is on <branch>, and the trunk is <trunk>; run celetis land --branch <branch>, then switch the main checkout to <trunk>`.
- `origin/<trunk>` has no `.celetis.yaml` at the project root. When the main checkout is on another branch, the line is
  `<trunk> has no wiring; land <branch> on <trunk> first`. When it is on the trunk, the line is
  `<trunk> has no wiring on origin; push the setup commit to origin/<trunk> first`.

**The move.** To move the work to the default branch, here `main`, do these steps in order:

1. Change the field to the default branch (`trunk: main`) in a normal lane. That lane lands on the
   trial branch.
2. Run `celetis --agent <host> land --branch celetis-trial` in the main checkout. It lands the trial
   branch on `main`, with the checks of "A landing of a long-lived branch".
3. Switch the main checkout to `main` and run `git pull`.

- After step 1, no new lane starts until step 3. The first refusal above stops it.
- `land --branch` refuses the trunk. While the field still names the trial branch, the line is
  `celetis-trial is the trunk; set the trunk to main first`. With no field, a branch that is the default
  branch gives `<branch> is the default branch; name another branch`.
- The field `trunk: main` can stay on `main`. A later change can remove it. For another branch, use the same
  steps with that branch.
- A lane that is open across the move recorded the trial branch as its base. Its landing stops with
  exit 3. Name the trial branch again with `celetis issue <n> base celetis-trial`, or delete the lane.
- Add the trial branch to each workflow of the product that runs for PRs. With the landing `pr`, `land`
  stops when no check ran on a PR to that branch.

### A landing

A landing puts the change on the lane base, the branch that the lane starts from and follows. The lane
base is the trunk, unless the issue or its epic names another branch
(`docs/issue-tracker.md`, "Labels"). The trunk is the field `trunk` of `.celetis.yaml`, else the default
branch of `origin` ("The trunk setting and the move"). The trunk copy of a Celetis source is a copy of the
default branch.

Before `land` puts the change on the lane base, the landing curates the lesson queue in
the lane (`references/procedures/lesson-curation/lesson-curation.md`, "Curation at a landing"). For an
issue with the label `lesson-check`, the curation also records the result of the check
("The record of a check issue" there).

`land` reads the daemon of the repository once. When a daemon of the same engine revision runs, it
runs the landing
([The master daemon](https://github.com/ddinkov10/celetis/blob/main/engine/README.md#the-master-daemon)).
`land` is then its client: it sends one request, writes each `out` record to its stdout and each
`err` record to its stderr at once, waits with no time limit, and exits with the last `code`. It
runs no Git or GitHub act of the landing, no suite, and no lock, and it sends the request again only
after a 503 (below). Each act of the landing, the suite, and each `git` and `gh` call is a part or a
child of the daemon process, and they get the environment of the daemon, as
[The master daemon](https://github.com/ddinkov10/celetis/blob/main/engine/README.md#the-master-daemon) says,
not of the shell of the client: for example the `PATH` to the tools of the suite comes from the
shell of `celetis daemon start`, and a `GH_TOKEN` of the shell of the client does not reach the
landing. `PORT` of that shell is the exception: only the board reads it, so no landing gets it. For
the host `codex`, the landing checks the Codex home (`CODEX_HOME`, else `~/.codex`) as a `codex` run
does. A daemon of another engine revision gives exit 3 with a line that names the restart of the
daemon, and a daemon that does not answer gives exit 6.

A daemon that stops answers the request with 503. `land` then prints `land: the daemon stops; waits up to
120 seconds for a daemon that takes the request`, and reads the daemon each second for 120 seconds from the
503. While no daemon runs, or the read fails, it waits. A daemon of its own engine revision gets the request
again. A daemon of another revision runs the `celetis` entry of that revision (the trunk copy of that
revision, else the installed engine when it has that revision) with the same arguments, and `land` exits
with its exit; with no such entry, `land` gives the exit 3 line of the revision check. After 120 seconds, `land`
prints `land: blocked:` with the line of the first 503 and exits 6.

A restart of the daemon closes the socket before its successor serves. When `land` finds no daemon
or cannot connect in that gap, and the record of a due successor names a live process, `land` prints
the same wait line and waits in the same way; it never runs a direct landing then. After 120 seconds,
it prints `land: blocked: the daemon restarts and takes no request yet; run the land again after its
start` and exits 6. A `celetis daemon stop` in that gap cancels the successor: no daemon serves
after it, `current` of the trunk copy store keeps its revision before the restart, and the stop
prints `daemon: the stop cancels the restart; no successor starts`.

With no daemon, `land` runs the landing in its own process (the direct landing). It takes the lock
ref `land-<n>`, runs the same landing code, and releases the lock, with no line of landings. The
output goes straight to its stdout and stderr, so the `land:` lines, their order, and the exit
classes equal those of a daemon landing, except the line `land: #<n> waits for the landing of #<m>`,
which a direct landing never prints. The landing, the suite, and each `git` and `gh` call get the
environment of the shell of `land`, `PORT` included. With no daemon, nothing puts two landings in one
line. A second landing on the same lane base reads that branch after the first moved it. It ends at its
check of the lane base with exit 4 or exit 6, as the landing of the daemon does at its start. A nonzero end of a direct
landing records one `land-exit` event, or one `land-defect` event for a defect, and exit 0 records
none.

In a Celetis source repository, a landing on the default branch then installs the trunk copy at the
fetched head of the default branch. A landing on another lane base installs none. This includes a trunk that is not the default branch. [The engine of a Celetis source](install-and-update.md#the-engine-of-a-celetis-source)
gives the rules of the copy. The landing prints
`land: installs the trunk copy at <12>`, then `land: the trunk copy at <12> is installed`. A failed
install prints `land: warning: the trunk copy at <12> did not install: <cause>; the daemon keeps <12>`,
and the exit of `land` does not change. A daemon landing installs while it keeps its place in the
line. When the line is empty, the daemon restarts on the new copy. A direct landing moves `current`
to the new copy at once, and its warning ends with `the trunk copy stays at <12>`.

When a daemon runs, it keeps one line of landings and runs the landing at its head only. A request that comes
while another landing runs, or waits, goes to the end of the line, names the landing that runs
first, then prints only the heartbeat until its turn. A waiting landing holds no lock and does no
Git or GitHub act, so the resolver does not see it (below). A request for an issue whose landing
runs or waits waits behind it too, and then runs as a new `land` would run after it. It finds the
change on the lane base and completes the cleanup, or refuses as `land` refuses. So the second landing
on a lane base reads that branch after the first moved it. A lane branch that does not contain the
new head ends at its start with a `repair` line and exit 4, not after its suite. A waiting landing
whose client goes away leaves the line, with the status 143 for the client. At a stop of the
daemon, each waiting landing ends at once with a `blocked` line on stderr, which tells you to start
the daemon again and then run `land` again, and the status 6.

The landing takes the lock ref `land-<n>` with an owner of its own. In a daemon landing, the record
names the daemon and no session. In a direct landing, it names the `land` process as the session and
no daemon, so the lock reads as held while that process lives, and as free after it ends. The
landing releases the lock at its end with each status, also after an abort or an error, while that
process lives. A failed release is tried once more; a second failure prints a
warning that names the lock and tells you to restart the daemon (`celetis daemon stop`, then
`celetis daemon start`), also in a direct landing, and the landing keeps its status. A daemon that
dies during a landing, or a `land` process that ends during a direct landing, leaves a ref whose
owner is gone, and the next landing takes it. When another live process holds
`land-<n>`, the landing does nothing and exits 3 with a `prerequisite` line that names the holder;
wait until that landing ends, then run `land` again.

In a direct landing, the first SIGHUP, SIGINT, or SIGTERM to `land` aborts the landing as the next
paragraph says for the daemon, and `land` exits 128 plus the number of the signal. A second signal
records the `land-exit` event and ends `land` at once. The lock ref stays, and it reads as free
because its owner process is gone. On macOS and Linux, a suite that traps SIGTERM can then keep
running, because the SIGKILL timer of the abort ends with the `land` process.

The client that goes away (a signal, the time limit of a background command, an ended session)
aborts the landing, as a stop of the daemon does
([The master daemon](https://github.com/ddinkov10/celetis/blob/main/engine/README.md#the-master-daemon), "The stop"): the landing stops at its next check,
as `land` stopped on a signal before. A running suite gets SIGTERM, and SIGKILL when it still runs
10 seconds later. Before the push it ends with no change on the lane base and the
status 143. After the push it ends with 7 and its cleanup line. During a back-merge or
the check of the lessons (below), it ends with 143 and a line that tells you to run `land` again. Its last lines go only to the
daemon log, and the client exits 128 plus the number of its signal. At a stop of the daemon, the
client prints the last lines of the landing and exits 143, or 7 with the cleanup line. A client
that gets a signal after the push prints nothing more and exits 128 plus the number of its signal.
The line of the stop goes only to the daemon log. So a 128+n can come before or after the change is on
the lane base, and a new `land` completes it. Known limit: a client that stops reading its stream for
about 10 seconds while output is unread (for example a suspended client) makes the socket server
time out its request, which aborts the landing as a lost client does; a new `land` completes it. A
stream that ends with no `code` line (a killed daemon, a lost socket) has an unknown outcome: the
client prints a `blocked` line that says the daemon ended the landing with no status, and tells you
to read `celetis daemon status` and run `land` again, and it exits 6. A new `land` finds the change
on the lane base, or lands it.

`celetis --agent <host> land` moves the line of the issue when it merges, and it then closes the
child and checks parent acceptance before it removes the worktree
(`docs/issue-tracker.md`, "Epics" and "Epic completion and repair"). A failed read or completion of the parent prints a warning, and
the cleanup of the child continues. While `land` runs, `celetis --agent <host> next-step <n>` gives
the stop of a landing that runs: the resolver reads the holder of `land-<n>`, and a process read
that fails keeps the landing. That stop is a stop of an observation, not a stop of the issue, so
the job does not end the session. An agent that waits for a background command can end its turn
and report `done` or `idle`. So while the script runs, for up to 30 minutes, the board can show the
session in Needs you as `turn ended`: do not leave that session. If a session ended during a
landing, wait until `celetis --agent <host> next-step <n>` gives another line, and then run
`celetis --agent <host> land <n> '<subject>'` again from the main checkout: it completes the
landing. After the merge the issue is finished, so Run and `celetis --agent <host> run <n>` start
nothing, and no card shows the lane worktree and the branch that stay.
`celetis --agent <host> worktree --remove <n>` also removes them after the merge of the PR; it does
not close the epic.

**The check of a repeated mistake.** A landing on the trunk reads the lessons at the tip of the trunk on
`origin`. It does so after it closes the issue and before it removes the worktree. A lesson proposes a check when
it is active and has the follow-up `proposed` in its newest review. The list `incidents` of that follow-up
names the incidents whose mistake the check would reject. A lesson is due when three conditions hold. It
proposes a check. That review names three or more incidents that the lesson holds. No issue covers it. For a
due lesson, the landing opens one issue with the labels `needs-triage` and `lesson-check`. A proposed check
needs no separate authorization. This step opens its issue when the lesson is due.

- **The limits.** One landing opens one issue at most. It opens none while three issues with the label
  `lesson-check` are open.
- **The order.** The lesson with the most named incidents that it holds is first.
- **The issue that covers a lesson.** It has the label `lesson-check`, and its title names the lesson. An open issue
  covers it. A closed issue covers it until the newest review names more incidents of the lesson than the title
  says. A closed issue covers nothing when a review of the lesson has the follow-up `verified` with the
  reference of that issue.
- **Two landings.** In one Git repository folder, one landing at a time opens an issue. Another landing that
  finds it busy goes on and prints nothing.
- **No step.** These landings do not do this step: a landing on another lane base, `land --branch`, and
  `land --update`. A marked issue whose back-merge stops does not do it. A new `land` of a marked issue that is already closed does not do it either.

The step prints only these lines. When its reads work, it prints nothing in three cases: no lesson is
due, three check issues are open, or another landing holds the lock:

```text
land: opened #<k> for a check of the lesson <name>: <url>
land: warning: <tracker> refused the issue for a check of the lesson <name>; no issue was written; the next landing on <trunk> tries again: <cause>
land: warning: the issue for a check of the lesson <name> has no readable answer; the issue can exist; the next landing on <trunk> tries again: <cause>
land: warning: no issue for the check of a lesson: <cause>; the next landing on <trunk> tries again
land: warning: <url> has no label lesson-check; add it, or the next landing on <trunk> can open a second issue
```

No result of this step changes the exit of the landing. Only a signal or a stop of the daemon ends the
landing there. The change is then on the trunk, and the worktree stays. The landing prints
`land: the change of #<n> is on <trunk>; run <command> again`, and the status is 143, or 128 plus the
number of the signal. A new `land` completes the cleanup.

Before each push, PR, re-run of a check, and merge, `land` reads the issue again, as it reads the
Git state again, and the refusal gives the resolver line of the issue
(`landable` in `engine/lib/workflow/workflow.ts` of the engine). The push of the lane branch before the
hold check comes before this read. At each of these checks, `land` also
reads the name of the base again, and it does so before it holds a change. A name that differs from the
lane base stops the landing with exit 3 and changes nothing more on `origin`.

A change that is already on the lane base skips these checks. Two cases count. In the first, the
merge tree is the tree of that branch, and a commit there has the issue key in its subject. In the
second, a merged PR into that branch has the lane tip as its head. So a second run after a stopped
cleanup completes the cleanup on the closed issue.

With the landing `merge`, a main checkout on the lane base moves to the new head. A main checkout on
another branch stays. For a landing on the trunk, `land` then prints
`land: the main checkout did not move to origin/<trunk>; run git pull on <trunk> there`. For another
lane base, it prints this line only when the main checkout is on that branch and did not move.
For another lane base, `land` also prints `land: the worktree <path> is on <base> and did not move; run git pull there`.
The line names a worktree of that base, other than the main checkout, with a folder on disk. `land` never moves that worktree.

**A marked issue.** An issue with the label `also:<branch>` lands in two parts in one `land` run
(`docs/issue-tracker.md`, "Labels"). An issue with no mark lands as this section says, with no change.

- **The mark.** The maintainer adds it with `celetis --agent <host> issue <n> also <branch>`. A mark counts only on its issue. A person removes it by hand.
- **Before the landing.** `land` reads the marks first. It stops with exit 3, and nothing lands, when the lane base is not the trunk. It stops when a mark names the trunk or an invalid name. It stops when a marked branch is not on `origin`. With `pr`, it stops when the repository setting says that it refuses merge commits.
- **The two parts.** The change lands on the trunk first. `land` posts one comment with the landed commit and the waiting branches. Then it runs the back-merge for each marked branch, in the order of the names. A stop of one branch does not stop the next.
- **The back-merge.** It makes one merge commit with two parents: the tip of the branch, then the tip of the trunk. Its subject is `chore: merge <trunk> into <branch>`. The checks of the landing run on that commit. The trunk never moves in this part.
  - With `merge`, `land` checks out the commit in a temporary worktree and pushes it with a lease on the tip that it read. With `pr`, it opens a PR from the temporary branch `celetis-update/<hash>` into the marked branch. It merges that PR with the method "merge commit".
  - A change of the marked branch during the checks stops the back-merge with exit 4. The branch is as it was.
  - A mark that the maintainer removes during the checks is read again before the push or the merge. The branch is then as it was. At a conflict, the landing reads the mark again before it keeps a repair worktree.
  - A branch that has all of the trunk needs no merge.
  - All of the trunk comes along. A conflict can come from a change of another issue.
- **The close.** While a branch waits, the issue stays open, and the lane and its worktree stay. When each marked branch has the change, `land` closes the issue, completes the parent epic, checks the lessons, and removes the lane. The close comment names each branch and its commit.
- **The PR of the issue.** With `pr`, the PR of a marked issue has the body `Refs #<n>`, so GitHub does not close the issue at the merge. Right before the merge, `land` changes only the link of a body that disagrees with the marks. For an issue with no mark, it changes only a body with `Refs #<n>`. Right before the merge, `land` can read a mark that the start did not read. The run then goes on as a marked issue, as a next start would. The history of the board reads `Refs #<n>` as it reads `Closes #<n>`.
- **The next start.** A `land` after an end of the process reads what is left, and it lands nothing again. A branch that has the change is done, also after a merge by hand. `docs/issue-tracker.md`, "Branches, PRs, merge", gives the record of the landed commit. The entry of such a lane prints `the change is on <trunk> in <commit>; only the back-merge of the marked branches is left`. The step then runs no task and goes directly to the landing.
  - A hold applies only to the landing on the trunk. The back-merge needs no second release.
  - A closed issue gets no back-merge. `land` removes the lane and prints one line `celetis land --update <branch>` for each branch that lacks the change.
  - A marked branch that is not on `origin` is exit 3.
  - `celetis worktree <n>` changes nothing in a lane that waits. `worktree --remove` refuses that lane.
  - `land <n>` for a lane that is not on this machine refuses. Its line names `celetis land --update <branch>`.
- **The stops.** A back-merge that stops prints `land: the change of #<n> is on <trunk>; <text>`. The change is on the trunk, and the issue stays open. The stop keeps its exit class (3, 4, 5, or 6). Exit 7 is only for a close, a removal, or a pull that stopped. With several stops, the exit is that of the first of these: a repair (4 or 5), a changed branch (4), each other stop. Each stopped branch has its own line. The press of Land on the board writes `## Landing refused` and `ready-for-human` for exit 4 or 5.
- **The repair.** A conflict of the trunk with the branch is exit 4. Checks that fail on the combined commit are exit 5. Each keeps a worktree `repair-<hash>` in the folder of the lane worktrees, with the local branch `celetis-repair/<hash>`. The line names the path.
  - Repair there. Read the other side, resolve each conflict, and keep the behavior of both sides. Commit the merge, run the verify gate of the project there, and run the same `land` again.
  - `land` accepts the repair when its worktree is clean and has no started merge. Its tip must hold the branch tip and the landed commit. Else the exit is 3, and the line names the cause.
  - A branch that moved is merged into the repair. A new conflict then stops the landing with exit 4.
  - Make the repair as a merge commit, never as a squash. A squash brings the same conflict again at the next merge.
  - After the branch has the change, `land` removes the repair. To drop a repair, remove its folder with `git worktree remove` and delete its branch. The next start begins again.
- **`land --update <branch>`.** It runs the back-merge and the repair for one branch with no issue. The maintainer starts it. An agent runs it only when the maintainer names that branch. No step of a lane, no run, and no auto mode starts it. Use it for an issue that closed with no mark. Use it for a regular update of a long-lived branch. Use it to repair a conflict before `land --branch`.
  - It takes no issue and no subject. It writes no issue and ignores each hold. It excludes `--branch`. It uses the line of landings, the signals, and the exits of `land --branch`.
  - Exit 2: an invalid name, the trunk, the default branch, a branch of an issue or a prototype, or a branch not on `origin`.
  - Exit 0 with `land: <branch> has all of <trunk>; nothing to merge`: nothing is left.
- **The risks.**
  - **Two check runs.** A marked landing runs the checks two times and holds the line of landings for both parts.
  - **A forgotten mark.** An issue with no mark closes as today. Nothing says that the branch lacks the change. Run `land --update`.
  - **A busy branch.** A landing on the branch from another machine during the checks stops the back-merge. The landings of one machine wait in one line.
  - **A wrong repair.** An agent resolves a conflict, and only the checks of the project test it. The two parents stay in the history, so the maintainer can revert the merge.
  - **The checks of a PR.** A workflow that runs only for PRs to the default branch gives no check on the PR to another branch. The back-merge with `pr` then stops.
  - **A close by GitHub.** A person who links the PR to the issue by hand makes GitHub close the issue at the merge. The back-merge of that run goes on. A later `land` finds a closed issue, merges nothing, and prints the command.

The exit status and the first word of the `land` line give the result:

| Status | First word | Result | Examples |
|---|---|---|---|
| 0 | none | landed | The change is on the lane base. A warning does not change the status, for example when the parent of the issue cannot be read. On a computer, a failed push of the lane branch before the landing is such a warning. When GitHub refuses the deletion of the remote lane branch with HTTP 403, `land` moves that branch to the lane base. One line then says that the branch has no own work. When the move fails too and the branch is still on `origin`, a warning names the branch. A remote lane branch with commits that the landing did not see stays, and a warning names its commit. On a computer, `land` then archives the prototype branches of closed issues, with one line for each. When the archive of a branch fails, that branch stays, and a warning gives the cause (`docs/issue-tracker.md`, "Branches, PRs, merge") |
| 1 | none | an internal error of `land` | an unexpected exception; the 500 answer of the daemon, with its line |
| 2 | `usage` | usage | bad arguments (the usage line); no Git checkout; a run from inside the lane worktree; a dirty lane worktree; no lane branch; nothing to land; an invalid configuration; a refusal of the request by the daemon with code 2, with its line (for example the 400 usage line of the requests, or the 413 line of a subject that makes the body more than 16 KiB) |
| 3 | `prerequisite` | the issue is not ready to land | The landing prerequisites of `docs/issue-tracker.md`, "Branches, PRs, merge". A refusal of the marks before a marked landing, and a repair worktree that is not ready ("A marked issue"). Another live holder of `land-<n>`. The name of the base changed after the lane started: name the old base again, or delete the lane and start again. The lane base is not on `origin`. The base labels give no clear name, so `land` refuses them. A move of the lane to its base stopped: run `worktree <n>`, then `land` again. A daemon at another revision. The line names the old side and the act that fixes it: restart the daemon, start a fresh session, or run the installed `celetis`. A held change that has no release for its content: press Land on the board again |
| 4 | `repair` | the lane needs a repair | A conflict with the lane base. A lane branch that does not contain the head of the lane base. A head of the lane base, a lane branch, a lane checkout, or a PR that changed during the landing. A missing lane worktree with the landing `merge`. Lane lessons that do not validate. An issue with the label `lesson-check` whose result no lesson at the tip of the lane branch records. The newest review of a lesson records it with the follow-up `verified` or `not-needed` and the reference `#<n>`. No record is necessary when the lesson that the title names is retired with no current replacement. A release that a conflict with the lane base voids, or that an edit there voids when it changes the released content. With the landing `merge`, or for a held change, a lane branch with no net change against the lane base. It does not count when a commit there has the issue key in its subject |
| 5 | `checks` | a check is not green | a failed CI check, also after its re-run; a workflow run of the PR head that failed to start, or that ended not green with no check run; a failed `suite` with the landing `merge` (`docs/configuration.md`) |
| 6 | `blocked` | an external block | The tracker or the code host does not answer or refuses an act, also in the read of the base. A fetch fails. A push fails, and the commit is not on the lane base of `origin`. After a push with no answer, `land` reads `origin`. A commit there counts as pushed. `origin` has lane commits that the local lane lacks. On a computer with `pushLanes: false`, `land` does not make this check. In a cloud session, the push of the lane branch fails. The checks did not finish, or no check ran. A read of the PR, its checks, its workflow runs, or a re-run failed in the last check or until the end of the wait. The main checkout is on the lane base, and it is dirty or has commits that this branch on `origin` does not have. The main checkout is on a prototype branch of the issue. The landing mechanism, the trunk, or the default branch changed. Two branches or two PRs match. An incomplete lesson transaction (`lesson-store recover`). A failed read of the lessons at the tip of the lane branch, for an issue with the label `lesson-check`. A lesson lock that stays busy for 10 seconds. A daemon that cannot be read: the line tells you to read `celetis daemon status`. A request during a stop of the daemon (the 503 line). A landing that waits in the line when the daemon stops. A stream with no status (above) |
| 7 | `cleanup` | landed, the cleanup stopped | The change is on the lane base. The removal, the pull of the main checkout, or the close of the issue stopped, also by an abort. An abort during a back-merge or the check of the lessons gives 128+n instead. Run `land` again. A stop of a back-merge is never exit 7 |
| 9 | none | held, nothing landed | the line `land: #<n> is held; nothing landed`: the hold is active, and the change has no release for its content ("A held change") |
| 128+n | none | a signal | A signal to `land` stopped it, and the landing aborted, in the daemon or in the direct landing. When the change is on the lane base, a new `land` completes the cleanup. The status is 143 also for a stop of the daemon before the change is on the lane base. It is also 143 for such a stop during a back-merge or the check of the lessons |

### A landing of a long-lived branch

A long-lived branch holds the work of many issues. Each issue landed on it through its base label ("The base of an issue"). Two kinds exist. A feature-type branch, for example `develop`, collects work for some weeks, goes to the trunk, and is then removed. A brand-type branch, for example `brand-1`, differs from the trunk and stays. The maintainer lands either kind with one command in the main checkout:

```text
celetis --agent <host> land --branch <branch>            the branch stays
celetis --agent <host> land --branch <branch> --remove   the branch goes away after it lands
```

- **Who starts it.** The maintainer. An agent runs it only when the maintainer names that branch. No step of a lane, no run, and no auto mode starts it. The engine has no guard for this rule. It has none for who starts `land <n> '<subject>'` either. The form takes no issue and no subject. It writes no issue and closes no issue or epic. It ignores each hold, because each issue closed when it landed on the branch.
- **What lands.** The commits that the branch has on `origin`. A local commit that is not on `origin` does not land. Without `--remove`, `land` prints a warning line with the number of such commits.
- **The combined commit.** One merge commit with two parents: the tip of the trunk, then the tip of the branch. Its tree is the clean merge of the two. Its subject is `chore: merge <branch> into <trunk>`. The commit of each issue stays visible on the trunk. You can revert it there. The branch itself never moves.
- **The steps.** `land` fetches both branches and removes the temporary worktree of an earlier run. It stops when nothing is left to land. It makes the combined commit and checks it out in a temporary worktree. It checks the lessons there. It runs the checks of the landing on that commit. It reads both tips and the settings again, and then puts the commit on the trunk. A changed tip, trunk, or default branch stops the landing at that read. A new stop of the removal does the same. Nothing lands. Then `land` moves a clean main checkout that is on the trunk. In a Celetis source it also installs the trunk copy when the trunk is the default branch ("A landing"). A failure of this last part is a warning line, and the exit does not change. The line for the main checkout says to run `git pull` there. With `--remove`, the removal comes last.
- **The landing `merge`.** `land` runs the worktree setup and the `suite` of `.celetis.yaml` at the project root of the temporary worktree. It then pushes the commit to the trunk with no force, at the tip that it read. The rules of the main checkout of `merge` apply: it must be clean, with no local commit.
- **The landing `pr`.** `land` pushes the combined commit to a temporary branch of its own on `origin` (`celetis-land/<hash>`). It opens a PR from that branch to the trunk. The PR names the long-lived branch. The wait, the rule of green checks, and the one re-run of a failed check are as for an issue. Then `land` merges the PR with the method "merge commit" at the checked commit. Then it deletes the temporary branch. A failed deletion is a warning line that names the branch. GitHub adds a merge commit of its own above the combined commit. So the trunk gets two merge commits with `pr` and one with `merge`. Both have the same tree.
  - The temporary branch is the head of the PR. A push to the long-lived branch does not change the PR. The setting of GitHub that deletes the head branch after a merge cannot delete the long-lived branch.
  - A second run uses the open PR again when its head has both current tips as parents. Else it updates the temporary branch and the same PR.
  - The repository must allow merge commits ("Allow merge commits" in its settings). When it does not, `land` stops with exit 3 before it opens a PR and names the setting. It never falls back to a squash. Another refusal of the merge, with the trunk as `land` read it, is exit 6, and the PR stays open. When GitHub does not report the setting, `land` goes on. A refused merge then stops the landing after the checks, with exit 6, or with exit 4 when the trunk moved.
  - When the head or the base of the PR does not match the checked commit, `land` reads the target again first. A moved trunk stops with exit 4 at once. A mismatch that this read does not explain stops with exit 6 after the wait. Close the PR, then land again.
  - **The window.** `land` reads both tips and the settings again right before the merge. The merge itself is a request to GitHub. The field `sha` of that request binds only the head of the PR. The trunk can move after the last read. GitHub then merges the head into the new trunk. The result is a tree that no check read. The documents of GitHub name an option that closes the window: "Require branches to be up to date before merging". It is an option of the branch protection setting "Require status checks before merging". It closes the window only when it applies to the login of `gh`, because `land` merges with that login. By default, a branch protection rule does not apply to a login with admin permissions. The setting "Do not allow bypassing the above settings" makes it apply. By those documents, GitHub then refuses the merge of a PR whose base moved. `land` reads the trunk again. It stops with exit 4 (the head of the trunk changed), and the PR stays open. Land again. No run of Celetis observed this refusal or this exit on a real repository. A project that lands long-lived branches with `pr` turns both settings on for the trunk. Else start the landing when no run lands on the trunk. The landing `merge` has no window, because its push has a lease on the tip that `land` read.
- **Limit.** An issue lands as a squash, so a conflict with the trunk can stay after such a repair. Run `celetis --agent <host> land --update <branch>` first. It merges the trunk into the branch as a merge commit and keeps a repair worktree for a conflict ("A marked issue"). Then land the branch again.

**The removal.** `--remove` is optional. It stops with exit 3 before the checks, and nothing lands, when one of these is true. The line lists each one:

- An open issue has the branch as its base, through its own label or the label of its epic. An open epic with the label counts too. Finish the issue, or name another base with `celetis issue <n> base <branch>`.
- An open issue has the label `also:<branch>`. A mark counts only on its own issue. Land the issue, or remove the mark.
- A lane on this machine started from the branch and has work of its own. After the removal, that lane could not land.
- A worktree that has the branch checked out has uncommitted changes. Or the local branch has commits that are not on `origin`. Ignored files of such a worktree do not stop the removal, and they go with the worktree.
- The main checkout is on the branch. Or the command starts inside a worktree of the branch.

A failed read of a stop is exit 6. It never counts as "no issue". Right before the removal, `land` makes these checks again. It also reads whether the trunk contains the tip of the branch. When one check fails, or the branch has new work, the branch stays. The exit is 7 when this run put the work on the trunk, else 3. The line gives the cause and says to run the command with `--remove` again. Else `land` removes the worktrees of the branch, the branch on `origin`, and the local branch. It deletes the branch on `origin` only at the tip that it checked. A push at the last moment makes the deletion fail and loses nothing. When the trunk already has the whole branch, the same removal runs with no checks and no suite. Each stop is then exit 3. A second run completes a removal that stopped. It skips each part that is gone. It removes the local branch only when the trunk contains it. A local branch with other commits stays, and the exit is 3. When GitHub refuses the deletion with HTTP 403, `land` prints a warning that names the branch and exits 0. The label `base:<branch>` stays in the tracker. A later issue that names the removed branch gets the stop of "The base of an issue" for a missing branch.

**The line.** The landing of a branch uses the one line of landings of the daemon. With no daemon, it runs in the process of `land`. The output of `celetis daemon status`, the line that names the landing ahead, and the lifecycle log name the branch in place of an issue. A second request for the same branch is exit 3 while the first one waits or runs. Signals and the end of the client act as for an issue. A landing that ends during the checks lands nothing.

**The exits.**

| Status | Result of `land --branch` |
|---|---|
| 0 | The branch landed, or the removal that was asked for is complete. A warning does not change it, also HTTP 403 on the deletion |
| 2 | An invalid branch name. The trunk. When the field `trunk` names the branch, the line says to set the trunk to the default branch first. The branch of an issue or a prototype branch. A branch that is not on `origin` (with `--remove`, not when a part of it is still on this machine). Nothing to land without `--remove` |
| 3 | A stop of the removal, before anything landed or when this run landed nothing. The repository does not allow merge commits (`pr`). A second request for the same branch |
| 4 | A conflict with the trunk: the line names the files. A tip that changed during the checks, also when GitHub refuses the merge because the trunk moved. Lessons that do not validate. Land again |
| 5 | A failed `suite`, or a red check of the PR |
| 6 | A failed read, fetch, or push. A refused merge of the PR with the trunk unchanged, or a PR that does not match the checked commit. Checks that did not finish |
| 7 | The work is on the trunk, and the removal or a step after it stopped. Follow the last line: run the same command again for a removal, else `git pull` in the main checkout |
| 128+n | A signal. A landing that ends during the checks lands nothing. After a signal during the merge or the push, the work can be on the trunk. Read the trunk before another act: run `git fetch`, then compare `origin/<trunk>` with `origin/<branch>`. Then run the same command again. With the work there, it gives exit 2, or with `--remove` it goes on to the removal |

Read these before you start:

- A landing puts the whole difference of the branch on the trunk. A brand-type branch lands only when all of its content belongs on the trunk.
- Look for open PRs that people opened to the branch by hand before you use `--remove`. `land` does not check them. This text did not read what GitHub does with them after the deletion.
- Land when no run lands on the trunk or on the branch. Each change of either tip during the checks stops the landing.
- The board reads the trunk. After the landing it can show the commits of the issues with their own dates. With `pr`, an issue that landed on the branch by a PR can be missing there.

### A held change

A hold keeps a built `feature` or `bug` change on its branch until the maintainer lands or discards it. The hold needs the landing `merge`.

- **The setting.** `holdLanding: true` in the main `.celetis.yaml` holds each `feature` and `bug` issue after its build (`docs/configuration.md`, "Fields and defaults"). With the landing `pr`, the config is refused. With the setting off, `celetis --agent <host> issue <n> hold` or the entry Hold landing on a card holds one issue. A `chore`, a `hotfix`, and a `quick` change are never held.
- **The label.** `hold-landing` marks the hold. The engine makes the label in the repository when it is missing. A hold stays active while the issue has the label, has a history entry that added it, or has a `## Held` comment of the engine login. So a removal of the label by hand, and a later change of the setting to off, release nothing. Only a landing or a discard ends a hold. The act `issue <n> route` to `chore`, `hotfix`, or `quick` exits 3 while a hold is active. It also exits 3 when the setting is on for a built `feature` or `bug`.
- **The hold.** `land` reads the hold before it changes the lane base. When the change has no release for its content, `land` writes the label and a `## Held` comment with the head, the patch, and the subject. It prints `land: #<n> is held; nothing landed` and exits 9. The patch is the `git patch-id --verbatim` of the net diff from the merge base to the tip. A second `land` with the same head and patch writes no second comment. The resolver stops a held issue as `held`, and auto mode does not take it. A held branch with no net change against the lane base exits 4. It does not when a commit there carries the key of the issue in its subject.
- **The release.** A `## Released` comment with the head and the patch lets the change land. Only the Land press of the board writes it. The `comment` act refuses a file that starts with `## Held` or `## Released`. A `## Held`, `## Released`, or `## Landing refused` comment counts for the hold only when its author is the login that the engine uses for the tracker. On GitHub, this is the login of `gh`. On the local tracker, it is the identity that the engine writes with. On Plane, it is the account of the key `PLANE_API_KEY`. A comment of another author counts as no record. When the engine cannot read its login, `land` exits 6, a press answers with code 6, and nothing lands. The release counts when the patch of the content is the released patch and the tip carries the released content. The tip carries it as the same head, or as the same clean merge with the lane base. A lane base that moved with no change near the lines of the change keeps the release. The landing merges the lane base into the lane worktree, and the suite runs on that tip. A conflict with the lane base, or an edit there that changes the released content, exits 4 and writes no record. When the name of the base changed, a Land press writes the release, but nothing lands. Content that is not the released content gives a new `## Held` and exit 9.
- **The Land press.** Land sends the head and the patch of the card. The daemon refuses the press when the card differs from the latest record. It also refuses a branch that does not carry the content of that record. A refused press writes nothing. The branch carries it by the rule of the release above, so a lane base that only merged into the lane keeps the press. For a `held` issue whose lane branch is old or has other content, the refusal names `celetis --agent <host> worktree <n>`. When the content still differs, `celetis --agent <host> land <n> '<subject>'` holds the current content. For a `released` issue whose lane branch has other content, the refusal names the command `celetis --agent <host> land <n> '<subject>'`, and the card shows that line. The command writes a new `## Held` for the current content and exits 9, and a new press then lands it. For a `held` issue it writes `## Released`. It then runs the normal landing with the subject of the latest `## Held`, the default host of the agent order, and the main checkout as `from`. The suite runs on the tip that lands. A landing that ends with 4 or 5 writes `## Landing refused` with its `land:` line and `ready-for-human`, so no session starts by itself. After another failure the record stays `## Released`, the board shows the line, and a new press retries. A press runs no session, so lesson curation runs when a round ends and never after a release.
- **The Discard press.** After a confirmation, Discard needs a `held` or `released` issue and a clean lane worktree. The daemon pushes the lane branch to `origin`, closes the issue as `wontfix` with a comment that names the branch and its head, and removes the worktree. The commits stay on the `origin` branch. A failed push changes nothing else, and each act can run again after a partial failure. A press on a closed `wontfix` issue that still has its lane branch writes nothing to the issue and finishes the removal. The fetch of a Land press, and the push and the lane removal of a Discard press, take no prompt. They use the `GIT_SSH_COMMAND` of the daemon unchanged. With none, they use the `core.sshCommand` of the project with `-o BatchMode=yes` added. Else a project that sets only `GIT_SSH` keeps that program, and the press cannot add the option to it. Else they use `ssh -o BatchMode=yes`.
- **The limit.** The press is no proof of who pressed Land. An agent with the `gh` login of the engine can still write a record.

## Gates

Each step of each lane has a gate, and so has the triage of an issue with no lane. A lane does not
share its gates: `plan` of `feature` and `plan` of `bug` have a gate each. An `auto` step starts by
itself. A `manual` step starts with an explicit
single-issue start, or Continue for the displayed step of a queued issue. The step is
the command of the `run` line with no prefix: `triage`, `bug`, `chore`, `hotfix`, `quick`, `plan`,
`implement`, or `verify`. The step `quick` is never at an `auto` gate. One command has another step name: `run /celetis:feature #<n>`, the line of an
`enhancement` with no spec, is the step `specify`.

`gates` in the main checkout's `.celetis.yaml` holds the project gates. Its keys are `triage` and
the lane names `feature`, `bug`, `chore`, and `hotfix`, not the label names. Only a person starts
the lane `quick`. Its gate is always `manual`. `gates` and `autoLanes` refuse `quick`. A queue stops
at its step. A person starts it with `/celetis:quick`, `celetis --agent <host> run <n>`, or Run on
the board. `triage` holds the gate of the triage of an issue with no lane. A lane holds `manual` or
`auto` for each of its steps, or a mapping from each of those steps to `manual` or `auto`. Each
omitted key and step is `manual`, and the config refuses a step that the lane does not have
(`docs/configuration.md`, "Fields and defaults"). The step `verify` has a gate of its own: `feature:
{implement: auto}` keeps `verify` at `manual`, and a lane value such as `bug: auto` sets it too. The
key `gates.bug` names the lane `bug`; `agents.steps.bug` and `sessions.bug` name the step `bug`.
With the default gates, each issue key or Run press starts one step. With `specify` of `feature` as
`auto`, the daemon starts a design session and waits for your first answer.

```yaml
schema: 1
tracker: github
landing: pr
gates:
  bug: auto
  feature: {implement: auto}
```

At a `manual` gate, a run prints
`the gate of <step> in the lane <lane> is manual: celetis --agent <host> run <n> starts <command>`,
or `the gate of triage is manual: …` for an issue with no lane, and ends.

`autoLanes` in the same file names the lanes that auto mode takes: a sequence with any of
`triage`, `feature`, `bug`, `chore`, and `hotfix`. The four last names are the lane names, not the
label names. `triage` stands for each issue with no lane, whose next step is `triage`. With a list,
auto mode starts a step only for an issue whose lane is in the list, and it starts a `triage` step
only when the list names `triage`. A run of auto mode continues only into a lane of the list: when
a triage routes its issue to another lane, the run ends before the next step, and a Run press or
`celetis --agent <host> run <n>` starts that step. With `[]`,
auto mode starts nothing: no step of a lane and no triage. It stays on, so a later edit of the list applies. Auto mode with no list takes each issue with no lane and each lane but `quick`. With a list that does not name `hotfix`, auto mode starts no
hotfix. The gates stay in force inside a listed lane. The list changes only auto mode: a start with
an issue key, a Run press, a queue run, `run resume`, and `run retry` work in each lane. An edit of
the list applies at the next read of auto mode and before the next step of its run, with no restart
of the daemon.

Auto mode starts no acceptance of an epic. You run it, or the chief orders it ([Work while you are away](#work-while-you-are-away)).

```yaml
schema: 1
tracker: github
landing: pr
gates:
  triage: auto
  bug: auto
  feature: {specify: auto, implement: auto}
autoLanes: [triage, bug]
```

With this file, auto mode takes a bug issue at its `bug`, `plan`, `implement`, or `verify` step, and its run
continues through each step to the landing. Auto mode starts no step of a feature. A start of a
feature with its number runs `specify` and stops before `plan` at its `manual` gate. A start of
`plan` by hand continues into `implement`.

## Work while you are away

The chief session stands in for you. With no chief, a question waits for you in its tab, or also on a
work item for a linked issue ([The channel](#the-channel)). No setting lets a session decide alone.

| You want | Command |
| --- | --- |
| The chief | `celetis --agent <host> chief` |
| The chief and auto mode | `celetis --agent <host> chief --auto`. `sauron` is its alias |
| To send the chief home | `celetis chief end`, or tell the chief that it can go |
| The state of the chief | `celetis chief status` |

Run `chief --auto` or `sauron` in your own terminal. In the shell of an agent session, both exit 3
and start nothing.

The chief answers the questions of the runs, orders the start of ready work, and orders the
acceptance of a finished epic with `run accept <n>`. The daemon refuses that order for an epic that you
set aside, and for one whose earlier acceptance changed nothing. You start these with
`celetis accept-epic <n>`. A question that one of the six blocks holds
still comes to you. You find each decision of the chief in its report
([ADR-0224](https://github.com/ddinkov10/celetis/blob/main/docs/adr/0224-a-chief-session-decides-for-the-maintainer.md)).

**The daemon keeps the chief on duty.** An `/exit` or a closed tab does not send the chief home.
The daemon opens a lost chief again, and the coordinator with it, at most 3 times in 24 hours. A
failed open counts, and the next try comes 60 seconds later at the earliest. An open by you does not
count. After the third open, the next end stops the opens. Then `celetis daemon status` and the log say
so. The daemon also types a note into the coordinator session.
Only `chief` or `chief --auto` opens the chief again. This holds over a crash, a restart of
the computer, and an update. A chief that you sent home stays home, except for an item of a linked
issue ([The channel](#the-channel)).

**The permission mode.** `chief --auto`, an open by the daemon, and `chief coordinator` use the
permission mode `auto` on Claude Code. `chief` uses your own mode. A session that is
open already keeps its mode, so it can stop at a prompt.

**A usage limit.** The daemon opens no second chief, and the wait does not count as an open. Each 60
minutes it types a note into the chief or coordinator session whose last turn ended at a limit. The daemon reads the limit from the usage capture of Claude Code, or from the session data of Codex and OpenCode. When it reads no limit, the session gets no note. Claude Code does not continue by itself after a
reset more than 24 hours away, or with an API key. During a usage limit, you can answer a question
in the tab of the run or in the coordinator session.

**A failed run** ends auto mode. When you started the two together with `chief --auto`, the chief
can turn auto mode on again with `chief resume`. The daemon refuses it in each of these cases:

- After the two started, you turned auto mode off.
- After the two started, you sent the chief home.
- The daemon started again with no takeover of the work, for example after a crash or a computer
  restart.
- Auto mode is on or still ends.
- An internal error ended auto mode, not a failed run.
- The same failure came twice: the same cause and error class. Two runs with no cause, or two with the cause `unknown`, count as the same when their error class is equal.

**Limits.**

- The chief looks for ready work only when a message comes. A new issue with no ended run waits until then.
- The chief can turn auto mode on with `daemon auto on`, which checks no caller. Only its own rules
  forbid that without your order.
- The permission mode of the host can refuse `chief resume`. Auto mode then stays off.
- A chief that is on duty all the time costs tokens.
- A wrong decision of the chief can land with no review by you. The text of an issue becomes code.

### The channel

A channel is a board of another tracker. The chief session asks you there, as a comment on a work
item with a mention, and your reply comes back to the run. The only kind is `azure-boards`.

**Setup.**

1. Make a personal access token of Azure DevOps with the scope "Work Items (Read & write)" only, and a
   short end date. Set it as `AZURE_DEVOPS_EXT_PAT` for your login, so that the shell of
   `celetis daemon start` has it. Restart a daemon that runs already from such a shell.
2. Add an entry to `channels` of `.celetis.yaml` with config schema 14
   ([Fields](configuration.md#fields-and-defaults)). An entry is the consent of the project to send its
   questions to that board. Each person who can read the work item can read them.
3. Run `celetis setup status` and read the accounts ([The channels](setup.md#the-channels)).
4. Link an issue with `celetis --agent <host> issue <n> channel <url>`, or end the link with `none`. You
   give the URL, never an agent.

**What happens.** A step of a linked issue gets the line `- chief: yes`, also with no chief
session. A step of `quick` never gets it. A run can wait while you sent the chief home or never
started it. Then the daemon opens a chief for that item only, at most 3 times for each item. The chief posts the
question. Your reply is the answer to that question only, never a new order. The rules of the chief
are in [CHANNEL.md](../skills/chief/CHANNEL.md), and the rules of the daemon are in the
[engine document](https://github.com/ddinkov10/celetis/blob/main/engine/README.md#the-channel).
Read [ADR-0227](https://github.com/ddinkov10/celetis/blob/main/docs/adr/0227-a-channel-brings-a-question-of-a-run-to-the-maintainer.md) for the choices.

**The results on the real Azure** (2026-12-29). A mention of the own account sends a mail, so one
account is enough. The mail showed the name, bold type, and the characters `<` and `&` correctly. A
wrong token gets a redirect to a sign-in page. The look of a comment on the work item page is not
checked.

**Limits.**

- A comment counts only when your account wrote it and edited it last. Another person gets one fixed
  reply.
- A work item has one open question at a time. A second run on it waits.
- After 3 opens of a lost chief in 24 hours, the daemon opens no chief, also not for an item. Then no new
  question reaches the work item. The command `celetis chief` opens the chief. The opens for an item do not
  count here: they have their own limit of 3 for each item.
- After a post with no answer, two comments with one reference can stay on the board.
- A reply that you wrote for one question after the next one appeared counts for the next one.
- A dialog of the host or a hold gets a notice. A reply does not reach the run and does not release
  the hold.
- The daemon reads replies only while it runs, and the key is visible to each agent of your login.
- A chief or coordinator that stops at a dialog or a usage limit holds back each new question.

## The board

The board is a local web page that shows each agent session of the repository and the next step of
each issue. The master daemon of the repository serves it. After `celetis daemon start` in any
checkout, open the URL in the line `daemon: board http://127.0.0.1:<port>`; `celetis daemon status`
prints it again. A repository with no daemon has no board.

The board has no config of its own. `board.port` of the main `.celetis.yaml` sets the first port
that the daemon tries, and the default is 4403. `PORT` in the environment of the daemon requests an
exact port. A person presses Run or Resume on the card of an issue to start its next step, Open
agent on a blocked issue, and Go on a session. A person presses Stop on the card of a session that
the daemon runs, to end it on purpose, and Set aside on a stuck card, to leave the issue for later.
Both acts move the issue to Idle as set aside. Auto mode never starts a set-aside issue; a Run or
Resume press starts it again. A held change shows in Needs you with the status `held`, its short
head and patch, and the presses Land and Discard ("A held change"). The menu of a `feature` or `bug`
card with no active hold has Hold landing, also on the card of a running issue and with a dirty
main checkout (the landing `merge` only).
[The board document](https://github.com/ddinkov10/celetis/blob/main/engine/board/README.md#start)
gives the start, the port rules, the cards, the keys, and the errors.

## What the script prints, and your act

| The case that the script prints | The maintainer's act | Then |
|---|---|---|
| The issue needs info, or the issue is `ready-for-human` | do what the printed line says; for `ready-for-human`, the latest `## Stopped` or `## Before landing` comment names the act, and "A stop", gives the act after a refused landing. The card of an issue with a current landing refusal reads `landing refused`: its `## Landing refused` comment names the cause | the next step starts with a Run press or with `celetis --agent <host> run <n>`; auto mode starts it only when its gate is `auto` and `autoLanes` permits its lane |
| The issue is deferred | press Bring back on the board, or run `celetis --agent <host> issue <n> undefer` | the issue resolves as it did before the deferral |
| The issue has several lane labels | keep one lane label and remove the others | as the first row |
| The issue has an open human step | do what the printed line says: the latest `## Before landing` comment names the act. The line names the evidence that is missing: a `## Human steps done` report and the removal of `ready-for-human` after the comment, the report, or the removal (`docs/issue-tracker.md`, "Completing a human precondition") | as the first row |
| The issue waits for a landing by hand | run `land` in your own shell, from the main checkout, as the line says | none: the landing finishes the issue |
| The issue is an epic with an open child, or with no child | none: each child is an open issue with its own flow | — |
| The epic waits for its acceptance: each child is closed | press Accept on its card in Needs you, or run `/celetis:accept-epic #<n>`, as the line says. The chief on duty orders it with `run accept <n>` | the acceptance closes the epic |
| The issue is finished, or closed as `wontfix` | none | — |
| The working tree is dirty | commit or stash | as the first row |
| Git cannot read a working tree (`cannot read the working tree`) | repair or remove the worktree that the line names | as the first row |
| A landing of the issue runs | none: a session lands the issue | start the script again when the landing ended |
| The script cannot read the issue from the tracker | With the tracker `github`, check `gh auth status`, the network, and the REST rate limit (`gh api rate_limit`). With the tracker `local`, read the line of `celetis --agent <host> issue <n> view`. With the tracker `plane`, read the `Plane:` line of that command. Check that `PLANE_API_KEY` is set in the environment of the daemon. Look for HTTP 429: the server needs a higher `API_KEY_RATE_LIMIT` | auto mode tries again by itself; press Refresh on the board |
| The next step has a `manual` gate | a Run press on the card, or `celetis --agent <host> run <n>` | — |
| A run of auto mode ends before a step whose lane `autoLanes` does not name (`autoLanes does not name <name>`, where `triage` is the name of an issue with no lane) | a Run press on the card, or `celetis --agent <host> run <n>`, starts the step; to let auto mode take the lane, add its name to `autoLanes` ("Gates") | — |
| A run of auto mode reaches the step of `quick` (`only a person starts quick`) | a Run press on the card, or `celetis --agent <host> run <n>` | — |
| The session ended with no spec on the issue | open the session again, or read the comment of a spike | a Run press, or `celetis --agent <host> run <n>` |
| The session ended with no progress, and the next command is not `/celetis:feature` | open the session again, or read the issue; to leave the issue for later, press Set aside on its card on the board | a Run press, or `celetis --agent <host> run <n>` |
| The session failed with no progress (`the session failed: <cause>: <detail>`) | the `failed` card on the board names the cause, and its details show the full detail and the fix (also `celetis --agent <host> attempts <n>`); fix the cause, then press the action of the card, Resume or Start fresh; to leave the issue for later, press Set aside on its card on the board | a Run press, or `celetis --agent <host> run <n>` |
| The start waits for a free slot (`waits for a free slot (<working> of <max> work)`) | none; to start more sessions at once, raise `maxAgents` in `.celetis.yaml` | the step starts when fewer sessions than the maximum work |
| The next step skips a step of its lane (a refused skip) | read the issue ([The start of a step](https://github.com/ddinkov10/celetis/blob/main/engine/README.md#the-start-of-a-step), "A refused skip"). When a label or a heading is wrong, fix the issue. When the skip is correct, start the refused step by hand | a Run press, or `celetis --agent <host> run <n>`, starts the next step; auto mode does not start a refused step |

A Run press sends the request of `run <n>` to the daemon, which answers at its first decision. The
CLI prints a line of this table only when the run ends at its first decision or is refused. Else the
line is the `line` of the row of `celetis daemon status` and a line of
`<git common dir>/celetis/daemon/daemon.log`. Read the state on the issue card; a startup stop
appears in its existing warning area after the board reads the outcome of the run in the status of the daemon. `engine/board/README.md` of the repository `celetis` gives
the state of each issue and the card of each state.

A finished issue is closed with no `wontfix` label. After a landing, the change is on the lane base.

## Acceptance status

Each item gives the current status of one capability or host part, the host versions that its
evidence observed, its open checks, and the issue that holds the evidence. A status word claims no
more than that evidence shows: PASS, partial, BLOCKED, FAIL, or unverified. An item that has no
issue, or no evidence comment on its issue, points to the history of this document. Required acceptance covers
Claude Code and Codex TUI/CLI only (ADR-0016). A desktop probe has its own record. A BLOCKED or
UNRUN desktop probe does not block complete CLI checks, and a desktop success does not close a CLI
gap. An observed version is no minimum version.

- **The channel (#557).** partial. Hosts: the real Azure DevOps REST API 7.1-preview.4 on
  2026-12-29 (the mail of a mention, the token, and the text of a comment). Claude Code 2.1.358 and
  hc 0.1.23 (the turn number of a session). OpenCode 2.7.0 (the reading cases R1 to R7 of the chief
  and the coordinator passed). Open: the check of the whole path on a real board and the look of a
  comment on the work item page. A real channel session on OpenCode is open. Codex is open too
  (ADR-0146). Evidence:
  [issue #557](https://github.com/ddinkov10/celetis/issues/557).
- **OpenCode 2.7.0 (#679).** partial. Hosts: OpenCode 2.7.0 (`@opencode/cli` from npm) on native
  Windows 11, with the model `opencode/deepseek-v4.1-flash-free` and no sign-in, in a lab of
  `scripts/herdr-lab.ts` on 2026-12-29. All live checks passed. L1 was a
  step session of the daemon, and L2 an `assist` session in a tab. L3 was a build with subagents.
  L4 was a router note on a direct call, and L5 one on a call inside `execute`. L6 was the
  direct-merge policy, and L7 the MCP call form. Open: macOS, and Codex (ADR-0146). Evidence:
  [the live checks](https://github.com/ddinkov10/celetis/issues/679#issuecomment-8185078824).
- **E2e tests in the lanes (#493).** partial. Hosts: Claude Code 2.1.353 and OpenCode 2.5.1 (their
  `--version` output on 2026-12-20). Tools: e2e 0.26.1, @e2e-dev/web 0.17.2, @e2e-dev/mobile 0.13.1,
  agent-device 0.21.45, with an iOS simulator (iPhone 17, iOS 26.3) on macOS with Xcode 27.3. Open:
  a physical iPhone, connected and disconnected; Android (no `adb` on the Mac). Also open: native
  Windows (WSL only), the MCP server of the runner in a step session, and Codex (ADR-0146).
  Evidence: issue #493.
- **A failed run names its cause and its recovery (#372).** partial. Hosts: Claude Code 2.1.332, with
  a fake Messages API (no answer of the real API). A 400 `invalid_request_error` with the body
  `probe: invalid request` gave the `error` value `unknown` of `StopFailure`, not `invalid_request`,
  so that failure got the cause Unknown. Open: a 400 body that gives `invalid_request` (Broken session
  fires only for that value; other 400 bodies are unverified). Evidence:
  [the Premise proof](https://github.com/ddinkov10/celetis/issues/372#issuecomment-7253779434).
- **The coordinator session starts assist runs for held issues (#361).** partial. Hosts: Claude
  Code 2.1.330 (the reading checks of the skills `coordinate` and `assist`, 60 of 60 PASS), Bun 1.4.4
  on Windows 11 (probes of the engine modules), and a lab of `scripts/herdr-lab.ts` with hc 0.1.21
  and herdr-app 0.1.16 (the scenarios V1 to V5: 25 PASS, 1 FAIL, 1 UNVERIFIED; a synthetic host, no
  real host). The FAIL is an exit 6 of `run assist <n>` at the end of a daemon stop. It is a known
  limit of ADR-0128, "Known limits". Open: an exit request of `coordinator end` into a composer that
  holds a draft, with a real host; the takeover by the restart successor of an update restart (the
  lab ran a plain `daemon stop` and `daemon start`); a coordinator session of the installed engine
  with a real host; Codex (the project does not use codex). Evidence: the Verify evidence of
  [#361](https://github.com/ddinkov10/celetis/issues/361).
- **Versioned releases and a pin for each machine (#64).** partial. Hosts: Claude Code 2.1.328,
  codex-cli 0.167.0, Git 2.56.0, macOS (private homes and a fixture repository). Open: the fresh
  interactive Claude session that loads the copy after a move (the build proved the native
  selection and the files of the folder only); the signed-in Claude session start with a project
  entry of `celetis` (the private start stopped at the sign-in screen, with no trust dialog); a
  failure of Codex itself between the remove and the add of a move; the `github` source shape of the
  user entry against a host; native Windows (no Windows host in this build). Evidence:
  [#64](https://github.com/ddinkov10/celetis/issues/64) and ADR-0118.
- **Native Windows as a support target (#309).** unverified. Hosts: none recorded yet. Open: each
  scenario of the Verify phase on a Windows host, with Claude Code and with Codex: the daemon with
  no window for the daemon or its children, a run, resume, and retry, the queue, the coordinator, a landing, the forced end after
  the exit grace, the job proof of a usage-limit hand-off, an update restart, the lab, and the
  private socket folder. Evidence: the Verify evidence of
  [#309](https://github.com/ddinkov10/celetis/issues/309).
- **Modern Web Guidance in the lanes (#338).** partial. Hosts: Claude Code 2.1.327 and 2.1.328,
  Codex CLI 0.167.0. Open: the Codex checks of #338 (the reading checks, the build task with the
  skill, the build task with no network, and the child agent), blocked by a usage limit of the
  Codex account; a lane with the user-scope install of the maintainer. Evidence:
  [#338](https://github.com/ddinkov10/celetis/issues/338).
- **The end of the processes of an attempt (#343).** partial. Hosts: hc 0.1.21, herdr-app 0.1.16,
  Bun 1.4.4, macOS 26.4.1, synthetic Claude hosts. Open: native Windows (the job end of a Stop and
  of a recovery); native Linux; a real Claude host. Evidence:
  [#343](https://github.com/ddinkov10/celetis/issues/343).
- **Model and effort of a step session (#290).** partial. Hosts: Claude Code 2.1.322, Codex CLI
  0.167.0, Bun 1.4.4. Open: a real `fable` start in a tab at the consent prompt of usage credits; a
  provider other than the Anthropic API; a real Codex step start with the tier rule. Evidence:
  [#290](https://github.com/ddinkov10/celetis/issues/290).
- **Coordinator session (#252).** partial. Hosts: hc 0.1.20, herdr-app 0.1.15, Claude Code 2.1.322,
  Codex CLI 0.167.0, Bun 1.4.4. Open: a coordinator session of the installed engine with the real
  hosts (the checks after the landing); a Codex coordinator session, whose daemon commands need the
  approval of Codex outside its sandbox; native Windows (the Verify evidence of #309). Evidence:
  [#252](https://github.com/ddinkov10/celetis/issues/252#issuecomment-6792535220).
- **Coordinator chat (#326).** partial. Hosts: Claude Code 2.1.325, Codex CLI 0.169.0, hc 0.1.19,
  Bun 1.4.4. Open: a Codex coordinator chat shows a call entry only when its item completes (the Codex
  record holds no running call); a real interactive coordinator session of each host (the Verify
  phase); native Windows (the Verify evidence of #309). Evidence:
  [#326](https://github.com/ddinkov10/celetis/issues/326#issuecomment-6895016716).
- **Owned-step usage recovery (#236).** partial. Hosts: Claude Code 2.1.318, Codex CLI 0.166.0,
  Bun 1.4.4. Open: a real ordinary Claude turn (BLOCKED by the weekly allowance); Codex
  termination proof (Codex stops and keeps its Resume information); native Linux; native Windows
  (the job proof; the Verify evidence of #309); the
  exit-watcher, PID 1, and process-snapshot timing cases; the Starting-row timing of the board.
  Evidence: [#236](https://github.com/ddinkov10/celetis/issues/236).
- **Native usage adapters (#236).** partial. Hosts: Claude Code 2.1.318, Codex CLI 0.166.0,
  Bun 1.4.4. Open: a real ordinary Claude turn (BLOCKED by the weekly allowance); a live
  subscription refusal and failover; Codex termination proof; native Linux; native Windows (the
  Verify evidence of #309). Evidence:
  [#236](https://github.com/ddinkov10/celetis/issues/236).
- **Product-owned setup references (#107).** partial. Hosts: Codex CLI 0.166.0, Claude Code
  2.1.312, Bun 1.4.4. Open: the six Claude V6 cases and the two Claude V7 cases (BLOCKED by the
  weekly allowance); native Windows. Evidence:
  [#107](https://github.com/ddinkov10/celetis/issues/107).
- **Reduced setup ownership (#106).** partial. Hosts: Codex CLI 0.166.0, Claude Code 2.1.312,
  Bun 1.4.4. Open: Claude V5 to V7 (BLOCKED by the weekly allowance); Claude V8 (unverified);
  Codex sessions that the Celetis session pin does not cover. Evidence:
  [#106](https://github.com/ddinkov10/celetis/issues/106).
- **Explicit host usage limits (#172).** partial. Hosts: Codex CLI 0.166.0, Claude Code 2.1.312.
  Open: Claude V1 and V2 (BLOCKED by the weekly allowance); the installed plugin and the runner.
  Evidence: [#172](https://github.com/ddinkov10/celetis/issues/172).
- **Running-build evidence (#169).** PASS. Hosts: Codex CLI 0.166.0, Bun 1.4.4. Open: the real
  device, browser, backend, and installed-plugin runtimes (the checks used synthetic inputs).
  Evidence: [#169](https://github.com/ddinkov10/celetis/issues/169).
- **Standalone engineering principles (#166).** partial. Hosts: Codex CLI 0.165.0, Claude Code
  2.1.312, Bun 1.4.4. Open: every Claude explicit, implicit, custom-entry, control, and workflow
  case (BLOCKED by the weekly allowance). Evidence:
  [#166](https://github.com/ddinkov10/celetis/issues/166).
- **Codex CLI opt-in support (#21).** partial. Hosts: Codex CLI 0.162.1 (a board Run opened it and
  completed a real fixture turn; the 21-case step suite passed). Open: resource lifetime of an
  installed plugin; same-child changed-model and effort repair; every applicable lane and helper;
  failed-task repair; waiting, permission, and guard scenarios; cross-host steps and handoffs;
  compaction and exact resume; native CLI skill selection; permissions in the active CLI host; live
  board state and action pairs; updates; Claude runtime checks (deferred). Evidence:
  [#21](https://github.com/ddinkov10/celetis/issues/21).
- **Claude Code CLI step runs.** partial. Hosts: Claude Code 2.1.302. Open: managed plugin setup
  and complete child bootstrap. Evidence: in the history of `workflow.md` before #265, at
  `81c126e`.
- **Superpowers 7.0.0 on Codex.** partial. Hosts: Superpowers 7.0.0. Open: each active surface
  must expose the dispatch and follow-up controls that the procedures require. Evidence: in the
  history of `workflow.md` before #265, at `81c126e`.
- **Checkout native entry (#100).** PASS. Hosts: Claude Code 2.1.310, Codex CLI 0.164.0. Open: an
  installed-package update; native Windows; optional desktop; a full lane. Evidence:
  [#100](https://github.com/ddinkov10/celetis/issues/100).
- **The `issue` command in a step session (#103).** partial. Hosts: Claude Code 2.1.310, Codex CLI
  0.164.0. Open: a step session that runs the command from a skill; a Codex step session with the
  personal rule in the user configuration. Evidence: in the history of `workflow.md` before #265,
  at `81c126e`.
- **Dispatch report flow (#104).** PASS. Hosts: Claude Code 2.1.311, Codex CLI 0.164.0. Open:
  independent native enforcement of a Codex call;
  changed-pair same-child repair (unsupported by the observed follow-up tools); live Windows lock
  execution; an installed-package update. Evidence:
  [#104](https://github.com/ddinkov10/celetis/issues/104).
- **Module architecture and facts entry (#105).** partial. Hosts: Claude Code 2.1.312, Codex CLI
  0.165.0. Open: an installed entry after `celetis update`; a runner step in herdr with the facts
  header; the Codex rule-list entry with a file reader and no process tool; Windows. Evidence:
  [#105](https://github.com/ddinkov10/celetis/issues/105).
- **Codex empty hooks override (#161).** PASS. Hosts: Codex CLI 0.165.0, Claude Code 2.1.312.
  Open: installed startup after a terminal-confirmed `celetis update`. Evidence:
  [#161](https://github.com/ddinkov10/celetis/issues/161).
- **Board update and restart (#164).** PASS. Hosts: Claude Code 2.1.312, Codex CLI 0.165.0,
  Bun 1.4.4 on macOS; Bun 1.4.4 on Linux. Open: Windows (the Verify evidence of #309). Evidence:
  [#164](https://github.com/ddinkov10/celetis/issues/164).
- **The celetis program (#126).** partial. Hosts: none named in the evidence. Open: native Windows;
  the `PATH` of a desktop host; the first real `celetis update` of the maintainer installations.
  Evidence: [#126](https://github.com/ddinkov10/celetis/issues/126).
- **Native Windows (#125).** partial. Hosts: Windows 11 Pro 10.0.26200, Bun 1.4.4 and 1.4.2, Git
  Bash, Windows PowerShell 5.1 (the verify gate, the launcher, the update lock, and the board
  before #102 passed). Open: PowerShell 7; a confirmed update apply on an installed package; the
  personal `land` and `issue` rules. The daemon, herdr-core and the Herdr app, Codex, `land`, and the
  board on Windows: the Verify evidence of #309.
  Evidence: in the history of `workflow.md` before #265, at `81c126e`.
- **Blocked-issue assistance (#147).** partial. Hosts: Codex CLI 0.165.0, Claude Code 2.1.312,
  Bun 1.4.4, herdr 0.9.3. Open: Claude V1, V2, and V5 (BLOCKED by the weekly allowance); native
  custom entry in an untrusted project; native Windows. Evidence: in the history of `workflow.md`
  before #265, at `81c126e`.
- **Assisted completion of holds (#178).** partial. Hosts: Codex CLI 0.166.0, Claude Code 2.1.312,
  Bun 1.4.4. Open: every Claude assistance scenario (BLOCKED by the weekly allowance). Evidence:
  [#178](https://github.com/ddinkov10/celetis/issues/178).
- **herdr-core host (#182).** PASS. Hosts: hc 0.1.16, herdr-app 0.1.11, Claude Code 2.1.316,
  Codex CLI 0.166.0, Bun 1.4.4. Open: native Windows (the Verify evidence of #309); a board Run
  of the installed program on real issues with the real `gh` (the check after the landing). Evidence: [#182](https://github.com/ddinkov10/celetis/issues/182).
- **Session tabs (#232).** PASS. Hosts: hc 0.1.16, herdr-app 0.1.11, Claude Code 2.1.316,
  Codex CLI 0.166.0, Bun 1.4.4. Open: native Windows (the Verify evidence of #309); a board Run of
  the installed program on real issues with the real `gh`; the focus outside the Herdr app; the
  automatic runner (the checks after the landing). Evidence: [#232](https://github.com/ddinkov10/celetis/issues/232).
- **Session tabs keep the focus (#304).** PASS. Hosts: hc 0.1.20, herdr-app 0.1.15, Bun 1.4.4,
  synthetic hosts. Open: the checks after the landing (a run tab in an existing space and a run
  tab with no space, in the maintainer's own Herdr window); native Windows (the Verify evidence of
  #309). Evidence:
  [the runtime report](https://github.com/ddinkov10/celetis/issues/304#issuecomment-6799363652) and
  [its renewal after the merge of #290](https://github.com/ddinkov10/celetis/issues/304#issuecomment-6800347254).
- **Codex desktop.** BLOCKED. Hosts: none. Open: native entry and automation of the owned isolated
  package (optional; a CLI probe does not establish a desktop result). Evidence: in the history of
  `workflow.md` before #265, at `81c126e`.

## Limits

- One repository holds one Celetis product. Its project root is the Git top level or one subfolder
  (`docs/configuration.md`, "Operation values and freshness"). A command that reads the checkout stops
  when it starts outside the project root and another folder has the project root. The message
  names that project root. `celetis update` reads the checkout and does not stop there. No guard stops a lane that changes files outside the project root.
- The REST API of GitHub lists a commit status only after the status reports. So the list does not
  show a status that branch protection requires until that status reports. Until then,
  `celetis --agent <host> land` can read `pass` and ask for the merge. GitHub then refuses the merge, and
  the step that lands the change stops with `## Landing refused`. Until then, the board also shows `pass` for the PR.
- The board reads the check runs and the commit statuses of a PR, and no workflow run. So for a PR
  whose workflow run failed to start, or ended not green with no check run, the board shows `pass`,
  or no value when the PR has no check, while `celetis --agent <host> land` refuses the PR with
  exit 5.

`engine/board/README.md` of the repository `celetis` holds the limits of the page.
