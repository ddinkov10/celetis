# A raise of the config schema keeps the file at the number of the installed engine

## Date

2026-12-13

## Related

- [Issue #430](https://github.com/ddinkov10/celetis/issues/430): the spec (the body of the issue, `Spec: 2026-12-01`), and the
  [plan comment](https://github.com/ddinkov10/celetis/issues/430#issuecomment-7294168286). In this record, "Design" and
  "Approaches" name parts of the spec, and "Approach B", "Approach C", and "Approach D" name its rejected approaches.
- [Issue #423](https://github.com/ddinkov10/celetis/issues/423): the lane that met the problem. Its `.celetis.yaml` has
  `schema: 3`, and the installed copy reads 2.
- [ADR-0147](0147-the-config-file-records-its-schema-number.md): the schema number, its gate, and the stale-session check.
  The schema line keeps its form (Decision 2), and the rule of Decision 6 that an edit of
  `engine/lib/config/core.ts` needs a digest under the same number stays.
- [ADR-0170](0170-setup-converts-an-older-config-file.md): `convertConfig` and `rules` of `engine/lib/config/convert.ts`.
  The gate of this record runs that conversion.
- [ADR-0156](0156-opencode-binds-each-child-by-a-profile-and-the-nearest-variant.md): its Decision 3 says that the raise
  to schema 2 set `schema: 2` in the `.celetis.yaml` of this repository. That is a fact of that change, and it stays
  true: the file has `schema: 2`. The rule of this record applies to the next raise.
- [ADR-0031](0031-plugin-development-is-independent-of-adoption.md): each product maintainer owns adoption. This record
  adds no step to a product project. A product project gets the act of Decision 4 at its own update.
- [ADR-0146](0146-codex-support-stays-as-it-is-until-the-maintainer-resumes-it.md): this change adds no Codex work and no
  OpenCode work, and no Codex check ran. The entry text of those hosts stays.
- [ADR-0029](0029-the-repository-keeps-no-tests.md): this change adds no test.
- [ADR-0199](0199-a-major-version-from-v4-keeps-what-its-releases-left-working.md): when a raise may rename or remove a
  field.

## Context

The verify gate of this repository made a change that raises `configSchema` also set `schema` in `.celetis.yaml` to the
new number (ADR-0147, Decision 6). The installed plugin and engine read the old number, so they refuse the lane worktree
of that change: the entry hook stops each skill, and `celetis worktree <n>` refuses the lane. The stop line says
`run celetis update, then /reload-plugins`, but the trunk still has the old number until the change lands, so the update
cannot clear the stop. The lane of #423 was in this state. Its lane could not continue with the installed plugin, from
its first session to its landing.

The maintainer chose the model of the Rust bootstrap: the tool that builds a repository is the previous release of that
tool, so the inputs of the repository stay readable by that release. In the session of 2026-12-01 the maintainer said:
"we can reuse the rust way to keep the change small".

## Constraints and evidence

- Prior art, read on 2026-12-01. The compiler of Rust is built by the previous beta, so its source "can't use some features
  until they reach beta" ([bootstrapping](https://rustc-dev-guide.rust-lang.org/building/bootstrapping/what-bootstrapping-does.html)).
  After the new beta ships, one change on the default branch bumps `stage0` and removes the conditionals
  ([release process](https://forge.rust-lang.org/release/process.html)). Git writes the lowest repository format version that
  the content needs, because a higher number "makes the repository incompatible with older implementations of git"
  ([gitrepository-layout](https://git-scm.com/docs/gitrepository-layout)). Go with `GOTOOLCHAIN=auto` runs the newer
  toolchain that a module names ([toolchain](https://go.dev/doc/toolchain)). Approach B rejects that model here.
- The native hook API gives only `plugin.root` and permission-checked reads, and no run of another program (ADR-0147,
  "Constraints and evidence"). The entry hook cannot run the engine of a lane.
- `engine/lib/config/core.ts` has no `node:` import and no `Bun` global, because the hook bundle
  `plugins/celetis/hooks/entry.js` carries it. `scripts/build.ts` writes that bundle.
- The hook already reads the `.git` file of the checkout root as its Git boundary, so the test of a linked worktree adds no
  read at a normal entry. A submodule also has a `.git` file. The repair is conditional, so it is not wrong there.
- The engine readers that print the schema line call `engineReader` of `engine/lib/config/config.ts`. A search of
  `engineReader(` finds ten sites in eight files, and each passes the checkout that it reads. The files are
  `engine/entry.ts`, `engine/config.ts`, `engine/daemon.ts`, `engine/lesson-store.ts`, `engine/lib/agent/order.ts`,
  `engine/lib/command/operation.ts`, `engine/lib/setup/status.ts`, and `engine/lib/setup/command/config.ts` with three sites. The entry hook of `engine/hooks/entry.ts` is the one other site that prints a newer-schema line.
  `createOperation` reads the main checkout for each mode except `host`, and the active checkout in the mode `active`, which
  only `engine/worktree.ts` uses.
- A file that a lane changed keeps the value of the lane at a merge of the trunk. So the lane of #423 keeps `schema: 3`
  after it merges this change.

## Decision

1. **The gate keeps the file readable by the previous engine.** `checkConfigSchema` of `scripts/verify/digests.ts` reads the
   `schema` of the `.celetis.yaml` of this repository with `readSchema`. It no longer requires that the number equals M.
   It refuses the file only in two cases. Each line starts with `verify: config schema: `.
   - The `schema` is above M:
     `.celetis.yaml has schema N, above configSchema M of engine/lib/config/core.ts; set schema to the number that the installed engine reads, at most M`.
   - The file, after `convertConfig` of `engine/lib/config/convert.ts`, has a field error under the rules of M. The gate
     prints `.celetis.yaml: <field>: <message>` for each error, then
     `.celetis.yaml does not validate with schema M after the conversion of setup; add the step of the raise to rules of engine/lib/config/convert.ts, or edit the file by hand`.
   A file with N below M that passes is valid. A file that does not parse as YAML gives the one field line of its error and
   the second line.
2. **The digest line no longer tells the author to raise the file.** When the digest differs, the line says:
   `the validation of .celetis.yaml changed, and schema M records another digest; when the accepted set changed, raise configSchema to M+1, add its row to plugins/celetis/docs/configuration.md, "Schema versions", add its step to rules of engine/lib/config/convert.ts, keep schema of .celetis.yaml as it is, and run the gate again for the digest; else write { "schema": M, "digest": "<hex>" } in engine/lib/config/schema.json`.
   The part after `else` is as before.
3. **The raise of the file is a later act.** A change that raises `configSchema` leaves `schema` of
   `.celetis.yaml` at the number that the installed engine reads. After the landing and `celetis update`, each
   reader accepts that valid older file. The file goes to M at the next `/celetis:setup` of the maintainer, or in a
   later change that uses a new field. An additive raise needs no such step, and no stop requires it. A raise whose
   step in `rules` converts a field of this file (a rename or a removal) leaves the old file invalid under the
   rules of M. After the update, each reader except the entry of `celetis:setup` stops with `...; run
   /celetis:setup to convert the file` (ADR-0170, Decision 7), and that act clears the stop. The gate passes such a
   raise, because the stop names an act that clears it. But the stop breaks a covered part, so such a raise needs a
   major that is not covered (ADR-0199). From the raise of `declaredMajor` to 4 on, the gate refuses such a step. A
   change passes with an exception entry or a raise of the major
   ([ADR-0201](0201-the-verify-gate-refuses-a-break-of-the-declared-major.md)). A raise of the major removes a field only
   when an earlier release marked it deprecated, or with a new exception entry
   ([ADR-0202](0202-a-part-is-deprecated-in-a-release-before-a-later-major-removes-it.md)).
4. **A newer file in a linked worktree gets an act that clears it.** A lane file can be ahead of the installed reader by a
   hand edit, or on a branch from before this change. A linked worktree is a checkout whose root has a `.git` regular
   file, not a folder. In it, the act of the newer-schema line ends with the repair:
   `<act>; when this branch raised the schema, set schema: M in .celetis.yaml of this checkout`,
   with M the `configSchema` of the reader (now 3; ADR-0173). `laneAct` of `engine/lib/config/core.ts` builds the text. The schema
   line keeps its form (ADR-0147, Decision 2); only the act grows.
   - The entry hook: `checkout` of `engine/hooks/entry.ts` returns `{ root, linked }`, and `load` writes
     `linked && skew !== reloadAct ? laneAct(skew) : skew`. The repair goes after each update act of `skewAct`, also the
     act with "the installed copy could not be checked", and not after `run /reload-plugins, or start a new session`,
     because there an installed copy already reads the number of the file, and a reload clears the stop.
   - Each engine reader: `engineReader(checkout, host)` tests `lstat` of `<checkout>/.git` with `isFile()`, and returns
     `laneAct(act)` for a linked worktree. Each act of an engine reader is an update act, so the repair follows each one,
     also the daemon form and the Codex form.
   The main checkout, and a checkout that is no linked worktree, keep the act of before.
5. **This change keeps `configSchema` at 2.** The accepted set of `.celetis.yaml` does not change. It is now 3
   (ADR-0173). The edit of
   `engine/lib/config/core.ts` writes a new digest in `engine/lib/config/schema.json` under the same number (ADR-0147,
   Decision 6), and `scripts/build.ts` writes `plugins/celetis/hooks/entry.js` again.
6. **The documents.** `scripts/README.md`, "The contract version and the config schema", states the rule of Decision 2 and
   Decision 3. `plugins/celetis/docs/configuration.md` gives the act of a newer file in a linked worktree.

## Constitution

Read: `CONSTITUTION.md`, amended 2026-11-12.

- Serves: 1 Intent to release: a change that raises the schema reaches the trunk through its own lane.
- Serves: 2 Autonomous steps: the lane needs no hand repair and no assist session after the raise, and a stale lane gets
  one act that clears it.
- Serves: 3 Verified landing: the gate still runs on the tip that lands, and it now also checks that setup can bring the
  file to M.
- Hard limits and non-goals: none touched. The update stays an act of the maintainer, and no agent runs it.

## Alternatives considered

- **Approach B, the installed reader switches to the version that the file needs (Go `GOTOOLCHAIN=auto`).** Rejected: the
  hook has only file reads and no run of another program, so the entry hook cannot run the engine of the lane. An engine
  part alone leaves the entry stopped.
- **Approach C, a reader falls back to the file of the main checkout when the lane file is newer.** Rejected: it is a
  fallback, which the maintainer rules forbid, and an old reader would ignore the new fields of the lane.
- **Approach D, use the new field in the same change, with a guard.** Rejected: `.celetis.yaml` has no guard form like
  `cfg(bootstrap)`, so this needs a much larger design. The maintainer chose to use the new field in a later change.

## Consequences

- A change that raises the schema of `.celetis.yaml` in this repository runs specify, plan, implement, and `land` with the
  installed plugin and engine.
- A change cannot use a new field in the same change that adds it. The use waits for the landing and `celetis update`.
- The gate guarantee changes from "the file has schema M" to "the file has a schema not above M, and setup can convert it
  to a valid file of M". The conversion check covers only the fields that the `.celetis.yaml` of this repository uses.
- The gate cannot see the trunk number, so it does not refuse a hand raise of the lane file to M. Decision 4 gives that
  lane its act. When such a lane lands, the trunk has the file of M and the engine of M, so `celetis update` clears the
  stop on each machine, and the act of before is correct there.
- The lane of #423 keeps `schema: 3`, and the new gate accepts it, because 3 is not above its M of 3. After the landing of
  this change and the update, its stop line names `set schema: 2`.
- A raise whose step converts a field of this repository's file costs one `/celetis:setup` after the update (Decision 3).
- Each product project gets the repair text at its own update (ADR-0031). The Codex form of the engine act also carries it.
  The entry text of Codex and of OpenCode stays, and no Codex check ran (ADR-0146).

## Reconsider when

- The native hook API gives a run of another program, so that the entry hook can use the engine that the lane needs
  (Approach B).
- A raise needs a new field in the change that adds it, so that a guard form of `.celetis.yaml` is worth its cost (Approach D).
- The gate can read the trunk number, so that it can refuse a hand raise of the lane file to M.
- A linked worktree test by the `.git` file gives a wrong act in a real case, for example a submodule.
