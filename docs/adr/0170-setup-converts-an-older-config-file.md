# Setup converts an older config file

## Date

2026-11-30

## Related

- [Issue #427](https://github.com/ddinkov10/celetis/issues/427): the spec (the body of the issue, `Spec: 2026-11-30`). In
  this record, "Requirement N" names a numbered item of "Design" of the spec, and "Prior art" and "Approaches" name parts
  of it.
- [ADR-0146](0146-codex-support-stays-as-it-is-until-the-maintainer-resumes-it.md): the entry of Codex and the entry of
  OpenCode (`plugins/celetis/references/procedures/entry.md`) stay as they are. This change adds no Codex work and no
  Codex check.
- [ADR-0031](0031-plugin-development-is-independent-of-adoption.md): each product maintainer owns the adoption of a
  project. This record names no step of a product project, and it adds no step to any.
- [ADR-0147](0147-the-config-file-records-its-schema-number.md): the schema number and its gate. `configSchema` stays 2.
  Its Decision 3 (the act of each reader for a newer file), Decision 4 (the stale-session check for a newer file), the
  rule of Decision 6 that an edit of `engine/lib/config/core.ts` needs a digest, and its "Reconsider when" item "an
  automatic conversion of an older file" stay. This record is the reconsideration of that item.
- [ADR-0070](0070-automatic-runtime-state-migration.md): the conversion of Celetis-owned runtime records at their access
  boundary. Its scope is runtime state, and it stays unchanged. The conversion of this record is a separate act on a file
  that the project owns.
- [ADR-0102](0102-the-one-time-moves-of-the-old-names-go.md): "Old state is not read" and "No new compatibility path" hold
  for the old names of state folders, lock refs, markers, and records. They say nothing of `.celetis.yaml`, and they stay
  unchanged.
- [ADR-0054](0054-product-owned-setup-files.md): its "Inline programs are rejected; there is no compatibility reader,
  conversion, source copy, or loader API" stays true. The conversion converts no inline `worktreeSetup` program: that
  field error is a refusal.
- [ADR-0024](0024-the-config-read-runs-on-bun.md): "`capscore` and `setup` still run the strict read where they use the
  config" stays true, because setup validates the converted text with `validateConfig` and `configErrors`.
- [ADR-0152](0152-the-engine-checks-the-board-requests-the-config-setup-and-the-updater-with-zod-schemas.md): Decisions 3
  and 7 stay. A reader gives the same first-issue line as before; only `configErrors` of setup gives the list.

## Supersedes

Only these clauses change. The accepted records keep their historical text and evidence.

- [ADR-0147](0147-the-config-file-records-its-schema-number.md), in part:
  - In "Decision", item 1: the sentence "There is no default, no conversion of an older file, and no read of a file with
    no `schema`." A reader still has no default and no conversion. Setup reads a file with no `schema` as schema 0 and
    converts it. In the same item, the line `schema: required field; add "schema: M" as a root field` now reads
    `schema: required field; run /celetis:setup to convert the file to schema M`.
  - In "Decision", item 2, the second bullet: the words "names `plugins/celetis/docs/configuration.md`, "Schema
    versions", where the row of N says how to change the file". The line now ends `; run /celetis:setup to convert the
    file`, and the rows of "Schema versions" name what setup converts.
  - In "Decision", item 5: "A file with no `schema` is invalid, and setup reads no invalid file: the act is to add the
    line by hand." Setup converts a file with no `schema` or a number below M, and it refuses only a field error that is
    left after the conversion.
  - In "Decision", item 6, the sentence "When a digest differs, the line says how to decide: when the accepted set changed,
    raise `configSchema`, add its row to "Schema versions", and set `schema` in `.celetis.yaml`": a raise also adds the
    step of its rules to `rules` of `engine/lib/config/convert.ts`. No check enforces that step.
  - In "Consequences", the first sentence of the bullet "Each project must add `schema: 1` by hand to its
    `.celetis.yaml`, because the reader refuses a file with no `schema` before any setup run." The project runs
    `/celetis:setup`, and its maintainer still owns that run, as the record in "Related" on adoption says. The sentence on an engine and a plugin copy that
    are older than ADR-0147 stays.
- [ADR-0127](0127-the-gates-are-keyed-by-lane.md), in part:
  - In "Decision", item 4, the last sentence: "There is no conversion of the old form and no fallback to it." A reader has
    no conversion and no fallback. Setup converts the step form of `gates` in a file with no `schema`.
  - In "Supersedes", the clause "The value `me` is already invalid, and there is no automatic conversion": a reader still
    refuses `me`, and setup converts `me` to `manual` in a file with no `schema`.
  - In "Consequences", the bullet "Each product project with a `gates` field must rewrite it at its own update, because the
    old form is refused, except a file with keys only from `triage`, `bug`, `chore`, and `hotfix`, which stays valid and
    changes meaning for `bug`." Setup rewrites the step form of a file with no `schema`. A file with a `tracker` and no
    `schema` keeps its `gates` when the keys are only `triage`, `bug`, `chore`, and `hotfix`, and the meaning for `bug`
    stays as the bullet says.
- [ADR-0015](0015-one-repository-yaml-config.md), in "Decision", in part:
  - "Add no fallback, automatic migration, settings generator, or dependency installer." Setup converts an older
    `.celetis.yaml`. There is still no fallback, no settings generator beyond [ADR-0017](0017-setup-writes-the-wiring-of-a-product-project.md), no dependency installer, and no
    automatic migration of the setup that came before the YAML file.
  - "an invalid, ambiguous, unreadable, symlink, or denied config stops it" (the native entry): the entry of the skill
    `celetis:setup` does not stop on an older file.
- [ADR-0017](0017-setup-writes-the-wiring-of-a-product-project.md), in "Supersedes" and in "Decision", in part:
  - "It is still no fallback, no automatic migration, and no dependency installer: it reads no file of the old layout,
    and the cutover of ADR-0015 stays manual." The words "no automatic migration" give way to the conversion of an older
    `.celetis.yaml`. The words "it reads no file of the old layout" and "the cutover of ADR-0015 stays manual" stay.
  - "Setup stops before any write in three cases: ... the reader refuses the file (for example, a file with no
    `landing`)...": for an older file, the refusal comes after the conversion, for each field error that is left.
  - "It never rewrites the file with a YAML tool, so the comments, the literal blocks, and the order of the product keep
    their bytes." The conversion edits the text of the file and keeps each unchanged root field byte for byte, but it
    writes a converted `gates` as a new block mapping, so a comment inside the old `gates` can go.
