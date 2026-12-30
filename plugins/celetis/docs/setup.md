# Setup of a product project

`/celetis:setup` wires one product project at its project root, in its main checkout
([ADR-0071](https://github.com/ddinkov10/celetis/blob/main/docs/adr/0071-setup-reconciles-recorded-owned-wiring.md)).
The installs of [Wire a product project](../README.md#wire-a-product-project) stay by hand on each
machine. Setup writes the required integration and the product additions that you approve. Its
required set is the selected host settings, instruction imports, and the dedicated Codex
restriction. It also holds the OpenCode items of `opencode.json` and the Celetis plugin file of
OpenCode. It also holds required configuration, ignore and attribute lines, and its record. It also
makes missing tracker labels, and the GitHub issue field `Priority` after your yes. On Claude Code, it also runs `hooks on` of `impeccable` ([The design
hook](#the-design-hook)). After your yes, it also runs the installer of an e2e runner ([The e2e
runner](#the-e2e-runner)). It owns the parts that its record lists, preserves each other byte of
a shared file, and reports each part that the owner must repair or review. The exception is the
white space between the members or the items of a container that setup changes in
`.claude/settings.json` and `opencode.json` ([Claude
permissions](#claude-permissions-claudesettingsjson)). Product procedures and stores stay with their
owner.

## What a product project holds

The project root is the Git top level or one subfolder
([Operation values and freshness](configuration.md#operation-values-and-freshness)). Setup wires the
project root of the folder where it starts. With no `.celetis.yaml` on the way up to the Git top
level, that root is the start folder. So start setup in the folder of the product. Each path of this document is relative to the project root.
For a project root in a subfolder, setup prints `setup: project root <path>` first.

Setup stops when no `.celetis.yaml` is on the way up, and another folder has one that Git does not
ignore. It
then exits 3 with `celetis: this folder is outside the project root <path>; start there`, and writes
no file. That line names each such folder.

No file of the plugin names a part of a product, apart from the records of `docs/adr/`. The plugin
names a role, for example "the verify gate of the project", and the product project names the thing.
A lane ends when the change is on its lane base. The lane base is the trunk unless the issue names another branch. The trunk is the field `trunk`, else the default branch of the repository on GitHub. The
verify gate, the deployment, and each other part of a product stay in the product project. The
plugin on `main` has no `version`; only the commit of a release tag holds the version of that tag.
The plugin has no declared dependency. Shared permissions restrict direct merges, and personal host
rules allow landing. Native skill entry reads its whole active file through the permission controls
of the host, and applies only the custom text of that skill.

Each skill starts with one entry line. `references/procedures/entry.md` and
`references/procedures/entry/<host>.md` give the entry on each host
(ADR-0047, ADR-0050). ADR-0042 owns the engine, its install, and its update.

## `setup status`

`celetis --agent <host> setup status` reads that required set at the project root of the active
checkout, for the selected host only, and writes nothing. It reports each missing, invalid, different, or blocked
part with its path or label name, as a stop or a suggestion ([The two classes](#the-two-classes)). A line for content that setup preserves names the owner
repair; a new run of setup does not repair it. A permission failure is a blocked observation,
never a missing part. Status reads `.celetis.yaml` first. With the tracker `github`, or with no
valid config, the tracker reads go to the repository of `origin` only: its host must be
`github.com` or a GitHub host that `gh` is logged in to, and an SSH host alias resolves by
`ssh -G`. With the tracker `plane`, status reads the Plane server ([The Plane tracker](#the-plane-tracker)), and no GitHub host. With `channels`, status also reads each channel ([The channels](#the-channels)). With the tracker `local`, status reads no GitHub host, no `gh` login, and no label. With either, it
needs a remote `origin` with any URL, also a bare path on disk, and reports `no remote origin; add
the remote of the project as origin` when there is none. A missing or invalid
[`.celetis-lock.yaml`](#the-lock-file-celetis-lockyaml) is a stop. Unlike
`setup check`, status needs no main checkout on the trunk, fetches nothing, and runs no product
file. For `--agent opencode`, status reads `opencode.json` and a root `opencode.jsonc`, and reports
the direct-merge policy and the Superpowers plugin item that it lacks. It also reads
`.opencode/plugins/celetis.ts`, and reports it when it is absent or has another form
([OpenCode skills](#opencode-skills-opencodepluginsceletists)). A pass with no suggestion proves
only the file contents and, with GitHub, the label names and the issue field `Priority`. It does not prove that a host loads the policy or
installs the plugin, that the worktree setup works, or that the wiring is on the remote trunk.
The start of a session on a host runs the record check and the host part of this status in the main
checkout. It refuses on a stop, and it prints no suggestion. It starts no Git process, so it
skips the tracking check.

### The two classes

Each finding is a stop or a suggestion. Only a stop holds a lane or the start of a session. The first
row that matches decides the class. "The record" is
[`.celetis-lock.yaml`](#the-lock-file-celetis-lockyaml).

| Finding | Class |
| --- | --- |
| A part that status cannot read (`blocked`), except the issue fields | Stop |
| A label that differs only in case, for example `Bug` (`invalid`; GitHub only) | Stop |
| A Plane finding of the key, a server version below 1.5.0, the project, the role, or a state group | Stop |
| A Plane server that gives no version number (`different`) | Suggestion |
| A part that is not in the current form (`different`) | Suggestion |
| No checkout | Stop |
| A missing or invalid `.celetis.yaml`, or a missing or invalid file of `suite` or `worktreeSetup` | Stop |
| A missing or invalid `origin` | Stop |
| A missing or invalid record | Stop |
| An `agents.order` that lacks the host | Stop |
| A root `opencode.jsonc` | Stop |
| An unrelated symbolic link at a Claude instruction file | Stop |
| Broken Celetis markers | Stop |
| A missing or invalid item of the host part, when setup never wired that host | Stop |
| A missing `@AGENTS.md` import of `CLAUDE.md` in a project root in a subfolder, with Claude | Stop |
| A missing part or file that the record lists | Stop |
| A missing part or file that the record does not list | Suggestion |
| An invalid file, when the record lists the file or a part of it | Stop |
| An invalid file, when the record lists nothing of it | Suggestion |
| A missing label | Suggestion |
| A finding of a channel ([The channels](#the-channels)) | Suggestion |
| A missing issue field `Priority` (GitHub only) | Suggestion |
| An issue field `Priority` that lacks an option (GitHub only) | Suggestion |
| Issue fields that `gh` cannot read (GitHub only) | Suggestion |
| A valid `.celetis.yaml` with no field `domains` | Suggestion |

These rules complete the table:

- Setup wired `claude` when the record lists a part of `.claude/settings.json`.
- Setup wired `codex` when the record lists `.codex/rules/celetis.rules`, or when that file exists.
- Setup wired `opencode` when the record lists a part of `opencode.json` or the file
  `.opencode/plugins/celetis.ts`.
- The Celetis block counts as listed when the record lists it for any instruction file.
- The Superpowers item counts as listed when the record claims any Superpowers item, also an older pin.
- With no valid record, each missing or invalid part of the wiring files is a stop.
- The record does not list the import of a Claude instruction file that you add after setup. So the
  missing import is a suggestion, except in `CLAUDE.md` of a project root in a subfolder.

### The report of `setup status`

The trunk line comes first, then the stops, then the deprecated lines, then the suggestions, then the closing line:

```text
setup: trunk: <trunk>
setup: <kind>: <subject>: <cause>
setup: deprecated: .celetis.yaml: <field>: <text>; a later major version removes it
setup: suggestion: <subject>: <cause>
Run /celetis:setup in the main checkout: <path>
```

The trunk line is there only when `.celetis.yaml` has the field `trunk`. It is no finding, and it never changes the exit.
With no stop, the line `setup: the required wiring is complete` comes before the suggestions. A deprecated line
names a field of `.celetis.yaml` that a later major version removes. It is no finding: it adds no closing
line, and it never changes the exit. With no finding, that line and the deprecated lines end the report. With no checkout, the closing line is
`Enter the main checkout of the project, then run /celetis:setup there`.

Status exits 0 with no stop, 6 when a stop is `blocked`, and 3 for each other stop. A suggestion
never changes the exit.

### The wiring of a later release

A later release of the same major obeys these rules:

- A feature that needs a new wiring item works as in the older release while the item is missing.
- A release that changes the form of an item still reads each record of an older release of the major.
  The record reader accepts only known parts, so the old form stays a known part.
- A release that makes setup propose a new part gives `setup status` a finding for the missing part.
  The finding ends when the person accepts or declines the part. The issue field `Priority` is the known
  exception, because nothing records a no.

## `setup check`

The session runs `setup check` first and reuses `agents.order` of the valid `.celetis.yaml`.
It uses tracker, landing and, with `merge`, suite from the same file. It asks only
for an answer that the file lacks or a change explicitly requested in the invocation. After a conversion of an older file, the session asks the tracker question and the hosts question. It proposes `tracker` of `config` as the default of the tracker question. An invalid present
answer refuses; it is not treated as absent. The lock file holds no answer. The trackers `local` and `plane` take the landing `merge`: `write` and `try`
refuse `--tracker local --landing pr` and `--tracker plane --landing pr` as bad usage. A project with no valid
config reads its trunk from GitHub with `gh` first. When that read fails, `check` reads the trunk
from `origin` with `git ls-remote --symref origin HEAD`, so a first-time local setup needs no
`gh`; when both reads fail, `check` prints the GitHub line and exits 6. Both `try` and `write` receive the same
resolved selection and configuration options, `--tracker` included.

`check` reads `.celetis.yaml` of the main checkout before its other checks. With an older file,
it converts the file in memory by the rules of
[Schema versions](configuration.md#schema-versions), prints on stderr
`setup: .celetis.yaml: schema <number, or none>: setup converts the file to schema <current>` and
one line for each change, and changes no file; `try` prints the same lines. A field error that
is left after the conversion prints one line for each field, and `check` exits 2. Its output is
one JSON line `{"config":...,"trunk":{"branch":...,"default":...,"named":...}}`. The value `config` is the validated configuration, after the
conversion of an older file, or `null` with no file. The value `trunk` holds the current branch of the main
checkout, the default branch, and the field `trunk` of `.celetis.yaml`, or `null` with no field. A schema-4 file has no `agents.order`.
`check` takes the order from `answers.hosts` of an
[old record that setup moves](#the-migration-of-the-old-record). With no old record, `check` cannot
know the hosts. It exits 0, prints `setup: .celetis.yaml: agents.order: setup writes it from --hosts`
and `{"config":null}`, and the session asks the questions with no default.

When the conversion line is there, the session then reads `<plugin>/config-schema.json`. When the
target is above the plugin copy's number, setup stops before the write. It stops also when the file
is missing or malformed. The update act is `celetis update`, then a new session and setup again.

The hosts question is one checklist of the three agents. Each agent of `config.agents.order` has the
words "wired now", and the question says that setup removes its earlier wiring of an unchecked
agent. With two or more checked agents, the session asks which agent goes first, and with three
also which goes second. In the first of these questions, the first agent of `config.agents.order` has
"first now", when it is checked. A session with no multi-select question shows a numbered list with
the same marks, and the person gives the numbers in priority order. A reply with no whole order gets
the order question. An invocation that names the agents can settle the question.

### The trunk question

`check` stops on a detached HEAD, and when `.celetis.yaml` names a trunk that the main checkout is not
on: `the main checkout is on <branch>, not on <trunk>; switch to <trunk> first`. With no field, on a
branch that is not the default branch:

- When the branch has the lane branch form of an issue or a `prototype/` form, the session asks no
  question. The commands `check`, `write`, and `try` stop with
  `the main checkout is on <branch>, not on <default>; switch to <default> first`.
- When the branch is not on `origin`, `check` stops before any write:
  `<branch> is not on origin; push <branch> first, or switch to <default>`.
- When the branch is on `origin`, `check` exits 0, and the session asks one question before any
  write: wire Celetis on that branch? The default branch does not change. A yes passes
  `--trunk <branch>` to `try` and `write`. A no stops with
  `the main checkout is on <branch>, not on <default>; switch to <default> first`, and writes nothing.

`write` and `try` with no `--trunk` stop with that line too. A `--trunk` value that is not the
current branch exits 2. When the field names the current branch, a rerun asks no question. The
behind and ahead checks compare the local branch with `origin/<trunk>`.

## `setup try`

After the landing, when `.celetis.yaml` has no `worktreeSetup`, the session proposes the
worktree setup. It is a normal `.ts` file relative to the project root, such as
`scripts/worktree-setup.ts`. The session writes it from the manifests, lockfiles, version pins, and
CI workflows of the project. It shows the path and
complete script, each ignored file that the script copies, each
credential path that it does not copy, each tool that each machine needs, and the checks that
the test runs. A `worktreeSetup` that is there, also an empty one, stays as it is, and setup
tests its referenced lane file.

Before the detached wiring test, the product owner approves, creates, and commits the entry and
required helpers on the local trunk in a separate product change. `setup try` and
`setup write --setup-file <path>` require the entry in local trunk HEAD, with an unchanged index
and working file; missing or uncommitted source stops the test. They resolve the option from the
project root of the main checkout and add only the reference. Setup creates, copies, stages, owns, commits, and pushes no
application source to make its test possible. A changed proposal requires another owner source
commit before retry.

Before any wiring write, `celetis --agent <host> setup try --setup-file <path>` takes the exact
reference relative to the project root. It runs the committed file in a test lane,
`.claude/worktrees/setup-try` of the Git top level. The test lane is a detached worktree at the
local trunk plus a commit of the wiring. It is the tree of a new lane after the push. The command
prints the project root in the test lane. There, the session runs the checks of the project, and it checks the import of the package of the project, a clean `git status`, and
the hooks. `setup try` keeps the test lane after its run, also after a failure, and replaces an
existing test lane at its start. After the checks, and when `setup try` prints no path, the
session removes the test lane with `celetis --agent <host> setup try --remove`. A dirty path becomes a proposed `.gitignore` line. A
failure of the base becomes a proposed section `## Baseline of the checks` for `AGENTS.md`,
when `AGENTS.md` states no baseline rule. A proposed script that fails its test goes back to
the proposal; the owner commits each source repair before another detached test. Setup
installs no tool and changes no hook: the report names
each missing tool and each hook that skips its checks in the test lane (ADR-0018). The exceptions
are the two parts of step 6: [the design hook](#the-design-hook) and, after your yes, [the e2e
runner](#the-e2e-runner).

## Domains

When `.celetis.yaml` has no `domains`, the session proposes a list of the product areas of the
project, each with a short text. It asks one question: approve the list, change it, or skip. After
a change, it shows the new list and asks again. With no areas found, setup asks nothing and writes
`domains: {}`. Its report says that the maintainer can fill the field by hand. The approval writes the
list to a temporary file, and `setup write --domains-file <file>` writes it as
`domains`. A skip writes `domains: {}`, so the question does not return. `setup status` names a missing
field as a suggestion ([The two classes](#the-two-classes)). An unreadable or
invalid file exits 2 before any write, with `--domains-file <file>: <the error line>`. When
`domains` is there, setup warns `.celetis.yaml: domains is there; setup leaves it`. Setup does
not own the field: the maintainer edits it by hand. `setup try` takes the option `--domains-file` and reads no file.

## `setup write`

- Setup adds the part of a host only when you choose that host. For Claude Code, the part is the
  required entries in `.claude/settings.json` and imports from existing Claude instruction files.
  For Codex, it is the dedicated `.codex/rules/celetis.rules`. For OpenCode, it is the owned items
  of `opencode.json` and the dedicated `.opencode/plugins/celetis.ts` ([OpenCode
  permissions](#opencode-permissions-opencodejson), [OpenCode
  skills](#opencode-skills-opencodepluginsceletists)). Every host selection creates or refreshes the
  marked Celetis entry pointer in `AGENTS.md`. See [`AGENTS.md`](#agentsmd) for its ownership and
  both relative import forms.
- Setup accepts for `--hosts` an ordered list of one to three distinct hosts of `claude`, `codex`,
  and `opencode`, separated by commas, and it refuses another value. It rejects
  `--default`. The ordered `--hosts` value is the team order of the project. The command
  `setup write` writes it to `agents.order` of `.celetis.yaml` on each run, also over an existing
  value. It never writes `agents.steps`, except the move of `agents.<step>` of a schema-4 file. The command `setup try` writes it to the test lane only.
- The local order of a machine is `agents.order` of `.celetis.local.yaml`. When `setup write`
  changes the team order, it removes that key and prints `setup: removed the local agent order of
  .celetis.local.yaml; agents.order of .celetis.yaml applies on this machine`. The conversion of a file
  with no `schema`, or with a schema below 5, counts as a change, because it writes the first team
  order. The conversion of a later schema does not. The file holds no other key, so the write deletes
  the file. A run that leaves the team order unchanged leaves the local file unchanged. An invalid
  local file stops `setup write` with its path and field. Setup then changes and deletes no file. Setup
  holds the write lock of the order from the reset to the end of the write. A board change in that
  time waits, and a change that is based on the old order then gets a conflict. When the lock stays
  busy for ten seconds, `setup write` stops before it changes a file. After the reset, a local
  exclusion of the machine is set again on the board.
- The command `setup write` deletes a left-over `agents.json` of the Git common directory
  (`<common>/celetis/agents.json`). It prints `setup: removed <path>; .celetis.yaml holds the agent
  order`. Earlier engines kept the local order there.
- Setup writes no launcher, shared entrypoint allow, project `celetis@celetis` enablement,
  generic flow section, ADR starter, or empty lesson catalog. It refreshes current owned wiring
  and removes obsolete owned scopes. A valid recorded object key owns its current value; a dedicated
  whole-file claim owns that file. Manual edits inside those scopes are replaced or removed. Shared
  files retain content outside owned scopes. Differing unowned settings and rules stay unchanged
  with exact path warnings and no new claim. Unrecorded old wiring needs
  [owner review](#review-old-wiring).
- In `.celetis.yaml`, setup owns these keys. They are required `schema` (the schema number of its engine, written as an integer), `tracker` (`github`, `local`, or `plane`), `landing`, and `suite` (with `merge` only). With `plane`, setup also owns the mapping `plane`. With `--trunk <branch>`, or when the field names the current branch, setup owns `trunk` and prints `setup: trunk: <trunk>` ([The trunk question](#the-trunk-question)). It also owns `agents.order`, which it overwrites with the `--hosts` value. It writes no
  other key of `agents`, and it removes none. The conversion from schema 4 only moves `agents.<step>`
  under `agents.steps`. With no file, it makes one with `schema`, `tracker`, `landing`, `agents.order`, and, with `merge`, `suite`. In a
  valid file, it adds missing entries, refreshes recorded owned values, and removes an obsolete
  owned suite for `pr`, while preserving unrelated bytes and values. A differing unowned value
  stays with an exact warning; change that field by hand when the answer is the intended value.
  An unowned suite that blocks `pr` refuses before writes. Setup converts an older file, with a
  smaller `schema` or none, by the rules of
  [Schema versions](configuration.md#schema-versions) in the same planned write and commit, and
  prints each change before its `setup: changed` lines. Setup converts an older file only when the
  plugin copy of the session reads the conversion target or a newer number. A field error that is left after the
  conversion prints `setup: .celetis.yaml: <field>: <message>` and refuses before any write.
  Invalid current configuration still needs owner repair. Each other field stays by hand.
- After your yes, setup adds a missing `worktreeSetup` as a quoted file reference. In an existing
  block file, it is the first key. In a flow mapping, it is the last key. An example is
  `worktreeSetup: "scripts/worktree-setup.ts"`. A new file holds `schema`,
  `tracker`, `landing`, `suite` with `merge`, `agents.order`, and then the reference. The key
  `worktreeSetup`, also exactly `""`, stays product-owned. An existing different value stays
  unchanged with a warning. Change that field by hand when the approved reference is intended. The
  value must read back exactly. Each other value must stay the same outside the planned owned
  edits. If that validation fails, setup stops before any write. Repair the reported field by hand
  first.
- The [lock file `.celetis-lock.yaml`](#the-lock-file-celetis-lockyaml) records the resulting
  owned files and owned parts, and the `release` of the engine that wrote it. The `release` is
  a version `X.Y.Z`, or the full revision of an engine that has no version. It is no config:
  `setup` reads its claims. Setup validates its complete shape and finite wiring scope before using
  any claim. It drops retired
  claims rather than keeping their union. An unchanged committed repeat on the same engine release
  changes no bytes or modification times. Setup compares the value of the lock file, not its bytes. So this also holds
  for a lock file that the formatter of the product laid out. A lock file whose value changes is
  written whole in its own layout, so a product layout of the file is lost at that change.
- The write adds only the parts that you approved: the file reference as `worktreeSetup`, the ignore
  lines, and the baseline section. These three parts are product parts: setup writes each one
  only when it is missing, and the lock file does not list it.
- Setup shows the diff, and it commits and pushes the wiring only after your yes
  ([The wiring on the trunk](#the-wiring-on-the-trunk)). It makes the labels at the write, before
  that question, so a no keeps them.
- With the tracker `github`, `--priority-field` creates the issue field `Priority` after the labels, when
  the repository shows none ([The priority field](#the-priority-field)). The flag has no value. `setup try`
  refuses it as bad usage, and `setup write` refuses it with another tracker.

## The lock file `.celetis-lock.yaml`

Setup records the parts that it owns in `.celetis-lock.yaml` at the project root. Only setup
writes this file, and the push commits it with the wiring. Its first line is
`# Written by /celetis:setup. Do not edit by hand.` It holds no answer and no choice of the
maintainer, and it does not list itself. For example:

```yaml
# Written by /celetis:setup. Do not edit by hand.
schema: 2
release: 1dce34f85ca97cca2764e37bb505c7d68bea8c5b
files:
  - .opencode/plugins/celetis.ts
owns:
  .celetis.yaml:
    keys:
      - [schema]
      - [tracker]
  .claude/settings.json:
    keys:
      - [enabledPlugins, superpowers@superpowers-marketplace]
    items:
      - path: [permissions, deny]
        values: [Bash(gh pr merge*), PowerShell(gh pr merge*)]
  .gitignore:
    lines: [..celetis.local.yaml.*, .celetis.local.yaml, .claude/worktrees/]
  AGENTS.md:
    block: {start: <!-- CELETIS:START -->, end: <!-- CELETIS:END -->}
```

- `files` lists each file that setup owns whole.
- `owns` groups the owned parts by the file that holds them, in the order of the file names.
- `keys` lists each owned key of a JSON or YAML file as the list of its path parts. A part keeps
  each character, also a `.` or an `@`.
- `items` lists the owned `values` of the list at `path`.
- `lines` lists the owned lines of `.gitignore`, `.gitattributes`, or a Claude instruction file.
- `:/.gitignore` is the `.gitignore` of the Git top level, for a project root in a subfolder. Its
  `lines` hold only `.claude/worktrees/`.
- `block` is the marked Celetis block of an instruction file.

Setup reads the file with the strict YAML reader of `.celetis.yaml`. It refuses an unknown field,
an alias, a duplicate key, an unsupported tag, and a part outside its finite wiring scope. The
refusal prints `setup: .celetis-lock.yaml: <field>: <reason>; restore the file from Git or remove it
first`, and setup exits 2 before any write. `setup status` reports a missing or invalid lock file.

### The migration of the old record

Earlier engines kept the record at `.claude/celetis/wiring.json`, in JSON, with the `answers` of
the last run. With no lock file and that old record, `setup write` moves it in the main checkout.
The command `setup try` moves it in the test lane. Both commands do these acts:

- Setup keeps the owned files and the owned parts of the old record. It takes `answers.hosts` as
  the hosts of the last run. A host that the same run drops loses its owned files and parts in
  that run.
- Setup writes the lock file. Then it deletes the old record, and the `.claude/celetis/` folder
  when it is empty.
- It prints `setup: moved the record .claude/celetis/wiring.json to .celetis-lock.yaml`.

An invalid old record stops `setup write` with its path and cause, and setup changes no file. With
a lock file, setup reads no old record and deletes a left-over one. No other part of the engine
reads the old record.

## `setup lane`

After the push step, setup lists each lane worktree that exists and offers to run the script
there with `celetis --agent <host> setup lane <path>`. It does this also after a no or a failed push,
and when no file changed. A lane branch with an older `.gitignore` can then show the new
environment as untracked, and the resolver stops its issue: after the wiring is on the trunk, a
merge of the trunk into that branch brings the ignore lines. Main selects the reference and
the target lane supplies the source. If an older lane lacks the entry or a helper, setup
reports the missing path and requires the owner to bring the committed source into that
lane before retry. It copies no source and performs no automatic merge or fallback.

## Claude permissions: `.claude/settings.json`

Setup adds or refreshes owned Superpowers enablement and direct-merge denies. It writes no
marketplace entry: the pin of the Celetis marketplace lives in the user settings of each machine
(`celetis update --to <ref>` moves it), and a project entry would override it. It removes obsolete
recorded host entries, including an `extraKnownMarketplaces.celetis` entry that its record owns.
When a removed owned key leaves its parent object empty, setup deletes that object. It
adds no shared allow and no project Celetis enablement. A new file holds these bytes:

```json
{
  "permissions": {
    "deny": ["Bash(gh pr merge*)", "PowerShell(gh pr merge*)"]
  },
  "enabledPlugins": {
    "superpowers@superpowers-marketplace": true
  }
}
```

Shared rules keep the direct-merge restriction. The `land` allow is personal:
`mcp__plugin_celetis_celetis__land` in the untracked `.claude/settings.local.json` of each
person. An `issue` allow is optional, and it has a risk.
[Personal landing permission](../README.md#personal-landing-permission) gives the rules, the risk of the
`issue` allow, and their lifetime across an update.

The command checks only the planned project settings. It proves no native policy loading and
no stronger policy that disables automatic updates. Review each enabled or unknown policy
warning and set the effective Celetis policy to false by hand.

Setup writes this file only when an owned value changes, and then it edits the text in place.
Each byte outside the containers that it changes stays: the other members, the white space, the
line breaks, and the end of the file, also a missing final line break. A container where setup
adds or removes a member or an item is laid out again; each kept member and item keeps its own
text, and only the white space between them changes. An owned value that changes is replaced
whole. Each changed container, each replaced value, and each new text get the common JSON
layout:

- A non-empty object has one member per line, one indent unit deeper than the line of its
  opening brace, and its closing brace on a line of its own. An empty object is `{}`.
- An array of scalars is on one line when the whole line fits in 80 columns, with the key before
  it and a comma after it. Else it has one item per line. A tab of the indent counts as two
  columns, and a wide character, for example a CJK character, counts as two. An empty array is
  `[]`.
- An array with an object or an array among its items has one item per line.

The indent unit is that of the first indented line of the file, else two spaces. That unit is a
tab, or one to seven spaces; a longer indent gives two spaces.
New text uses the line break of the file. A new file uses LF and ends with one LF. This is the
layout that Biome 2.5.15 and Prettier 3.6.2 print with their default rules and space indent; a
later version of a formatter can print another layout. Before any write, setup stops when the
file is not valid UTF-8 or when the edited text does not read back to the planned value. Then
repair the file by hand, and run setup again.

The formatter of the product can refuse the text that setup lays out when its rules differ. The
probes of [#292](https://github.com/ddinkov10/celetis/issues/292) observed these cases:

- Another line width, for an array line between the two widths: Biome with `lineWidth` 120
  refuses a deny array that setup splits because its line is 84 columns long.
- A one-item-per-line rule: Biome with `json.formatter.expand` set to `always`, and Prettier with
  `--parser json-stringify`, refuse a new file of setup.
- A tab indent, when no JSON file of setup has an indented line: Biome with its default tab
  indent refuses a new file of setup.

In such a project, format the two files once with the formatter of the product. A later run that
changes no JSON value writes no byte of either file.

## OpenCode permissions: `opencode.json`

Setup owns two items of `opencode.json` in the project root: the direct-merge policy in
`policies` and the Superpowers plugin in `plugins`. A new file holds these bytes:

```json
{
  "policies": [
    {
      "action": "tool.use",
      "resource": "shell:gh pr merge *",
      "effect": "deny"
    }
  ],
  "plugins": [
    "superpowers@git+https://github.com/obra/superpowers.git#522986dabe61efd8bee711a6ffe30df679cf6195"
  ]
}
```

A project policy is a hard deny: OpenCode applies it after the permission rules, so no rule and no
saved approval runs `gh pr merge`. A policy grants nothing. OpenCode evaluates the policies of the
global and the project files in the reverse order, and a system policy outranks all of them
([config](https://opencode.ai/docs/config/)).

The Superpowers item pins the commit of the tag `v7.1.0`. OpenCode does not update a plugin that a
full commit hash pins ([plugins](https://opencode.ai/docs/plugins/)). A `plugins` item is a
Superpowers item when it is a string that starts with `superpowers@`, or an object whose `package`
is such a string. Setup owns the first item whose package is the pin as it is, also in the object
form. When no item holds the pin and the record claims a Superpowers item, setup replaces the one
Superpowers item of the file with the pin string, so an engine with a new pin refreshes it. With two
or more Superpowers items in that case, setup stops before any write; remove the extra copy by hand.
With no Superpowers item, setup adds the pin string. Each Superpowers item that setup does not own
or replace is a product item: it stays, and setup prints a warning for it. The first line is for an
item whose package is the pin, and the second line is for each other item:

```text
setup: warning: opencode.json: plugins: <item> repeats the current form; setup leaves it
setup: warning: opencode.json: plugins: <item> differs from the current form <pin>; setup leaves it
```

`setup status` reports each of these items as a suggestion.

When no item holds the pin and the record claims no Superpowers item, setup claims no plugin item.

Setup edits the file in place, with the layout, the kept bytes, and the stops of
[Claude permissions](#claude-permissions-claudesettingsjson). It also stops when `policies` or
`plugins` is no array. `opencode.json` takes no comment and no trailing comma; OpenCode reads those
only in `opencode.jsonc`. When you select OpenCode and the project root holds
`opencode.jsonc`, setup stops before any write, also when `opencode.json` is there: setup does not
edit JSONC. Move its content into `opencode.json`, or remove it by hand.

When you remove OpenCode from the selected hosts, setup removes each item of `policies` that equals
the owned policy, also a product copy of it, because setup cannot tell the two apart. In `plugins`,
it removes the first Superpowers item whose package equals the claimed item of the record. With no
such item, it removes the one Superpowers item of the file; with two or more, it stops before any
write. Setup deletes an array that this removal empties. When the file then holds no member, setup
deletes the file. Each other product item stays in its array.

Setup writes no other key: no `$schema`, `permissions`, `skills`, `instructions`, or other
`plugins` item. OpenCode reads the Celetis block of `AGENTS.md` without an import. The command
checks only the planned project file. It proves no native policy loading and no plugin install. A
`.opencode/opencode.json` of the project, a global file, or a system file can change the effective
configuration.

## OpenCode skills: `.opencode/plugins/celetis.ts`

OpenCode loads no Celetis skill in a plain session of a project. For that reason, setup writes the
project plugin `.opencode/plugins/celetis.ts`. The file has the bytes of the plugin source of the
engine that runs setup.

At the start of an OpenCode session, the plugin runs `celetis --agent opencode root`. It adds each
skill of the `plugins/celetis/skills` folder of that root. A skill of the person with a Celetis ID
wins in a plain session. In a step session, the `skills` entry
of the session gives the Celetis skills of the engine, and they win.

The plugin needs `celetis` on `PATH`. When it cannot read the skills, it adds none. It then writes
one line to the stderr of the OpenCode server. The line starts with `celetis: the Celetis skills did
not load:`. The plugin skips a skill whose `name` or `description` it cannot read.

With OpenCode selected, setup handles the file as the Codex rules file is handled:

- When the file is absent, setup writes it and owns it.
- When the record owns the file, setup refreshes it to the bytes of the engine, with no warning.
- When the file is unrecorded and has these bytes, setup owns it with no content write.
- When the file is unrecorded and has other bytes, setup keeps it, claims nothing, and prints this
  warning. Remove the file by hand to let setup write its own copy.

```text
setup: warning: .opencode/plugins/celetis.ts differs from the required form; setup preserves it; the owner must review it (plugins/celetis/docs/setup.md, "OpenCode skills: .opencode/plugins/celetis.ts")
```

When git ignores the file, setup stops before any write and prints
`git ignores .opencode/plugins/celetis.ts; make git track it first`. When you remove OpenCode from
the selected hosts, setup removes the file that its record owns.

`setup status` reports an absent file with `no file; setup writes the Celetis plugin of OpenCode`. It
reports a file with other bytes as a suggestion. For a recorded file, the cause is
`differs from the required form; setup refreshes the recorded owned file`. For an unrecorded file,
the cause is `differs from the required form; setup preserves it; repair it by hand`. Setup and
`setup status` read each CRLF line end of the file as LF. So a checkout with `core.autocrlf=true`
gives no finding and no write. A pass with no suggestion proves only the text of the file. It does not prove that
OpenCode loaded the plugin.

## Codex permissions: `.codex/rules/celetis.rules`

Setup creates this file when absent, adopts an identical file without a content write, and
refreshes a file with a validated whole-file claim:

```starlark
prefix_rule(
    pattern = ["gh", "pr", "merge"],
    decision = "forbidden",
    justification = "Use celetis --agent codex land from the main checkout.",
)
```

This shared rule forbids direct merge. The personal rule of `land`, and the optional rule of
`issue`, name the engine, the host, and their sub-command
([Personal landing permission](../README.md#personal-landing-permission)).
Codex matches literal prefixes. A policy-file check does not prove that an active session loaded
the rule. Keep the host sandbox and approval settings.

A differing unowned file stays unchanged with the required direct-merge restriction and obsolete
allows reported for [owner review](#review-old-wiring). Removing Codex from the selected hosts
removes its recorded owned rules file; shared requirements of a remaining host stay. That warning
can accompany the line that no file changed, and it establishes no loaded-policy result. Project rule
loading also needs the native host's project trust.

## `.gitignore`

```
.claude/worktrees/
.claude/settings.local.json
.celetis/scratch/
.celetis/lessons/_pending/
.celetis.local.yaml
..celetis.local.yaml.*
```

For a project root in a subfolder, setup writes `.claude/worktrees/` into the `.gitignore` of the Git
top level, because the lane worktrees are there. It writes the other lines into the `.gitignore` of
the project root. It writes `.claude/settings.local.json` into no file.

`.claude/worktrees/` holds the lane worktrees (`docs/issue-tracker.md`, "What lives on the
issue"). `.claude/settings.local.json` holds the settings of one person for the project.
The file `.celetis.local.yaml` holds the local agent order of this machine
([Agent selection and model setup](configuration.md#agent-selection-and-model-setup)). A write of
the order first writes the temporary file `..celetis.local.yaml.<uuid>`, and then renames it. The
line `..celetis.local.yaml.*` ignores that file, also when an interrupted write leaves it. The two
other folders are the scratch of the steps and the pending folder of the lesson store. A file that
git does not ignore makes a tree dirty too:

- `.celetis/scratch/` holds the working files of the steps. The folders `intents/`, `specs/`, and
  `plans/` hold the drafts, and `ideation/` holds the files of `ideate`. The folder `captures/` holds
  the screen captures and the records of `capture`. The folder `visuals/` holds the visual pages of the
  landed commits, and `verification/` holds the verification reports. The folder `build/<n>/` holds
  the build files of the issue `<n>`. The folder `brainstorm/<id>/` holds the files of one run of the
  mockup server. [Move the old working files](#move-the-old-working-files) gives the move from the old
  folders;
- `.celetis/lessons/_pending/` holds the lesson drafts that wait for the agent curation of the next
  landing, or for `lesson-review`.

## The design hook

The design hook of `impeccable` runs its detector after an edit of a UI file
(`<impeccable>/reference/hooks.md`). On Claude Code, the first part of step 6 of setup runs
`hooks status` and the hook check. It runs `hooks on` only when the check does not pass, for the
product project on the machine that runs setup. The facts below come from
`impeccable` 4.13.1 and Claude Code 2.1.340, on macOS.

Setup prints one line and goes on in each of these cases:

- On OpenCode and Codex, whose host files of the design skill have no item "The hook check"
  (only [`design/claude.md`](../references/procedures/design/claude.md) has it):
  `setup: the design hook step does not run on this host.`
- With no `impeccable` in the skill list, a failed launch, or a CLI that answers
  `Unknown command` for `hooks`: `setup: impeccable is not available; the design hook is not turned on.`
- When the first `state:` line of `hooks status` says `disabled`:
  `setup: the design hook stays off; /impeccable hooks on turns it on.` A hook that you turned
  off stays off, and setup runs no hook check.

Else setup runs the [hook check](../references/procedures/design/hook.md) in the root of the main
checkout. A pass line runs no `hooks on`. The report of step 10 shows that line and each settings
file that it names. A check that does not pass runs `hooks on`, and then the check again. A failed
check is no stop. The report shows the first fail line and the output of `hooks on`. It shows the
second line of the check and each settings file that the line names.

Only `hooks on` writes the files of `impeccable`. Setup edits, stages, and commits none of them:

| File | Owner | What setup does |
| --- | --- | --- |
| `.impeccable/config.json` | The product: the hook state, the detector ignores, and the build path that a world change keeps | When the file is new or changed, the product owner commits it on the local trunk in a separate product change. Before the commit, the owner runs the project's format check on the file; `hooks on` writes its own JSON layout. Setup names an uncommitted file and stops before `try`. |
| `.impeccable/config.local.json` | One person: the hook consent of this machine | `hooks on` adds it to `.git/info/exclude`. Setup proposes its ignore line only when `hooks on` wrote it and Git does not ignore it. |
| `.claude/settings.local.json` | One person, with a project skill | When `hooks on` wrote the file and Git does not ignore it, setup proposes its ignore line. The required lines of [`.gitignore`](#gitignore) hold it too. |
| The account `settings.json` | One person, with an account skill | Nothing: the file is outside the checkout. |

The scope follows the install of the skill:

- With a project skill `.claude/skills/impeccable`, `hooks on` writes only
  `.claude/settings.local.json`. Each command calls the launcher through
  `${CLAUDE_PROJECT_DIR}`. The account settings stay unchanged, also when the account folder holds
  the skill too.
- With no project skill, `hooks on` writes the account `settings.json` in `$CLAUDE_CONFIG_DIR`,
  else in `~/.claude`. Each command holds the absolute path of the launcher on this machine. A copy
  of that file on another machine breaks the hook there.

On macOS and Linux, a lane session reads `.claude/settings.local.json` of the main checkout
([settings](https://code.claude.com/docs/en/settings)). `${CLAUDE_PROJECT_DIR}` stays at
the folder where the session started ([hooks](https://code.claude.com/docs/en/hooks)).

A repeat run of setup runs `hooks status` and the hook check. When the check passes, it runs no
`hooks on`, and a committed `.impeccable/config.json` stays unchanged. When the check fails and the
hook is on, it runs `hooks on` and the check again. A file that Git ignores gets no new ignore line.
The per-machine files are on no trunk. On another machine, run setup, or `/impeccable hooks on` in
the main checkout. Until then, the hook check of the look decision on that machine can print a fail
line with that repair action.

The limits:

- The exit status of `hooks on` is no proof that the hook runs (`<impeccable>/reference/hooks.md`,
  "Flow"). A check pass is the proof that each event has a launcher that exists; it does not run the
  hook.
- In a lane worktree of a project-scope install, `hooks status` printed `not wired` in a probe,
  also with entries in `.claude/settings.local.json` of the main checkout. So the hook check reads no
  `wiring` line.
- The `hooks status` output holds product text, for example an ignore value or an ignore file. It can
  forge a later `state:` line. So the hook check and setup read only the first one, which the tool
  writes before the product text.
- When `hooks on` changes only the JSON layout of `.impeccable/config.json` and no value, setup says
  so when it names the file.
- On macOS, a lab probe (Claude Code 2.1.340) observed a lane session run the command hooks of
  `.claude/settings.local.json` of the main checkout. The probe used a generic hook, not the hook of
  `impeccable`. No run on Linux is observed. There, a pass line rests on the settings page only.
- A session that started before `hooks on` runs the hook only after the host loads the new settings
  (`<impeccable>/reference/hooks.md`, "Flow").
- On Windows, a lane reads its own `.claude/settings.local.json`, not the file of the main checkout.
  No setup run on Windows is checked.

## The e2e runner

An e2e runner lets a lane save a repeatable UI check as a test of the product
([`e2e.md`](../references/procedures/e2e.md)). Step 6 of setup offers the runner `e2e` one time to a
product with a web, Android, or iOS app and no e2e runner
([`E2E.md`](../skills/setup/E2E.md)). The offer comes before the proposal of the worktree setup
script, because that script installs the new packages in each lane. The facts below come from `e2e`
0.26.1.

Setup asks one question. The reply decides:

- **A yes.** Setup runs `npx e2e@latest init` in the main checkout, with the engines of your
  platforms. It shows each new and changed file. Then it proposes the values of your app. For a
  mobile app, it also proposes the devices, the build lines, and the text that the example test
  expects. You name a physical phone; setup never picks one.
- **Not now.** Setup runs nothing and proposes no line. The next setup offers the runner again.
- **A no.** Setup runs nothing. It proposes the line `End-to-end tests: none.` for `AGENTS.md`. With
  that line, setup makes no offer again, and the lanes print nothing about a runner.

A product with another runner and no line about it gets no offer. Setup proposes a line that names
that runner and its run command. When you ask for another runner in the reply, you add that runner and
its line.

You edit, check, and commit the files on the local trunk in a separate product change, before
`setup try`. Setup edits, stages, and commits none of them. After the commit, setup runs
`npx e2e doctor` and the example test one time. A failure is a finding of the report, and it does not
stop setup.

When the install fails, repair the cause and run the install again, or take the files back. Do not
commit the files of a failed install: the next setup then reads the runner as ready.

`init` writes these files:

| File | Owner | What it holds |
| --- | --- | --- |
| `e2e.config.ts` | The product | The targets: the app, and the `device` of a mobile target |
| `tests/example.e2e.ts`. With web and mobile together: `tests/web.e2e.ts` and `tests/mobile.e2e.ts` | The product | The example test. Each mobile example test checks the system Settings app until you change its text |
| `package.json` and its lockfile | The product | The packages of the runner and the script `test:e2e` |
| `.gitignore` | The product; setup owns only its own lines | The ignore lines of the run output |
| `AGENTS.md`, and `CLAUDE.md` with Claude Code | The product; setup owns only its own parts | The line that names the runner |
| `.agents/skills/e2e/`, and the link `.claude/skills/e2e` with Claude Code | The product, from the runner | The skill of the runner |
| `.mcp.json`, with Claude Code | The product | The MCP server `e2e` |

A repeat run of setup makes no offer when `HEAD` has the config. `init` keeps a config and tests that
exist. When the config is new to Git, `.agents/skills/e2e/SKILL.md` decides:

- **The file exists.** An earlier run stopped partway. Setup runs the install command of your package
  manager and asks no question again. Then it goes on with its proposal.
- **The file is absent.** Setup makes the offer, and it runs no `init` before your yes.

A line that names another runner decides before a config of `e2e`. After a no with no committed line,
setup asks again.

**The landing suite.** The e2e tests do not join the landing suite by themselves. To add them, call
the runner from the file that `suite` names ([Fields](configuration.md#fields-and-defaults)). An
example is `npx e2e run --target web --retries 0`. Exit status 0 also covers a skipped test. With the landing
`pr`, add the command to a PR check. A run in the suite makes each landing slower. A run on a
device also needs that device on the landing machine. So a web target costs the least.

The limits:

- The installed version of `e2e` decides which Node it needs. For 0.26.1, it is
  `^22.22.3 || >=24.8.0`. An iOS target also needs Xcode, and an Android target needs
  the Android SDK. A physical iPhone needs a signed build and your signing values.
- On native Windows, `e2e` runs only inside WSL, so setup makes no offer there.
- `e2e` sends anonymous telemetry until you run `npx e2e telemetry disable` on the machine. Setup does
  not run it, because it writes a file in your home folder.
- In Claude Code, each person approves the project MCP server `e2e` one time on each machine.
- No run on Android or on a physical phone is checked.

## The Plane tracker

The third answer of the tracker question is `plane`. Then setup writes the three values of `plane` in `.celetis.yaml` ([Fields](configuration.md#fields-and-defaults)). `setup write` and `setup try` take them as
`--plane-url <url>`, `--plane-workspace <workspace>`, and `--plane-project <project>`. The command refuses all three
flags with another tracker, and it refuses `--tracker plane` without them. The tracker `plane` takes the landing
`merge` only, as the tracker `local` does. The three values are:

- **The server.** The address `plane.url` of the Plane server, with no user, query, or fragment.
- **The workspace.** The slug `plane.workspace`, the part of an item URL after the server address.
- **The project.** The identifier `plane.project`, the letters before the number of an item: `OPS` in `OPS-12`.

Setup owns the key `plane` of `.celetis.yaml`. With another tracker, a `plane` value that setup did not write stops the
write with `plane is unowned and blocks tracker <tracker>; remove plane by hand first`.

**The server version.** Celetis needs Plane v1.5.0 or later. Celetis trusts a comment by its author (`created_by`).
Plane before v1.5.0 takes that author from the request of a guest. So a guest of such a server can write a comment
as another person. Status reports such a server as a stop. The command `setup write` and the start of a run do not
read the version. Only Plane v1.5.1 was checked.

**The key.** The API key of a Plane account is never in a file of the project. The engine reads it only from the
environment variable `PLANE_API_KEY`. The skill never asks for the key, and it never reads or prints it. When a
person pastes the key into the conversation, the conversation holds the key: revoke it in Plane and make a new one.
Set the variable for your login, not for one terminal:

- **Windows.** Open the settings of the environment variables of your account, and add the user variable
  `PLANE_API_KEY`.
- **macOS and Linux.** Add `export PLANE_API_KEY=<key>` to the login file and to the interactive file of your shell. For zsh, these are `~/.zprofile` and `~/.zshrc`. For bash, these are `~/.bash_profile` and `~/.bashrc`. A step session tab gets the login environment, not the environment of the daemon.

A new value reaches no terminal, daemon, or session that runs. Start a new terminal. Then run `celetis --agent <host> daemon stop` and `celetis --agent <host> daemon start` in it. In a Plane project, `daemon start` exits 3 when the variable is not set. `setup write` then stops with no change. A step session whose tab has no
key ends before its agent starts. The default environment policy of Codex removes a variable whose name holds `KEY`, so a Codex
session may not see the key. Codex support is deferred ([ADR-0146](https://github.com/ddinkov10/celetis/blob/main/docs/adr/0146-codex-support-stays-as-it-is-until-the-maintainer-resumes-it.md)),
and nobody checked it.

**The roles.** The account of the key needs the role member. The role member is enough only when each flow label exists in the project. Setup makes a missing label, and an act that needs a missing label stops and names the role admin. A guest is not enough: Celetis does not read the items or the comments of a guest. The account also needs
a view of each project that holds a blocker, because Plane leaves out a blocker that the account cannot view.

**The rate limit.** Plane limits each key to `API_KEY_RATE_LIMIT` requests. The default of the server is
`60/minute`, and the board read of Celetis needs more. Set `API_KEY_RATE_LIMIT=1000/minute` on the Plane server for
at most 200 open items and 5000 items. A read of that size takes about 750 requests (400 + 200 + 150). This number comes
from the code, and nobody measured it. Plane answers a request over the limit with HTTP 429. The engine waits and sends it again, at most 5 attempts. When the wait is over 120 seconds, it stops at once. The printed line names `API_KEY_RATE_LIMIT`.

**The checks of `setup status`.** With `tracker: plane`, status reads the server, the project, and the labels with the
key, and it reads no GitHub host and no `gh` login. It reads the server version one time from `<plane.url>/api/instances/`, and it sends no key with this read. The server and the project come from `.celetis.yaml` of the main checkout, never from the file of a lane. When that file is not valid or has another tracker, status sends no request and reports no Plane finding. When it cannot read the server, it first prints the `Plane:` line of the fault on stderr (the method, the address, and the reason). Each finding follows. The finding of the version comes together with the findings of the project, the role, the states, and the labels. A stop has the exit 3, and a finding of `blocked` has
the exit 6. Each finding, its class, and its remedy:

| Cause | Class | Remedy |
| --- | --- | --- |
| `PLANE_API_KEY is not set; set it for your login, then start a new terminal and the daemon again` | Stop | Set the variable as above. |
| `cannot read the Plane server <url>; correct the fault that the "Plane:" line above names, in plane.url or on the server` | Stop (`blocked`, exit 6) | Read the `Plane:` line, then correct `plane.url` or the server. |
| `the Plane server <url> refuses the key of PLANE_API_KEY; set a valid API key for your login, then start a new terminal` | Stop | Make a valid key (Plane answers 403 for a wrong key), then set it again. |
| `the Plane server <url> has the version <version>; a guest of such a server can write a comment as another person; update Plane to v1.5.0 or later` | Stop | Update the Plane server to v1.5.0 or later. |
| `cannot tell the version of the Plane server <url>; Celetis needs v1.5.0 or later` | Suggestion | Make sure that the server has v1.5.0 or later. |
| `the workspace <workspace> has no project <project> that the account of PLANE_API_KEY can see; correct plane of .celetis.yaml, or add the account to the project` | Stop | Correct `plane`, or add the account to the project. |
| `the account of PLANE_API_KEY needs the role member or admin in the project <project>` | Stop | Give the account the role member or admin. |
| `the project <project> has no state of the group <group>; add one in Plane` | Stop | Add a state of the group `started`, `completed`, or `cancelled` in the project. |
| `the project has no such label; setup makes it`, or `a project admin makes it, or setup runs with the key of a project admin` | Suggestion | Run setup with an admin key, or ask a project admin. |

## The channels

With the field `channels` of `.celetis.yaml` ([Fields](configuration.md#fields-and-defaults)), `setup status`
reads each channel with the key. The entries come from the main checkout. With no entry, it sends no request.

**The key.** The only kind of channel is `azure-boards`. The engine reads its key, a personal access token of
Azure DevOps, only from the environment variable `AZURE_DEVOPS_EXT_PAT`. One key serves each entry. The key is in
no file of the project, and the engine prints it nowhere.

**The report.** Status prints the ID of the account of the key and the `account` of each entry, so that you see a
wrong ID:

```text
setup: channel: account of the key: <ID>
setup: channel: <name>: account <ID, or "of the key">
```

Each channel finding is a suggestion, so it stops no work and changes no exit:

| Cause | Remedy |
| --- | --- |
| `AZURE_DEVOPS_EXT_PAT is not set` | Set the variable for your login, then start a new terminal. |
| `Azure answered HTTP <status>` or `Azure gave no answer`, for the account | Make a valid token for the organization of the entries. A wrong token gets HTTP 302. |
| `the account of the key has no name` | Make sure that the token is from the account of a person. |
| `cannot read its project` | Correct the `url` of the entry, or give the account access to the project and its work items. |

## The labels

The flow uses the fourteen labels of `docs/issue-tracker.md`, "Labels". With the tracker `local`, setup
makes no label and `write` needs no `gh`. With the tracker `plane`, setup makes each missing label with the key and the role
admin ([The Plane tracker](#the-plane-tracker)). With GitHub, setup makes each label that the
repository does not have, with the description and the color of `labelStyles` in
[`engine/lib/setup/labels.ts`](https://github.com/ddinkov10/celetis/blob/main/engine/lib/setup/labels.ts).

The engine also makes a missing label when a write adds it ([the labels](issue-tracker.md#labels)).
So a missing label, `hold-landing` included, is a suggestion of `setup status` and stops no work.

GitHub gives a new repository three of them (`bug`, `enhancement`, and `wontfix`), and their
descriptions are the ones of GitHub. A label that is there keeps its color and its description.
When another process makes a label between the list and the create of setup, GitHub refuses the create as a label that exists, and setup takes the label as it is and goes on.
Setup ignores the case of a name: when the repository has `Bug`, setup makes no `bug`, and it
prints a warning. The command `setup status` reports that label as an `invalid` stop. The engine cannot
read the label, and only a person can rename it. Plane keeps `bug` and `Bug` as two labels. Setup and the engine use only the exact name. A label that differs in case counts as missing, and setup makes the exact label.

## The priority field

With the tracker `github`, the priority of an issue is the issue field `Priority`
([The priority](issue-tracker.md#the-priority)). Setup needs no such field: without it, each issue counts as
Medium. The field belongs to the account, not to one repository, so each repository of the account can use it.
Only `setup write --priority-field` creates it. The created field is a single-select field with the options
Urgent, High, Medium, and Low.

With the tracker `github`, the skill `setup` runs `setup status` before `write`. It asks one question in two cases:

- The line for the field says that the repository shows no such field.
- The project had no tracker `github` before this run, so status did not read GitHub.

The question says that each repository of the account gets the field. The skill adds the flag only after a clear yes.
In each other case it asks nothing: the field is there, it lacks an option, or `gh` cannot read the fields.

`setup write` reads the field after the labels:

| The state of the field | What `setup write` does |
| --- | --- |
| The four options are there | It prints nothing. |
| An option is missing | It prints a warning with the missing options. It never changes a field that exists. |
| `gh` cannot read the issue fields | It prints a warning, and it creates nothing. |
| No field, and no flag | It prints nothing. |
| No field, and the flag | It creates the field, and prints `setup: made the issue field Priority` and the steps to pin it. |
| The creation fails, and the field is there at the next read | It takes the field as it is, and prints the steps to pin it. |
| The creation fails, and no read shows the field | It prints one warning with the repair. |

No row changes the exit, and the wiring continues. When GitHub gave no clear refusal, the field can exist
after a failed creation. The warning then says to run `setup status` before you try again.

- **The scopes.** Only the owner of a personal account, or an administrator of an organization, can create the
  field. The token of `gh` needs the scope `user` for a personal account, and `admin:org` for an
  organization. Setup runs no `gh auth` command. The warning gives the two commands:
  `gh auth refresh -h <host> -s user` and `gh auth refresh -h <host> -s admin:org`.
- **The steps by hand.** Open the GitHub settings of the account, "Planning", "Issue fields", "New field".
  Select "Single select", name the field `Priority`, and add the four options.
- **The visibility.** GitHub gives a new field the visibility `RESTRICTED`. A token that does not see the
  field reads no priority.
- **The pin.** No GitHub API pins a field. Open the GitHub settings of the account, "Planning", "Issue fields",
  `Priority`, and the pencil of "Pin to types". Select "Issues without a type" and each issue type, then
  save. A field with no pin works, but the sidebar of an issue shows it only through "Add field".
- **The limit.** An account holds at most 25 issue fields. At that limit, the creation fails.

## `AGENTS.md`

The plugin names a role, and the `AGENTS.md` of the project names the thing. It names:

| What `AGENTS.md` names | Who reads it |
|---|---|
| **The verify gate:** the one fast check of a change (lint, format, syntax, config, and a project's unit checks), and how to read the result | `plan`, `implement`, `verify`, `chore`, `hotfix`, `quick`, and `guide` say "the verify gate of the project", and `celetis --agent <host> land` names it in a refusal |
| **Optional verification instructions:** a short pointer to a project document's feature-map section or an existing index of documented user flows | `plan`, `implement`, and `verify` read the index and only relevant recipes (`references/procedures/verification-recipes.md`) |
| **The full suite** is no line of `AGENTS.md`: with the landing `merge`, `suite` in `.celetis.yaml` names the file that runs each test, and `land` runs it at the tip that it lands. With the landing `pr`, the CI of the lane PR runs it | `land`, which `verify`, `chore`, `hotfix`, and `quick` run (`references/procedures/landing/landing.md`, "Step 3: the landing") |
| **The architecture and the traps:** the shape of the project in the root file, and the traps of each subsystem in the `AGENTS.md` of its folder. They are the domain knowledge: the plugin has no domain skill (ADR-0006) | `specify`, `bug`, `hotfix`, `plan`, `chore`, and `quick` |
| **The design document and the look decision,** in a project with a UI, name two facts. One is the kind of the product, with each difference from its default row in `references/procedures/ui/platform-rows.md`. The other is how a session starts the product with live data for the variants. On the web, that is the UI command, or the page files of a static UI (`references/procedures/ui/platform-rows.md`, "The UI command"). The design document is `DESIGN.md` at the root of the product, which `impeccable` and `prototype` share, so `AGENTS.md` does not name it. A look decision is each change to what a person sees on screen or to how the screen behaves | `prototype` (`references/procedures/ui/ui.md`), which `specify` and `bug` follow; the two items "Prototype" of `docs/issue-tracker.md`, in "What lives on the issue" and in "Branches, PRs, merge" |
| **The installed version of a dependency:** how a session reads it, and the documents that an installed package ships | `references/procedures/docs-lookup.md`, which `specify`, `plan`, `bug`, `hotfix`, `chore`, and `quick` cite |
| **The lesson tags:** the tags of the project, for example the names of its subsystems and technologies, that a lesson can carry beside the controlled list of the plugin. A new tag goes here in the same change as its lesson | `lesson` and `lesson-review` (`references/procedures/lesson-format.md`, "The Tag Vocabulary") |
| **The product flow:** project-specific landing rules, deployment facts, and acts that only the maintainer does, when more than one step needs them | Each session, also a step session |

Setup creates a missing or empty `AGENTS.md` with one marked `## Celetis` block. It appends the
block to an unmarked file and refreshes an existing block. This short pointer directs a new
request with no recorded intent or lane to `celetis:intake`, honors an explicitly requested
Celetis skill, and follows the current step of an existing issue. It generates no project facts,
empty sections, or generic flow procedures. Product instructions stay by hand, except for an
approved baseline section (ADR-0061).

The delimiters are the exact, case-sensitive standalone lines `<!-- CELETIS:START -->` and
`<!-- CELETIS:END -->`. Inline mentions do not count. Complete delimiter lines are reserved even
inside Markdown examples, so show them inline when documenting them. A missing, duplicate, or
reversed delimiter refuses during planning, before project files or tracker labels change.

A valid pair authorizes replacement from the start marker through the end marker, even without
a wiring record. Edits inside the pair are replaced; put project instructions outside it. Setup
preserves every byte outside the pair, including the end marker's following newline. Replacement
uses the start marker's LF or CRLF convention. Appending uses the first existing line ending, or
LF when none exists, and adds only the separator needed for a blank line. New files end with one
LF. An unchanged block is not written again, so its modification time stays unchanged.

The lock file stores `block: {start: <!-- CELETIS:START -->, end: <!-- CELETIS:END -->}`
under the actual instruction destination. Setup claims no whole instruction file, even on
creation. Retired claims are removed from the resulting record. An approved baseline is added
after the managed block transformation, outside its ownership; an existing baseline keeps its
collision warning. Each byte outside the block stays unchanged and is product content.

The plugin has no role for the deployment of a project. That is a product fact. When more than one step
needs it, it also goes into `AGENTS.md`: a lane ends when the change is on its lane base.

With Claude selected, setup adds the correct relative import to
each existing regular Claude instruction file: `@AGENTS.md` in root `CLAUDE.md`, and
`@../AGENTS.md` in `.claude/CLAUDE.md`. Imports resolve from the containing file
([Claude Code memory documentation](https://code.claude.com/docs/en/memory)). Setup creates no Claude instruction file just for an import, except in a project root in a subfolder.
There, setup creates a missing `CLAUDE.md` with only `@AGENTS.md`. A wrong existing
unowned import stays unchanged and gets an exact manual action. Obsolete recorded imports are
removed. Codex-only setup adds no Claude import.
Direct native loading depends on the host's instruction precedence and settings. Generated files
and imports do not prove that a fresh host session loaded them.

Setup preserves supported instruction links without a write through a link. A Claude instruction
file that links to `AGENTS.md` needs no import. When `AGENTS.md` links to a regular root or nested
Claude instruction file, the block and any approved baseline go into that real in-project file.
The marker entry names that destination, and setup adds no self-import. An unrelated `AGENTS.md`
link refuses; an unrelated Claude instruction link stays unchanged with an owner-review warning.

## The stores

Three rules give each output of Celetis its place in a product project:

1. A record that the product owns and people read lives at the conventional path of the product.
   The ADR store stays `docs/adr/`.
2. A store that the engine owns lives in `.celetis/` at the project root. The engine
   owns a store when an engine command defines its format, validates each file, and refuses a file
   that it does not know. The lesson store is the one such store: `.celetis/lessons/`. Only that
   folder is the store: a file of the product beside it in `.celetis/` is not refused.
3. The scratch of the steps lives in `.celetis/scratch/`, and git ignores it. The wiring keeps its
   paths. The wiring is each wiring file that this document names, with the config
   `.celetis.yaml` and the setup lock file `.celetis-lock.yaml` among them. The lane worktrees stay
   in `.claude/worktrees/` of the Git top level. An engine command validates the config and the setup lock file too. Each is
   one file, not a folder of records.

Git must not ignore `.celetis/lessons/`. With an ignore rule that covers it, for example
`/.celetis/`, an apply of a review in a lane exits 6 with `cannot commit the lessons:`, rolls back,
and keeps the proposal, so no lesson becomes active.

Setup creates no store, starter README, template, or empty catalog. Store writers create only the
paths that their first record needs:

- `record-architecture-decisions` reads generic guidance and the template from the plugin, plus
  product policy named by `AGENTS.md`. It creates `docs/adr/` with the first numbered record.
  Existing product ADR guidance and templates remain product content. The input `migrate` of the
  skill migrates a store of chained records to current records, in an interactive session.
- A review that activates a lesson creates `.celetis/lessons/` when needed, in the checkout where
  the review runs. It writes no catalog. Superseded records remain as history.
- Capture creates only a pending proposal and queue row in the main checkout's
  `.celetis/lessons/_pending/`, also when the task runs in a linked worktree. Grounding reads the
  rules of the active lessons from the lane's own checkout with `lesson-store index`. A plan
  carries the path and the title of each applicable lesson.
  At each task and repair boundary, also the final review and re-entry, `lesson-store rule` reads
  the current rule of each carried lesson in the task checkout. Superseded or retired rules drop
  out. The boundary reads the lessons that changed since the plan with `lesson-store index --since`; "Refresh" of `plugins/celetis/references/procedures/task-lessons.md` gives the cases of a whole read. A
  missing lesson or a rule that conflicts with the approved scope stops the task or repair for a
  decision. Missing stores cause no bootstrap write.
- Ordinary chats use native skill discovery for substantive corrections and repeated failed
  repairs. Workflow steps use the same bounded capture procedure at correction, repeated-fix,
  and pre-stop checkpoints. Explicit save requests also produce pending proposals. Each turn
  handles at most three proposals, with one per distinct incident; further incidents are deferred.
  Children report evidence to the coordinator, who owns the write. A blocked capture reports
  its cause once and leaves independent task work running. It grants no extra repair attempt.
- A recurrence retains the examined rule digest and available task evidence. Its diagnosis
  separates missing retrieval, a violated rule, incomplete guidance, failed enforcement, and
  unknown cause. Conflicts remain proposals for review. A proposed check names one check in code. It
  needs no separate authorization. A landing opens its issue only when the newest review names three
  or more incidents of the lesson. The lane of that issue authorizes and checks the work. A rule that
  needs judgment states why it stays text.
- After an update, a project with a lesson store can get check issues when later reviews add a list. A
  landing on the trunk opens at most one, and it opens none while three are open
  ([The check of a repeated mistake](workflow.md#a-landing)). A lesson from before the update has no
  list `incidents`, so no landing opens its issue until a review adds the list. An older engine refuses
  a lesson with the list. So each computer of a project needs the update.
- `references/procedures/lesson-format.md` gives the lesson files, the pending folder and its ignore
  file, the lock of `lesson-store`, and its recovery.
- Each agent landing curates the queue first, in the lane. One fresh reviewer child decides at most the five oldest proposals by the reviewer rules of `references/procedures/lesson-curation/lesson-curation.md`. The lesson commits of that child land with the lane. No human approves these decisions. A curation
  failure keeps the decisions applied before it, leaves the other proposals pending, and the
  landing runs. There is one exception. While a check issue has no record, `land` refuses it. A
  retired lesson with no active replacement needs no record. The skill `lesson-review` is your
  optional review. It can promote, edit, merge, supersede, retire, or reject selected records. It
  shows the exact snapshot before your approval, and changed inputs require a new review. Each result
  keeps its origins, incident evidence,
  uncertainty, and review history. In a linked checkout, `lesson-store apply` commits only the
  live lesson paths on the lane branch, before the proposals leave the queue. In the main
  checkout it leaves the Git index unchanged.

An existing unreadable or malformed store is an error. Its failed read is not an absent store.
Existing records, catalogs, guidance, and templates stay unchanged unless the relevant writer or
owner explicitly changes them.

## Review old wiring

Setup reconciles valid recorded scopes in the active product checkout. It refreshes current
owned requirements and removes obsolete owned entries, including edits within owned keys and
dedicated files. It preserves differing unowned values and old unrecorded wiring with exact
warnings. Installation and update remain separate explicit operations. The marked `## Celetis`
entry pointer retains its bounded marker authority, even without a record.

1. Review the complete setup diff, including deleted paths, new files and JSON formatting.
   The resulting record contains current ownership only. An unresolved wiring warning prevents a
   claim that the wiring is current.
2. Review these candidates against the required forms above:

   - Old `permissions.allow` entries for `scripts/celetis`, `./scripts/celetis`, or broad `celetis`
     calls in `.claude/settings.json`, and obsolete entrypoint allows in
     `.codex/rules/celetis.rules`. Keep the direct-merge restriction. Personal `land` and optional
     `issue` rules stay explicit and local.
   - Project `enabledPlugins.celetis@celetis` in `.claude/settings.json`. The supported Celetis
     installation is user-scoped. Keep Superpowers and other plugins and product settings.
     Review effective automatic-update policy separately.
   - An unrecorded `extraKnownMarketplaces.celetis` in `.claude/settings.json` or
     `.claude/settings.local.json`. It overrides the marketplace pin of the user settings, and
     `celetis update` stops while it differs from the pin. Remove it by hand; `setup status`
     reports it.

3. The owner reviews unowned removals in a separate product change. Keep every unreviewed unowned
   entry. Existing generic ADR files and populated stores stay product content and need independent
   owner review. Commit repairs before another setup run so the tree meets its preflight
   requirements.

The existing `setup try` and `setup write` share the reconciliation plan; there is no separate
cleanup command. One final commit-and-push question covers all shown additions, replacements
and removals. A local desktop configuration stays product content.
The line that no file changed describes only the diff. With any unresolved wiring or policy
warning, it establishes neither current wiring nor native policy loading. Keep each exact warning
and its manual action in the report.

## Move the old working files

Earlier versions of Celetis kept the working files in `docs/superpowers/` and `.superpowers/`. Celetis
now keeps them in `.celetis/scratch/`, and you move the old files by hand. Do it while no step runs
in the checkout.

For the main checkout, use this order:

1. Update Celetis.
2. Run the command below at the root of the main checkout.
3. Run `/celetis:setup`. It replaces the old ignore lines that it owns with `.celetis/scratch/`. Setup stops
   with exit 3 while the main checkout holds an untracked file that only these lines hide. It changes
   nothing, and it lists the files.

For an open lane, use this order after the new ignore line is on the trunk:

1. Merge the trunk into the lane branch. The merge brings the new ignore line.
2. Run the command below at the root of the lane worktree.
3. When `.celetis/scratch/build/<n>/progress.md` exists, change the plan path in its first line to
   `.celetis/scratch/plans/<n>.md`.
4. When that file exists for a feature or a bug, do the act of
   [A build in progress](upgrade-to-v4.md#a-build-in-progress).

Run the command in Bash. On Windows, use Git Bash.

```sh
move() {
  git ls-files -z -o -- "$1" ${3:+"$3"} | while IFS= read -r -d '' f; do
    t="$2/${f#"$1"/}"
    if [ -e "${t%/}" ] || [ -L "${t%/}" ]; then echo "kept: $f"; continue; fi
    mkdir -p "$(dirname "$t")" && mv -- "${f%/}" "${t%/}"
  done
  [ ! -d "$1" ] || find "$1" -depth -type d ! -path '*/.git/*' -exec rmdir {} \; 2>/dev/null
}
move docs/superpowers .celetis/scratch
move .superpowers/sdd .celetis/scratch/build
move .superpowers .celetis/scratch ':!.superpowers/sdd'
```

- It moves each file that git does not track, also an ignored file. A tracked file stays.
- It overwrites no file. When the new path exists, the old file stays and the command prints
  `kept: <path>`. Compare the two files, then move or delete the old file by hand.
- A failed move prints an error, and the old file stays.
- It removes only empty folders. A second run is safe.

In an open lane, and in another clone that pulls the new ignore line, no command checks for old files.
The new ignore line does not cover them. An old file that no other ignore rule covers makes its
checkout dirty. A dirty main checkout stops each issue, and a dirty lane stops its own issue. Without
the move, the board shows no visual page for an old landing.

## The wiring on the trunk

The wiring must be on the trunk of `origin` before the first lane. A lane branch starts at its lane base on `origin`.
The lane base is the trunk, unless the issue names another branch. A named base needs the same wiring before its first lane. A file that is not on that branch is in no lane worktree: `.celetis.yaml`,
including a custom part and the worktree setup. A file that git does not track also makes the main
checkout dirty, and the resolver then stops each issue.

Setup stops before any write when the index holds a staged change, or when an affected setup path
has an uncommitted change, including a planned deletion. It also stops while a retired ignore line
hides an untracked file of the main checkout ([Move the old working files](#move-the-old-working-files)).
Validated obsolete owned paths are in the
plan and commit; starter documents stay product content. Setup stages only validated planned wiring
paths and excludes unrelated product changes. After a failed write, the report shows the failing
path, `git status --short`, the complete diff of each changed or deleted setup path, and every new
setup file in full. Partial writes need owner review and a commit or restore before retry; setup
claims no success and makes no automatic push. After a successful write, setup asks one question:
commit and push to the trunk of `origin`? The trunk is the field `trunk` of `.celetis.yaml` that the
write left, else the default branch.

- On a yes, setup commits the files that it changed, with the subject
  `chore(celetis): wire the project for the celetis lanes`, and it pushes the trunk. The push also
  carries each commit of the local trunk that is ahead of `origin`, and setup names them before it
  asks. When `origin` refuses the push, setup stops with the message of git, and the commit stays
  on the local trunk. A later run of setup pushes it after you fix the cause. When the trunk
  refuses direct pushes, push the setup commit to a branch, land it through a PR, and then run
  `git pull --rebase` on the local trunk. After a squash landing, a pull with a merge keeps the
  setup commit ahead of `origin`, and the next push is refused again.
- On a no, the files stay uncommitted in the main checkout, and the resolver stops each issue until
  you commit or drop them.

Commit each change that you make by hand on the trunk too, and push it: for example a custom part
in `.celetis.yaml`. The `.celetis.yaml` file needs LF line endings on each host. Setup adds
`.celetis.yaml text eol=lf` and `.celetis-lock.yaml text eol=lf` to `.gitattributes`. When
the index holds `.celetis.yaml` with CRLF line endings, setup stops before any write: convert the
file to LF and commit it first.
