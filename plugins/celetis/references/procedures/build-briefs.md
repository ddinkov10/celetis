# The briefs of a build

The rules that `implement` and `verify` carry into each implementer, reviewer, and repair brief of
a task or a fix.

## Applicable principles

Before building a task or a fix, read each principle below. Apply each one whose `Applies when` holds for the work, with its `Check`. Derive missing paths, and revise paths for changed scope, from the actual task or the repair scope:

- `<plugin>/references/principles/boundary-discipline.md`
- `<plugin>/references/principles/model-the-domain.md`
- `<plugin>/references/principles/make-operations-idempotent.md`
- `<plugin>/references/principles/separate-before-serializing-shared-state.md`
- `<plugin>/references/principles/type-system-discipline.md`
- `<plugin>/references/principles/test-behavior-not-implementation.md`
- `<plugin>/references/principles/subtract-before-you-add.md`
- `<plugin>/references/principles/minimize-reader-load.md`
- `<plugin>/references/principles/migrate-callers-then-delete-legacy-apis.md`
- `<plugin>/references/principles/reuse-before-you-build.md`
- `<plugin>/references/principles/scale-reading-checks-to-the-change.md`

Carry the exact applicable paths in every implementer and task reviewer brief, including gate repairs and review fixes. Resolve `<plugin>` to the absolute path bound by the entry. Instruct each recipient to read those files before building or reviewing. The inline session applies the same paths to its own work. An empty applicable set needs no rule read; carry references instead of rule bodies.

## Failed fixes

Before another already-permitted attempt, read `<plugin>/references/principles/attack-the-premise.md`. Apply it when its `Applies when` holds, with its `Check`. The check grants no extra attempt and changes no dispatch state or count; every existing stop still applies.

## The implementer prompt

Append each block below to every implementer prompt, verbatim.

**Comment policy — append to every implementer prompt (verbatim):**
> Comments: default none; one line only for a constraint the code can't show; never narrate what the next line does or why the change is correct. Style source: the `celetis:polishing-code-comments` skill.

**Commit subject — append to every implementer prompt (verbatim):**
> Commit subject: `<type>(<area>): <what>` — `<area>` is whatever a reader would recognise: the package or concern the task touched (`lib` alone if nothing is clearer). `<type>` is `feat` for new behavior, else `fix`/`refactor`/`test`. Body: what changed and why, naming a symbol a reader can grep, and referencing `#<n>`.

**Status of a failing check — append to every implementer prompt (verbatim):**
> Status: when a check that you ran still fails at your report, report `BLOCKED`, not `DONE` or `DONE_WITH_CONCERNS`. This holds also when the cause is outside your task. Quote the failing output in your final message.
