# The plugin cites the references of impeccable and states only its changes

## Date

2026-12-20

## Related

- [Issue #468](https://github.com/ddinkov10/celetis/issues/468): the spec (the body of the issue, `Spec: 2026-12-09`). In this record, "Approaches", "What goes", and "The gate" name parts of it. It is gap 4 of epic #467.
- [Issue #441](https://github.com/ddinkov10/celetis/issues/441): the text moved from `impeccable` 4.8.0 to 4.13.1.
- [ADR-0060](0060-impeccable-gives-the-options-of-web-and-mobile-look-decisions.md): the maintainer picks each look. An unattended session is the exception (ADR-0213). Each Celetis change that this record keeps also keeps the maintainer pick. This record replaces its sentence that names a version.
- [ADR-0163](0163-a-motion-pass-builds-the-motion-of-a-ui-change.md) and [ADR-0164](0164-a-look-decision-can-create-or-replace-the-visual-world.md): their version sentences go for the same reason.
- [ADR-0193](0193-the-design-review-scans-the-changed-states-compares-the-other-screens-and-keeps-each-ignore-narrow.md): the `detect` text cites `hooks.md`, "Triage findings", and the gate loses its one exception.
- [ADR-0146](0146-codex-support-stays-as-it-is-until-the-maintainer-resumes-it.md): the Codex host file keeps its text, and no Codex check ran.
- `plugins/celetis/references/procedures/design/design.md`, "The lane points", and `checkImpeccableCitation` in `scripts/verify.ts`.
- [ADR-0213](0213-a-project-can-run-unattended.md): an unattended session picks a look itself.

## Context

The agent text of the UI path copied the procedures of `impeccable`. It held command lines with their flags, exit tables, re-roll steps, capture commands, and the section list of `document`. Two results followed:

- An agent read the copy and took the name of a command as the task. It did not open the reference file.
- Each release of `impeccable` that changed a copied part needed a change of Celetis text. #441 did this for 4.8.0 and 4.13.1.

## Constraints and evidence

- `impeccable` 4.13.1 (installed): the `Commands` table of `SKILL.md` names a reference file for each skill command. Setup step 1 says how its base directory resolves each CLI command.
- The same version: after exit 4, `reference/new-work-world.md` asks once more through the structured question tool. It says "with no answer there either, proceed unattended with the assigned direction".
- It says "follow its PENDING line" after exit 5. `reference/generate.md` says "Never pass a short `--timeout=`". Each one conflicts with ADR-0060.
- `ignores add-value` is in no part of `SKILL.md` or `reference/` of 4.13.1 (`grep -rn add-value` found none). `hooks.md` documents the other verb, `hooks ignore-value`.
- Probes of `checkImpeccableCitation` (`scripts/README.md`, "The checks of the agent text"). One error for a verb after the path. One error for a line break before the verb, and one for a fenced line. No error for the bare path, for `.claude/skills/impeccable/scripts/impeccable detect`, or for a prose exit table. No error for a path of `docs/adr/`, because the check reads only `plugins/celetis/`. On the texts of `origin/main`, it gave 17 errors.
- Prior art, as the spec of #468 records it: a Claude Code skill is an overview that references files and loads each one when needed. A Kustomize overlay adds or overrides named fields of a base that it does not copy. The "Unique" principle of Write the Docs forbids parallel maintenance of the same information. gstack translates the rules of `impeccable` into its own catalog.

## Decision

Celetis text names the command or the CLI verb of `impeccable` and the reference file that holds it. It states only the changes that a Celetis decision makes to that reference.

- **The overlay form of a lane point.** It has three parts. First, what runs: the command or verb by its name, and `<impeccable>/reference/<file>`, with a section name when one section applies. Second, the Celetis changes. Each item names the part of the reference that it changes and its Celetis source, and it restates no other part. Third, what happens when the command is missing, as `design/design.md`, "Missing", says, or as the file that its row cites says (ADR-0191).
- **A reference step that no change names runs as the reference says.** The text names no version of `impeccable`. A missing command, verb, or file still counts as missing.
- **A flag that is itself a Celetis change stays**, as a word of the change. Examples are the action `layout` and `--replace-world` under its condition.
- **The changes stay in Celetis text.** Each one has a Celetis source. Examples of sources are:
  - the decisions of ADR-0060: the pick, the brief of `shape` with no concept choice, and the action `layout` of #466;
  - the discovery questions of `shape` without the states question (ADR-0159);
  - the motion pass of ADR-0163;
  - the trust rules for catalog text and free text;
  - the record rules;
  - the order of the page and the CSP call.
- **The gate refuses a command line.** `checkImpeccableCitation` refuses `<impeccable>/scripts/impeccable` followed by white space in a Markdown file of `plugins/celetis/`. It allows no exception (ADR-0193). The text cites `hooks.md`, "Triage findings", for a new ignore.
- **The citation of a reference file is checked by hand.** `checkCitations` does not read `<impeccable>/reference/<file>`, "Name". A change that cites such a section reads the installed file.
- **Source of the decision.** The maintainer accepted the line of the proposal in the specify session of 2026-12-09 with the reply "i acept your proposals". The spec of #468, "Approaches", records the reply.

## Constitution

Read: `CONSTITUTION.md`, amended 2026-12-02.

- Serves: 1 Intent to release: a new release of `impeccable` stops no UI change unless it changes a part that a Celetis change names.
- Serves: 2 Autonomous steps: the overlay keeps the overrides that keep a step session in its turn while the maintainer picks. An unattended session picks itself (ADR-0213).
- Serves: 4 Product neutrality: the text names roles and the reference files of a skill that each product installs.
- Hard limits and non-goals: none touched.

## Alternatives considered

- **B. Translate into an own catalog (gstack).** Celetis would own the vocabulary and the steps. Each release of `impeccable` would still need a Celetis change, so this keeps the duplication. Rejected.
- **C. Delegate with no changes.** The session follows `impeccable` as it is. This breaks ADR-0060: the reference ends the turn on a wait and takes the assigned direction. It also breaks goal 2 of the constitution. Rejected.
- **D. An engine command that wraps `impeccable`.** ADR-0060 rejected this for the same reason: a script must copy the skill discovery of each host. Rejected.
- **The earlier text.** Each lane point copied the command lines and the steps of the reference, and one sentence named the version that the text was written against. Dropped: the copy needed a change at each release.

## Consequences

- A release of `impeccable` breaks a lane point when it renames or moves a part that a change item names. An example is "Step 2" of `generate.md`.
- A release can also change an exit code or the page protocol that a kept branch of the pick uses. "Reconsider when" of ADR-0060 names this risk.
- The cited file still exists, so the check does not count this as missing. This is the cost of an overlay. It is smaller than the cost of a copy.
- An agent that does not open a reference has less text to go on. The overlay form tells the agent to read the reference first.
- The gate does not see a copy in prose, for example an exit table. A later copy in prose can pass the gate.
- The gate refuses a command line only in a Markdown file of `plugins/celetis/`. A command line in another place passes.
- The text of the sibling issues #469 to #475 builds on this form.
- The Codex host file `design/codex.md` keeps its text, and no Codex check ran (ADR-0146).

## Reconsider when

- A release of `impeccable` renames its reference files or its sections so often that the change items need a release change each time.
- The gate gets a way to read a command line in prose.
