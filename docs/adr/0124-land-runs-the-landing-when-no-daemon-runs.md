# Land runs the landing when no daemon runs

## Date

2026-12-14

## Related

- [Issue #356](https://github.com/ddinkov10/celetis/issues/356): the spec (the body of the issue, `Spec: 2026-11-21`),
  with the prior art and the external facts.
- [ADR-0072](0072-one-master-daemon-runs-every-issue-run.md) and
  [ADR-0073](0073-the-runner-commands-are-clients-of-the-master-daemon.md): the daemon runs the runs, and the runner
  commands are its clients. ADR-0073 rejected "A fallback to the old runner when no daemon runs" because it kept two
  run paths. That fallback was for runs. This record keeps one landing implementation, `runLanding`, so it does not
  contradict ADR-0073. `run` still needs a daemon. A queue action writes the record
  with no daemon (ADR-0182).
- [ADR-0079](0079-one-contract-module-declares-the-commands-and-the-exit-classes.md): the contract holds the help of `land`.
  Its exit classes do not change.
- `engine/land.ts` (`landDirectly`), `engine/lib/landing/landing.ts` (`lockedLanding`, `runLanding`),
  `engine/lib/landing/merge.ts`, `engine/lib/state/locks.ts` (`createLockOwner`).

## Context

A cloud session can do the steps of an issue inline with the plugin, but `land` failed there with
`land: prerequisite: no daemon runs for this repository; start it: celetis daemon start`, and the daemon needs `hc` and
the Herdr app, which a cloud machine lacks. The maintainer wants a mix of cloud and local agents to land issues. A cloud
clone can also be on a branch other than the trunk, and the merge landing refused that state with exit 6.

## Constraints and evidence

- The base `land` exited 3 (`prerequisite`) with no daemon: `requireDaemon` of `engine/lib/daemon/client.ts` threw
  `no daemon runs for this repository; start it: celetis daemon start` with `exits.prerequisite`. ADR-0078 said exit 6.
- The base merge landing refused a main checkout off the trunk with exit 6:
  `the main checkout is on <branch or a detached HEAD>, not on <trunk>: <main>; switch it to <trunk> there, then land
  again`. The landing `pr` already prints `land: the main checkout did not move to origin/<trunk>; run git pull on
  <trunk> there` and leaves that checkout alone.
- `runLanding` works in the main checkout, takes an abort signal, and sets no process-global state (ADR-0078). So any
  process can run it.
- `holderFrom` in `engine/lib/state/locks.ts` counts a `daemon` identity as live only when its command line holds
  `daemon.ts`. A `land` process in that field would read as gone while it runs. A `session` identity is live by PID and
  start time.
- The base release warning is `land: warning: cannot release the lock <name>: <cause>; restart the daemon: celetis
  daemon stop, then celetis daemon start`. `lockedLanding` keeps it for both processes.
- The Verify report of [issue #356](https://github.com/ddinkov10/celetis/issues/356) holds the probe results of the
  direct landing on Windows. The POSIX behavior of a suite that traps SIGTERM was not observed.
- Prior art: with no usable daemon, the Nx client computes in its own process
  ([Nx](https://nx.dev/docs/reference/devkit/createProjectGraphAsync)), and `--no-daemon` of Gradle runs the build in
  the client ([Gradle](https://docs.gradle.org/current/userguide/gradle_daemon.html)). Before ADR-0078, `land` ran the
  landing in its own process.

## Decision

`land` reads `findDaemon` once and picks the process (a 503 answer adds the wait of the last bullet):

| `findDaemon` | Act |
|---|---|
| `runs`, same engine revision | Send `POST /land`, as before. |
| `runs`, another revision | Exit 3 with the refusal line of the daemon client (ADR-0148). |
| `unknown` | Exit 6, as before. |
| `none` | Run the landing in the `land` process (the direct landing). |

- **One implementation.** `lockedLanding` takes the lock ref, calls `runLanding`, and releases the lock. The daemon and
  the direct landing both call it. A direct landing has no line of landings.
- **The lock owner.** A direct landing writes a `session` identity for the `land` process and no `daemon` identity, so
  the lock reads as held while the process lives, and as free after it ends.
- **The output and the environment.** The output of `runLanding` goes straight to the stdout and stderr of `land`, so the
  `land:` lines equal those of a daemon landing, except the line that waits for another landing. The landing, the suite,
  and each `git` and `gh` call get the environment of the shell of `land`.
- **The signals.** The first SIGHUP, SIGINT, or SIGTERM aborts the landing, and `land` exits 128+n. A second signal
  records the `land-exit` event and exits at once. A direct landing records one `land-exit` or `land-defect` event for a
  nonzero end, and none for exit 0.
- **A main checkout that is not on the lane base.** In the merge landing, a main checkout on another branch or on a detached
  HEAD gets no status check and no fast-forward. The landing prints the `pr` line
  `land: the main checkout did not move to origin/<trunk>; run git pull on <trunk> there` and exits 0. On the lane base, each
  check stays. The refusal `switch the main checkout off <branch> first` stays, because the landing deletes the lane
  branch.
- **The other commands.** `requireDaemon` is unchanged: `coordinator` keeps `no daemon runs …`. A queue action needs no daemon (ADR-0182).
- **A daemon that stops.** After a 503 answer, `land` prints
  `land: the daemon stops; waits up to 120 seconds for a daemon that takes the request` and reads `findDaemon` each second
  (ADR-0177). A daemon of its own revision gets the request again. For a daemon of another revision, `land` runs the entry of
  that revision (in a Celetis source checkout, the folder under the trunk copy store, else the installed engine at that
  revision) and returns its exit code. With no such entry, it exits 3 with the refusal line of ADR-0148. A repost that cannot
  connect counts as no daemon yet. After 120 seconds, `land` prints `land: blocked:` with the first 503 line and exits 6.
  With no daemon, or a post that cannot connect, while the record of a due successor names a live process (ADR-0177,
  Decision 6), `land` does not run the landing in its own process: it waits in the same way, and after 120 seconds prints
  `land: blocked: the daemon restarts and takes no request yet; run the land again after its start` and exits 6.

## Constitution

Read: `CONSTITUTION.md`, amended 2026-11-12.

- Serves: 1 Intent to release: a change of a cloud session reaches the trunk.
- Serves: 3 Verified landing: the direct landing runs the same `runLanding`, so the suite runs on the tip that lands.
- Tension: 2 Autonomous steps: with no daemon, no line puts two landings in order, so a landing that collides with
  another fails at its trunk check and needs a new `land`. Goal 1 wins: the alternative is no landing at all.
- Hard limits and non-goals: none touched. The landing path stays `celetis --agent <host> land`.

## Alternatives considered

- **`land --no-daemon`.** The plugin text must then know where it runs, and the command differs between machines. The
  intent names one command. Rejected.
- **`land` starts a daemon.** The daemon needs `hc` and the Herdr app, and only the maintainer starts the daemon.
  Rejected.
- **A fallback with a second implementation.** ADR-0073 rejected a second path. The landing logic stays in `runLanding`.
- **A `daemon` identity for the `land` process.** `holderFrom` would read the process as gone and free the lock while the
  landing runs. Rejected.

## Consequences

- A cloud session lands an issue with the command that a local session uses, with the same lines, exit classes, and
  checks.
- On POSIX, a suite that traps SIGTERM can keep running after a second signal ends a direct landing, because the SIGKILL
  timer of the abort ends with the `land` process. This was not observed.
- A second signal leaves the ref `land-<n>`, or the lock ref of a landing of a long-lived branch (ADR-0207). It reads as free once the process ends. It records one `land-exit` event.
- The release warning of a direct landing names the restart of the daemon, because the line is the same for both
  processes.
- With no daemon, two landings are not in one line. The second ends at its trunk check with exit 4 or exit 6. This is
  also the only guard between two machines.
- A daemon landing and a direct landing of the same issue exclude each other through the lock ref: the second gets
  exit 3 with the holder.
- A local main checkout on another branch now lands with the line of the maintainer, where it refused before.

## Reconsider when

- A claim between machines or a serialization of landings across machines becomes a goal.
- A daemon runs on a cloud machine.
- A direct landing needs a line between landings on one machine.
