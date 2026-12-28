# The plugin owns the prototype skill

## Date

2026-12-28

## Related

- [Issue #146](https://github.com/ddinkov10/celetis/issues/146): the spec (approaches A to C), the
  calls of the session, the plan, and its Verify phase.
- [Issue #142](https://github.com/ddinkov10/celetis/issues/142): the design whose look decision
  showed the problem.
- `skills/prototype/`, and its `UI.md`.
- `AGENTS.md`, "Traps": the line that named `prototype` as vendored.

## Context

Text does not carry the idea of a UI. The maintainer must see how each option looks and behaves
before the pick. In the design of #142, the first options came as ASCII mockups. The session built
the variants before it researched how other products solve the problem. The questions about the
states came after the prototypes, and the approval-dialog state showed only after a late switch.

`specify` and `bug` built `celetis:prototype` variants only when the issue and the answers left the
look open. The `prototype` skill was vendored from `mattpocock/skills`. It knew only web pages. It
had no list of states, no screen sizes, no research, and no record that stays after the landing.
The screenshots went on the `prototype/<n>-<slug>` branch, and the landing deleted that branch at that time.

## Constraints and evidence

- The vendored status was only a convention: a trap of `AGENTS.md`. No script synced the skill.
- The skill already held the host-entry line of celetis, so it was no longer a plain copy.
- The upstream skill knows only web pages: one route, a `?variant=` parameter, and a floating bar.
- At the time of this decision, `celetis --agent <host> land` deleted the prototype branches of the
  issue, so a screenshot on that branch did not stay. [ADR-0158](0158-a-prototype-branch-stays-on-origin-after-the-landing.md)
  holds the rule of today.
- Storybook has one story for each state of a component. Chromatic captures one snapshot of each
  story at each configured viewport for review. Jetpack Compose and SwiftUI previews vary one view
  over its inputs and its device sizes. VHS records a terminal at a fixed size.
- `gh` 2.99.0 added `--attach` to `gh issue comment`: it uploads an image or a video into the
  comment, inline. GitHub Enterprise Server does not support it.

## Decision

**A first-party skill.** `skills/prototype/` belongs to the plugin and has no upstream. Only
`writing-for-agents` stays vendored.

**One home for the procedure.** `plugins/celetis/references/procedures/ui.md` holds the procedure of
a look decision for each kind of product: web, mobile, desktop, and terminal. It names the brief and
the platform row before the build, the research before the variants, the picker, the check at each
size, the captures after the pick, the hand-over with a recommendation, and the record (ADR-0159).
The `impeccable` path takes a whole web screen, the whole web app, and a smaller web change. On that
path, `plugins/celetis/references/procedures/design.md` holds the check, the pick, and their stops.
`shape` gives a brief (ADR-0159). The lock or the accept of the maintainer is the pick, so the
hand-over has no recommendation (ADR-0060). The skills `specify`, `bug`, and `plan` cite its headings for the
procedure. Each caller keeps only the trigger of its step and the rules of its own branches, for
example the opt-out of `specify` and the regression fix of `bug`.

**The captures go on the issue.** Each capture is an attachment of an issue comment whose first line
is no `## ` heading, so the resolver does not read it. The branch holds the code of the variants and
no capture.

## Alternatives considered

- **A. One new plugin document, `docs/ui-decision.md`.** `specify` and `bug` cite it, and the
  vendored `prototype` stays unchanged. It gives one source with no drift, but the procedure is in
  two places: the vendored skill and the document. The session recommended A, because it kept the
  vendored text unchanged. The maintainer picked ownership of the skill.
- **B. The same rules in `specify` and in `bug`.** It needs no new file, but the two copies drift,
  and both skills get longer.

## Consequences

- The procedure of a look decision has one home. A change of the trigger of a step also edits the
  skill of that step.
- No merge from upstream comes. A later sync from `mattpocock/skills` must not overwrite `UI.md`.
- With the tracker `github`, each capture needs `gh` 2.99.0 or later on github.com, and the capture
  tool of the platform row. With `local`, it needs the capture tool only (ADR-0126). A project on
  GitHub Enterprise Server stops at the first capture. A Claude Code cloud session needs no such `gh` (ADR-0139).
- A product `AGENTS.md` that describes a look decision with the old, narrow meaning updates its text.
  The maintainer of each product owns that adoption (ADR-0031).
- The desktop row has no checked source. The first product of that kind checks it.

## Reconsider when

- The upstream skill gains a list of states, rows for each platform, and a record that stays after
  the landing.
- The plugin drops the look decision from `specify` and `bug`.
- GitHub removes `--attach`, or the issue stops being the record of a look decision.
