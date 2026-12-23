# The board is a part of the engine

## Date

2026-12-23

## Related

- [Issue #102](https://github.com/ddinkov10/celetis/issues/102): the approved spec (approaches A,
  B, and C, the twelve calls, and the risks) and the plan with its Findings.
- [ADR-0009](0009-the-board-is-a-package-of-its-own.md),
  [ADR-0015](0015-one-repository-yaml-config.md),
  [ADR-0020](0020-the-board-is-a-part-of-the-plugin.md),
  [ADR-0025](0025-the-toolchain-runs-on-typescript-and-bun.md),
  [ADR-0029](0029-the-repository-keeps-no-tests.md),
  [ADR-0030](0030-the-installed-plugin-owns-the-entrypoint.md),
  [ADR-0033](0033-one-workflow-definition-and-the-skip-rule.md), and
  [ADR-0034](0034-native-windows-uses-kernel32-and-spawned-children.md): the board before this
  change. ADR-0034 also gives the Windows paths that the lock module keeps.
- [ADR-0032](0032-shared-configuration-operation-snapshots.md): operation snapshots. A board
  refresh still takes one fresh operation for its resolution and its policy values.
- [ADR-0031](0031-plugin-development-is-independent-of-adoption.md): an install is a separate
  operation (Finding 5).
- `engine/board.ts`, `engine/board/adapter.ts`, `engine/board/data.ts`, `engine/board/server.ts`,
  `engine/board/start.ts`, `engine/lib/locks.ts`, `engine/lib/process-identity.ts`,
  `engine/celetis-flow.ts`, `engine/next-step.ts`, and `AGENTS.md`, "The board".

## Context

The board shipped inside the plugin (ADR-0020), but it still acted as a generic tool. It received
three command lists (`data`, `run`, `resume`) with `{n}` and `{agent}` templates. It ran the data
command, `celetis-flow --board`, as a subprocess and checked its JSON against contract 1. A generic
stdin CLI (`engine/board/cli.ts --config-stdin`) and a validator for product executables
(`engine/board/config.ts`, with a libc `realpath` wrapper) existed only for producers
that are not Celetis. No such producer existed. Each extra layer was one more boundary to keep in
step with the engine.

After #101 (ADR-0033), the engine has one typed workflow definition and typed resolver results. The
board must use the same snapshot and the same configuration rules as the runner, with no second
state model, no JSON contract, and no command templates.

## Constraints and evidence

- #101 landed as `8187df9`, and the lane of #102 started there. The runner and the board of
  `8187df9` are the reference for each behavior that does not change.
- #125 (ADR-0034) landed on the trunk as `266a05c` while the lane ran. It gave the lock closures,
  the land-lock check, and the board line a native Windows path. The lane merged it, and the
  checks ran again with `266a05c` as the reference.
- The lock helpers were closures in `main()` of `engine/celetis-flow.ts`. The liveness check of an
  owner must stay exact: on macOS and Linux, a runner owner counts only when its process command
  line holds `celetis-flow.ts`, the process is not a zombie, and its start time equals the
  recorded start. On Windows, the PID and the creation time identify the owner (ADR-0034). A
  mistake makes a live owner look stale, or the reverse (`AGENTS.md`, "Traps").
- The landing lock is a different mechanism: a PID file `<common>/celetis-flow/land-<n>.lock` that
  `land.ts` owns, with its own `land.ts` command check in the resolver.
- Finding 1 of the plan: `celetis-flow --board` ran the start checks of the runner first. So the
  whole read failed when the selected host was not on `PATH`, when `gh` was not on `PATH`, or on an
  update policy conflict. The in-process read has none of these checks.
- Finding 4 of the plan: reports for Bun 1.3.13 to 1.3.14 say that `AbortSignal.timeout` inside
  `AbortSignal.any` did not fire in some cases (oven-sh/bun#29546; nodejs/node#57736 is a similar
  report for Node). `AbortSignal.any` of controller signals aborted in a probe on Bun 1.4.3.
- Finding 5 of the plan: `codexSessionPin` refuses a runner whose package root is not the enabled
  installed Codex root (`celetis: enabled package changed before session start; start a fresh
  runner`). A lane board types the lane entrypoint, so a live Codex Run or Resume from the lane
  stops at that refusal. An install is a separate operation (ADR-0031).
