# The names of the workflow, the daemon, and a run

## Date

2026-12-11

## Related

- [Issue #141](https://github.com/ddinkov10/celetis/issues/141): its approved spec
  (`Spec: 2026-11-05`), the two decisions of the maintainer of 2026-11-06, and its plan.
- [ADR-0195](0195-the-agent-order-and-every-celetis-choice-live-in-celetis-yaml.md): the setup record is
  `.celetis-lock.yaml`.
- [Issue #240](https://github.com/ddinkov10/celetis/issues/240): the epic. #249 moves the board
  presses to direct requests, and #250 hosts the board, the update, and the landing.
- [Issue #275](https://github.com/ddinkov10/celetis/issues/275): the chore that removes the
  one-time moves of this decision.
- [ADR-0070](0070-automatic-runtime-state-migration.md): the conversion rule for runtime records.
- [ADR-0072](0072-one-master-daemon-runs-every-issue-run.md) and
  [ADR-0073](0073-the-runner-commands-are-clients-of-the-master-daemon.md): the daemon and the
  commands that are its clients.
- `engine/run.ts`, `engine/queue.ts`, `engine/daemon.ts`, `engine/lib/state-folder.ts`
  (`stateFolder`), `engine/lib/state-move.ts` (`moveState`), and `engine/lib/process-identity.ts`
  (`daemonScript`).
- `docs/workflow.md` ("The move of the old names").

## Context

After #247 and #248, one daemon runs every issue run, and each client command sends one request to
it. But the names still described the old runner: the script and the commands `celetis-flow`, the
state folder `celetis-flow/`, the lock refs, the lock `runner`, and the word "runner" in lines and
documents. A reader could not tell the daemon, a run, and the workflow apart. The maintainer wants
each name to tell what the part does, and no name of the old runner left in the commands, the
files, the state, the lines, and the current documents (decisions 1 and 2 of #141).

## Constraints and evidence

- ADR-0072 and ADR-0073 kept `celetis-flow.ts` because the lock checks match a process by its
  command line. A rename without a plan makes a live owner look stale: the daemon could end a
  session during landing, or two daemons could take one issue.
- The state is on disk in each repository: a folder, lock refs with owner records, a worktree
  marker, a setup record, and the recovery, run, and step-end records. A new program that reads
  only the new names would start with empty state and lose the waits and the runs of the
  maintainer (decision 3 of #141).
- A lock ref is deleted only when its owners are proven gone, by PID and process start. The refs
  are blob refs, and `git update-ref --stdin` deletes a set of refs in one transaction when each
  object ID still matches.
- `rename(2)` moves a folder in one step on one file system, and fails with `ENOTEMPTY` or
  `EEXIST` when the target exists.
- The names follow the `gh` command groups (`gh run list|view|rerun`) and the guidance of
  clig.dev: a short noun for the group, a verb for the act, and one form for each verb. An old
  form ends like an unknown command of `gh`: at once, nonzero, with the pointer to the help.
- The board text of #249 keeps its words until #249 changes them: the "Runner" status item, its
  titles, and the usage-limit texts.

## Decision

- **The name map.** The document `docs/celetis-flow.md` is `docs/workflow.md`, "The Celetis
  workflow". The commands are `celetis run <n>`, `run resume <n>`, `run retry <n> <wait-id>`, and
  `celetis queue status|action|admit|wake`. The state folder is `<git common dir>/celetis/`, and
  the lock refs are `refs/celetis/locks/<name>`. The owner record is `{ daemon, session }`, and the
  lock `runner` is the lock `auto`. The worktree marker is `celetis-setup-done`, and the setup
  record is `.celetis-lock.yaml` (ADR-0195). The hc label is `celetis.press`, and the board field and
  element are `auto`. The recorder names are `run`, `queue`, and `daemon`. The recovery and run
  records are schema 2.
- **The file split.** `engine/run.ts` and `engine/queue.ts` hold the client commands, and
  `engine/daemon.ts` holds the daemon, `--session-start`, and `--prepare-state`. The script name
  is one value, `daemonScript`, and every identity check accepts `daemon.ts`. The lock checks and
  the start barrier see the new name from the first start of the new program.
- **The prefix rule.** A line of the daemon process starts with `daemon: `, of `engine/run.ts`
  with `run: `, and of `engine/queue.ts` with `queue: `. A client prints a daemon answer as it
  comes. Words change only where "runner" named the daemon or a run.
- **No move of the old names** (ADR-0102). The program reads no old state folder, old lock ref, old
  marker, or old record file, so a repository with only the old names starts with empty state.
- **The conversions.** Records follow ADR-0070: the exact original bytes go to an immutable
  sibling archive, then the converted record replaces them. The queue and session records keep
  their schemas. A schema-1 recovery record and a schema-1 run record meet their existing refusals
  (ADR-0102).
- **The step-end record has the key `daemon` only, with no conversion** (decision of 2026-11-06).
  A step-end record lives for one session: the daemon writes it when a session starts, or when it
  takes over a live session, and removes it when the session or the run ends. Only a daemon that
  ends before the removal leaves one, and its reader returns null for a gone writer. A record with
  the key `runner` reads as no record.

## Alternatives considered

- **One sub-command for each verb of the old form**, for example `celetis run`, `celetis resume`,
  and `celetis retry`, each with its own name. The groups `run` and `queue` carry the same forms
  as the `gh` groups, keep the help short, and keep one place for each verb.
- **"Runner" as GitHub and GitLab use it.** In those products a runner is a worker machine that
  executes a job. Here the part is a daemon that owns every run of a repository, and a run is one
  issue's work. The word would name the wrong part.
- **A daemon script with its own name, beside `celetis-flow.ts`**, and **the old command names**.
  The first was rejected for the stale
  owner risk, and the second for the identity checks. The `daemonScript` value removes both reasons,
  and the old owners are not read (ADR-0102).
- **An alias or a fallback read of the old names.** It keeps two names alive for good. The old
  forms end like any unknown command.

## Consequences

- An old program that still runs cannot read a converted record or the new folder.
- The board shows the old words "Runner" and "automatic runner" until #249.
- The old names stay in ADR prose, in the lessons, and in the dated entries of "Acceptance
  status", because those are records of their time.

## Reconsider when

- A daemon of another program version has to run beside the new one.
