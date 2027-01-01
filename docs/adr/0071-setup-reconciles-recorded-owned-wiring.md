# Setup reconciles recorded owned wiring

## Date

2026-12-15

## Related

- [#46](https://github.com/ddinkov10/celetis/issues/46): the approved saved-answer and owned-refresh contract.
- [#526](https://github.com/ddinkov10/celetis/issues/526): its `## Root cause` comment holds the refusal of a removal
  that shows untracked files.
- [ADR-0052](0052-setup-owns-required-configuration-and-host-wiring.md): required integration scope.
- [ADR-0031](0031-plugin-development-is-independent-of-adoption.md): independent product adoption.
- [ADR-0061](0061-setup-owns-a-marked-instruction-block.md): marker authority and byte preservation.
- [ADR-0195](0195-the-agent-order-and-every-celetis-choice-live-in-celetis-yaml.md): the record is
  `.celetis-lock.yaml` with no answers, and `write` sets `agents.order` of `.celetis.yaml`.
- [ADR-0054](0054-product-owned-setup-files.md): product-owned application setup source.
- `WiringPlan.plan` in `engine/lib/setup/command/plan.ts`, `engine/lib/setup-record.ts`, and `skills/setup/SKILL.md`.

## Context

Setup records ownership but previously retained obsolete claims and wiring. It also asked for
saved answers again. The maintainer approved removal of obsolete owned entries and the written
#46 scope rule, including replacement of manual edits inside owned keys and dedicated files.
That authority must be explicit because schema 1 holds no last-written baseline value.

## Constraints and evidence

- The approved specification chooses desired-state reconciliation, with saved-answer reuse as
  in Copier and scoped apply as in chezmoi. These are pattern references, not dependencies or
  evidence of measured superiority.
- The record is the lock file `.celetis-lock.yaml` (ADR-0195). A finite path and descriptor
  validator bounds its authority; arbitrary record paths cannot become filesystem authority.
- `check` exposes the validated configuration. `try` and `write` retain explicit options and share
  one plan. Native resource loading and observed questions need separate runtime evidence;
  source text and generated policy cannot supply it.
- Current valid configuration remains required. There is no migration command, template history,
  hash store, version pin or additional persistent state file. The conversion of an older
  configuration file in `check`, `try`, and `write` reads it (ADR-0170).

## Decision

Setup resolves the tracker and the ordered hosts once through `check`, from `tracker` and
`agents.order` of the valid `.celetis.yaml`. It uses current validated
landing and suite without confirmation. It asks for missing answers and explicit changes only. After a conversion of an older
configuration file, it also asks the tracker and hosts questions. The tracker question proposes the
configured value, and the hosts question marks the configured agents (ADR-0160, ADR-0170, ADR-0195).
Invalid present answers refuse. Both setup operations receive the same resolved explicit options.
The ordered hosts of `write` become `agents.order` of `.celetis.yaml` on each run (ADR-0195).

A valid recorded scope owns its current content. The finite surface permits dedicated whole
files, exact object keys, exact array items, complete physical lines, and the established marker
pair. An array item can also be an object, and a recorded item can be claimed by its package
prefix, so a refresh replaces it with the current form (ADR-0160). A recorded key includes its manually edited value; a whole-file claim includes manual
edits in that file. Shared-file content outside those scopes stays product-owned. Equal unowned
requirements can be adopted; differing unowned values stay unchanged with exact warnings and
no new claim. Markers retain their independent bounded authority.

The planner refreshes current requirements and removes obsolete owned scopes, including a
removed host's dedicated integration and a recorded Celetis marketplace entry (ADR-0118). A recorded
ignore line goes only when Git shows no new untracked file without it. Else `check`, `try`, and `write`
stop with exit 3 before any change, and list the files. The preflight compares two listings of untracked
files: the current rules, and the same rules with each retired line negated. A negation also overrides
the other ignore rules. So Git checks each new file again, with only the retired lines gone. A setup
record that claims `scripts/celetis` is refused (ADR-0102). Shared requirements still needed
by a selected host stay. The resulting record retains current claims only. Unchanged committed
repeats skip equal writes. Product source, worktree setup references, extra ignores, baseline,
custom parts, existing ADR guidance and populated stores stay outside removal authority.

Before content or label writes, validate the whole plan and every affected destination,
including deletions. Apply changes sequentially and write the resulting record after content
changes succeed. A later I/O failure reports its path and actual partial diff, claims no success
and makes no automatic push. The owner repairs or restores partial changes before retry under
the existing dirty-path guard.

Show every changed or deleted path, complete diff, new file and JSON formatting change before
one final commit-and-push question. No separate cleanup question is added. Stage only planned
wiring paths. Report exact unresolved warnings; change no unowned
caller. An unresolved collision prevents a current-wiring claim; no diff establishes native policy loading.

## Constitution

Read: `CONSTITUTION.md`, amended 2026-12-02.

- Serves: 1 Intent to release: files that a retired line hides no longer make the main checkout dirty after
  a setup run.
- Serves: 2 Autonomous steps: the stop is in the setup run, which a person starts, not in each step of the daemon.
- Hard limits and non-goals: none touched.

## Alternatives considered

- Keep report-only cleanup and historical claims: does not meet the approved removal behavior.
- Add template history and three-way merging: needs a baseline and conflict model beyond the
  required finite wiring scope.
- Ask for each owned overwrite or removal: repeats a decision the approved scope rule already
  makes. The complete diff and existing final question expose the actual resulting change.
- Treat every matching phrase as owned: cannot protect product additions or bound record input.
- Keep a retired ignore line that still hides files, and warn: the obsolete claim stays, and no run has to
  end it.
- Warn, and ask in the skill: a direct `setup write` then removes the line with no question.

## Consequences

Repeated setup can refresh owned wiring without repeated answer questions or manual retirement
of owned entries. A maintainer with old working files moves or deletes them once before setup runs. Manual edits inside owned keys or files are deliberately replaced or removed;
maintainers must keep product content outside those scopes. Differing unowned values still need
owner action. Effective native policy remains an explicit limit.

Sequential writes can leave partial changes; this decision adds no transactional filesystem or
concurrent setup guarantee. ADR-0054's committed source checks and preference synchronization,
ADR-0061's marker contract, and independent product adoption remain intact. No product adopter
or installation update is a prerequisite for Celetis development or verification.

## Reconsider when

- Required wiring can no longer be expressed safely by the finite scope table.
- Maintainers require preservation of manual edits inside owned scopes through a baseline and
  merge contract instead of the approved replacement authority.
- A host changes native resource loading or effective-policy evidence enough to alter setup's
  verification boundary.
