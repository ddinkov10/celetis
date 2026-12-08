# The runner commands are clients of the master daemon

## Date

2026-12-08

## Related

- [Issue #248](https://github.com/ddinkov10/celetis/issues/248): its approved spec
  (`Spec: 2026-11-05`), the decisions of the maintainer, the calls of the session, and its plan.
- [Issue #240](https://github.com/ddinkov10/celetis/issues/240): the epic. #249 moves the board
  presses to direct requests, and #250 hosts the board, the update, and the landing.
- [ADR-0072](0072-one-master-daemon-runs-every-issue-run.md): one master daemon runs every issue
  run.
- `engine/celetis-flow.ts` (`main`), `engine/lib/daemon-client.ts` (`requireDaemon`, `askDaemon`),
  and `engine/daemon.ts` (`auto on|off`).
- `docs/celetis-flow.md` ("Start the script", "The answer"; "The continuous queue").

## Context

ADR-0072 added one master daemon for each repository, but each form of `celetis celetis-flow`
still started a runner process of its own. So the daemon was not the sole owner of the work of the
repository. The board presses type the same forms into a hidden hc terminal, so a change of the
forms moves the board presses too. The maintainer wants the daemon as the one owner of every
issue run.

## Constraints and evidence

- The lock checks accept a runner only when its command line contains `celetis-flow.ts`, and the
  board identifies a press by the form that it types. So the command names stay.
- The status read of the daemon gives the program revision of the daemon. An older daemon does
  not know a newer request.
- A run, queue, or resume request of the daemon answers after the checks before the first session
  and after the first decision read (#248, Task 1). So the answer can carry the line and the exit
  code that the old runner printed for a refusal or an end there.
- A board press runs in a hidden hc terminal, with the environment of the hc server, not of the
  shell of the maintainer.
- The lab probe of #248, Task 3 (`/private/tmp/celetis-248-checks/cli.ts`): with no daemon, each
  runner form exited 3 and started no process, tab, or lock, and a refused Add left no queue
  record. With a daemon, each form exited 0 within 15 seconds with the run ID, the locks and the
  start barriers named the daemon PID, and each refusal had the line and the code of the base
  program.

## Decision

- **Each runner form sends one request and returns at once** (decision 1 of #248). The forms have
  the names of ADR-0075: `celetis run <n>`, `run resume`, `run retry`, and a `queue action` with
  a wake. Each sends one request to the daemon of the Git common folder of the current folder,
  waits at most 120 seconds, prints the answer, and exits. An accept prints the run ID and the
  daemon PID and points at `celetis daemon status`; the command does not follow the run. The CLI
  parses, sends, and prints; the daemon decides.
- **With no daemon, a form refuses** (decision 2): it prints `celetis daemon start`, exits 3, and
  starts nothing. No command starts the daemon by itself.
- **The answer keeps the lines of today** (decision 5). A refusal or an end at the first decision
  prints the line of that cause and exits with its code, as the old runner did. A line with code 0
  goes to stdout, any other line to stderr.
- **The old runner path goes** (call 1). `engine/run.ts` and `engine/queue.ts` hold the client
  commands, and `engine/daemon.ts` holds the daemon, `--session-start`, and `--prepare-state`
  (ADR-0075). The automatic runner is `celetis daemon auto on|off`.
- **`--retry` is a request** (call 2). The daemon applies the rules of the Retry in its own process
  and writes the recovery record; the command prints the answer.
- **A queue action saves its change and wakes the daemon only when work can start** (calls 3 and 6).
  No queue action needs a daemon. The wake is the request `POST /queue` with the `id` and the
  `choice` of the queue. With no daemon, the CLI prints that the work starts when the daemon starts.
  `queue status` stays a local file operation. A daemon request admits a queue action of the
  board (ADR-0076).
- **A daemon of another revision gets no request** (call 7). The command compares the revision of
  the daemon with its own, refuses with both revisions on a difference (ADR-0148).

## Alternatives considered

- **A fallback to the old runner when no daemon runs.** It keeps two run paths and lets a CLI
  start own a run. The maintainer rejected it (decision 2).
- **An automatic start of the daemon, as Bazel and Gradle do.** The start of the daemon then
  happens inside some command, also inside a hidden terminal of a board press, and the daemon gets
  the environment of that caller. The start stays an explicit act of the maintainer.
- **A follow mode, as `docker attach` does.** The command would stay until the run ends, so
  Ctrl+C of the command would need a rule for the run. The maintainer picked the return at once
  (decision 1); the progress is in `celetis daemon status` and the log.

## Consequences

- Only the daemon runs issue runs. The CLI owns no lock and no session.
- A run uses the environment of the daemon. Only the host selection (`--agent`, `CELETIS_AGENT`),
  `--effort`, and `--model` (ADR-0099) travel in the request; another variable of the shell of the
  command, for example `PATH`, `CLAUDE_CONFIG_DIR`, or `CODEX_HOME`, does not reach the run.
- A request with no answer, or with an answer that cannot be read, has an unknown outcome. The
  command exits 6 and does not send it again, because a second run request can start a second step.
- When the daemon stops between a queue admission and its wake, the record keeps the `request` or the
  `numbers`. The daemon starts that work at its next start, in queue order (ADR-0182).
- No command stops one run (decision 6 of #248). `celetis daemon stop` stops the daemon and
  detaches every run; Ctrl+C of a command stops no run.
- After `celetis update`, each runner form refuses until the maintainer restarts the daemon.

## Reconsider when

- The board sends its presses to the daemon directly (#249), or the daemon hosts the board, the
  update, and the landing (#250), for example with an automatic restart after an update.
- A follow mode of a run is needed in the CLI.
- Windows becomes a support target.
