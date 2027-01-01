# Setup converts an older config file

## Date

2026-12-27

## Related

- [Issue #427](https://github.com/ddinkov10/celetis/issues/427): the spec (the body of the issue, `Spec: 2026-11-30`). In
  this record, "Requirement N" names a numbered item of "Design" of the spec, and "Prior art" and "Approaches" name parts
  of it.
- [ADR-0146](0146-codex-support-stays-as-it-is-until-the-maintainer-resumes-it.md): the entry of Codex and the entry of
  OpenCode (`plugins/celetis/references/procedures/entry.md`) stay as they are. This change adds no Codex work and no
  Codex check.
- [ADR-0031](0031-plugin-development-is-independent-of-adoption.md): each product maintainer owns the adoption of a
  project. This record names no step of a product project, and it adds no step to any.
- [ADR-0147](0147-the-config-file-records-its-schema-number.md): the schema number and its gate. Its Decision 3 (the act of
  each reader for a newer file), Decision 4 (the stale-session check for a newer file), and the rule of Decision 6 that an
  edit of `engine/lib/config/core.ts` needs a digest stay.
- [ADR-0195](0195-the-agent-order-and-every-celetis-choice-live-in-celetis-yaml.md): the rules of schema 4 add one step,
  `check` prints no `answers`, and the defaults come from `config`.
- [ADR-0070](0070-automatic-runtime-state-migration.md): the conversion of Celetis-owned runtime records at their access
  boundary. Its scope is runtime state, and it stays unchanged. The conversion of this record is a separate act on a file
  that the project owns.
- [ADR-0102](0102-the-one-time-moves-of-the-old-names-go.md): "Old state is not read" and "No new compatibility path" hold
  for the old names of state folders, lock refs, markers, and records. They say nothing of `.celetis.yaml`, and they stay
  unchanged.
- [ADR-0054](0054-product-owned-setup-files.md): its "Inline programs are rejected; there is no compatibility reader,
  conversion, source copy, or loader API" stays true. The conversion converts no inline `worktreeSetup` program: that
  field error is a refusal.
- [ADR-0032](0032-shared-configuration-operation-snapshots.md): the strict reader stays, because setup validates the
  converted text with `validateConfig` and `configErrors`.
- [ADR-0152](0152-the-engine-checks-the-board-requests-the-config-setup-and-the-updater-with-zod-schemas.md): Decisions 3
  and 7 stay. A reader gives the same first-issue line as before; only `configErrors` of setup gives the list.
- [ADR-0221](0221-a-person-starts-the-lane-quick.md): the lane `quick`, which only a person starts.

## Context

On 2026-11-30 the maintainer said of an older `.celetis.yaml`: "that was supposed to be done by the setup", and "it should
be backwards compatible". `/celetis:setup` is the command that wires and updates a project, but on an older file it did
not start. The entry hook validated the file for each skill, and stopped on the first field error. The operation start of
`setup check`, `write`, and `try`, the plan of the config, and the config read of the test lane refused the file too.
A person had to edit each field by hand, and each run showed the next error. The line for a file with no `schema` told the
person to add the current number, which marked an old file as current and gave field errors with no reference to the
older version.

## Constraints and evidence

- The conversion is of the text of the file, with the CST API of `yaml` 2.9.1 that `editConfig` already used. `editConfig`
  moved from `engine/setup.ts` to `engine/lib/config/edit.ts` and now sets a mapping value too.
- `engine/lib/config/core.ts` has no `node:` import and no `Bun` global, because the hook bundle
  `plugins/celetis/hooks/entry.js` carries it. `convert.ts` and `edit.ts` stay out of the bundle, and the hook needs only
  `isOlder`. The edit of `core.ts` needs a new digest under the same number in `engine/lib/config/schema.json` (ADR-0147,
  Decision 6), and the bundle is generated again.
- The step form of `gates` and the lane form share keys. `bug`, `chore`, and `hotfix` name a step in the old form and a
  lane in the new form (ADR-0127). A file between the commits of #335 and #363 has a `tracker`, no `schema`, and the old
  keys, so the form of such a file is inferred (the spec, "Risks"): the conversion reads `gates` as the step form only
  when a key is `specify`, `plan`, or `implement`, or the file has no `tracker`.
- Prior art (the spec, "Prior art"): `biome migrate` previews a migration and `biome migrate --write` applies it as an edit
  of a lossless tree, and `renovate-config-validator --migrate` writes the migration back. Renovate `migrateConfig` and
  Docker Compose convert in memory at each read. ESLint `migrate-config` converts data only and gives "a starting point".
- The sites that read `.celetis.yaml` in `engine/`, found with `rg` for `readConfig(`, `readConfigSource(`, and
  `validateConfig(`: `engine/config.ts` (the reader CLI), `engine/launcher.ts` (`projectTracker`),
  `engine/lesson-store.ts`, `engine/lib/services/services.ts`, `engine/lib/command/operation.ts`
  (`createOperation`), `engine/lib/setup/status.ts`, `engine/hooks/entry.ts`, and `engine/setup.ts`.

## Decision

1. **The input.** A file is older when it has no `schema` (schema 0), or a `schema` that is a valid integer below
   `configSchema` (M, now 3; ADR-0173). A newer `schema`, invalid YAML, a `schema` that is no valid integer, and a symlink stay a
   refusal with the line of before.
2. **The steps.** `rules` of `engine/lib/config/convert.ts` holds a list of rules for each schema number.
   `convertConfig` applies the rules of each number from the number of the file up to `configSchema` in order, then sets
   `schema`. A rule that finds nothing changes nothing, so a second run on the output changes nothing.
   - Number 0 (a file with no `schema`): remove a root `host`; convert `gates` from the step form to the lane form; add
     `tracker: github` when `tracker` is absent.
   - Number 1: no rule.
   A file with `schema: 1` is not a file with no `schema`, so setup does not apply the rules of number 0 to it: a `host`
   or a step-form `gates` in it is a field error, and setup refuses it.
3. **The gates.** `me` becomes `manual`. The key `triage` gives `gates.triage`. For each lane with a key under `gates`, its steps after `triage`
   take the value of the same step key. A step key that is absent stays absent, because an absent step gave `manual` before
   and gives `manual` now. A lane whose steps all have one value gets that value as a scalar. A lane with some steps gets a
   mapping of only those steps, and a lane with none gets no key. Each lane and step keeps its effective gate.
4. **The text.** The conversion edits the text: each root field that it does not change keeps its bytes and comments, and
   a converted `gates` is a new block mapping (a flow mapping in a flow root). Each other value reads back equal.
5. **All or nothing.** After the conversion, `configErrors` of `engine/lib/config/core.ts` lists each field error of the
   result, one for each field and one for each unknown key. It uses the same `configShape` and `crossFieldError` as
   the reader, so the accepted set has one definition. When one is left, setup prints `setup: .celetis.yaml:
   <field>: <message>` for each, then `setup: .celetis.yaml: edit these fields by hand, then run setup again`, exits 2,
   and writes nothing.
6. **The setup reads.** The method `ProjectConfig.configOf` in `engine/lib/setup/command/config.ts` reads the file
   through the conversion, then validates the result. The forms `setup check`, `setup write`, `setup try`, and the test
   lane of `try` read through it. The form `setup lane` reads only the config of the main checkout, with the current
   reader, and no longer validates the file of the lane. The forms `check`, `write`, and `try` create their operation in
   the mode `host`, and the operation holds no config. The form `setup lane` keeps
   the mode `main` when the main checkout has a config file.
   - `check` prints on stderr `setup: .celetis.yaml: schema <N or none>: setup converts the file to schema M` and one line
     for each change (`removes host: <value>`, `converts gates to the lane form`, `adds tracker: github`, `sets schema: M`),
     and writes nothing. On stdout it prints `{"config":...}`, where `config` is the validated config after
     the conversion. It is `null` with no file, or with no host list for a file that setup converts (ADR-0195).
   - `write` and `try` convert in the plan of `.celetis.yaml` and apply the owned answers (`schema`, `tracker`, `landing`,
     `suite`, and `agents.order`) to the converted text. A field that the conversion added counts as absent for the owned-answer rule. The
     conversion goes into the same planned write and the same setup commit, and the rules of the dirty path, the partial
     write, and `push` do not change.
7. **The stop lines of the other readers.** A reader that refuses an older file names setup. A file with no `schema` gives
   `schema: required field; run /celetis:setup to convert the file to schema M`. A field error in a file with a number below
   M ends with `; the file has schema N, and <reader> reads schema M; run /celetis:setup to convert the file`.
   `setup status` shows an older file as `invalid` with that line and adds no hand repair. In a linked worktree, the line of a newer file carries a repair
   (ADR-0171).
8. **The entry.** `isOlder` of `engine/lib/config/core.ts` tests the error of an older file. The entry hook of Claude Code
   enters the skill `celetis:setup` on such a file with `- custom: none`, because no value of a file that does not validate
   is trusted. Each other skill stops with the line of item 7. A newer file, invalid YAML, a symlink, and a field error of
   a file of the current schema stop the entry of `celetis:setup` as before.
9. **The skill.** `plugins/celetis/skills/setup/SKILL.md` shows the conversion lines of `check` and stops on its refusal.
   After a conversion, it asks the tracker question and the hosts question, with `tracker` of `config` as the default of the tracker question.
   The hosts question marks the agents of `agents.order` of `config` and has no default (ADR-0160, decision 11). With a null
   `config`, it gives no default and no mark. An older project was wired before OpenCode and the agent order (ADR-0195). It takes the values of `.celetis.yaml` from
   `config` of `check`, and it shows the conversion with the diff of the file in its report.
10. **The documents and the gate.** This change keeps `configSchema` at 2, because the accepted set does not change. It
    is now 3 (ADR-0173). The digest of
    `engine/lib/config/schema.json` is written again under the same number, and the hook bundle is generated again.
    `plugins/celetis/docs/configuration.md`, "Schema versions", names in its third column what setup converts for each
    number, and `plugins/celetis/docs/setup.md` states the conversion.

## Constitution

Read: `CONSTITUTION.md`, amended 2026-11-12.

- Serves: 1 Intent to release: an update of the plugin no longer stops each lane of a product project until the maintainer
  finds and edits each changed field by hand.
- Serves: 2 Autonomous steps: an older file costs one setup run, not one assist round for each field error.
- Serves: 4 Product neutrality: the conversion and its lines name no product part.
- Hard limits and non-goals: none touched. The conversion goes through the commit-and-push question of setup, so no landing
  path changes, and setup approves no update.

## Alternatives considered

- **Each reader converts in memory at each read** (Renovate `migrateConfig`, Docker Compose). Rejected: the issue limits
  the compatibility to setup, and a read-time conversion is a fallback that stays in each reader.
- **A separate sub-command that converts first.** Rejected: a converted file that is not committed makes the dirty-path
  guard of `check` and `write` refuse, and the test lane of `try` would start from the old committed file.
- **Keep the refusal and give a better line.** Rejected: the maintainer asked that setup bring the file to the current
  schema with no hand edit.
- **A partial conversion that leaves the fields that it cannot convert.** Rejected: the result would be an invalid file
  in the commit of setup. A refusal that lists each field error needs one edit and one run.
- **Convert in the entry hook for each skill.** Rejected: the hook would write a file at entry, and the entry of Codex and
  OpenCode is one text that this change does not touch.

## Consequences

- An older file costs one run of `/celetis:setup`, and its diff is part of the one setup commit that the maintainer sees
  before the push question.
- Only the Claude Code entry of `celetis:setup` enters on an older file. The entry of Codex and the entry of OpenCode
  (`plugins/celetis/references/procedures/entry.md`) are unchanged and unchecked by this change: their step 2 runs the reader
  CLI, which refuses an older file, so `/celetis:setup` on those hosts still stops at its entry (ADR-0146).
- The conversion applies only to a file with no `schema` and, by its row, to a file of a lower number. A file with
  `schema: 1` that holds a `host` or a step-form `gates` is refused by hand.
- A comment inside an old `gates` value can go, and the diff of the setup report shows it.
- The form of `gates` in a file with no `schema` is inferred. A file with a `tracker`, no `schema`, and `gates.bug` as the
  only key stays in the lane form, and the setup diff shows the result.
- The sites that read `.celetis.yaml` in `engine/` and that this record does not list as setup reads keep the current
  reader and refuse an older file (Decision 6 lists the setup reads). `projectTracker` of `engine/launcher.ts` is one of
  them: on an older file it returns `github`, as for any invalid file, and no setup path needs its value.
- `setup lane` no longer validates the file of the target lane. A lane that branched before the conversion holds the old
  file, and the lane gets the converted file when a merge of the trunk brings it.
- Each raise of `configSchema` needs a step in `rules` of `convert.ts`. The gate checks the step for the fields that the
  `.celetis.yaml` of this repository uses (ADR-0171). For each other field, no check enforces it, so an author who forgets it
  gives older files a refusal with a line that names setup, and setup then converts nothing for that number.

## Reconsider when

- A raise of `configSchema` needs a rule that the text edit cannot express, for example a rule across two files.
- The entry of Codex or the entry of OpenCode runs a reader that setup can pass, so that `/celetis:setup` on those hosts
  also enters on an older file.
- A second reader needs the conversion at read time, for example the daemon, so that each reader would convert in memory.
- The inferred form of `gates` in a file with no `schema` converts a real file to another meaning than the maintainer
  wrote.
