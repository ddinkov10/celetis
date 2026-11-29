# OpenCode runs each step of a run and lands its change

## Date

2026-11-29

## Related

- [Issue #315](https://github.com/ddinkov10/celetis/issues/315): the spec (the issue body), and the decision of the maintainer in the plan session of 2026-11-29 that OpenCode runs each step and the landing ([the plan comment](https://github.com/ddinkov10/celetis/issues/315#issuecomment-7255259544)).
- [ADR-0104](0104-a-host-states-what-it-can-run.md): the host capability. This record changes three values of it, see "Supersedes".
- [ADR-0160](0160-setup-wires-opencode-through-owned-items-of-opencode-json.md): the record of #318. It gave OpenCode `setup`, and this record keeps `setup: true`.
- [ADR-0047](0047-skills-load-shared-procedures-on-demand.md), rule 4: host text lives only in the host parts of procedure modules. The OpenCode parts of the steps follow it.
- [ADR-0088](0088-one-adapter-for-each-host-holds-the-host-differences.md): one adapter holds each host difference. The change is one value of the OpenCode adapter, and no consumer compares a host with `'opencode'`.
- [ADR-0145](0145-a-held-issue-waits-only-on-a-tracker-relation-or-a-label.md): the hold of an issue. The landing keeps its one path (`land`), and the hold rules apply to an OpenCode landing as to any other.
- [ADR-0156](0156-opencode-binds-each-child-by-a-profile-and-the-nearest-variant.md): the record of #316. It gave OpenCode `dispatch`, and this record gives it the steps that use `dispatch`.

## Supersedes

Only these clauses change. The records keep their historical text and evidence.

- [ADR-0104](0104-a-host-states-what-it-can-run.md), in part: in "Decision", item 2, the OpenCode value `{ steps: ['triage'], interactive: false, dispatch: false, landing: false, setup: false }`, for `steps`, `interactive`, and `landing`. These are now `steps: 'all'`, `interactive: true`, and `landing: true`. #317 (commit d0cf717) set `interactive: true` and wrote no record of its own. The value of `dispatch` is the matter of ADR-0156, and the value of `setup` is the matter of ADR-0160. The refusal rules of item 2 and of "Decision", item 3, stay for each host that cannot run a need. In "Consequences", the sentence "The default order and the quota recovery take OpenCode only for `triage`." and, in the sentence "When that host is OpenCode, `land`, `dispatch`, `capscore`, and `setup` refuse instead of taking the next host", the refusal of `land`.
- [ADR-0156](0156-opencode-binds-each-child-by-a-profile-and-the-nearest-variant.md), in part: in "Decision", item 1, the values `steps: ['triage']` and `landing: false` in the stated OpenCode capability. In "Consequences", the sentence "OpenCode runs `dispatch`, but not the step `implement`." OpenCode now runs the step `implement`.
- [ADR-0160](0160-setup-wires-opencode-through-owned-items-of-opencode-json.md), in part: in "Decision", item 1, the values `steps: ['triage']` and `landing: false` in the stated OpenCode capability. The value `setup: true` stays.

## Context

Issue #308 added OpenCode as a host for the step `triage` only, and ADR-0104 made the adapter state what each host can run. Since then, OpenCode got the interactive sessions (#317), `dispatch` (#316), and `setup` (#318). The capability still allowed only `triage` of the steps and refused `land`.

Issue #315 asks that a daemon run start each step on OpenCode, and that the landing work from an OpenCode session. The landing is one path: the build step ends with `celetis --agent <host> land`, and the daemon runs the suite and puts one squash commit on the trunk. The same `land` form serves each host.

## Decision

1. **OpenCode runs each step and the landing.** The OpenCode adapter states `{ steps: 'all', interactive: true, dispatch: true, landing: true, setup: true }`. `canRun`, `requireCan`, and `capableOrder` of `engine/lib/host/hosts.ts` read it with no change. A step start, a Resume, and the next step of a run on OpenCode pass `requireStart`, and `land` passes its host check.
2. **The default order takes OpenCode for each step.** `capableOrder` drops OpenCode for a step no more. A machine that wants OpenCode out of the default work leaves it out of the local agent order (`celetis agents replace`); a machine with no record of that order starts with no OpenCode.

## Alternatives considered

- **Open the steps one by one.** It keeps the capability in step with the OpenCode parts of the modules, but the capability then changes more than once for one goal. One value of `steps` is the smaller change, and the Verify phase of #315 checks the steps together.
- **Keep `landing: false` and land from another host.** It keeps a second host in each OpenCode run. The landing has one path of an agent, and a host that cannot take it splits the run.

## Consequences

- A `run` with `--agent opencode` starts each step. The daemon starts no other host in its place.
- The landing is possible from an OpenCode session and from the daemon of an OpenCode run.
- `setup` runs on OpenCode, as ADR-0160 decides.

## Reconsider when

- A host-specific part of a step needs a limit that `steps: 'all'` cannot state.
