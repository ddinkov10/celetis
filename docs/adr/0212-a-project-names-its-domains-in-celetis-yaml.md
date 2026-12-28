# A project names its domains in .celetis.yaml

## Date

2026-12-28

## Related

- [Issue #540](https://github.com/ddinkov10/celetis/issues/540) holds the intent and the spec (`Spec: 2026-12-19`). Its sections "Approaches" and "Design" hold the pick that this record names.
- [Issue #551](https://github.com/ddinkov10/celetis/issues/551) holds the spec of the write with no areas and of the suggestion.
- [ADR-0200](0200-new-wiring-is-a-suggestion-and-only-broken-wiring-stops.md): a missing field is a suggestion of `setup status`.
- [ADR-0006](0006-domain-routing-and-the-domain-skills-go.md): domain routing went. A domain label routes nothing, and no step reads it to decide its work.
- [ADR-0195](0195-the-agent-order-and-every-celetis-choice-live-in-celetis-yaml.md): each Celetis choice lives in `.celetis.yaml`. The list is such a choice.
- [ADR-0196](0196-setup-keeps-the-config-schema-readable-by-the-plugin-of-the-session.md): the config schema goes from 7 to 8 with an empty conversion step.
- [ADR-0208](0208-a-marked-issue-also-reaches-its-marked-branches.md): the pattern of a label with a prefix that is not one of the fourteen labels.
- [ADR-0221](0221-a-person-starts-the-lane-quick.md): the label `quick-lane`, and the count of the labels.
- `plugins/celetis/docs/issue-tracker.md`, "Labels", and `plugins/celetis/docs/setup.md`, "Domains", state the rules for the maintainer.

## Context

A product has areas, for example authorization and profile. No issue says which area it touches, so the maintainer cannot limit the tracker or the board to one area. The spec asks for a label per area, set by an agent with no question, and a filter on the board.

## Constraints and evidence

- The tag `v4.0.0` is on `origin`, so major 4 is covered. The change adds one optional config field with an empty conversion step, one act, and one optional flag. It removes and narrows nothing.
- The local tracker keeps no list of labels, so the labels of a tracker cannot be the list on all three trackers.
- Unverified. Codex, because ADR-0146 defers it.

## Decision

1. **The list.** The optional field `domains` of `.celetis.yaml` maps a domain name to a short text. The order of the file is the order on the board. A missing field and an empty mapping both mean no domains. The spec of #540 records the pick in its "Approaches", item 1 ("The list is in `.celetis.yaml` (picked by the maintainer)").
2. **The label.** The label `domain:<name>` marks a product area of an issue. It is not one of the fourteen labels ([ADR-0220](0220-a-landing-opens-an-issue-for-the-check-of-a-recurring-lesson.md), [ADR-0221](0221-a-person-starts-the-lane-quick.md)).
3. **The command.** `issue <n> domain <name>[,<name>...]` sets the full set of the domains of an issue. It adds the labels of the names and removes each other `domain:` label. The name `none` removes each domain.
4. **The agent rule.** The module `domain-label.md` tells a session to run the command before the route. Four sites cite it: the lane start, `triage`, the children of an epic, and "The move" of `bug`. It asks no question. A failure of a command of the step never stops a lane.
5. **The proposal.** `/celetis:setup` proposes the list when the field is missing. One question: approve, change, or skip. A skip writes `domains: {}`. With no areas found, setup asks nothing and also writes `domains: {}`. `setup status` names a missing field as a suggestion ([ADR-0200](0200-new-wiring-is-a-suggestion-and-only-broken-wiring-stops.md)).
6. **No reader.** No step, lane, gate, or type label reads the domain to decide its work.

## Constitution

Read: `CONSTITUTION.md`, amended 2026-12-02.

- Serves: 2 Autonomous steps. The agent sets the domain with no question and no hold.
- Serves: 4 Product neutrality. Each project names its own domains, and the plugin names none.
- Hard limits and non-goals: none touched.

## Alternatives considered

1. **The labels of the tracker are the list.** A new label is a domain at once. The local tracker keeps no list of labels, and a wrong label becomes a domain with no review. Rejected (the spec of #540, "Approaches", item 2).
2. **Names that the agent invents.** One area gets several names. Rejected.
3. **Names from the folders of the code.** They do not match product areas, and a new issue has no changed files. Rejected.

## Consequences

- A project with an empty list sees no change in its lanes. A project with no field sees one suggestion at each lane start until setup runs. Setup asks it one question when it finds areas.
- A new domain needs a change that lands. A renamed domain leaves old labels on issues.
- Issues classified before the list have no label until the maintainer sets one with the command.

## Reconsider when

- A project needs a domain that an agent adds with no change of the file.
- A step needs to read the domain to decide its work.
