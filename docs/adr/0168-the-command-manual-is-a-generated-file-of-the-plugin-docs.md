# The command manual is a generated file of the plugin docs

## Date

2026-12-02

## Related

- [Issue #415](https://github.com/ddinkov10/celetis/issues/415): the spec, the owner table, and the plan.
- `plugins/celetis/docs/commands.md`, `plugins/celetis/README.md` ("The commands"), `scripts/build.ts`, and `engine/lib/contract/contract.ts`.
- `AGENTS.md`, `engine/README.md`, `engine/board/README.md`, and `plugins/celetis/docs/install-and-update.md`.

## Context

The four files `AGENTS.md`, `engine/README.md`, `engine/board/README.md`, and `plugins/celetis/README.md` held 324, 2,057, 1,981, and 1,185 lines. A session loads `AGENTS.md` at each launch, and the READMEs copied facts that the code, the schemas, and the records own. The generated command blocks sat inside the 1,185 lines of the plugin README, among the hand-written install and update text.

## Constraints and evidence

- The prior art of #415: the reference manual of the GitHub CLI is generated from the command tree into files of its own, and its README links it. The Google documentation guide asks a README to be a short summary of a directory that links the detailed documents, and calls duplication evil.
- `scripts/build.ts --check` compares each generated file byte for byte, and the verify gate runs it.
- The installed plugin holds only `plugins/celetis/`, so the manual and the install page that people read live under `plugins/celetis/docs/` (ADR-0089).
- A file of the plugin cites a file of `engine/` by its absolute GitHub URL (ADR-0089, decision 3).

## Decision

1. **One generated manual.** `scripts/build.ts` writes the help block, the command table, and the exit-class table from `engine/lib/contract/contract.ts` into `plugins/celetis/docs/commands.md`. The build and `--check` guard the file as they guarded the blocks of the README. The build writes only these three marked blocks. The rest of the file is hand-written, also the table of the other programs. The help text names this file.
2. **The README keeps a summary.** `plugins/celetis/README.md` holds the overview, the requirements, the install, the full loop, the skills, a summary of the commands, and a summary of the update rule. It keeps the heading "The commands" with a short summary and a link to the manual, and it keeps "Updates" as a summary that links `plugins/celetis/docs/install-and-update.md`. That page holds the details of the requirements, the engine install, and the update.
3. **The owner rule.** A fact that another file owns is dropped from the four files or replaced by a link. The owner of a command form, an exit class, or a line that an agent acts on is `engine/lib/contract/contract.ts` and the manual. The owner of a record format is its type or its schema, and the owner of a design reason is its ADR. The owner of a rule that the gate checks is the code of the check that `scripts/verify.ts` runs. The owner of a constant is the code. A fact with no other owner stays in shorter words. `engine/board/README.md`, "The trust boundary", names each trust file of the board and maps each rule to the files that enforce it. `AGENTS.md` and `PRODUCT.md` list no trust file and point to that section. For `plugins/celetis/README.md`, whose readers install and use the plugin, a long fact moves to a page under `plugins/celetis/docs/` and is not deleted, except the cutover notes of Decision 4.
4. **The cutover notes go.** The five cutover notes of "Updates" are deleted, not moved: the cutover to the lockfile (#348), to releases (#64), from the release before #126, to `engine/celetis` (#283), and the note "Contract 5 (#304)". The engine keeps no path for an engine installed before those changes, and the README keeps no note for one.

## Constitution

Read: `CONSTITUTION.md`, amended 2026-11-12.

- Serves: 2. Autonomous steps: each step session loads a shorter `AGENTS.md`, so the rules that it must follow take less context.
- Hard limits and non-goals: none touched.

## Alternatives considered

- **One page for each command.** It follows the shape of a tool with many commands, but the table, the exit classes, and the help block are one view of one list, and a page for each command adds files that the build must write and check. Rejected.
- **A page on the documentation site.** The reference would sit outside the installed plugin, and the site is not part of #415. Rejected for this change.
- **The blocks stay in the README.** It keeps one file, but the README stays long, and a person who wants the install steps scrolls past generated tables. Rejected.

## Consequences

- The plugin README, the three other files, and the install details are shorter or beside their owners, and each moved fact has one home.
- A new command, form, act, or exit class still goes into `engine/lib/contract/contract.ts`; the build writes `commands.md`.
- A link to the old home, `README.md` with "The commands", no longer finds the tables. The citers of #415 changed in the same change.
- A reader of `AGENTS.md` follows one more link to find the trust files.

## Reconsider when

- The program gets help for one command, so a manual page for each command is generated from the same list.
- The documentation site hosts the plugin reference.
