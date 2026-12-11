# OpenCode runs each step of a run and lands its change

## Date

2026-12-11

## Related

- [Issue #315](https://github.com/ddinkov10/celetis/issues/315): the spec (the issue body), and the decision of the maintainer in the plan session of 2026-11-29 that OpenCode runs each step and the landing ([the plan comment](https://github.com/ddinkov10/celetis/issues/315#issuecomment-7255259544)).
- [ADR-0104](0104-a-host-states-what-it-can-run.md): the host capability. This record changes three values of it.
- [ADR-0160](0160-setup-wires-opencode-through-owned-items-of-opencode-json.md): the record of #318. It gave OpenCode `setup`, and this record keeps `setup: true`.
- [ADR-0047](0047-skills-load-shared-procedures-on-demand.md), rule 4: host text lives only in the host files of procedure modules (ADR-0183). The OpenCode files of the steps follow it.
- [ADR-0088](0088-one-adapter-for-each-host-holds-the-host-differences.md): one adapter holds each host difference. The change is one value of the OpenCode adapter, and no consumer compares a host with `'opencode'`.
- [ADR-0145](0145-a-held-issue-waits-only-on-a-tracker-relation-or-a-label.md): the hold of an issue. The landing keeps its one path (`land`), and the hold rules apply to an OpenCode landing as to any other.
- [ADR-0156](0156-opencode-binds-each-child-by-a-profile-and-the-nearest-variant.md): the record of #316. It gave OpenCode `dispatch`, and this record gives it the steps that use `dispatch`.
- [ADR-0195](0195-the-agent-order-and-every-celetis-choice-live-in-celetis-yaml.md): the order is `agents.order` of `.celetis.yaml`, and a machine has no initial order.

## Context

Issue #308 added OpenCode as a host for the step `triage` only, and ADR-0104 made the adapter state what each host can run. Since then, OpenCode got the interactive sessions (#317), `dispatch` (#316), and `setup` (#318). The capability still allowed only `triage` of the steps and refused `land`.

Issue #315 asks that a daemon run start each step on OpenCode, and that the landing work from an OpenCode session. The landing is one path: the build step ends with `celetis --agent <host> land`, and the daemon runs the suite and puts one squash commit on the trunk. The same `land` form serves each host.

## Decision

1. **OpenCode runs each step and the landing.** The OpenCode adapter states `{ steps: 'all', interactive: true, dispatch: true, landing: true, setup: true }`. `canRun`, `requireCan`, and `capableOrder` of `engine/lib/host/hosts.ts` read it with no change. A step start, a Resume, and the next step of a run on OpenCode pass `requireStart`, and `land` passes its host check.
2. **The default order takes OpenCode for each step when the project is wired for OpenCode.** `capableOrder` drops OpenCode for a step no more. A machine that wants OpenCode out of the default work leaves it out of the local agent order (`celetis agents replace`). A project whose `agents.order` of `.celetis.yaml` lacks OpenCode also keeps it out of the default work. The local agent order does not change (ADR-0175, ADR-0195).

## Alternatives considered

- **Open the steps one by one.** It keeps the capability in step with the OpenCode parts of the modules, but the capability then changes more than once for one goal. One value of `steps` is the smaller change, and the Verify phase of #315 checks the steps together.
- **Keep `landing: false` and land from another host.** It keeps a second host in each OpenCode run. The landing has one path of an agent, and a host that cannot take it splits the run.

## Consequences

- A `run` with `--agent opencode` starts each step when the project is wired for OpenCode (ADR-0175). The daemon starts no other host in its place.
- The landing is possible from an OpenCode session and from the daemon of an OpenCode run.
- `setup` runs on OpenCode, as ADR-0160 decides.

## Reconsider when

- A host-specific part of a step needs a limit that `steps: 'all'` cannot state.
