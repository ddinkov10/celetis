# The agent order and every Celetis choice live in `.celetis.yaml`

## Date

2026-12-26

## Related

- [Issue #482](https://github.com/ddinkov10/celetis/issues/482): the spec (the body of the issue, `Spec: 2026-12-10`) and
  the plan comment. In this record, "approach A" to "approach C" name approaches of that spec.
- [Issue #610](https://github.com/ddinkov10/celetis/issues/610): a raise of the schema that keeps the team order keeps
  the local order.
- [ADR-0210](0210-a-product-project-is-the-folder-of-its-celetis-yaml.md): the files of this record sit at the project root of the checkout.
- [ADR-0067](0067-local-agent-priority-and-usage-recovery.md): this record replaces the store of the order, the file
  `celetis/agents.json` of the Git common directory. It also replaces the initial order `claude`, `codex`, the
  initialization from `--hosts`, and the private-file validation of the store. The ordered unique list, the version
  digest, the stale-edit conflict, the write lock, the separate usage locks, and the usage recovery stay.
- [ADR-0069](0069-step-agent-preference-is-tracked-policy.md): this record replaces the shape of the field. It was an
  optional top-level `agents` mapping from step to host. It is now `agents.steps` inside a required `agents` mapping.
  The "local order" that the selection reads is now the effective order. The tracked preference, its fallback, and the rule that a local
  exclusion wins stay.
- [ADR-0175](0175-a-session-starts-only-on-a-host-that-the-project-is-wired-for.md): this record replaces the source of
  the record predicate (`answers.hosts` of `.claude/celetis/wiring.json`) and the sentences that depend on it. The start
  check, the sites, the refusal, and the selection rule stay.
- [ADR-0071](0071-setup-reconciles-recorded-owned-wiring.md): this record replaces the saved answers of `check`, the
  record path, and the initialization of a local preference. The reconcile of owned scopes stays.
- [ADR-0098](0098-setup-edits-json-in-place-in-the-common-layout.md): this record replaces three parts. The first is
  the fallback of `jsonStyle` to the indent of the other JSON file of setup (Decision 1). The second is the rule of the
  setup record in the common layout (Decision 2). The third is the two Consequences about that record. The common layout
  of the other files stays.
- [ADR-0162](0162-opencode-runs-each-step-of-a-run-and-lands-its-change.md): this record replaces the two sentences of
  Decision 2 about a machine with no record of the local order and about `answers.hosts`. The capability rule stays.
- [ADR-0015](0015-one-repository-yaml-config.md): this record replaces the place of the local agent order in the
  precedence of the default host. `--agent` above `CELETIS_AGENT` stays.
- [ADR-0126](0126-a-local-tracker-in-the-git-bug-format.md): this record replaces `answers.tracker` of the wiring record
  and the findings that depend on it. `--tracker` and the `tracker` field stay.
- [ADR-0170](0170-setup-converts-an-older-config-file.md): this record replaces the `answers` object that `setup check`
  prints and the saved answers as defaults. The conversion rule and the stop lines stay, and the rules of schema 4 add
  one step.
- [ADR-0118](0118-versioned-releases-and-a-pin-for-each-machine.md): this record replaces the path of the record that
  holds `release`. The field stays.
- [ADR-0094](0094-the-lesson-store-lives-in-celetis-lessons.md): this record replaces the path of the setup record. The
  rule that the config and the setup record keep their paths as single files stays.
- [ADR-0075](0075-the-names-of-the-workflow-the-daemon-and-a-run.md): this record replaces the name of the setup record
  in its name map. Each other name stays.
- [ADR-0061](0061-setup-owns-a-marked-instruction-block.md): the marker pair is recorded in the lock file. The block
  rules stay.
- [ADR-0017](0017-setup-writes-the-wiring-of-a-product-project.md): this record replaces the path of the record and its
  `answers`, and adds the second owned line of `.gitattributes`.
- [ADR-0160](0160-setup-wires-opencode-through-owned-items-of-opencode-json.md): this record replaces the remark in its
  Related list that the selected order initializes an absent local preference. Its decisions stay.
- [ADR-0102](0102-the-one-time-moves-of-the-old-names-go.md): this record makes one exception to Decision 4, "No new
  compatibility path": the move of the setup record. Decisions 1 to 3 stay.
- [ADR-0182](0182-a-maximum-of-agents-admits-the-starts-of-the-daemon-by-one-line.md): its rejected approach B names the
  store of the order, which no longer exists.
- [ADR-0171](0171-a-raise-of-the-config-schema-keeps-the-file-at-the-number-of-the-installed-engine.md): Decision 3 stays
  and holds for this raise. Decision 1 stays: the gate runs the conversion with a fixed host list.
- Records that stay as they are, with their reason:
  - ADR-0104, ADR-0096, and ADR-0127 write `agents.<step>` or "`agents` keyed by step". The preference is the same, and
    its key is now `agents.steps.<step>`.
  - ADR-0018 and ADR-0052 name `.claude/celetis-flow/wiring.json`. ADR-0102 and ADR-0075 call such a name a name of
    its time. The setup record is now `.celetis-lock.yaml`.
  - ADR-0102 keeps its evidence about the setup record of this repository as it was on 2026-11-07.
  - ADR-0150 names `engine/lib/setup/record.ts` and `engine/lib/agent/order.ts` as parsers. Both files still hold one.
  - ADR-0087, ADR-0106, ADR-0133, and ADR-0136 describe the board surfaces of the order. The board calls `agents replace`
    as before.
- [ADR-0146](0146-codex-support-stays-as-it-is-until-the-maintainer-resumes-it.md): this record adds no Codex work and no
  Codex check.
- [ADR-0029](0029-the-repository-keeps-no-tests.md): this change adds no test.

## Context

The list of agents had three homes. The file `<Git common directory>/celetis/agents.json` held the local order
(ADR-0067). The field `answers.hosts` of `.claude/celetis/wiring.json` held the hosts that setup wired. The wiring rule
of ADR-0175 read it. The file `.celetis.yaml` held the preference of each step (ADR-0069). The command `setup write`
wrote `agents.json` only when it was absent. So a maintainer who chose `claude, opencode` in `/celetis:setup` kept the
old order `["claude"]`. That maintainer did not know that the file existed. The issue body quotes the maintainer.

> "i don't need local git places for agent order. it should be in the factory config file which is celetis.yaml"

## Constraints and evidence

- The maintainer answered in the specify session of 2026-12-10. The spec of #482, "Decisions of the maintainer", quotes
  each answer:
  - Scope: "all the things that are celetis specific should be in the config celetis yaml".
  - The board reorder stays: "the user can override the selection from the baord and reorder". Of the options A, B, and C,
    the maintainer answered "B".
  - The list is also the list of wired hosts: "yes it should contain all local config that is needed and shouldn't be
    commited".
  - Setup resets the local order: "Reset it (b)".
  - The record of setup gets a clear name. To the proposal of a lock file in YAML, the maintainer answered
    "celetis-lock.yaml ?", and to the question of the leading dot, "yes with dot".
  - Setup migrates the old record: "we will add migration".
- Prior art, as the spec lists it. Claude Code (`settings.local.json`, 2026-12-10), Docker Compose
  (`compose.override.yaml`, 2026-06-22), and Vite (`.env.local`, 2026-12-10) each keep a tracked base file and a local
  file. The local key wins. pnpm 12.x keeps a machine-written, committed `pnpm-lock.yaml` beside the config.
  The spec found no other pattern.
- The board drag is a write by a click. A write to a tracked file would leave a dirty main checkout, and the daemon
  refuses to land from a dirty main checkout. So the board may write only an ignored file.
- The trust mark `celetis.source` stays in the global Git config. A file in a project cannot mark its own clone as
  trusted (ADR-0177).
- Runtime state is not a choice, and a commit cannot follow it. The queue, the sessions, the attempts, the recovery and
  step-end records, the locks, and the usage records stay where they are.
- The `yaml` package gives the strict reader (`parseConfigText`) and the CST editor (`editConfig`) of `.celetis.yaml`.
  The local file and the lock file reuse the strict reader. The local file is read through `readSnapshot` and written
  from a fixed text. The lock file is written with a `yaml` Document. Only `.celetis.yaml` uses the CST editor.

## Decision

The maintainer picked approach B on 2026-12-10 ("B", above). Each choice of Celetis has one home: the tracked
`.celetis.yaml` for the project, and the ignored `.celetis.local.yaml` for the machine.

1. **The fields.** `agents.order` of `.celetis.yaml` is required, so `configSchema` is 5. It is a nonempty list of
   distinct hosts, in the team order. It is also the list of hosts that the project is wired for. The field
   `agents.steps` is the preference of each step of ADR-0069, which was `agents.<step>`. The local file sits in the project root of the main
   checkout and accepts `schema` and `agents.order`. The reader refuses each other key as `<field>: unknown field`.
2. **The effective order** is `agents.order` of the local file when that file has it, else `agents.order` of
   `.celetis.yaml`. Both files are read from the project root of the main checkout. The selection, the usage recovery, the quota wait, the
   interactive host, the control commands, the board read, and the update worker read it. The preference of a step works
   on it as ADR-0069 states. A host that `.celetis.yaml` lists and the local order leaves out is excluded on this machine.
3. **The wired hosts** are `agents.order` of `.celetis.yaml` of the project root of the main checkout. This is the record predicate of
   ADR-0175. A host of the local order that `.celetis.yaml` lacks is not wired, and the refusal of ADR-0175 applies to it.
   The start check of ADR-0175 stays.
4. **The writers.** `setup write --hosts` writes `agents.order` of `.celetis.yaml` on each run, also over an existing
   value. Setup owns that nested key, and it never writes `agents.steps`, except the move of the conversion.
   - When `setup write` changes the team order, the first write of the conversion of decision 5 included, it removes `agents.order` of
     the local file. It deletes the file when no other key is left, and it prints one line. A run that leaves the team
     order unchanged leaves the local file unchanged. An invalid local file stops `setup write` with its path and field,
     and setup deletes nothing. Setup holds the write lock from the reset through the write of the tracked files. A
     replace in that time gets a conflict or the new order, or it stops when the lock stays busy for 10 seconds. The
     reset answers "Reset it (b)". A later raise of the schema that keeps the team order leaves the local file
     unchanged.
   - The command `celetis agents read` prints the effective order with its version. The command
     `celetis agents replace` writes only `agents.order` of the local file. It keeps the stale-edit check, the lock, and
     the atomic write of ADR-0067. The JSON contract `{schema: 1, order, version}` stays, so the board and the update
     worker do not change. The write lock stays at `<Git common directory>/celetis/agents-write.lock`. It holds no list
     and no choice, and it serializes the writers of one machine. The spec says in its Removals that the lock stops, and
     in its Assumptions that it stays. This record follows the Assumptions. The local file is a project file, so the
     private-mode rule (0600) of `agents.json` does not apply.
   - Setup adds `.celetis.local.yaml` and `..celetis.local.yaml.*` to its owned ignore lines. The atomic write of the
     order makes the temporary file `..celetis.local.yaml.<uuid>`, and an interrupted write can leave it. The second
     line ignores that file. Setup deletes a left-over `<Git common directory>/celetis/agents.json` and prints one line. That deletion is
     a call of the spec, not an answer of the maintainer.
5. **The conversion from schema 4.** Setup moves `agents.<step>` to `agents.steps.<step>` and writes `agents.order` from
   `--hosts`. With no host list, `setup check` cannot convert a file of any older schema. It exits 0, prints
   `setup: .celetis.yaml: agents.order: setup writes it from --hosts` and `{"config":null}`, and the session asks the
   questions with no default.
6. **The default host of an operation.** The spec says that no built-in default order exists for a project with a
   schema-5 `.celetis.yaml`. The function `createOperation` applies this to each operation with no explicit choice. Its
   host is the first host of the effective order. If the main checkout has no `.celetis.yaml` in a folder that Git lists, the host is Claude,
   as it is outside a Git checkout. A present but invalid file refuses. This is a ruling of the build of #482, not a
   decision of the maintainer. The words "in a folder that Git lists" are a call of the session of #533 (ADR-0210),
   not a decision of the maintainer.
7. **The setup lock file `.celetis-lock.yaml`** replaces `.claude/celetis/wiring.json`. It sits in the root of the
   project, setup alone writes it, and the push commits it. Its first line is
   `# Written by /celetis:setup. Do not edit by hand.` It holds `schema: 2`, the optional `release`, and the files that
   setup owns whole. It also holds the owned parts of each shared file, grouped by that file (`keys`, `items`, `lines`,
   `block`). A key is a list of path parts, so a `.` or an `@` in a part survives. The destination `:/.gitignore` names the `.gitignore` at the Git top level of a subfolder project (ADR-0210). It holds no `answers` and no choice,
   and it does not list itself. The strict reader of `.celetis.yaml` reads it. It refuses an unknown field, an alias, a
   duplicate key, an unsupported tag, and a part outside the finite scope. Setup compares its value, not its bytes, and
   writes it whole.
   The command `setup status` reports a missing or invalid lock file. Setup adds `.celetis-lock.yaml text eol=lf` to
   its owned attribute lines. The function `jsonStyle` takes the indent only from the file that it edits, else two
   spaces. So a new `.claude/settings.json` or `opencode.json` has two spaces.
8. **The migration of the old record** is a one-time move.
   - With no lock file and a schema-1 `.claude/celetis/wiring.json`, `setup write` and `setup try` keep its `files` and
     `entries`. These become owned parts of the lock file. They take `answers.hosts` as the hosts of the last run, so the same run
     retires the files of a host that it drops. They delete the old file, and its folder when it is empty, and print one
     line. An invalid old record stops `setup write` with its path and cause, and setup deletes nothing.
   - With a lock file, setup reads no old record and deletes a left-over one, also an invalid one. Setup keeps each part
     that the lock does not claim as product content. This was a call of the implementer in the build of #482, not a
     decision of the maintainer.
   - Only `ownership.ts` and `commit.ts` of `engine/lib/setup/command/` call `parseOldRecord` of `engine/lib/setup/record.ts`, and no other code reads the old
     record. The maintainer chose the move: "we will add migration". It is a compatibility path, against Decision 4 of ADR-0102 and the engineering rule of the maintainer. A later record removes it, as
     ADR-0102 removed the earlier moves. In a covered major the move stays (ADR-0199).

## Constitution

Read: `CONSTITUTION.md`, amended 2026-12-02.

- Serves: 2 Autonomous steps: the daemon starts each step on the hosts that the maintainer chose in `/celetis:setup`.
  No step starts on a host from a hidden list.
- Hard limits and non-goals: none touched. The change approves no update, and the trust mark stays in the global Git
  config.

## Alternatives considered

- **A. The board writes `.celetis.yaml`.** Not picked: each drag leaves an uncommitted change on the trunk. So the
  board must commit on a click, or the landing refuses. A personal reorder also becomes a change for everyone.
- **C. The daemon memory only.** Not picked: each restart of the daemon loses the reorder, and a command with no daemon
  cannot see it.
- **Every conversion counts as a change of the team order.** Not kept (#610): a conversion from schema 5 or later
  writes no new team order, and the reset deleted an order that the maintainer saved.
- **The earlier homes.** ADR-0067 kept the order in the Git common directory, and `answers.hosts` kept the hosts. Not
  kept: they diverged, and the maintainer wants no local Git place for the order (the quote of the Context).

## Consequences

- Each product project runs `/celetis:setup` once after the update. Each reader refuses a schema-4 file with
  `run /celetis:setup to convert the file` (ADR-0170, Decision 7). That run converts the file, moves the old record, and
  resets the local order, because the team order changes at the first write.
- A local order masks a later change of the team order on that machine, until the person removes the local key. The reset
  of setup runs only when the team order changes. After a reset, a local exclusion of the machine is set again on the
  board.
- The migration of Decision 8 stays in the engine until a later record removes it, in a major that is not covered
  ([ADR-0199](0199-a-major-version-from-v4-keeps-what-its-releases-left-working.md)).
- This repository keeps `schema: 4` and `.claude/celetis/wiring.json` (ADR-0171, Decision 3). The maintainer answered in
  the plan session of 2026-12-10, in the plan comment of #482: "Follow ADR-0171 (Recommended)". The engine refuses a
  schema-4 file. So the `config` job of the verify gate runs on a converted copy of `.celetis.yaml`, in a temporary
  folder. The copy is made with the host list `claude`. The gate checks that setup can convert the file. It does not check the file
  itself. After the landing and `celetis update`, the next `/celetis:setup` in this repository converts it.
- The build and the verify sessions ran on OpenCode. The maintainer answered in the same plan session: "Implement and
  verify on OpenCode (Recommended)". In the linked worktree, `celetis --agent claude` runs the lane engine, which refuses
  the main schema-4 file.
- The board has no new control and no new view. A person cannot see from the board which file the order came from.
- Not checked: Codex (ADR-0146). The check of a drag in a running board belongs to the Verify phase of the plan, and this
  record states no result of it.

## Reconsider when

- A second personal setting needs a local override, for example `maxAgents` or the port of the board.
- A person needs the board to show the source of the order, to use the team order again, or to merge the two lists.
- Each product project has run `/celetis:setup` after the update. A later record then removes the migration,
  in a major that is not covered (ADR-0199).
- Work starts on the Codex engine and its agent selection.