- The standard `realpath` APIs of Bun add a read condition on macOS. A probe of this
  change on Bun 1.4.3: `realpath` of a mode-0000 file and of a mode-0111 file gives EACCES. `stat`
  and an execute check of a mode-0111 Bun copy succeed, and that copy runs.
- herdr 0.9.3: the board keeps its eight calls (`api snapshot`, `workspace list`,
  `workspace create`, `tab create`, `tab rename`, `pane run`, `agent read`, and `agent focus`). This
  change adds no call.
- ADR-0029 lets the gate run only fast unit tests. The checks are scratch programs outside the checkout. They
  compare the lane with `8187df9`, and after the merge with `266a05c`, on the same fake `gh` and
  `herdr`.

## Decision

Approach A of the spec: a data module for the board, with shared lock reads.

**The board reads its data in process.** `readBoard(main, signal)` of
`engine/lib/board-read/board-read.ts` makes one read for each refresh. It creates a fresh operation,
`createOperation(await locateCheckouts(main), { environment: process.env.CELETIS_AGENT }, 'main')`,
with no explicit host. So the Run default is `CELETIS_AGENT`, then `host` of the main YAML, then
`claude`. The read calls `nextBoard` of the resolver with that
operation and the signal, reads the issue locks, the runner lock, and the no-progress record, and
builds the typed `Document` of `engine/board/types.ts` with no `contract` field. The board has no
config. It reads `host` and `gates` of the main YAML through the engine at each refresh.
`board.port` of the main `.celetis.yaml` is its one setting.

**One lock module.** `engine/lib/locks.ts` owns the lock refs `refs/celetis-flow/locks/<name>`, the
owner blob, the liveness check of an owner, the take, the release, and the session registration of
a lock, and the path, the read, and the write of the no-progress record. The runner and the board
use it. The write side moved too, so one module owns the lock format. The liveness check and the
owner start use `processRunsScript`, `processRuns`, and `processStart` of
`engine/lib/process-identity.ts` (ADR-0034). The landing PID file stays in the resolver.

**Static imports.** Each module of the data path is a static import. A refresh loads no plugin file,
takes no plugin read lock, and checks no update policy. Each Run and Resume starts a new
`celetis-flow` process, which makes its own check, so the engine still enforces the policy.

**A limit, and one line for a failure.** A read has a limit of 60 seconds: an `AbortController` and
a `setTimeout` that the read clears. At the limit, the board stops its wait for the read, also when
a step of the read (a lock read, `locateCheckouts`) does not take the signal. The shutdown of the
board also aborts a running read, and an abort ends the `gh` child. One read runs at a time. On a
failure, the board keeps its last document and shows one line: the first line of the `HostError` of
the operation; the first line of the stderr of the resolver, else a line that names the tracker from
the `name` of its port; `the issue read did not end in 60 seconds`; or `the issue read failed` for a
failure with no message.

**A fixed adapter.** At each Run or Resume press, `celetisAdapter(main)` of
`engine/board/adapter.ts` reads the installed program and checks its entrypoint (ADR-0039,
ADR-0042). The entrypoint must be a readable regular file, with its canonical path outside the main
checkout and outside each lane worktree. `process.execPath` must be an executable regular file. The
adapter calls the standard `realpath` of `node:fs/promises` only on the entrypoint after its read
check, and on directories. It checks the selected Bun with `stat` and an execute check, with no
canonical path. A path with a control character is refused. The adapter gives two fixed argvs, and
no shell reads them as a line (ADR-0058):

- Run: the command of the program, `--agent <agent>`, `celetis-flow`, and the issue number.
- Resume: the command of the program, `celetis-flow`, `--resume`, and the issue number, with no
  `--agent`. The saved record gives the host and the exact session ID.

The server receives `read` and the adapter, not command lists. A lookup, saved-record, or
entrypoint failure returns 409 with the first line of the error, before the tab starts
(ADR-0039). The agent check of Run also comes before the tab starts.

**The trust boundary.** CSP, the loopback binding, the Host and Origin checks, the content type
check, the 1024-byte body limit, the `FILES` containment, the entrypoint and runtime checks, and
the removal of `node_modules/.bin` from `PATH` (`childEnv` of `engine/lib/process.ts`) stay. The
trust rules are these: each press checks the program that it starts; a press gives
one of the two fixed argvs; only the issue key and an agent of the last document's `agents` go
into an argv; the data comes from the engine in the process of the board, with no checker; and the
start runs in the main checkout only, with a clean `PATH`.

