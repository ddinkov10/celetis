# Setup keeps the config schema readable by the plugin of the session

## Date

2026-12-11

## Related

- [Issue #491](https://github.com/ddinkov10/celetis/issues/491): the spec (the `## Root cause` report, 2026-12-11). It records the lockout of the installed plugin after a setup write.
- [ADR-0147](0147-the-config-file-records-its-schema-number.md): `configSchema` and `plugins/celetis/config-schema.json`, the file that states the number of a plugin copy. This record reads the plugin's file at setup.
- [ADR-0170](0170-setup-converts-an-older-config-file.md): the conversion of an older file. This record adds a condition on the write.
- [ADR-0171](0171-a-raise-of-the-config-schema-keeps-the-file-at-the-number-of-the-installed-engine.md): Decision 3 keeps the file at the number of the installed reader, and a later setup raises it. This record enforces that invariant at setup.
- [ADR-0186](0186-the-plugin-cites-the-references-of-impeccable-and-states-only-its-changes.md): the text names a CLI verb and cites its reference. This record names `celetis update`.
- [ADR-0146](0146-codex-support-stays-as-it-is-until-the-maintainer-resumes-it.md): this change adds no Codex work and runs no Codex check.
- [ADR-0029](0029-the-repository-keeps-no-tests.md): this change adds no test.

## Context

On 2026-12-11 a maintainer ran `/celetis:setup` in a Celetis source. The session loaded plugin 2.0.0, whose `config-schema.json` is `{ "schema": 4 }`. Because of the trust mark, the `celetis` command ran the trunk engine, whose `configSchema` is 5. Step 2 printed `setup: .celetis.yaml: schema 4: setup converts the file to schema 5` and continued. Step 9 wrote schema 5, and the owner committed and pushed it (`36118d72`). Each later entry of the installed plugin refused the file with `the plugin copy ... reads schema 4`. Setup gave no warning before the write, and `agents read` also refused the schema-4 file.

## Constraints and evidence

- Step 2 runs `setup check`, whose conversion sets the target to `configSchema` (`engine/lib/setup/command/config.ts`). The line that it prints names the file, the old number, and the target.
- `scripts/build.ts` writes `plugins/celetis/config-schema.json` as `{ "schema": <n> }` (ADR-0147, Decision 1). The file of the plugin copy that serves the session is the reader that each skill entry uses.
- The trust mark runs the engine of the source, while the session reads the installed plugin (`plugins/celetis/docs/install-and-update.md`, "The engine of a Celetis source").
- ADR-0171, Decision 3: a raise leaves `.celetis.yaml` at the number of the installed reader, and the file goes to M at a later setup. This record stops the write that the invariant forbids.
- The engine has no plugin argument, so it cannot read `<plugin>/config-schema.json`. The setup skill is the caller that can.
- The entry hook reads the same file with a plain read at a newer-schema stop (ADR-0147, Decision 4). This record adds no form and no parser.

## Decision

At step 2, setup reads `<plugin>/config-schema.json`. With a conversion line, setup stops before the write with the update act when the target is above its number. It stops also when the file is missing or malformed. The plugin copy is the reader that serves the entry; the engine's number is the target.

Setup prints `setup: .celetis.yaml: this plugin copy reads schema <S>, and setup converts the file to schema <M>; run celetis update, then start a new session and run setup again`, with `<S>` the file's number, or `none`, and `<M>` the target. It runs no tracker question, no hosts question, `try`, or `write`. A plugin copy that reads the target or a newer number changes nothing in this step.

## Constitution

Read `CONSTITUTION.md`, amended 2026-12-02.

- Serves 1, Intent to release: a setup run no longer converts a project to a schema that its own plugin cannot read. The update is the one act that clears the stop.
- Serves 2, Autonomous steps: the stop names the act, and the person runs one update and one new session.
- Serves 4, Product neutrality: the guard reads the plugin's own `config-schema.json`, and it names no part of a product project.
- Hard limits and non-goals: none touched. The stop gives `celetis update` to the person, and setup runs no update.

## Alternatives considered

- **The engine-side check.** Rejected. The engine has no plugin argument, and the plugin copy of the session is not its caller.
- **A warning after the write.** Rejected. The lockout is already there, because each entry of the installed plugin stops.
- **A plugin-version mapping.** Rejected. A version is not a schema; the number in the file is the reader's own statement.

## Consequences

- A setup run on a stale plugin stops before the write. The stop costs one `celetis update` and one new session.
- The file stays at the old number. An installed plugin that reads that number accepts it. An engine reader validates it with its own rules, and a field error names setup as the act (ADR-0170).
- A plugin copy that reads the target or a newer number proceeds as before.
- A product project gets the stop at its next setup with a stale plugin. An up-to-date plugin gives no stop.

## Reconsider when

- The engine gets the plugin root as an argument, so one command compares the reader and the target.
- The plugin and the engine always land together, so the skew cannot occur.
- `config-schema.json` gets another form or a second reader.