- [ADR-0071](0071-setup-reconciles-recorded-owned-wiring.md), in part:
  - In "Decision": "It asks for missing answers and explicit changes only." After a conversion, the skill also asks the
    tracker question and the hosts question, and proposes the saved answers as the defaults.
  - In "Constraints and evidence": "There is no old-config reader, migration command, ..." The conversion in `check`,
    `try`, and `write` reads an older file. There is still no migration command.
- [Local agent priority and usage recovery](0067-local-agent-priority-and-usage-recovery.md), in part:
  - In "Decision": "Remove YAML `host` and setup `--default`, with no migration or legacy reader." Setup removes the root
    `host` of a file with no `schema` and names its value. No reader reads `host`, and `--default` stays removed.
  - In "Consequences": "Existing YAML `host` is a validation error for its owner to remove in a separate adoption
    operation." A reader still refuses `host`. In a file with no `schema`, setup removes it.
- [ADR-0126](0126-a-local-tracker-in-the-git-bug-format.md), in "Consequences", in part: "A config with no `tracker` is
  refused, `setup write` and `setup try` need `--tracker`...". A reader still refuses it. Setup adds `tracker: github`
  to a file with no `schema` and no `tracker`, and the tracker answer then applies as to a file that has the field.
- [ADR-0047](0047-skills-load-shared-procedures-on-demand.md), in "Entry is a facts block", in part:
  - The hook "parses and validates the text ... and puts a block in place of the line", and "A stop keeps the form ...":
    for the skill `celetis:setup` and an older file, the hook puts the block with no custom text and does not stop.
  - "A skill step that needs a configuration value other than its custom text (`setup`, `guide`) reads it with the reader
    CLI only": the skill `setup` takes the values from `config` of the output of `setup check`. `guide` keeps the reader
    CLI.
- [ADR-0104](0104-a-host-states-what-it-can-run.md), in "Where a refusal sits", in part: "`setup` (after the
  `createOperation` of `main`, also for `setup status`)". `check`, `write`, and `try` create the operation in the mode
  `host`, and `lane` keeps `main` when the main checkout has a config file.
- [ADR-0032](0032-shared-configuration-operation-snapshots.md), in "Decision", in part: "It contains canonical main,
  active, and common Git identities, original selection inputs, the selected host, and the required deeply frozen
  configs." The operation of `setup check`, `write`, and `try` holds no config: they read through `Setup.configOf`.
- [ADR-0096](0096-the-lanes-of-auto-mode-are-tracked-policy.md), in "Decision", item 1, in part: "`checkSchema` ... is the one
  point that validates the field." `configErrors` in `engine/lib/config/core.ts` also validates it, with the same
  `configShape` and `crossFieldError`, to list each field error for setup. The accepted set has one definition.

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
   `configSchema` (now 2). A newer `schema`, invalid YAML, a `schema` that is no valid integer, and a symlink stay a
   refusal with the line of before.
