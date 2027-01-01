# A session starts only on a host that the project is wired for

## Date

2026-12-29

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
- [ADR-0069](0069-step-agent-preference-is-tracked-policy.md): a preferred host that the order excludes stays excluded. A
  preferred host that is wired and has a usage block keeps the fallback to the next host with no wait.
- [ADR-0195](0195-the-agent-order-and-every-celetis-choice-live-in-celetis-yaml.md): the record predicate reads
  `agents.order` of `.celetis.yaml`, and the order that the selection reads is the effective order of that record.
- [ADR-0224](0224-a-chief-session-decides-for-the-maintainer.md): the chief session takes the same start check as the coordinator session.

## Context

The engine picks a host from the agent order ([ADR-0067](0067-local-agent-priority-and-usage-recovery.md)), the
`agents.steps.<step>` preference ([ADR-0069](0069-step-agent-preference-is-tracked-policy.md)), and the capability of the host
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

1. **One rule: wired for host H.** The project is wired for H when both parts hold. The first part is the record
   predicate: `agents.order` of the `.celetis.yaml` of the main checkout includes H (`readWiredHosts` of
   `engine/lib/agent/order.ts`; ADR-0195). The second part is the start check, `requireWired` of
   `engine/lib/setup/status.ts`. The host part of `setup status` for H finds no stop in the main checkout.
   [ADR-0200](0200-new-wiring-is-a-suggestion-and-only-broken-wiring-stops.md), decision 1, sorts each finding into a
   stop or a suggestion. A `different` finding and each suggestion do not refuse a start. Neither does the tracking
   check (so no Git process starts). Neither do the Celetis block, the tracker, the `suite` and `worktreeSetup`
   files, the ignore lines, the origin, or the labels. A missing or invalid `.celetis.yaml` wires no host, with no fallback. `setup status`
   shares the code of these checks.
2. **The record predicate goes where a host is selected or shown.** It is in `selecting` of `engine/lib/run/machine/machine.ts`, the quota wait of
   `engine/lib/run/io/recovery.ts`, `interactiveHost` of `engine/lib/host/interactive.ts`, and `readAgentState` of
   `engine/lib/board-read/board-read.ts`. It is also in the agent availability of the board document, the board press choice, and the checks of
   a pinned host of the queue. A host that is not wired has `available: false` with the cause `the project is not wired for <host>;
   to wire it, run /celetis:setup with <host> in an agent session of the main checkout`. The board press of an explicit unwired host is refused at once with that cause.
   A pinned unwired host of the queue is refused at once with `the project is not wired for <host>; run /celetis:setup with <host>`.
3. **The start check goes where ADR-0104 refuses a start.** The check is in `requireStart` of `engine/lib/run/io/operation.ts`
   (a step, a Resume, the next step of a run, and an assist session of the daemon). It is also in
   `interactiveHost` (`assist`, `intake`, `visual`, and the coordinator session). The clients of `visual` and
   `coordinator` also take the check, before their request when the host is explicit. The `chief` command takes the same check at the same places, with the prefix `chief` (ADR-0224). It reads the
   main checkout only, where each session starts. `setup`, `land`, `dispatch`, and `capscore` start no session and take no check;
   a gate on `setup` would block its own repair.
4. **The selection.** `capableOrder` keeps the preferred host. It keeps each other host only when the host can run the
   need and is wired. The function `startChoice` of `engine/lib/host/hosts.ts` turns a default choice into an explicit refusal in two
   cases. In the first case, the preferred host of `agents.steps.<step>` is in the order and is not wired. The start
   refuses, also when that host has a usage block. No other host starts in its place. A preferred host that is wired
   and has a usage block keeps the fallback of ADR-0069. A preferred host that the order excludes stays excluded. In the
   second case, no host of the order is eligible (none wired, or none capable). The start refuses with the cause of the
   first host of the unfiltered order. It does not wait, also when each host has a usage block. The quota wait wakes
   when no host is eligible, so the next selection refuses. An explicit choice, a queue choice, and a saved Resume keep
   their host, and an unwired one refuses. The board admission check (`next` of `readAgentState`) filters the order by
   the record predicate only, not by the capability. When the project is wired for no host of the order, `next` names
   the first host of the order. So a board press with no agent choice refuses with the cause of that host and does not
   wait.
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
- A `different` finding and each suggestion pass. A session can start with an older form of a required item. It can also start with a new item that the project lacks. `setup status` still reports them.
- A host that `agents.order` of `.celetis.yaml` lacks refuses each start until `/celetis:setup` runs again with that host.
  `setup status` reports it as `agents.order lacks <host>`.
- A run whose next host is not wired stops with a refusal where it started before. This is the cost against the autonomous steps; the
  refusal names the one act that repairs it.
- The board shows an unwired host as unavailable through the existing state of the page, with no new element.
