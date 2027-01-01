# Setup owns required configuration and host wiring

## Date

2026-12-06

## Related

- [ddinkov10/celetis#106](https://github.com/ddinkov10/celetis/issues/106): the reduced setup
  ownership boundary and its acceptance scenarios.
- [ADR-0017](0017-setup-writes-the-wiring-of-a-product-project.md): setup ownership and adoption.
- [ADR-0018](0018-setup-proposes-and-tests-the-worktree-setup.md): approved product additions,
  detached testing, and preparation markers.
- [ADR-0030](0030-the-installed-plugin-owns-the-entrypoint.md) and
  [ADR-0042](0042-one-celetis-program-for-both-hosts.md): the installed program and explicit host.
- [ADR-0047](0047-skills-load-shared-procedures-on-demand.md): procedure placement and entry.
- `WiringPlan.plan` in `engine/lib/setup/command/plan.ts` and `ClaudeSettings.reportOldWiring` in
  `engine/lib/setup/command/settings.ts`; `README.md`, "Review old wiring".

## Context

Required host integration and product procedures had one writer. This copied generic policy into
product instructions and created empty stores before a product had any records. Historical
ownership also looked like permission to replace content that a product could have changed.
The installed plugin already holds the generic procedures. Product instructions need only the
facts and choices of that product.

## Constraints and evidence

- #106 preserves `.celetis.yaml`, `custom.<skill>`, host selection, command names, setup operations,
  and the schema-1 record at `.claude/celetis-flow/wiring.json`.
- Disposable checks of the checkout entry show no generic procedure or executable copy, preserved
  differing rules, exact root and nested imports, stable committed repeats, and unchanged product
  additions. Source checks and native loading are separate evidence.
- Setup checks the planned project marketplace setting only. Generated policy, a no-change diff,
  and a policy-file decision cannot prove native loading or stronger effective update policy.
- The collision bar is zero replacement of differing unowned content, a path-specific report, and no
  current-wiring claim while the conflict remains. Partial I/O writes require their exact diff.

## Decision

Setup owns only required configuration and host integration: selected host settings and imports,
the dedicated Codex restriction, required ignore and LF attribute lines, and its record. The
selected host settings also include the OpenCode items of `opencode.json` and the dedicated OpenCode plugin file (ADR-0160). Setup also
owns one marked instruction block with a short entry pointer (ADR-0061). It makes missing tracker
labels. Approved application setup, a reference to a product-owned file (ADR-0054), extra
ignores, and baseline text stay product content outside ownership.

An absent dedicated rules file is created; an identical file is adopted without a content write;
a differing unowned file is preserved with a manual action. Shared files receive missing required
entries. Setup replaces and removes content only inside a recorded owned scope (ADR-0071) and
inside valid instruction markers (ADR-0061). Setup writes no Celetis marketplace entry (ADR-0118).
Celetis enablement stays user-scoped: setup writes no project `enabledPlugins.celetis@celetis` entry.

Generic ADR guidance and templates stay in the plugin. Setup creates no generic `## Celetis flow`
section, no ADR guide or template, and no lesson index. A store writer creates a product directory
only with its first record. No live lesson catalog exists: a live lesson creates only its own file
(ADR-0068). Grounding treats missing stores as no records and makes no write. An unreadable or
malformed existing store is an error.

The four removed generic product bullets retain these authorities:

| Removed product rule | Current authority |
| --- | --- |
| Lanes use plugin skills and this repository's issues. | The skill entry and invocation contract, plus the existing repository/tracker boundary; no generated repository identity sentence. |
| `landing` selects the mechanism and the build ends with `land`. | Existing `references/procedures/landing.md` of the plugin and engine enforcement. |
| A lane never skips a step. | Existing `engine/lib/workflow.ts` resolver and lane handoffs; do not duplicate engine policy in entry text. |
| Only the maintainer starts the runner unless an agent task expressly authorizes it. | Add this instruction once to `references/procedures/entry.md` of the plugin, `The contract`; include the number and terminal requirement. |

Product-specific flow instructions remain in product `AGENTS.md`. The entry contract delivers the
runner instruction, including its number and terminal requirements, on both host paths.

Setup reconciles its recorded owned scopes: it refreshes the current requirements, removes
obsolete owned wiring, and keeps only current claims in its record (ADR-0071). Existing generic
ADRs stay outside that removal authority and need independent owner review. Installation and
update remain separate explicit operations.

## Alternatives considered

- **Keep generated procedures and empty stores.** This retains copies of plugin policy and
  makes setup responsible for product content before the product needs it.
- **Add migration or cleanup commands.** These add write authority beyond required integration.
- **Remove generic rules with their product copies.** Their entry, workflow, and landing
  authorities still apply. The ledger makes each final home explicit.

## Consequences

- Fresh setup creates less product content. First record writes create only the store paths they
  need. Existing product guidance, records, templates, and flow additions remain valid.
- A committed repeat is stable, but an unresolved warning remains unresolved even when no file
  changed. Reports keep the exact warning and manual action; they make no loaded-policy claim.
- Setup records the resulting ownership and removes retired claims (ADR-0071).
- Failed writes can leave partial files. The report names the failing path, status, changed-path
  diffs, and complete new files before recovery; it claims no success and makes no automatic push.

## Reconsider when

- A native host changes the required integration or exposes a verified effective-policy surface.
- A store needs an index before any record can be written or read safely.
- Observed owner review cannot distinguish obsolete wiring from current product additions.