**HTTP.** `can` and `source.isSet` of `GET /api/board` are always true now, so they go with their
page branches and with the status text `no issue data: the config has no "data"`. `POST /api/agent`
keeps its 409 with the text `The main .celetis.yaml controls the default agent. Change host there.`
The page shows the same reason.

**Removed.** `engine/board/config.ts`, `cli.ts`, `contract.ts`, `realpath.ts`, `runtime.ts`, and
`package.json`; the `Config` and `Command` types and the substitution of `{n}` and `{agent}`; the
`contract` field of `Document`; the `--board` form of `celetis-flow`; the `--json` form of
`next-step`; and the data, run, and resume lines of the start.

**The calls of the spec.** The maintainer can override each one.

1. Remove contract 1, its checker, `cli.ts`, `celetis-flow --board`, and `next-step --json`. The
   maintainer named no use for them.
2. Remove the libc `realpath` wrapper.
3. Remove the always-true HTTP fields `can` and `source.isSet`.
4. Change the `/api/agent` 409 text to name `host` in the main `.celetis.yaml`.
5. Keep the Run default: the board's own `--agent` does not set it.
6. Start each Run and Resume argv with the command of the program (ADR-0042).
7. Check the installed program at each Run and Resume press, and refuse with the first line of the
   error (ADR-0039).
8. Remove `engine/board/package.json`, because its `bin` entry and its separate-package role go.
9. Leave the landing PID-file check in the resolver. The lock module owns only the lock refs of the
   runner and the no-progress record.
10. Use static imports only in the data path of the board.
11. Check the plugin update policy in the process of each Run and Resume, not at each refresh.
12. Remove the `contract` field of `Document`.

## Alternatives considered

- **B. Export the document builder from `engine/celetis-flow.ts`.** This adds fewer files. But the
  lock helpers are closures in `main()`, so they must move anyway, and the runner command module
  becomes a library that the board loads. Rejected: it mixes the runner and the board in one
  module.
- **C. Keep the data subprocess with fixed arguments, and remove only the templates.** This is the
  smallest diff, and each refresh runs fresh code. But it keeps a JSON contract, its checker, and a
  producer process for one producer, and the issue asks for imported functions. Rejected.
- **`AbortSignal.timeout` for the limit.** Rejected by Finding 4: an `AbortController` with a
  cleared timer does not depend on the reported defect.
- **A policy check at each refresh.** Rejected by call 11: the runner of each press makes the same
  check, so a check at each refresh adds the plugin read lock to each read and protects no act.
- **Keep the libc wrapper for the adapter.** Rejected by call 2: the entrypoint must be readable,
  and the runtime needs no canonical path, so no path of the adapter needs it.

The maintainer asked for the cleanest long-term shape. A is that shape: one owner for each concern,
one typed boundary that the compiler checks, and one home for the lock reads.

## Consequences

- The board and the runner use the same workflow definition, the same resolver, the same
  `createOperation` rules, and the same lock module. A change of the document is a change of a
  type that the compiler checks, not a new contract version.
- The board knows Celetis. A second tracker, or a producer outside Celetis, needs a new data module
  and a new adapter.
- Finding 1 gives intended differences. With the default host off `PATH`, the document still
  comes, `agents` reports the missing host, and Run with no choice refuses with its cause. A missing
  `gh` shows the first line of the stderr of the resolver. A policy conflict that starts while the
  board runs shows in the pane of the next Run or Resume, not on the status line of the board.
- The read names its limit, and the limit and the shutdown end the `gh` child. The old data command
  trapped the SIGTERM of its exec timeout, so a slow `gh` held the read past 60 seconds.
- `nextBoard` lives in `engine/lib/resolver/resolver.ts`. The one row type is `IssueRow` of
  `engine/lib/resolver/types.ts`.
- The lock code moved (Risk 4 of the spec). The checks compared the `starting`, `stuck`, and
  `runner` values of the runner and the board with `8187df9`, and after the merge with `266a05c`,
  for a live owner, a dead PID, a process with another command, and a changed start time. These
  checks ran on macOS only; the Windows path of the lock module has no check.
- No board without Celetis is possible now: the generic stdin CLI, contract 1, and
  `agent-board check` are gone.

## Reconsider when

- A second tracker, or a producer outside Celetis, needs the board.