2. **The steps.** `rules` of `engine/lib/config/convert.ts` holds a list of rules for each schema number.
   `convertConfig` applies the rules of each number from the number of the file up to `configSchema` in order, then sets
   `schema`. A rule that finds nothing changes nothing, so a second run on the output changes nothing.
   - Number 0 (a file with no `schema`): remove a root `host`; convert `gates` from the step form to the lane form; add
     `tracker: github` when `tracker` is absent.
   - Number 1: no rule.
   A file with `schema: 1` is not a file with no `schema`, so setup does not apply the rules of number 0 to it: a `host`
   or a step-form `gates` in it is a field error, and setup refuses it.
3. **The gates.** `me` becomes `manual`. The key `triage` gives `gates.triage`. For each lane, its steps after `triage`
   take the value of the same step key. A step key that is absent stays absent, because an absent step gave `manual` before
   and gives `manual` now. A lane whose steps all have one value gets that value as a scalar. A lane with some steps gets a
   mapping of only those steps, and a lane with none gets no key. Each lane and step keeps its effective gate.
4. **The text.** The conversion edits the text: each root field that it does not change keeps its bytes and comments, and
   a converted `gates` is a new block mapping (a flow mapping in a flow root). Each other value reads back equal.
5. **All or nothing.** After the conversion, `configErrors` of `engine/lib/config/core.ts` lists each field error of the
   result, one for each field and one for each unknown key. When one is left, setup prints `setup: .celetis.yaml:
   <field>: <message>` for each, then `setup: .celetis.yaml: edit these fields by hand, then run setup again`, exits 2,
   and writes nothing.
6. **The setup reads.** `Setup.configOf(dir, announce = false)` reads the file through the conversion, then validates the
   result. `setup check`, `setup write`, `setup try`, and the test lane of `try` read through it. `setup lane` reads only
   the config of the main checkout, with the current reader, and no longer validates the file of the lane. `check`,
   `write`, and `try` create their operation in the mode `host`.
   - `check` prints on stderr `setup: .celetis.yaml: schema <N or none>: setup converts the file to schema 2` and one line
     for each change (`removes host: <value>`, `converts gates to the lane form`, `adds tracker: github`, `sets schema: 2`),
     and writes nothing. On stdout it prints `{"answers":{...},"config":...}`, where `config` is the validated config after
     the conversion, or `null` with no file.
   - `write` and `try` convert in the plan of `.celetis.yaml` and apply the owned answers (`schema`, `tracker`, `landing`,
     `suite`) to the converted text. A field that the conversion added counts as absent for the owned-answer rule. The
     conversion goes into the same planned write and the same setup commit, and the rules of the dirty path, the partial
     write, and `push` do not change.
7. **The stop lines of the other readers.** A reader that refuses an older file names setup. A file with no `schema` gives
   `schema: required field; run /celetis:setup to convert the file to schema 2`. A field error in a file with a number below
   M ends with `; the file has schema N, and <reader> reads schema M; run /celetis:setup to convert the file`.
   `setup status` shows an older file as `invalid` with that line and adds no hand repair, as for a newer file.
8. **The entry.** `isOlder` of `engine/lib/config/core.ts` tests the error of an older file. The entry hook of Claude Code
   enters the skill `celetis:setup` on such a file with `- custom: none`, because no value of a file that does not validate
   is trusted. Each other skill stops with the line of item 7. A newer file, invalid YAML, a symlink, and a field error of
   a file of the current schema stop the entry of `celetis:setup` as before.
9. **The skill.** `plugins/celetis/skills/setup/SKILL.md` shows the conversion lines of `check` and stops on its refusal.
   After a conversion, it asks the tracker question and the hosts question, with the saved answers as the defaults, because
   an older project was wired before OpenCode and the local agent order. It takes the values of `.celetis.yaml` from
   `config` of `check`, and it shows the conversion with the diff of the file in its report.
10. **The documents and the gate.** `configSchema` stays 2, because the accepted set does not change. The digest of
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
- Each raise of `configSchema` needs a step in `rules` of `convert.ts`. No check enforces it, so an author who forgets it
  gives older files a refusal with a line that names setup, and setup then converts nothing for that number.

## Reconsider when

- A raise of `configSchema` needs a rule that the text edit cannot express, for example a rule across two files.
- The entry of Codex or the entry of OpenCode runs a reader that setup can pass, so that `/celetis:setup` on those hosts
  also enters on an older file.
- A second reader needs the conversion at read time, for example the daemon, so that each reader would convert in memory.
- The inferred form of `gates` in a file with no `schema` converts a real file to another meaning than the maintainer
  wrote.
