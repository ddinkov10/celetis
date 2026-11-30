# The command manual is a generated file of the plugin docs

## Date

2026-11-30

## Related

- [Issue #415](https://github.com/ddinkov10/celetis/issues/415): the spec, the owner table, and the plan.
- `plugins/celetis/docs/commands.md`, `plugins/celetis/README.md` ("The commands"), `scripts/build.ts`, and `engine/lib/contract/contract.ts`.
- `AGENTS.md`, `engine/README.md`, `engine/board/README.md`, and `plugins/celetis/docs/install-and-update.md`.

## Supersedes

Only these parts change. The accepted records keep their historical text and evidence.

- [ADR-0043](0043-the-help-list-is-the-one-source-of-the-typed-commands.md), Decision, "The build writes the README block and checks each name": the block of `helpText` is between two marker lines of `plugins/celetis/docs/commands.md`, not of `README.md`. The check of the names is unchanged. In Consequences, "The README is partly generated. A hand edit inside the block fails `scripts/build.ts --check`." holds for `commands.md`; `README.md` holds no block. The Consequences bullet "The rest of the commands table of `README.md` stays hand-written" is already replaced by ADR-0079, Supersedes, second item, and the next item moves that replacement to `commands.md`.
- [ADR-0079](0079-one-contract-module-declares-the-commands-and-the-exit-classes.md), Supersedes, second item: `scripts/build.ts` writes the command table and the exit-class table into `plugins/celetis/docs/commands.md`, not into `README.md`. The act table of `docs/issue-tracker.md` is unchanged. The Decision clause "the README tables, and the act table are views of it" and the Consequences clause "the help, the usage lines, the README tables, and the act table cannot differ" hold for the tables of `commands.md`. `scripts/build.ts` writes only the three marked blocks of `commands.md`: the help block, the command table, and the exit-class table. The rest of that file is hand-written, also the table of the other programs, which is the table of the scripts that "Only the table of the scripts stays hand-written" names.
- [ADR-0089](0089-each-component-keeps-its-reference-beside-it.md), Decision 1, the first item: `plugins/celetis/README.md` holds the overview, the requirements, the install, the full loop, the skills, a summary of the commands, and a summary of the update rule. The generated commands are in `plugins/celetis/docs/commands.md`, and the details of the requirements, the engine install, and the update are in `plugins/celetis/docs/install-and-update.md`. The last item, "The command manual stays generated from `engine/lib/contract.ts`", stays true.
- [ADR-0087](0087-the-board-reads-engine-state-through-one-read-model.md), Decision 4: `engine/board/README.md`, "The trust boundary", maps each rule to the files that enforce it. `AGENTS.md` and `PRODUCT.md` no longer list the files: each points to that section.
- [ADR-0138](0138-the-engine-of-a-release-installs-from-npm.md), Decision 8, the last sentence: `engine/board/README.md`, "The trust boundary", names the three trust files. `AGENTS.md` points to that section and names none of them.
- [ADR-0152](0152-the-engine-checks-the-board-requests-the-config-setup-and-the-updater-with-zod-schemas.md), Decision 12, "Both join the trust lists of AGENTS.md ("The board") and of `engine/board/README.md` ("The trust boundary")": both files are in `engine/board/README.md`, "The trust boundary". `AGENTS.md`, "The board", lists no file and points to that section.
- [ADR-0042](0042-one-celetis-program-for-both-hosts.md), Consequences, the first sentence of the bullet "The cutover from the release before #126 follows `README.md`, "Updates"": `plugins/celetis/README.md` holds no such cutover text, because Decision 4 deletes it. The other sentences of the bullet stay as history.
- [ADR-0101](0101-a-run-session-tab-never-takes-the-focus.md), Consequences, "The update", the sentence "The steps of the update are in the note "Contract 5 (#304)" of `plugins/celetis/README.md`, "Updates"": the note is gone, because Decision 4 deletes it. The rest of the bullet stays.
- [ADR-0115](0115-the-engine-pins-its-packages-in-a-lockfile.md), Decision 5, the clause "runs the install command in its current version folder, which the README gives": the README no longer gives that command, because Decision 4 deletes the note of the cutover to the lockfile. The rule of the clause stays: the repair of such a folder is the install command by hand.

## Context

The four files `AGENTS.md`, `engine/README.md`, `engine/board/README.md`, and `plugins/celetis/README.md` held 324, 2,057, 1,981, and 1,185 lines. A session loads `AGENTS.md` at each launch, and the READMEs copied facts that the code, the schemas, and the records own. The generated command blocks sat inside the 1,185 lines of the plugin README, among the hand-written install and update text.

## Constraints and evidence

- The prior art of #415: the reference manual of the GitHub CLI is generated from the command tree into files of its own, and its README links it. The Google documentation guide asks a README to be a short summary of a directory that links the detailed documents, and calls duplication evil.
- `scripts/build.ts --check` compares each generated file byte for byte, and the verify gate runs it.
- The installed plugin holds only `plugins/celetis/`, so the manual and the install page that people read live under `plugins/celetis/docs/` (ADR-0089).
- A file of the plugin cites a file of `engine/` by its absolute GitHub URL (ADR-0089, decision 3).

## Decision

1. **One generated manual.** `scripts/build.ts` writes the help block, the command table, and the exit-class table from `engine/lib/contract/contract.ts` into `plugins/celetis/docs/commands.md`. The build and `--check` guard the file as they guarded the blocks of the README. The help text names this file.
2. **The README keeps a summary.** `plugins/celetis/README.md` keeps the heading "The commands" with a short summary and a link to the manual, and it keeps "Updates" as a summary that links `plugins/celetis/docs/install-and-update.md`.
3. **The owner rule.** A fact that another file owns is dropped from the four files or replaced by a link. The owner of a command form, an exit class, or a line that an agent acts on is `engine/lib/contract/contract.ts` and the manual. The owner of a record format is its type or its schema, of a design reason is its ADR, of a rule that the gate checks is `scripts/verify.ts`, and of a constant is the code. A fact with no other owner stays in shorter words. For `plugins/celetis/README.md`, whose readers install and use the plugin, a long fact moves to a page under `plugins/celetis/docs/` and is not deleted, except the cutover notes of Decision 4.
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
