# A session starts only on a host that the project is wired for

## Date

2026-12-01

## Related

- [Issue #437](https://github.com/ddinkov10/celetis/issues/437): the spec (the body of the issue). In this record, "The rule",
  "Where the rule applies", "The selection", "The refusal", and "Approaches" name parts of it. The maintainer picked approach B
  and the scope "2" of the rule in the specify session of 2026-12-01.
- [ADR-0160](0160-setup-wires-opencode-through-owned-items-of-opencode-json.md), decision 10: `setup status` keeps its output
  and its checks. The start check reuses its host parts and adds no check.
- [ADR-0146](0146-codex-support-stays-as-it-is-until-the-maintainer-resumes-it.md): Codex goes through the same rule with no
  Codex-specific code, and no Codex check ran.
- [ADR-0087](0087-the-board-reads-engine-state-through-one-read-model.md): the board document (`readDocument` of
  `engine/lib/board-read/board-read.ts`) already gives `agents[host] = { available, cause }`, and the page already shows an
  unavailable agent. The page code does not change.
- [ADR-0069](0069-step-agent-preference-is-tracked-policy.md): a preferred host that the local order excludes stays excluded. A
  preferred host that is wired and has a usage block keeps the fallback to the next host with no wait.

## Supersedes

Only these clauses change. The records keep their historical text and evidence.

- [ADR-0067](0067-local-agent-priority-and-usage-recovery.md), "Decision", "New default work uses the first included host without a
  confirmed active usage block" and "Try each eligible host once per failure cycle": the host must also be one that the project is
  wired for; a host that it is not wired for is not eligible.
- [ADR-0069](0069-step-agent-preference-is-tracked-policy.md), "Decision", "Pass the effective order to the unchanged selection,
  recovery, and wait": the selection, the recovery, and the wait get the effective order filtered by the capability and by the
  wiring of the project, and the preferred host stays in it. "Intake, Assist, Make visual, control operations, and the board
  admission check keep the local order", for Intake, Assist, Make visual, and the coordinator: their order is also filtered by the
  wiring. The control operations keep the local order. The board admission check (`next` of `readAgentState`) gets the local
  order filtered by the record predicate only, not by the capability (decision 4). In "Consequences", "The board admits a default
  Run on the local order": it admits it on that filtered order, and the rest of that sentence stays.
- [ADR-0104](0104-a-host-states-what-it-can-run.md), "Decision", item 2: the signature `capableOrder(order, need, preferred)` is
  `capableOrder(order, need, wired, preferred)`, and the filter keeps the preferred host, and each other host that can run the need and is wired. Item 3, "The
  default order": the order of a step and of an interactive session is also filtered by the wiring. "When no host is left, it keeps
  the order, so the start refuses with its cause" now also covers no wired host. "So a usage limit of the other hosts makes the step
  wait" holds only while one host is eligible. "The quota wait counts a renewed host only when it can run the step of the wait" now
  counts a host that is also wired. In "Supersedes", the ADR-0069 item, "The control operations and the board admission check keep
  the local order": the control operations keep it, and the board admission check gets the local order filtered by the record
  predicate only (decision 4).
- [ADR-0162](0162-opencode-runs-each-step-of-a-run-and-lands-its-change.md), "Decision", item 2: the heading "The default order takes
  OpenCode for each step" holds only when the project is wired for OpenCode, and a project with no OpenCode in `answers.hosts` also
  keeps OpenCode out of the default work, with no change of the local agent order. The sentence "`capableOrder` drops OpenCode for a
  step no more" stays. In "Consequences", "A `run` with `--agent opencode` starts each step" holds when the project is wired for
  OpenCode; the sentence "The daemon starts no other host in its place" stays.

## Context

The engine picks a host from the local agent order ([ADR-0067](0067-local-agent-priority-and-usage-recovery.md)), the
`agents.<step>` preference ([ADR-0069](0069-step-agent-preference-is-tracked-policy.md)), and the capability of the host
([ADR-0104](0104-a-host-states-what-it-can-run.md)). No step compared the host with the hosts that the project is wired for. The
spec of #437 reports that the board started OpenCode sessions in this repository while its setup record named only `claude`. Those sessions ran without the
wiring that [ADR-0160](0160-setup-wires-opencode-through-owned-items-of-opencode-json.md) calls required: the deny policy on
`shell:gh pr merge *` in `opencode.json`, and the pinned Superpowers plugin. The spec adds that the maintainer got no warning and no refusal.

Prior art: the kube-scheduler keeps only the feasible nodes and leaves a pod with no feasible node unscheduled
([kube-scheduler](https://kubernetes.io/docs/concepts/scheduling-eviction/kube-scheduler/)). The kubelet runs the filters again at
admission and refuses the pod with the name of the failed predicate
([predicate.go](https://raw.githubusercontent.com/kubernetes/kubernetes/master/pkg/kubelet/lifecycle/predicate.go)). A GitHub
Actions runner takes a job only with each label of `runs-on`
([docs](https://docs.github.com/en/actions/how-tos/manage-runners/self-hosted-runners/use-in-a-workflow)), and a GitLab runner takes a
job only with each tag of the job ([docs](https://docs.gitlab.com/ci/runners/configure_runners/)). The sources were read through a
fetch tool that returns a summary of the page.

## Decision

1. **One rule: wired for host H.** The project is wired for H when both hold. (a) The record `.claude/celetis/wiring.json` of the
   main checkout parses as a schema-1 record and its `answers.hosts` includes H (the record predicate, `readWiredHosts` of
   `engine/lib/setup/record.ts`). (b) The host part of `setup status` for H finds no `missing`, `invalid`, or `blocked` finding in
   the main checkout (the start check, `requireWired` of `engine/lib/setup/status.ts`). A `different` finding, the tracking check
   (so no Git process starts), the Celetis block, the tracker, the `suite` and `worktreeSetup` files, the ignore lines, the origin,
   and the labels do not refuse a start. A missing record, a record that does not parse, and a record with no `answers.hosts` wire
   no host, with no fallback and no migration. `setup status` shares the code of these checks.
2. **The record predicate goes where a host is selected or shown.** `selecting` of `engine/lib/run/machine.ts`, the quota wait of
   `engine/lib/run/activities.ts`, `interactiveHost` of `engine/lib/host/interactive.ts`, `readAgentState` of
   `engine/lib/board-read/board-read.ts`, the agent availability of the board document, the board press choice, and the checks of
   a pinned host of the queue. A host that is not wired has `available: false` with the cause `the project is not wired for <host>;
   run /celetis:setup with <host>`, and the board press of an explicit unwired host and a pinned unwired host of the queue are refused at once with that cause.
3. **The start check goes where ADR-0104 refuses a start.** `requireStart` of `engine/lib/run/activities.ts` (a step, a Resume,
   the next step of a run, and an assist session of the daemon), `interactiveHost` (`assist`, `intake`, `visual`, and the
   coordinator session), and the clients of `visual` and `coordinator` before their request when the host is explicit. It reads the
   main checkout only, where each session starts. `setup`, `land`, `dispatch`, and `capscore` start no session and take no check;
   a gate on `setup` would block its own repair.
4. **The selection.** `capableOrder` keeps the preferred host, and each other host only when it can run the need and is wired, and `startChoice` of
   `engine/lib/host/hosts.ts` turns a default choice into an explicit refusal in two cases. (a) The preferred host of
   `agents.<step>` is in the local order and is not wired: the start refuses, also when that host has a usage block, and no other
   host starts in its place. A preferred host that is wired and has a usage block keeps the fallback of ADR-0069, and a preferred
   host that the local order excludes stays excluded. (b) No host of the order is eligible (none wired, or none capable): the start
   refuses with the cause of the first host of the unfiltered order and does not wait, also when each host has a usage block. The
   quota wait wakes when no host is eligible, so the next selection refuses. An explicit choice, a queue choice, and a saved Resume
   keep their host, and an unwired one refuses. The board admission check (`next` of `readAgentState`) filters the local order by
   the record predicate only, not by the capability. When the project is wired for no host of the order, `next` names the first host
   of the order, so a board press with no agent choice refuses with the cause of that host and does not wait.
5. **The refusal.** The exit class is `prerequisite` (3). No process starts and no tab opens, and the refusal takes the existing
   failure path of each start. Its text has the first line `<prefix>: the project is not wired for <host>` (the prefix of the
   caller: `daemon: #<n>` for a step, a Resume, and the next step of a run in the daemon, `celetis` or `coordinator` for
   `interactiveHost`, and `celetis` for the clients of `visual` and `coordinator`; an assist session of the daemon gets `celetis`,
   because `prepareAssist` calls `interactiveHost` before `requireStart`), one `setup: <kind>: <subject>: <cause>` line for each
   finding, and the line
   `Run /celetis:setup with <host> in the main checkout: <path>`.

## Alternatives considered

- **A. Record gate only.** One predicate at each site, with the one file read. A host file that is deleted or changed after setup does
  not stop a start. Not picked.
- **B. Record filter and a start check (picked).** The selection and the board read only the record, so the board poll stays cheap.
  Each start also runs the local-file host checks of `setup status`, as the kubelet runs the filters again at admission.
- **C. Full `setup status` at each start.** It reads the origin and the labels, so each start needs the network, and the labels do
  not relate to a host. Not picked.
- **A rule that refuses on each finding of `setup status`.** It refuses a start for an older pin that the session can still use. The
  maintainer picked the scope of decision 1 over it.

## Consequences

- A run, a step, a Resume, or an interactive session never starts on a host that the project is not wired for. The maintainer sees
  the cause and the act to run.
- A `different` finding passes, so a session can start with an older form of a required item. `setup status` still reports it.
- A project whose record has no `answers.hosts` refuses each start until `/celetis:setup` runs again. `setup status` already
  reports that record as incomplete.
- A run whose next host is not wired stops with a refusal where it started before. This is the cost against the autonomous steps; the
  refusal names the one act that repairs it.
- The board shows an unwired host as unavailable through the existing state of the page, with no new element.
