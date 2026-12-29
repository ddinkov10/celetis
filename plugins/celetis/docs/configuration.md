# Repository configuration

Store Celetis setup in one regular, readable `.celetis.yaml` at the project root. A symlink is not
allowed. The project root is the folder of the nearest `.celetis.yaml`, from the start folder up to
the Git top level. A whole-repository project has its file at the Git top level. Each reader reads
only `<project root>/.celetis.yaml` and combines no files. Use one YAML 1.2 document with a mapping
root. Comments are allowed. Put nothing after a `---` marker on its line.

## Fields and defaults

| Field | Accepted value | Default when omitted |
| --- | --- | --- |
| `schema` | Required: an integer of 1 or more: the schema number that the file was written for ("Schema versions") | None: the config is refused |
| `tracker` | Required: `github`, `local`, or `plane`: the issue tracker of the project. `local` keeps the issues in the repository. `plane` keeps them on a Plane server. Both need `landing: merge`; with `landing: pr`, the config is refused. The key form of each command follows it: a number for `github` and `plane`, the 7 hexadecimal characters of a local issue for `local` | None: the config is refused |
| `plane` | Mapping with `url`, `workspace`, and `project`. It is required with `tracker: plane`, and another tracker refuses it. The field `url` is an http or https address of the server, with no user, query, or fragment. The field `workspace` is the workspace part of a Plane URL. The field `project` is the identifier that Plane shows before the number of an item. The engine reads the mapping from the main checkout | None: the config is refused |
| `landing` | Required: `pr` or `merge`. The value `pr` squash-merges a PR when each check is green. The value `merge` creates one squash commit on the lane base, with no PR. For a long-lived branch (`land --branch`), `pr` merges a PR with a merge commit. The repository must then allow merge commits (the setting "Allow merge commits" of GitHub). The value `merge` pushes one merge commit (`docs/workflow.md`, "A landing of a long-lived branch"). A project with no PR check uses `merge` (`docs/issue-tracker.md`, "Branches, PRs, merge") | None: the config is refused |
| `gates` | Mapping from `triage` and each lane name but `quick` to a gate (`docs/workflow.md`, "Gates") | `manual` for each omitted key and step |
| `agents` | Required: a mapping with `order` and an optional `steps`. `agents.order` is required: a nonempty list of distinct hosts from `claude`, `codex`, and `opencode`. It is the list of the hosts that the project is wired for, in the team order. The optional `agents.steps` maps a step name to one of these hosts: the preferred agent of that step ([Agent selection and model setup](#agent-selection-and-model-setup)) | None: the config is refused. A step with no `agents.steps` entry uses the effective order |
| `sessions` | Mapping from a step name to a mapping with an optional `model` (`haiku`, `sonnet`, `opus`, or `fable`) and an optional `effort` (`low`, `medium`, `high`, `xhigh`, or `max`): a pin of the model, the level, or both for each step session that the daemon starts. A pinned value wins over the decision of the step before. A `--model` or `--effort` of one start wins over the pin ([Agent selection and model setup](#agent-selection-and-model-setup)) | No pin |
| `autoLanes` | The lanes that auto mode of the daemon takes: a sequence with any of `triage`, `feature`, `bug`, `chore`, and `hotfix`. The name `triage` stands for an issue with no lane (`docs/workflow.md`, "Gates"). With `[]`, auto mode starts nothing, also no acceptance of an epic. The field is required with `unattended: true` | With `unattended: true`, the config is refused. Else auto mode takes each issue with no lane and each lane but `quick` |
| `maxAgents` | An integer from 1 to 16: the most step sessions that work at once | `3` |
| `board` | Mapping with optional `port`, an integer from 1024 to 65535: the first port to try for the board ("Start the board") | Search starts at 4403 |
| `worktreeSetup` | A `.ts` file reference relative to the project root, for example `"scripts/worktree-setup.ts"`, or exactly `""` ("Setup file and instruction text") | No setup |
| `suite` | A path relative to the project root of a TypeScript file: the full check of a `merge` landing ("Setup file and instruction text"). It is required with `landing: merge` and refused with `landing: pr` | With `merge`, the config is refused |
| `trunk` | Optional: the branch where each lane with no `base:` label starts and lands. It is a valid Git branch name. It is not `HEAD`, a lane branch, or a `prototype/` branch of an issue. The engine reads it from the main checkout | The default branch of `origin`. A value equal to the default branch changes nothing. The move steps are in `docs/workflow.md` |
| `domains` | Optional: a mapping from a domain name to its text. `/celetis:setup` proposes the list, and the maintainer approves it. An empty mapping means no domains. A name matches `[a-z][a-z0-9-]*`, has at most 30 characters, and is not `none`. A text is one nonempty line. The file order is the board order. The engine reads it from the main checkout | No domains |
| `holdLanding` | A boolean. `true` holds each built `feature` and `bug` issue on its branch until the maintainer lands or discards it on the board (`docs/workflow.md`, "A held change"). `true` with `landing: pr` is refused | `false`: no issue is held; one issue can still be held by `celetis --agent <host> issue <n> hold` or the board |
| `unattended` | A boolean. `true` makes the gate of each step `auto`, whatever `gates` says, but not of the lane `quick`. An issue with an intent then goes from triage to the landing with no act of a person. A named block can still hold it. `true` with `holdLanding: true` is refused. `true` needs `autoLanes`. The engine reads it from the main checkout. For one time with no edit of the file, see [A project that runs unattended](#a-project-that-runs-unattended) | `false`: each step, gate, and daemon start is as before |
| `pushLanes` | A boolean. `true`: each computer pushes the lane branch to `origin` at each record of a step. In a public repository, unfinished work then becomes public. Set `false` before the first lane of a project that must keep such work off `origin`. The value `false` stops no push of a cloud session, of the Discard press, or of the landing `pr`. The engine reads it from the main checkout | `true`: each computer pushes the lane |
| `custom` | Mapping from a skill name of the plugin to an instruction string: an addition to the procedure of that skill | No addition for an omitted skill |
| `codexProfiles` | Mapping from a runtime identity to its profile: four ordered model slots and the reviewer minimum for that dispatch surface | Each Codex child keeps the parent's model |
| `opencodeProfiles` | Mapping from a runtime identity to its profile, as for `codexProfiles` | No OpenCode dispatch: an OpenCode scoring call refuses |

The engine reads `tracker`, `landing`, `suite`, `holdLanding`, `unattended`, `gates`, `agents`, `sessions`, `autoLanes`,
`board`, `domains`, `codexProfiles`, and `opencodeProfiles` from the project root of the main checkout. It reads them
there also when a command starts in a lane or in a folder below the project root.
The engine also reads `maxAgents` and `pushLanes` from the project root of the main checkout.
The worktree command reads `worktreeSetup` from the lane checkout. At a skill entry, the active
checkout supplies only the selected `custom.<skill>`
([ADR-0032](https://github.com/ddinkov10/celetis/blob/main/docs/adr/0032-shared-configuration-operation-snapshots.md)).
Commands that need repository setup require a valid file: a missing or invalid required config
stops before a Git prune, branch or worktree changes, locks, runtime state, host sessions, or
landing pushes. The daemon checks the main config again before each new session ("Operation
values and freshness"). Installation discovery with an explicit host and standalone capability
scoring with explicit inputs work outside a repository and need no project config. For the record
of setup, see `docs/setup.md`, "`setup write`".

For the repository setting of the squash title with the landing `pr`, see
`docs/issue-tracker.md`, "Branches, PRs, merge".

The keys of `gates` are `triage` and the lane names `feature`, `bug`, `chore`, and `hotfix`. The lane `quick` has no key: its gate is always `manual`. A
label name, for example `enhancement`, is no key. The value of `triage` is `manual` or `auto`: the
gate of the triage of an issue with no lane. The value of a lane is one of these:

- `manual` or `auto`: the gate of each step of the lane.
- A mapping from a step of the lane to `manual` or `auto`. The steps are `specify`,
  `plan`, `implement`, and `verify` for `feature`; `bug`, `plan`, `implement`, and `verify` for
  `bug`; `chore` for `chore`; and `hotfix` for `hotfix`.

An omitted `gates`, an omitted key, an empty mapping, and an omitted step give `manual`. The config
is invalid with any other key, step key, or value, for example the step-keyed form
`gates: {plan: auto}` of older versions, `gates.chore.plan`, or `gates.bug.triage`. The former value
`me` is invalid too. `/celetis:setup` converts the step-keyed `gates`, `me`, and the old root `host`
of a file with no `schema` ("Schema versions"); each other reader refuses them. A step-keyed file of
older versions with a `tracker`, keys only from `triage`, `bug`, `chore`, and `hotfix`, and
values `manual` or `auto` keeps its `gates`. In such a file, `gates.bug: auto` now sets each step of the
lane `bug`, also `plan`, `implement`, and `verify`. The lanes `chore` and `hotfix` keep their meaning, because each of
those lanes has one step. The key `gates.bug` names the lane `bug`, while `agents.steps.bug` and `sessions.bug`
name the step `bug`.
The `agents.steps` keys are the nine step names `triage`, `specify`, `bug`, `chore`, `hotfix`, `quick`, `plan`,
`implement`, and `verify`. The allowed values are `claude`, `codex`, and `opencode`. A step with no entry, an omitted `agents.steps`, and an empty `agents.steps` mapping give no
preference.
An empty `board` mapping starts the automatic port search at 4403. An effective `PORT` takes
precedence and requests one exact port ("Start the board").

A `custom` key is a skill name: a lowercase letter, then lowercase letters, digits, or `-`. Each
command that reads the file refuses a key of another form. The reader CLI and the Claude Code
entry also refuse a key when `<plugin>/skills/<key>/SKILL.md` is not a regular file with no
symlink, so a new skill of the plugin needs no engine change. The other commands check only the
form, and a Codex entry with no shell checks no name.
Exactly `""` as the setup reference runs no setup. An empty instruction string gives no addition.
An empty `custom`, `codexProfiles`, or `opencodeProfiles` mapping is valid.

A `custom.<skill>` string reaches only the invocation of its own skill, for example a check on a
real device after the build: `chore` does not apply `custom.verify`, and `lesson-review` does
not apply `custom.lesson`. A Verify or landing rule of a `feature` or `bug` change goes to
`custom.verify`, because `implement` ends at the build mark and does not run Verify or the
landing. The text is an addition: it cannot remove a rule of the general skill
(ADR-0006). `custom.hotfix` holds the ship acts of the project. A product fact that two or more
skills need, for example a landing rule that both `verify` and `chore` follow, or the lesson
tags of the project, goes into the `AGENTS.md` of the project, with the domain knowledge
(`docs/setup.md`, "`AGENTS.md`"). Each invocation reads the whole config once and applies only its
own string ("Skill entry").

Each `codexProfiles` and `opencodeProfiles` key must be a nonempty string that identifies the dispatch runtime.
Each profile has exactly two required fields:

| Profile field | Accepted value |
| --- | --- |
| `slots` | Four ordered, nonempty model IDs in an array |
| `reviewer` | Mapping with required integer `rank` from 0 to 3 and required `effort` |

A model ID starts with an ASCII letter or digit. Its other characters are ASCII letters,
digits, `.`, `_`, `:`, `/`, or `-`. Reviewer effort is `low`, `medium`, `high`, or `xhigh`.
A profile has no `schema`, `runtime`, or model allowlist field. Celetis reads the model and
effort evidence from the active dispatch surface. There is no bundled profile. With no entry,
each Codex child keeps the parent's model and gets the effort of its rank
([Codex model profiles](capability.md#codex-model-profiles)).
Explicit `--profile` and `CAP_MODEL_PROFILE` inputs take precedence for standalone or one-run
scoring.

### A project that runs unattended

With `unattended: true`, or in an unattended time, the project runs as a "dark factory": no person reviews a decision of an agent before it lands. A wrong decision can land with no review. The text of an issue becomes code. On GitHub, an owner, a member of the organization, and a collaborator can start work through an issue, also with read access only. With the local tracker, each person with push access can. The field is in Git, so each person who starts the daemon starts the factory. The work has no budget limit except `maxAgents` and the usage limit of the host. Setup never writes the field. In 2 test sessions of `specify`, the session asked no question. The sample is small: one step, one small fixture.

A file with `unattended: true` must have `autoLanes`, so it always says which lanes auto mode takes. To make auto mode start nothing, set `autoLanes: []`. That value also holds after a restart of the daemon. `celetis daemon auto off` holds only until the next start of the daemon.

For one unattended time with no edit of the file, run `celetis --agent <host> daemon auto on --unattended` or `celetis --agent <host> sauron`. Only a person runs these commands. The second one is the same act and prints an eye first. The chief session starts the same time with `celetis --agent <host> chief unattended`, only on a direct order of the maintainer. The time has the effect of the field on each step that starts in it, so the risks above apply. Neither the field nor the time reaches the lane `quick`. The key `autoLanes` still limits auto mode, and with `[]` auto mode starts nothing. With no `autoLanes`, auto mode in that time takes each issue with no lane and each lane but `quick`. No file holds the time. It ends with auto mode: `celetis daemon auto off`, a failed run of auto mode, an error, `celetis daemon stop`, or a crash. A restart of the daemon for an update or a landing keeps it. The next start is attended. Except in a project with `unattended: true`, `daemon auto on` with no flag makes a running auto mode attended. `holdLanding: true` refuses `--unattended` and `sauron`.

## Setup file and instruction text

`worktreeSetup` names a normal TypeScript file of the product. Use `/` separators and a
case-sensitive `.ts` suffix. The value is relative to the project root, also when a command starts in a
folder below it. Celetis preserves accepted characters exactly: it does not trim, expand variables or
`~`, split arguments, or interpret the value as code. A literal `$` or `~` stays literal.

Validation rejects absolute, rooted, drive, and UNC paths; backslashes; colons; empty, `.`, `..`,
and `.git` components; U+0000–U+001F; and U+007F. Omission or exactly `""` means no setup. Null,
whitespace-only text, inline code, and wrong types are errors. Configuration validation checks the
reference only; a valid reference to a missing file can be read. A configuration read, a skill
entry, and the reader CLI neither read nor execute the setup file. `setup status` checks that a configured `suite` and a nonempty
`worktreeSetup` name readable regular files in the active checkout, by the target rules below, and
runs neither file.

Use a literal block, `|` or `|-`, for multiline `custom` instructions. `|` keeps one final
newline; `|-` removes it; `|+` keeps all trailing newlines. A short instruction can be a normal
YAML string. Folded blocks (`>`) and arrays are not accepted for instructions. Quotes,
backslashes, Unicode, blank lines, and parsed trailing newlines stay intact.

```yaml
schema: 1
tracker: github
landing: pr
worktreeSetup: "scripts/worktree-setup.ts"
custom:
  bug: |-
    Keep the change small.
```

Immediately before execution, the reference must identify a readable regular file inside the
project root of the canonical target checkout. Celetis rejects final and ancestor symlinks below that root,
directories, special files, outside targets, nested repositories, submodules, and other
worktrees. An invalid target starts no setup child. A canonical alias of the project root is
accepted. The trusted-checkout boundary is not a file-swap transaction and adds no restrictions
to transitive imports.

The selected Bun executes the lane file directly, with cwd at the project root of the lane. This
holds also after a start in a folder below it. The file keeps its source path and ordinary sibling imports. It needs no executable bit or exported-function API.
`process.argv[2]` is one absolute argument: the project root of the main checkout. Stdin, stdout, and stderr stay
inherited. Product `.env`, Bun configuration, preloads, macros, automatic package installation,
and transpiler cache remain disabled. A setup file passes each external executable and its
arguments as an array, checks each status, and stops on failure. Signals stop the owned child. The
worktree command adds an LF separator after nonempty setup output. It then prints the final absolute
lane path: the project root of the lane.
The command `setup try` prints its path even when preparation or execution fails, and returns the child
status. For the life of its test lane, see `docs/setup.md`, "`setup try`". `worktree` and `setup lane` report setup failure as
exit 6.

The worktree command checks the lane config on every entry, including a lane with its setup
marker `<git dir of the worktree>/celetis-setup-done`. An unmarked lane runs setup once and
receives the marker only after a nonempty reference succeeded, including a zero-byte file. With
exactly `""` or missing `worktreeSetup`, the lane stays unmarked. Each entry runs setup again in
an unmarked lane, so a reference that a merge of the lane base brings runs at the next entry. Source
edits do not clear a marker. Explicit `setup lane <path>` uses
the main reference and target lane source, and clears an old marker before file validation or
execution. It writes the marker again only on success. An older lane with missing source needs
the owner to bring that committed source into the lane; there is no copy or merge fallback.
After a setup failure or an invalid new lane config, the worktree command removes the new
worktree and a branch that it created, and keeps an existing branch or worktree for repair and
retry. An invalid lane config exits 2 after that cleanup, and a failed setup script or a Git
failure exits 6. A refused update of an existing branch names its own reason and uses the same
cleanup.

The `suite` file is the full check of a `merge` landing. The landing runs it at the project root of the lane checkout, with
no argument, at the tip that it lands. The suite runs after the last check of the lane and before the
commit on the lane base. Exit status 0 is a pass; any other status stops the landing with the checks failure of
`land`. A suite that changes the lane or the lane base on `origin` stops the landing with a repair or
usage line. The landing then pushes nothing. Each run of `land` runs the suite again. The suite is a child process of the
process that runs the landing, the master daemon or `land` itself (`docs/workflow.md`, "A
landing"): it has no stdin, its stdout and stderr are pipes, not a terminal, and their bytes reach
the stdout and stderr of `land` unchanged. With a daemon, it has the environment of the daemon, not
of the shell that runs `land`. With no daemon, it has the environment of the shell of `land`.
An abort of the landing sends SIGTERM to the suite, and SIGKILL when the suite still runs 10
seconds later. A `pr` landing runs no suite: its checks are the checks of the PR.

## Skill entry

Each skill invocation is an entry of its own, also a same-session handoff and an invocation in a
child agent. On Claude Code, the native entry hook (`engine/hooks/entry.ts`) starts at the current
folder of the session, also in a child agent. It goes up to the Git boundary, the first folder with
a `.git` entry. The first folder on the way with a `.celetis.yaml` entry of any kind is the project
root. With no such entry, the project root is the Git boundary. The hook makes one native `Read`
of the whole file of the project root at each invocation, when the file exists and is no symlink.
It parses and validates the returned text with `parseConfigText` and `validateConfig`, the full
validation of the reader below, and checks each `custom` key against the skills of the plugin with
`checkSkills`, as the reader CLI does. It puts only `custom.<skill>`, with its parsed string intact,
into the facts block of that invocation. Other custom strings and `worktreeSetup` stay data, the
hook runs no setup, and a runtime operation value never replaces the read (ADR-0032). With no
checkout or no file, the block has no custom text. A symlink, an invalid or ambiguous file, and a
failed or denied read stop the entry with the path and the field, and the stop block allows no other
access path. The hook parses text, not bytes: the byte checks of the reader, for example strict
UTF-8, hold at each command, which validates the file again before protected work.

A file with a newer `schema` stops the entry with the schema line, and the act of the line names
what makes the session current. When the plugin root has the form
`<config>/plugins/cache/<marketplace>/<plugin>/<version>`, the hook makes two more
permission-checked `Read`s: the install record `<config>/plugins/installed_plugins.json` of Claude
Code, and `config-schema.json` of the installed copy that a record names. A record of
`celetis@celetis` applies when its `scope` is `user`, or when its `projectPath` is the project root or the Git
boundary. The paths compare with `/` separators and no final slash. A record that names the loaded root gives
`run celetis update, then /reload-plugins`. A record that names another copy gives
`run /reload-plugins, or start a new session` when that copy reads the schema of the file or a
newer one, and the update act when it reads an older one or has no `config-schema.json`. Another
root, no applicable record, a missing or malformed file, and a denied or failed read give the update
act followed by `the installed copy could not be checked: <cause>`; the entry stops in each case.
When the Git boundary has a `.git` file, the update act and the "could not be checked" act
get an end. The end is `; when this branch raised the schema, set schema: M in .celetis.yaml of this checkout`
(`M` is the schema that the plugin copy reads); `run /reload-plugins, or start a new session` gets no
such end.
The hook makes these reads only at a newer-schema stop, and again at each such entry, also when the
native `Read` answers that the config is unchanged.

Each `SKILL.md` holds one entry line. Bind `<plugin>` from the path of the loaded skill and `<host>` to the running host. Unless both blocks of the entry came with the invocation, read `<plugin>/references/procedures/entry.md` and `<plugin>/references/procedures/entry/<host>.md` before any step or answer. On Claude Code, the native hook puts a
facts block in place of that line before the model sees the skill. The native block gives the host, the plugin root, and the project root as the checkout. It gives the contract of `references/procedures/entry.md` with `references/procedures/entry/claude.md`, and the custom text of the skill. It has no host manual and no raw YAML. The native hook also makes its own permission-checked `Read`
of the Git boundary, and it consumes no runtime snapshot (ADR-0013, ADR-0047).

A plugin copy whose `hooks.json` has no `modules` line runs no native hook. There, a command hook on
the `Skill` tool starts the engine, which reads and validates the same file. An invalid file
refuses the skill. One exception exists: `setup` loads on a file of an older `schema`, with no custom text.
Else the hook gives the `contract` block, which names the skill and holds "The contract". It
also gives the `project` block, which holds the facts and the `custom.<skill>` text beside the skill.
The hook sees only the `Skill` tool, so a command typed with `/` gets no check and no block. In a folder
above the checkouts, the command also looks at each direct subfolder with a `.git` entry
(`docs/hosts/claude-code.md`, "The command entry hook"). A custom text of more than about 9,500
characters makes the facts block longer than the 10,000 characters that Claude Code passes on.
Claude Code then saves the block to a file and gives the session the path and a preview. The session
must read that file whole.

A step that the daemon starts runs in the main checkout; a later skill entered in a lane reads the
config of that lane. No skill reads another skill's `SKILL.md`.

`references/procedures/entry.md`, "Entry without the hook", holds the entry with no hook.
`docs/hosts/claude-code.md` and `docs/hosts/codex.md` hold the integration facts of each host
(ADR-0047).

## Validation and reader interface

Unknown fields are errors at every level. A `custom` key is not a field: it is a skill name of the
form above. Supplied null values, wrong types, invalid enum values, duplicate keys, non-string keys,
aliases, merge keys, custom tags, and non-JSON YAML values are errors. Only the standard map,
sequence, string, null, Boolean, integer, and float tags can pass the parser check; the field schema
then limits each value. Non-finite numbers are not accepted. Instruction strings cannot contain NUL.
Setup references use the lexical rules above.
Plain `yes` and `on` are strings under YAML 1.2.

`engine/lib/config/core.ts` of the engine owns parsing, validation, types, and diagnostics. It has
no `node:` import and no `Bun` global, so the native entry hook bundles it. `parseConfigText(text)`
checks the characters and the source structure of one text. `validateHost(value)` defines accepted
host inputs. `validateConfig(source)` checks the full schema and returns a deeply frozen `Config`
without inserted defaults. `skillName` is the form of a `custom` key.
`checkSkills(config, plugin, isFile)` asks `isFile` for `<plugin>/skills/<key>/SKILL.md` of each
`custom` key, in order, and throws a `ConfigError` of `custom.<key>` at the first missing file. The
caller gives `isFile`, because the module has no file access.

Only the reader CLI and the two entry hooks check the skill file of a `custom` key. Each other
command checks only its form.

`ConfigError` names the field. It keeps the schema number of the file in `schema` when that number
differs from `configSchema`.

`describeConfigError(error, reader)` renders the field and the message, or the schema line below,
and `formatConfigError` adds the selected path. A failed read also
keeps its filesystem code (`ioCode`), so `setup status` reports an absent file as missing and a
denied read as blocked.

`engine/lib/config/config.ts` of the engine owns byte access. Importing it starts no installation
discovery or setup. `readSnapshot(file)` reads the bytes of one regular file with no
symlink. `readConfigSource(CHECKOUT)` checks the Bun floor, reads that checkout's `.celetis.yaml`
once, decodes it as strict UTF-8, and parses it. `readConfig(CHECKOUT)` combines the source read
and full validation.

Source reads require safe file access, strict UTF-8, one mapping document, string keys, unique keys,
supported tags, finite scalars, and no aliases or merge keys. Full validation reads the root
`schema` first. A missing `schema` gives
`schema: required field; run /celetis:setup to convert the file to schema 12`.
The value must be a plain decimal integer: a quoted, float, `-0`, leading-zero, hexadecimal, or
empty value gives `schema: need an integer`, and a value below 1 or above 2^53−1 gives
`schema: integer is out of range`. The reader then compares the number N of the file with the
number M that it reads (`configSchema` of `engine/lib/config/core.ts`, now 12):

- N equal to M: the other checks run, and an error gives the line `<field>: <message>`.
- N above M: no other check runs. The line is
  `schema: the file has schema N, and <reader> reads schema M; <act>`. The reader is
  `the engine <first 12 characters of its revision>`, or `the engine at <engine root>` when the
  revision cannot be read. The act is `run celetis update, then restart the daemon` in the daemon,
  `run celetis update, then start a new Codex session` for `--agent codex` of the reader CLI only,
  and `run celetis update` in each other case, also for `--agent codex` of another command. In a
  linked worktree (a checkout whose root has a `.git` file), the act of an engine reader ends with
  `; when this branch raised the schema, set schema: M in .celetis.yaml of this checkout`.
- N below M: the other checks run, and an error line adds
  `; the file has schema N, and <reader> reads schema M; run /celetis:setup to convert the file`.

Then full validation checks these parts: allowed fields, the form of each `custom` key, required `tracker` and `landing`, and `landing: pr` with `tracker: local` or `tracker: plane`. It also checks the mapping `plane` with `tracker: plane`, instruction literal styles, setup reference syntax, and field-specific integer forms and ranges. There is no YAML host projection. Host selection reads the agent order only
for default mode. A command that needs full configuration still validates it before protected
work, including when a host is explicit.

The reader CLI is the engine command `config` (`engine/config.ts`):

```sh
celetis --agent <host> config CHECKOUT PLUGIN
```

It checks PLUGIN first: `PLUGIN/.claude-plugin/plugin.json` must be a regular file with no
symlink, with a JSON object whose `name` is `celetis`. Any other path exits 2 with a line that
names PLUGIN as no celetis plugin, and no field check runs. Then `readConfig(CHECKOUT)`
reads and validates the file, and `checkSkills` checks each `custom` key against
`PLUGIN/skills/<key>/SKILL.md` with `lstat`: a regular file with no symlink. It prints one compact
validated JSON object and LF. Invalid or missing configuration and a missing skill file exit 2
with empty stdout. Its diagnostic names the selected path and field; syntax and root errors
use `<document>`. Another form exits 2 with its usage line. `--agent codex` selects the act of the
schema line of a newer file ("Validation and reader interface"); it selects nothing else. The
engine entry checks the Bun floor (`requireBun`) before it starts the command: a below-floor
Bun exits 3. Missing, broken, or nonexecutable Bun uses the native env/kernel diagnostic and
status. There is no interpreter wrapper. The engine owns its entry file `engine/celetis`.
Child Celetis processes use selected `process.execPath`, isolated
environment/config/preload/macro/package controls, disabled transpiler cache, and `DO_NOT_TRACK=1`.
Each launcher of the engine records its incoming `DO_NOT_TRACK` in `CELETIS_PERSON_DO_NOT_TRACK`
before it sets `DO_NOT_TRACK=1`. The launchers are the entry `engine/celetis`, the two Windows
shims, the package entry `engine/bootstrap`, and the tab wrapper on Windows. The value
is `=` and the incoming value, so `=` alone means unset. A host process, such as an agent session
or the OpenCode server, gets that value of the person. With no carrier, a host process gets
`DO_NOT_TRACK=1`.

The reader uses one private parsed source for metadata checks and JSON conversion. It checks
document, key, node, and style metadata before JSON conversion can remove YAML information.
JSON remains in memory. No generated config file is written.

The reader refuses invalid UTF-8. It refuses each character outside the printable set of
YAML 1.2, and U+0085, U+2028, and U+2029. A comment is no exception. These errors use
`<document>`. A plain value in the YAML 1.1 timestamp form, such as `2026-10-16`, is an error.
A plain value or key in a YAML 1.1 number form that YAML 1.2 reads as a string, such as `4_404`
or `0b101`, is an error too. Quote such a value to keep it as a string.

### Operation values and freshness

The engine entry imports its own modules and replaces its process with the named command before
configuration reads. On Windows, it spawns the command with the same stdio and environment,
waits, and exits with its status. The command consumes the forwarded `--agent`, validates its
arguments, and creates its operation. `daemon.ts` retains its process identity for lock-owner
checks.

`locateCheckouts(cwd)` in `engine/lib/command/operation.ts` resolves canonical Git paths. The fields
`activeTop` and `mainTop` are the Git top levels of the active checkout and the main checkout, and `common` is the
common Git directory. When the Git directory equals the common directory, the active top level
identifies main, including a checkout with a separate Git directory. For a linked worktree, Git's
first worktree record must resolve to a main top level whose own Git directory is that common
directory. Git's `core.worktree` can supply this binding for a separate Git directory. If Git cannot
identify main, discovery fails before any configuration read.

The walk to the project root starts at `cwd` and stops at `activeTop`. It stops at the first folder
that has an entry with the name `.celetis.yaml`, of each file type. It never reads above the Git top
level. It never reads the `.celetis.yaml` of another folder as configuration. The field `active` is that folder, and `folder` is its path relative to `activeTop` (empty
for a whole-repository project). The field `main` is the same folder in the main checkout. The
config, the stores, and the cwd of each command and session use `main` and `active`. The lane worktrees, the Git acts,
and the engine state in the common Git directory use the Git top levels. The trust mark of a Celetis
source and the names of the Herdr space and the board also use them.

When the walk finds no `.celetis.yaml`, the engine lists each tracked or untracked file with that
name that Git does not ignore. With none, the Git top level is the project root. Setup is the exception: with none, its start
folder is the project root. With one or more,
`locateCheckouts` stops with exit 3 and `celetis: this folder is outside the project root <path>;
start there`. The line names each such project root, separated by a space. A command that reads
its checkout stops with exit 3 and this line. The launcher reads the tracker of the one other
project root, so a local, a Plane, or a GitHub key reaches that stop.
The engine selection of a Celetis source catches the stop. It then runs the engine that started.
`celetis update` does not stop there, and it checks no project.

`createOperation(checkout, selection, required)`
captures these identities, the original selection inputs, derived `choice`, selected control host, and required validated
values. Its mode is `host`, `main`, or `active`, or a selector resolved once from the selected
host. `choice` is `{kind:'default'}` or `{kind:'explicit',host}`; saved Resume, `--agent`, and
explicit `CELETIS_AGENT` select explicit mode. `host` requires no YAML. `main` requires the main config; `active`
requires both files. Each distinct required checkout is read once. Equal main and active paths
reuse one source and one `Config`. A null config means that projection was not required.

Operations, checkout identities, selection inputs, and nested configuration values are frozen.
Internal handlers receive them as arguments. They do not rediscover cwd or launch a reader or
resolver command to obtain configuration. There is no global cache, environment snapshot, or
generated product snapshot file. The reader CLI remains for skill entry without the hook and for the verify gate of this repository. It also remains for a step that needs a value of the file (`references/procedures/reader-cli.md`).

| Fresh boundary | Values used within the boundary |
| --- | --- |
| Public command | One operation before protected side effects; argument errors can fail first |
| Board data refresh | One main operation for issue resolution, gates, and default host; Run and Resume start separate commands |
| New workflow step | Fresh main policy for resolution, gate choice (`gates`, `unattended`, and the unattended time of the daemon), and the lane test of auto mode (`autoLanes`). Fresh `agents` preference and `sessions` pin of the step, fresh effective order, and session start. Original explicit and environment inputs retain precedence |
| Each admission of the slot keeper | Fresh `maxAgents` of the main checkout, read at each admission |
| Active-session monitoring | A separate fresh operation for status; the running session retains its captured host and exact ID; a config failure waits until that child exits |
| Target lane entry | Fresh main and lane validation before setup or acceptance of an existing setup marker |
| Configuration setup or test after a write | Fresh validation of the written or newly selected file |
| Landing start and protected actions after asynchronous work | Fresh policy and repository preflight before push, PR creation, check rerun, or merge |

The selected board port stays fixed while the board runs. An update restart requests that same
port exactly. A changed effective order applies to the next new session. A changed `agents`
field applies to the next new session of a run: a new step, or a recovery cycle of a step. A changed
`autoLanes` list applies at the next pick of auto mode and before the next new step of its run; a
recovery cycle of a started step has no lane test. A running
session keeps its agent, and exact Resume retains its saved host and ID. Each skill entry is a
native boundary of its own ("Skill entry"), independent of runtime operations.

Landing keeps the mechanism selected at its start. If the mechanism changed, it stops and
requires a new invocation. Invalid fresh configuration also stops it. Preflight rechecks checkout,
branch, captured tip and lane base SHAs, the name of the base, and PR identity where applicable. After green checks, it
refreshes again around the final checks and PR-identity wait before its SHA-bound merge.
Each push is a fast-forward and uses captured SHAs. The push to the lane base stops unless the
branch on `origin` still has the captured head. So a landing never creates a lane base that went
away. These boundaries give stable internal values, not a filesystem transaction across checkouts
or a transaction with GitHub.

## Schema versions

`schema` names the accepted set of fields and values that the file was written for. The number
goes up when a change of the engine changes that set. An engine reads only its own number in full;
a newer file stops each read with the schema line above, and an older file gets a stop line that
names `/celetis:setup` as its act. `/celetis:setup` converts an older file to the current schema in
its normal write: it applies the rows after the number of the file, in order, and writes one
`schema`. A rule changes only a root key, and a rule that finds nothing to change changes nothing.
Each other reader refuses an older file and changes nothing. Setup does not convert a value that
no row names, for example an unknown field: its validation refuses the result.

`/celetis:setup` reads `<plugin>/config-schema.json`, the number that the plugin copy of the session
reads. With a conversion line, setup stops before the write when the target is above that number. It
stops also when the file is missing or malformed. The act is
`run celetis update, then start a new session and run setup again`. Setup writes no schema above
its reader. ADR-0196 records the rule.

| Schema | Change of the accepted set | What setup converts |
| --- | --- | --- |
| none | The files before #379 | Remove a root `host`. Convert `gates` in the step form to the lane form: the step form is a mapping of scalar values with keys only from `triage`, `specify`, `bug`, `chore`, `hotfix`, `plan`, and `implement`, and with a key `specify`, `plan`, or `implement` or no root `tracker`. `me` becomes `manual`, and each lane takes the values of its steps. Add `tracker: github` when `tracker` is absent. Then set `schema` by the rows below |
| 1 | The first number: the accepted set of #379 | Set `schema: 1` |
| 2 | Adds `opencodeProfiles`, and `:` in a model ID (#316) | Set `schema: 2`; no other field changes |
| 3 | Adds the step `verify` to the lanes `feature` and `bug` (#423) | Set `schema: 3`; no other field changes |
| 4 | Adds the optional field `maxAgents` (#156) | Set `schema: 4`; no other field changes |
| 5 | Moves `agents.<step>` to `agents.steps.<step>`, and adds the required `agents.order` (#482) | Moves each step preference; writes `agents.order` from the hosts of setup |
| 6 | Adds the tracker `plane` and the field `plane` (#12) | Set `schema: 6`; no other field changes |
| 7 | Adds the optional field `trunk` (#534) | Set `schema: 7`; no other field changes |
| 8 | Adds the optional field `domains` (#540) | Set `schema: 8`; no other field changes |
| 9 | Adds the optional field `unattended` (#537) | Set `schema: 9`; no other field changes |
| 10 | Adds the step name `quick` to `agents.steps` and `sessions` (#513) | Set `schema: 10`; no other field changes |
| 11 | Accepts an empty `autoLanes`, and needs `autoLanes` with `unattended: true` (#559) | Set `schema: 11`; no other field changes. For a file with `unattended: true` and no `autoLanes`, add the list by hand before the update. The daemon does not start without it. Add `[]` only after each engine that reads the file has schema 11 |
| 12 | Adds the optional field `pushLanes` (#633) | Set `schema: 12`; no other field changes |

## Start the board

The master daemon serves the board
([Start](https://github.com/ddinkov10/celetis/blob/main/engine/board/README.md#start)). At its start the daemon reads
the main config's `board.port`, default 4403, with the full validation of the config. **The port**
in [Start](https://github.com/ddinkov10/celetis/blob/main/engine/board/README.md#start) gives the
port search and the exact `PORT`. Use the actual URL that `celetis daemon start` or
`celetis daemon status` prints.

Each data refresh creates a fresh
main operation, so a change of `gates` shows at the next refresh ("Operation values and
freshness"). Each read of `/api/board` reads the effective order, the usage records, the
usage-limit waits, and the wired hosts of `.celetis.yaml` again. At each press of Open agent or Make visual, the fixed adapter reads the
installed engine and builds a fixed argv with its command and no `--agent`. A Run or a queue
action with no agent choice gives the selection `{}` to the daemon, an explicit Run choice gives
`{"explicit":"<agent>"}`, and Resume has no agent and uses the saved host. No board config file is
made. The board start checks no replacement policy; the daemon run of each Run and Resume checks
it. The board can remain open during a manual update. The agent order of the Control screen reads the effective order. It
writes the local order through the `agents` command, with the version that it read. A stale version returns the
current order and writes nothing. A board Run choice applies only to that start; Resume
uses its saved host. The conditions and the refusals of each press are in
[`engine/board/presses.ts`](https://github.com/ddinkov10/celetis/blob/main/engine/board/presses.ts).

A deterministic gate check does not replace live board acceptance. Stable installed resources,
changed-pair child controls on required CLI surfaces, managed Claude setup, and complete child
bootstrap keep their acceptance states in [Acceptance status](workflow.md#acceptance-status).
Native Codex desktop binding is separate optional evidence; a desktop limit does not block
otherwise complete required CLI checks. Active-surface validation and permission stops still
apply to each requested operation.

## Install Bun

Celetis commands need Bun 1.4.4 or later on `PATH`: the entry of the engine finds `bun` there.
CI pins Bun 1.4.4. The engine installs its locked dependencies, `zod`, `yaml`, and
`@modelcontextprotocol/server`, into its version folder at each install and update. The YAML parser
of the reader is the `yaml` package 2.9.1 of `engine/bun.lock`.

Install Bun with Homebrew:

```bash
brew install oven-sh/bun/bun
```

Or use the official installer on macOS or Linux. On Linux, the installer needs `unzip`.

```bash
curl -fsSL https://bun.com/install | bash
```

To install one version, give its tag to the installer:

```bash
curl -fsSL https://bun.com/install | bash -s "bun-v1.4.4"
```

The official Windows installer runs in PowerShell. Then the first install of `README.md` installs
the engine from Git Bash, and the engine runs from Git Bash, PowerShell, and `cmd`.
[Acceptance status](workflow.md#acceptance-status) gives the Windows checks and the open ones.

```powershell
powershell -c "irm bun.sh/install.ps1|iex"
```

Then run:

```bash
bun --version
```

The command must print 1.4.4 or a later version. When the shell does not find `bun` after the
official installer, add `$HOME/.bun/bin` to `PATH`. To update an older Bun, run `bun upgrade`,
or `brew upgrade bun` after a Homebrew install.

The [Bun installation page](https://github.com/oven-sh/bun/blob/main/docs/installation.mdx)
gives each method. [YAML 1.2.2](https://yaml.org/spec/1.2.2/) defines literal block behavior.

## Agent selection and model setup

An agent order is a nonempty list of distinct hosts from `claude`, `codex`, and `opencode`.
OpenCode runs each step of a run, the landing, each interactive session, and the subagent dispatch, and `setup`.
The three hosts are the agents of the agent registry of the engine, in that order. Two files of the
main checkout hold an agent order, and a linked worktree uses the files of the main checkout:

- The team order is `agents.order` of `.celetis.yaml`. It is tracked, so it changes through a
  commit. It is also the list of the hosts that the project is wired for.
- The local order is `agents.order` of `.celetis.local.yaml`, the optional file beside
  `.celetis.yaml`. It is the order of this machine. Do not commit it. The board writes it.

The effective order is the local order when `.celetis.local.yaml` has one, else the team order.
There is no built-in order. A host of the team order that the local order leaves out is excluded
on this machine. A host of the local order that the team order does not list is not wired, so no
session starts on it. To use the team order again, delete `.celetis.local.yaml`.

`.celetis.local.yaml` is a regular file with no symlink. The engine parses it with the YAML rules
of `.celetis.yaml`. It accepts only `schema` and `agents.order`. The `schema` is an integer from 1 to the current schema
number, so the file of an older engine stays valid after an update. The engine refuses another `schema`
with `schema: need an integer from 1 to <N>`, where `<N>` is the current number. It
refuses each other key with its field, for example `maxAgents: unknown field`. A file with only `schema`
gives no local order. An invalid local file stops each read of the order, and the engine changes
no file. For the record that setup writes, see `docs/setup.md`, "`setup write`".
YAML `host` is an unknown field. `/celetis:setup` removes the old `host` of a file with no `schema`
("Schema versions"), and each other reader refuses it. Check selection with an explicit host:

```bash
celetis --agent codex root
```

Selection is an explicit `--agent claude|codex|opencode`, then an explicit `CELETIS_AGENT`, then the
effective order. For a step that a run starts, the preferred agent of that step comes before the effective order. An invalid host
value stops; the order of `PATH` never chooses a host. Control
operations use the first host of the effective order without a quota check. Outside a Git checkout,
and when the main checkout has no `.celetis.yaml`, they use Claude. A `.celetis.yaml` that is
present but invalid stops them with its line. A default `land`, `dispatch`, `capscore`, or `setup` refuses when the first host
of the order cannot run it, while a step and an interactive session skip that host. The scripts
of the verify gate (`scripts/verify.ts`, `scripts/build.ts`, and `scripts/install-tools.ts`)
take `--agent`, else `CELETIS_AGENT`, else Claude, and read no order.
An explicit control command reads no order for its selection. Commands that require YAML still validate the whole file. Skills pass their actual
host explicitly, including landing. Exact Resume keeps its saved host and session ID, and a
conflicting explicit host stops resume.

The `agents.steps` mapping of the main `.celetis.yaml` names a preferred agent for each step that a run starts, for
example `implement: codex`. It is tracked repository policy: it applies on each machine and
changes through a commit, at the next new step. A default start of that step tries the preferred
agent first, then the other agents of the effective order. A blocked preferred agent gives the next
agent with no wait. A step with no entry uses the effective order. A local exclusion wins. A preferred
agent that the effective order excludes has no effect, so a step preference selects its agent only when the order includes it. When this machine cannot start the preferred
agent (not installed or not signed in), the start stops at its preflight and tries no other
agent; exclude that agent from the local order to continue with the others.

A session starts only on a host that the project is wired for. The project is wired for a host when all of these hold:

- `agents.order` of `.celetis.yaml` of the main checkout lists the host.
- The setup lock file of the main checkout (`.celetis-lock.yaml`) is present and valid.
- The host part of `setup status` for that host finds no stop ([`setup status`](setup.md#setup-status)).

A suggestion does not refuse a start, and a `different` item is always a suggestion. A default start skips a host that the project is not wired for, as it skips a host that cannot run the step. A preferred agent that the project is not wired for stops the start, also when it has a usage block, and no other agent starts in its place. An explicit host, a queue choice, and a saved Resume keep their host, and the start exits 3 when the project is not wired for it. When no host of the order is eligible, the start exits 3 with the cause of the first host of the order and does not wait. The refusal names each stop and the act, `/celetis:setup` with that host. `setup`, `land`, `dispatch`, and `capscore` take no wiring check.

A step session on Claude Code starts on the model of the `--model` of its start (the first session only), else of its `sessions` pin, else on the model that the step before decides, or else on the default `opus`, a Codex step session keeps the model of its Codex config, and an OpenCode step session keeps the model of its OpenCode configuration and gets the level as a variant of that model (`engine/README.md`, "The start of a step").

New Intake, Assist, and Make visual sessions use the first included host that the project is wired for,
without an active confirmed usage block. An explicit host remains pinned despite exclusion or a block.
`CELETIS_SESSION_AGENT` identifies the current native session; it does not select the next
host. A real incoming `CELETIS_AGENT` remains an explicit choice. The selected host still
runs its preflight; a missing executable or another setup error does not try a second host.

Usage records live separately at `<Git common directory>/celetis/limits/<host>.json`.
A passed provider reset permits a new attempt. It does not clear the recorded block.
An unknown observation keeps an existing block; a newer verified availability result can
clear it. If every included host is blocked, these independent launchers report the hosts
and known reset times without opening a session. A launched session keeps its native error
and recovery controls. Intake, Assist, and Make visual never transfer their conversation or
automatically start another host after exhaustion.

`celetis agents read` prints `{schema:1,order,version}` of the effective order, with the digest of
the canonical content as `version`, and creates no file. To change the order, pass exactly `order`
and that `expectedVersion` to `celetis agents replace '<JSON>'`. It writes `agents.order` of
`.celetis.local.yaml`, and it changes no tracked file. A stale different edit exits 3 with
`{kind:"conflict",latest}`; an edit to the current order succeeds with no write, also with an
older version. The version is not permission to write. A private write lock,
`<Git common directory>/celetis/agents-write.lock`, serializes writers, with a ten-second wait
limit. An atomic replacement keeps the old bytes on a failed write. Order writes leave the
independent usage observations and attempt sequence intact. The lock must be a private regular
file, with no symbolic link. The folder
`<Git common directory>/celetis` is shared daemon state. It must be a real directory of the
current user with no group or other write access, so an existing 0755 folder is accepted. A store
that creates it uses mode 0700. The record subfolders (`limits/`, `usage-captures/`,
`usage-sequences/`, `recovery/`, and `sessions/<n>/`) must be private (0700). Invalid or unsafe
records fail without replacement: preserve the file and correct its reported cause before
retrying. Both installed hosts retain separate installations and configuration.

`root` prints the version folder that holds the running engine.
`celetis update check` reports the enabled plugin of each host. Its Codex discovery uses a
short-lived app-server connection and `skills/list`, with no thread or model turn. A missing or
disabled installation is a `skipped` part; malformed or ambiguous installation data is an `error`
part.

A Codex profile is optional ("Fields and defaults"). For model tiers, supply the four-slot profile
and reviewer minimum in `docs/capability.md`, "Codex model profiles". Obtain the model IDs and
efforts from the active dispatch surface. Store its profile under `codexProfiles` in the main
config and pass the current runtime allowlist to each `capscore` call and each `dispatch` act that
issues a dispatch. A CLI catalog does not establish desktop dispatch support.
A missing pair or a tool that cannot apply the required pair stops the dependent work.

An OpenCode profile is required. Store it under `opencodeProfiles` in the main config, keyed by
`opencode-<version>`, and see `docs/capability.md`, "OpenCode model profiles". The scorer applies the
nearest level variant of the slot model.

Complete the host's normal trust flow before a run. The daemon reports startup dialogs and leaves
them for the human.
