# The lanes of auto mode are tracked policy

## Date

2026-12-28

## Related

- [Issue #139](https://github.com/ddinkov10/celetis/issues/139): the spec (the body of the issue), and the
  [plan comment](https://github.com/ddinkov10/celetis/issues/139#issuecomment-6778947159). In this record, "rule
  <k>" names a rule of "Required behavior" of the spec, "Approaches", "Prior art", and "Session calls" name parts of
  the spec, and "V<k>" names a scenario of the Verify phase of that plan. The runtime report of the build, a comment
  of the same issue, holds the result of each scenario.
- [Issue #559](https://github.com/ddinkov10/celetis/issues/559): the spec (`Spec: 2026-12-28`) of the empty list and of the required list in an unattended project. An unattended session decided it. Its comment "Decisions of specify of #559" lists the decisions, and the maintainer did not approve them.
- [ADR-0002](0002-loop-script-and-mod-run-the-agent-flow.md): with no number, the runner runs the `auto` steps,
  and takes each free slot of the maximum of agents (ADR-0182). Point 2 of the Decision limits auto mode to the lanes of the list.
- [ADR-0069](0069-step-agent-preference-is-tracked-policy.md): `agents` is tracked policy of the same file, read
  from the main checkout "as `gates` is". This record follows it.
- [ADR-0015](0015-one-repository-yaml-config.md): its Decision lists the root fields of the schema at its date, and
  ADR-0069 added `agents` after it. This record adds `autoLanes` under its rule "Reject invalid supplied config
  rather than substitute defaults".
- [ADR-0032](0032-shared-configuration-operation-snapshots.md): each new workflow step reads the main configuration
  fresh. The live read of the list uses that read and adds none.
- [ADR-0033](0033-one-workflow-definition-and-the-skip-rule.md): "The first step of `celetis-flow <n>`, and the
  first step that the automatic runner takes, have no skip check." The sentence stays. The lane test of a run comes
  before the skip check.
- [ADR-0072](0072-one-master-daemon-runs-every-issue-run.md) and
  [ADR-0077](0077-the-master-daemon-hosts-the-board-and-restarts-as-a-successor.md): the master daemon, and the
  carry of auto mode over a restart. The successor reads the list from the file, so the carry holds no list.
- [ADR-0007](0007-specify-is-a-step-of-the-runner.md), Consequences: "With `specify` as `auto` on a machine, the
  automatic runner opens a design session for the lowest feature with no spec". It is a consequence of its date.
  With a list that does not name `feature`, auto mode opens no such session.
- [ADR-0211](0211-auto-mode-picks-by-lane-priority-and-blockers.md): the order of the pick and the blocker test.
- [ADR-0090](0090-a-contract-version-replaces-the-same-revision-rule.md): the change adds no declaration to
  `engine/lib/contract.ts`, so the contract version stays.
- [ADR-0213](0213-a-project-can-run-unattended.md): with `unattended: true`, the gate of each step is `auto`, and auto mode also takes a waiting epic.
- [ADR-0221](0221-a-person-starts-the-lane-quick.md): the lane `quick`, which only a person starts.

## Context

With no list, auto mode of the daemon takes each open issue whose next step has the gate `auto`, in each lane. The gates
are set for each step, and the lanes share the steps `triage`, `plan`, and `implement`. So a project cannot let one
lane run by itself while the other lanes wait. In this repository each gate is `auto`: auto mode would triage each
issue with no lane, and specify, plan, build, and land each feature. The maintainer did not turn it on for that
reason (spec, "Intent").

## Constraints and evidence

- The maintainer asked for a configuration of auto mode by lane, and decided that the list accepts `triage` for
  the issues with no lane (spec, "Session calls").
- The pattern is a list in the tracked configuration of an automatic worker: Sidekiq `:queues:`, the tags of a
  GitLab runner with the switch "Run untagged jobs", and `label_trigger` of claude-code-action ("Prior art").
- A decision of the resolver carries its lane: `Run.lane` of `decide` in `engine/lib/workflow.ts`, which is `null`
  for the `triage` step of an issue with no lane.
- `createOperation` reads the main configuration before each pick of auto mode and before each step of a run
  (ADR-0032), so a list in the file needs no new read and no signal to the daemon.
- The input kind `auto` marks a run that auto mode started, and a takeover continues a run with its saved input.
- A gate also decides whether a started run continues. One gate value cannot say that a start with a number
  continues through a step and that auto mode does not start it.
- The contract digest covers no configuration field: the verify gate of the build printed no new digest.

## Decision

1. **The field.** `.celetis.yaml` accepts the root field `autoLanes`: a sequence with any of the names
   `triage`, `feature`, `bug`, `chore`, and `hotfix`. Each name except `triage` is a key of `lanes` in
   `engine/lib/workflow.ts`. A label name, for example `enhancement`, is no lane name. `triage` stands for a Run
   with no lane. A lane that only a person starts is no name of the field: `quick` (ADR-0221). A repeated name has the meaning of one. `checkSchema` and `configErrors` of
   `engine/lib/config/core.ts` validate the field with the same `configShape` and `crossFieldError`, so the
   accepted set has one definition (ADR-0170). The sequence can be empty (issue #559). A value that is no sequence, and an element
   that is none of the five names, are an invalid configuration. The refusal names the field, the accepted names, and `[]`.
2. **The pick.** With a list, auto mode takes an open issue only when its decision is a Run whose lane is in the
   list (`autoTakes` of `engine/lib/workflow.ts`). Each other condition of the pick stays: the gate `auto`, no row
   in the record, and a free issue lock. With `unattended: true`, the gate of each step is `auto`, except in a lane that only a person starts (ADR-0221). Auto mode also takes an epic that waits for its acceptance. That epic has no lane, so a list with one or more names does not limit it (ADR-0213). An empty list stops it: `[]` says "start nothing", and an acceptance opens a session. ADR-0211 gives the order of the issues and the blocker test.
3. **The run.** A run that auto mode started applies the same test before each step that it starts, the first step
   too. Before a step whose lane is outside the list, it prints one line with the issue, the name, and the start by
   hand, and ends the issue with the end kind `gate` and the code of a done run. It adds no row to the record. The
   test is the first statement of the branch of `runIssue` that holds the checks for no progress, a refused skip,
   and the gate. The quota recovery of a started step skips that branch, so it has no lane test.
4. **No list and an empty list.** With no `unattended: true` in the file, auto mode with no `autoLanes` takes each issue with no lane. It also takes each lane but one that only a person starts (ADR-0221).
   This holds also in an unattended time. With `unattended: true` in the file, the list is required, so the file always states the lanes.
   With an empty list, auto mode stays on and starts nothing. In an unattended project, `daemon auto off` holds only until the next start (ADR-0213). So only the file can say "take nothing" there for a longer time.
5. **Only auto mode.** A run has one of six input kinds. Only the kind `auto` has the lane test. The other kinds have
   none (ADR-0128). They are `number` (a start with a number and a Run press), `queue`, `resume` (`run resume`),
   `assist`, and `accept` (ADR-0213). An `accept` run of auto mode starts no session when the list became empty (decision 2).
6. **A live read.** The engine reads the list from the main checkout at each pick and before each step of a run of
   auto mode. The decision adds no state, lock, record, request field, command, or contract declaration.

## Constitution

Read: `CONSTITUTION.md`, amended 2026-12-02.

- Serves: 2 Autonomous steps. The daemon runs without a person exactly the lanes that an unattended project states.
- Hard limits and non-goals: none touched.

## Alternatives considered

The first one is pattern 2 of "Approaches". The others are the ways that "Approaches" lists after its patterns.

- **An option of the turn-on command**, for example `celetis daemon auto on bug`, as the option `-Q` of a Celery
  worker. The limit would be state of one daemon process that no file shows. The carry of auto mode over a restart
  (ADR-0077) and the status of the daemon would need the lanes too.
- **Gates for each lane** (`gates.<lane>.<step>`). A gate also decides whether a started run continues. A feature
  that the maintainer starts with a number must continue through its `auto` gates, while auto mode must not start
  it.
- **The gate of `triage` decides the triage of auto mode with a list.** That gate also stops a queue at a later
  member with no lane. One gate value cannot say that the queue triages and auto mode does not.
- **A list with lane names only**, with no automatic triage when a list is set. A project could then not combine an
  automatic triage with a limit on the lanes.
- **A missing list means no lane in an unattended project** (issue #559, approach B). The file would still not say which lanes run. A missing
  key would have two opposite meanings that depend on another key.
- **Only accept the empty list** (issue #559, approach C). A missing list would still start each lane in an unattended project.
- **Setup writes the full list into a file with no list** (issue #559, approach D). In a covered major, the verify gate refuses a new
  conversion step that is not empty and has no exception entry. An entry needs the recorded yes of the maintainer. Setup would also write "each lane" for a person who never chose it.
- **Refuse an empty list**, because auto off says "take nothing". This was decision 4 before issue #559. In an unattended project, auto off
  does not last.

## Consequences

- A project can let one lane run from the triage to the landing, while each issue of another lane waits for a Run
  press, the queue, or a start with a number.
- With `triage` and a lane in the list, a triage of auto mode decides alone what runs: a wrong route to that lane
  starts the lane with no check by the maintainer. A project that wants the check leaves `triage` out of the list.
- Auto mode takes the open issues of a listed lane in the order of ADR-0211.
- A session by hand and auto mode can work on one issue, because a session by hand holds no issue lock. The list
  does not change this risk. The spec inferred it from the code, and no probe ran.
- An edit to an invalid list while auto mode is on ends auto mode at its next operation, as each other invalid
  field does.
- After an edit to an empty list, a session that works goes on to its end. A run of auto mode then ends before its next step. The quota recovery of a
  started step goes on, because it has no list test (decision 3).
- One title of the board becomes imprecise with a list: the title of the item `Daemon`. The card has no `auto` mark now
  ([ADR-0222](0222-the-board-uses-one-text-font-and-types-each-act.md), decision 7). The page does not change with this
  record.
- An engine from before this record refuses the field as unknown. A project adds the line only when each engine
  that reads its file has the field. For this repository, the maintainer adds `autoLanes: [triage, bug]` after the
  update of the installed engine (rule 10; the plan, "Decisions of this plan", 1). An engine below config schema 11 refuses an empty list.

## Reconsider when

- A project needs a limit on the number of sessions
  ([#156](https://github.com/ddinkov10/celetis/issues/156)).
- The board gets a control or a display for the lanes of auto mode.
- A session by hand gets an issue lock.
- A lane filter is wanted for a start with a number, a Run press, or the queue.
