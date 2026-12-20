# Project-owned verification recipes

A recipe supplies reusable execution instructions. The runtime verification procedure remains
the authority for acceptance evidence, target confirmation, evidence lifetime, and failures.
Historical success never supplies a current PASS.

## Recipe content

Follow the project's `AGENTS.md` verification pointer to its feature-map section or index.
When choosing a home without a pointer, inspect existing verification documents first and reuse
an appropriate home and its structure. Conflicting ownership requires a maintainer decision
before editing. In `implement` or `verify`, first apply
`<plugin>/references/procedures/stop/decide.md`, "The rule", to that conflict. With `- unattended: yes` in the header of the session,
`<plugin>/references/procedures/stop/unattended.md` replaces this decision.
Only when no suitable home exists and the project permits a new document, use
`docs/verification.md`. Keep one short `AGENTS.md` pointer to the map or existing index. The map
links documented flows; it needs no empty entries or native skill installation.

A useful recipe supplies or links:

- The product surface, test data, and authorized prerequisites.
- Startup or instance selection, readiness, and target confirmation.
- Actions through supported interfaces, using existing tools and stable handles.
- The visible outcome and independent observation of relevant side effects.
- The evidence destination and owned resources, with cleanup that preserves evidence.
- Known limits and the execution reference, when one exists.

Reuse existing helper invocations instead of copying their internals. Store no secrets. A recipe
grants no permission for shared or external state changes; each operation keeps its authorization.

Before describing a recipe as exercised, compare its commands, prerequisites, actions, and cleanup
with the retained execution record. Identify the covered source and environment. Exact
transcription needs no repeat run and gives no permanent verified badge. Changed executable
instructions and uncovered environments stay explicitly unverified until exercised. Preserve
the original execution identity; documentation capture does not identify a new running build.

## Explicit operations

Explicit creation and maintenance edit documentation in the active checkout. They require no
issue and create no lane, commit, push, or landing of their own. Project instructions still
govern delivery. An explicit issue-bound request uses the runtime procedure's issue-reporting
branch. These operations do not use normal work's optional retention to omit required proof.

On repeat or resumed runs, preserve existing edits, unrelated entries, and prior evidence.
Reconcile partial recipes and owned temporary resources before continuing. Update selected
entries in place; duplicate pointers, map entries, and external effects are not recovery.
Renew evidence whose instructions or target changed under the runtime procedure. A partial or
historical report alone never establishes current completion.

Remove only resources owned by the run. Confirm that reports and failure evidence survive
cleanup. An existing instance needs authorization and identity confirmation; do not stop or
replace an unrelated instance. Keep missing prerequisites, denied permissions, unknown targets,
and unavailable tools explicit, and continue independent checks.

## Planning

Follow the project's `AGENTS.md` verification pointer to its named feature-map section or index,
then read only recipes relevant to the change. With no pointer or relevant recipe, define the
normal runtime scenarios. A missing recipe or incomplete map creates no capture task, inventory,
extra run, or hold. The map describes documented flows, not required acceptance coverage.

Cite useful recipes and their actual helper invocations in the plan. Add the change-specific
expected results, current target confirmation, and independent behavioral oracle. Cover required
behavior that has no recipe too. Treat stale instructions as investigation leads; resolve them
against current source and requirements without weakening acceptance.

## Execution and retention

During normal lane work, before building an affected task, read its cited recipes through the
project pointer, limited to the flows it uses. Include affected recipe edits in the normal task
and review scope. During Verify, use the instructions for the already-required scenarios without
adding another run.

Retention during normal work is optional and uses knowledge available from earlier execution
records or current implementation checks. Apply "Recipe content" when retaining instructions.
Retain useful instructions before the existing final review. The already-required scenarios can
exercise them once. Steps first discovered after that review stay in the normal runtime report
for a later change to retain. Do not edit reviewed files solely to capture a recipe or execution
reference. Omit optional retention when it requires another verification cycle or new access;
it authorizes no post-landing commit.

During normal work, correct only affected instructions and map entries used by the change.
Remove obsolete references. Leave unrelated flows alone. A source-confirmed path or name repair
does not establish runtime success. A stale recipe does not excuse a failed required scenario,
and a product regression does not justify a weaker expected result. Keep blocked or unexecuted
coverage explicit under the existing runtime procedure. Recipe absence or an unverified recipe
alone creates no hold; an unverified required scenario keeps its existing handling.
