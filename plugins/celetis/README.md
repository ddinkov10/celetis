# celetis

`celetis` is a general agent harness with required automation for Claude Code and Codex TUI/CLI. The
shared flows also allow manual or inline invocation in the Codex desktop app. It takes a request from free text to a change on the lane base through one issue. The issue is on GitHub, in the local tracker, or in Plane. The steps are the intent, the lane, the spec, the plan, the build, and the landing. The issue is the state store: each result goes onto the issue,
and each hand-off reads the issue again.

Codex remains opt-in while its required CLI workflow acceptance is incomplete. Open sessions have no
immutable-resource or automatic skill-reload guarantee (ADR-0028). Desktop automation is optional
([Acceptance status](docs/workflow.md#acceptance-status)).

The repository holds the plugin in `plugins/celetis/` and the engine beside it. They reach a machine
in two forms:

- The plugin of each host gives its sessions the 41 skills ("The skills"), the procedure modules,
  the principles, the entry hook, and the documents. The step text of a run is `step-prompt.md`.
- The engine is the folder `engine/`, with its entry `engine/celetis` ("The commands"). It runs each
  command, also the daemon and the board. The daemon gives each step session a facts header and the
  step text. The maintenance scripts are in `scripts/`.

The plugin declares the contract version that it needs, and the engine declares the versions that it
serves. A step session starts only when the engine serves that version.

There are two kinds of repository:

- The **plugin repository** is this one, `ddinkov10/celetis`. It is public, and it is also the
  marketplace `celetis` with one plugin, so the id of the plugin is `celetis@celetis`.
- A **product project** is any repository that uses the plugin. This repository also runs its own
  lanes on its own installed plugin and engine.

A product project holds no Celetis launcher, runtime source, skill, or document of the harness. It
holds only what is its own:

| Part | Place in the product project |
|---|---|
| The host wiring | Claude: `.claude/settings.json`. Codex: the installed plugins and trusted `.codex/config.toml` and `.codex/rules/`. OpenCode: `opencode.json` and `.opencode/plugins/celetis.ts` ([setup document](docs/setup.md)) |
| The config | `.celetis.yaml` |
| The record of setup | `.celetis-lock.yaml` |
| The worktree setup | `worktreeSetup` in `.celetis.yaml` |
| The custom parts | `custom.<skill>` in `.celetis.yaml`, one string for each skill that needs one |
| The product facts and Celetis entry pointer | `AGENTS.md` |
| The stores | `docs/adr/`, the decision records that the product owns, and `.celetis/lessons/`, the lesson store that the engine manages ([setup document](docs/setup.md#the-stores)) |
| The constitution | `CONSTITUTION.md`: the purpose, the ranked goals, the hard limits, and the non-goals of the product, which `/celetis:constitution` writes and amends |

[The setup document](docs/setup.md#what-a-product-project-holds) gives the rules of this split, and
what setup writes, owns, preserves, and reports.

The documents:

- [Setup document](docs/setup.md): what `/celetis:setup` writes, owns, preserves, and reports.
- [Workflow document](docs/workflow.md): what a person and a session meet in a run.
- [Configuration document](docs/configuration.md): `.celetis.yaml`, the agent order of
  `.celetis.yaml` and `.celetis.local.yaml`, and the operation values.
- [Install and update document](docs/install-and-update.md): the requirements in detail, what the
  engine install makes, and the rules of `celetis update`.
- [Compatibility promise](docs/compatibility.md): what an update inside a major version keeps working.
- [Command manual](docs/commands.md): the commands, the exit classes, and the other programs.
- [Engine document](https://github.com/ddinkov10/celetis/blob/main/engine/README.md): the daemon,
  the runs, the queue, and the event record.
- [Board document](https://github.com/ddinkov10/celetis/blob/main/engine/board/README.md): the agent
  board.
- [Scripts document](https://github.com/ddinkov10/celetis/blob/main/scripts/README.md): the verify
  gate and the maintenance scripts.

## Requirements

[The install and update document](docs/install-and-update.md#requirement-details) holds each
requirement in full.

- macOS, Linux, or native Windows for the daemon. The engine installs from Git Bash on Windows, and
  runs from Git Bash, PowerShell, and `cmd`
  ([Acceptance status](docs/workflow.md#acceptance-status)).
- The selected host CLI: Claude Code 2.1.299 or later, or Codex CLI 0.162.1 or later. These versions
  are a floor, not proof of the full workflow ([Acceptance
  status](docs/workflow.md#acceptance-status)). Claude Code 2.1.354 or later is recommended, for
  Opus 5.6 and Sonnet 5.6. On Windows, an npm `.cmd` or `.bat` shim of the
  host is refused with exit 3 and a line that names the file.
- `gh` (logged in), Bun 1.4.4 or later, `git` 2.31 or later, and the engine `celetis` ("First
  install") on `PATH`. No jq or Perl runtime is needed. On macOS and Linux, the engine starts Bun
  through `env -S`, which busybox `env` lacks.
- With the tracker `plane`: a Plane server of version 1.5.0 or later (only 1.5.1 was checked). The person sets the variable `PLANE_API_KEY` in the login environment ([The Plane tracker](docs/setup.md#the-plane-tracker)). `gh` is needed only for the landing `pr`, which `plane` refuses. A Plane project needs no `gh`.
- Git credentials for GitHub that need no prompt for an https URL: a credential helper, or a
  `url.<ssh>.insteadOf` rule and an ssh key. The first install and `celetis update` read the public
  plugin repository through its https URL.
- Access to the npm registry, or to the registry of your Bun configuration, when the Bun cache does
  not hold the locked packages of the engine. The first install and `celetis update` install them
  from it; an offline update with a cold cache stops with exit 6.
- Superpowers, installed and enabled on the selected host: the lanes call its `superpowers:*`
  skills.
- The commands of a lane use only the REST API of GitHub (`gh api`). The exception is
  `issue <n> priority`: it also uses GraphQL, and it exits 6 where a proxy refuses GraphQL. The
  board and the auto mode of the daemon also use GraphQL.
- The branch of the main checkout is current. After each landing, `celetis --agent <host> land`
  moves it, and with the landing `merge` it first fast-forwards a clean main checkout that is only
  behind `origin/<lane base>`. A main checkout on the lane base with uncommitted work, or with commits that
  `origin/<lane base>` lacks, is a refusal with exit 6. After a merge by other means, run `git pull`
  in the main checkout.
- For Codex children with model tiers, the profile and the runtime allowlist of
  `docs/capability.md`.
- For a look decision and a visual bug: `gh` 2.99.0 or later on github.com, and the capture tool of
  the platform row (`references/procedures/ui/captures.md`). A Claude Code cloud session needs no
  `gh` 2.99.0 for the captures (ADR-0139 of the plugin `celetis`). The `impeccable` path also needs
  the `impeccable` skill. When the product has no `PRODUCT.md` or no `DESIGN.md`, the look decision runs
  `init` or `document` with the maintainer (`references/procedures/design/product-files.md`). With no
  `impeccable`, a look decision takes the hand-built path with the quality bar of the plugin
  (`references/procedures/ui/quality-bar.md`).
- The two browsers of the Verify scenarios, the captures, and the design review are Playwright MCP
  servers. A scenario that is an e2e test uses the headless browser of the e2e runner instead. The
  server `playwright` is the background browser, with `--isolated` and `--headless`. The
  server `playwright-window` is the window browser, with `--isolated` and no `--headless`. The plugin
  installs and configures neither
  (`references/procedures/browser/browser.md`, "The two browsers"). Each machine adds them as "Each machine:
  Claude Code" and "Each machine: Codex only" say.
- Optional tools, which a session checks for and never installs: the skill `security-audit` for the
  security review of a trust boundary, a code-search tool and a web fetch tool for the research of a
  UI component, and the skill `modern-web-guidance` for a web UI. A missing tool is a recorded
  limit, and the lane goes on. The install commands are in the details.
- Optional, for a web, Android, or iOS product: an e2e runner. Only `/celetis:setup` installs one,
  after your yes ([The e2e runner](docs/setup.md#the-e2e-runner)).
- On macOS, herdr-core 0.1.19 (`hc`) with its running server, and the open window of the Herdr app
  0.1.18 (`herdr-app`), for each run and for the board (ADR-0058, ADR-0062).
- For the board: a Chromium browser.

[The engine document](https://github.com/ddinkov10/celetis/blob/main/engine/README.md#requirements)
gives the requirements of the engine, and [the board
document](https://github.com/ddinkov10/celetis/blob/main/engine/board/README.md) gives the
requirements of the board. The [configuration document](docs/configuration.md) gives the repository
schema and the commands that install Bun.

## Wire a product project

### First install

Install the engine `celetis` one time on each machine. A machine follows a release or a branch.

For a release, run this command in a normal terminal, or in Git Bash on Windows:

```sh
bunx celetis@latest install
```

The command runs the newest package of `celetis`, which installs its own version into a version
folder. The `bunx` cache is never the installed engine. `BUN_CONFIG_REGISTRY` selects the registry,
and the default is `https://registry.npmjs.org`. The install checks the sha512 integrity of the
package, and that `refs/tags/v<X.Y.Z>` of `https://github.com/ddinkov10/celetis.git` is at the
revision that the package names. A failed check changes nothing.

For a branch, run this command:

```sh
celetis_tmp="$(mktemp -d "$HOME/.celetis-install.XXXXXX")" &&
  git clone --quiet https://github.com/ddinkov10/celetis.git "$celetis_tmp/celetis" &&
  test -f "$celetis_tmp/celetis/engine/bun.lock" &&
  bun install --cwd="$celetis_tmp/celetis/engine" --frozen-lockfile --production --ignore-scripts &&
  BUN_RUNTIME_TRANSPILER_CACHE_PATH=0 DO_NOT_TRACK=1 bun --no-env-file --no-install --config=/dev/null --no-macros "$celetis_tmp/celetis/engine/celetis" install &&
  rm -rf "$celetis_tmp"
```

The clone goes into a new folder in your home folder, not into `/tmp`: Bun reads packages from each
folder above `engine/`, and on Linux other users can write to `/tmp`.

`celetis install` from a checkout installs the revision of that clean checkout, here the trunk of
`ddinkov10/celetis`. The checkout, also a linked worktree, must be on a branch, with no uncommitted
changes. The install refuses a detached checkout, also at a release tag, and exits 3. The URL of the
clone is the source of the engine, and the branch of the checkout is its ref. `celetis update` moves
the engine to the head of that branch of that source.

When an install refuses because of an entry or a folder, it changes nothing, and its error names
that entry or folder: move it away, then run the install again.
[The install and update document](docs/install-and-update.md#the-engine-install) gives each entry
that the install makes, which version folders it keeps, and the refusals.

`celetis --version` prints `<X.Y.Z> (<full revision>)` for the engine of a release, and the full
revision for the engine of any other commit.

On a machine that follows a release, add the marketplace of each host at the same release tag:
`claude plugin marketplace add https://github.com/ddinkov10/celetis.git#v<X.Y.Z>` in "Each machine:
Claude Code", and the `--ref v<X.Y.Z>` form of "Each machine: Codex only".

`<base>` is `CELETIS_HOME` when that variable is not empty, else the home folder; set it for each
process that runs `celetis`. The engine refuses a `CELETIS_HOME` that is not an absolute path, and
the install then exits 2. On macOS and Linux, the install puts the link `<base>/.local/bin/celetis`.
On Windows, it puts the shims `celetis` and `celetis.cmd` in `<base>/.local/bin/`.

`~/.local/bin` (`<base>/.local/bin`) must be on `PATH` in a terminal, in the Bash tool of Claude
Code, and in Codex. When it is not, the install says so and names the folder. An app that starts
from the desktop reads the `PATH` of the login shell or the user `Path`, so add the folder there
too:

- zsh: add `export PATH="$HOME/.local/bin:$PATH"` to `~/.zprofile` and to `~/.zshrc`.
- bash: add the same line to `~/.bash_profile` and to `~/.bashrc`.

- Windows: in PowerShell, run
  `[Environment]::SetEnvironmentVariable('Path', "$env:USERPROFILE\.local\bin;" + [Environment]::GetEnvironmentVariable('Path', 'User'), 'User')`.

Then open a new terminal, and start each host again. After the first install, use `celetis update`
or the update control of the board ("Updates").

### Each machine: Claude Code

1. Add the marketplace, and install the plugin:

   ```bash
   claude plugin marketplace add https://github.com/ddinkov10/celetis.git
   claude plugin install celetis@celetis
   ```

   The install enables the plugin at the `user` scope, so each session of the machine loads it, in
   each folder. A session in a project that is not wired also lists the 41 skills. Before its first
   step, each lane skill (`feature`, `bug`, `chore`, `hotfix`, `quick`) runs `celetis --agent <host> setup
   status`. Each finding is a stop or a suggestion ([`setup status`](docs/setup.md#setup-status)). On a
   stop, the lane shows the report with `Run /celetis:setup in the main checkout: <path>`. Then it stops
   before any issue, label, branch, or worktree change. With suggestions only, the lane shows them once
   and goes on.

   The user install is the only supported Claude install. A project install of `celetis@celetis`
   makes discovery refuse, with an error that says the Claude installation is ambiguous. Setup
   writes no project enable of the plugin.

   The engine finds the enabled plugin through native metadata (`celetis update check` and the check
   of the daemon), so run the two commands on each machine, also in a project where setup wrote the
   block of [Claude permissions](docs/setup.md#claude-permissions-claudesettingsjson)
   ([ADR-0012](https://github.com/ddinkov10/celetis/blob/main/docs/adr/0012-the-harness-is-the-plugin-celetis.md),
   R1).
2. Add and install Superpowers:

   ```bash
   claude plugin marketplace add obra/superpowers-marketplace
   claude plugin install superpowers@superpowers-marketplace
   ```
3. Add the two browsers. The first command installs the program `playwright-mcp`. Run it again to
   update that program. With `npx` in its place, one npm process of about 100 MB stays for each server
   of each session. The two `remove` commands delete an entry that the machine already has,
   also the old `playwright` entry with no `--headless`. A `remove` command exits 1 with
   `No MCP server named` when its entry is absent, and the next command still runs.

   ```bash
   npm install -g @playwright/mcp@latest
   claude mcp remove -s user playwright
   claude mcp remove -s user playwright-window
   claude mcp add -s user playwright -- playwright-mcp --isolated --headless
   claude mcp add -s user playwright-window -- playwright-mcp --isolated
   ```

   A run on a machine with both entries leaves the same two entries. The commands change only the
   `user` scope.
4. Last, turn on auto-update for superpowers. In `~/.claude/settings.json`, add `"autoUpdate": true`
   beside `source` in the entry `superpowers-marketplace` of `extraKnownMarketplaces`. Do this step
   last, and again after a later run of an add command: in Claude Code 2.1.296, that command writes
   the entry again with
   `source` only. Setup writes no entry `celetis` in a project file. Keep automatic update off for
   the entry `celetis` of the user settings: `celetis update` refuses a machine where it is on. See
   [Updates](#updates) before changing an installed Celetis package. The Superpowers setting stays
   independent.

### A Claude Code cloud session

A cloud session does not read the user settings of your machine, and does not add a marketplace that
a repository declares. So put this script in the setup script of the cloud environment. It runs as
root before Claude Code starts, so the session has the skills at its start:

```bash
#!/bin/bash
set -euo pipefail
npm install -g bun@1.4.4
export PATH="$HOME/.local/bin:$PATH"
celetis_tmp="$(mktemp -d "$HOME/.celetis-install.XXXXXX")"
git clone --quiet https://github.com/ddinkov10/celetis.git "$celetis_tmp/celetis"
bun install --cwd="$celetis_tmp/celetis/engine" --frozen-lockfile --production --ignore-scripts
BUN_RUNTIME_TRANSPILER_CACHE_PATH=0 DO_NOT_TRACK=1 bun --no-env-file --no-install --config=/dev/null --no-macros "$celetis_tmp/celetis/engine/celetis" install
rm -rf "$celetis_tmp"
ln -sf "$HOME/.local/bin/celetis" /usr/local/bin/celetis
claude plugin marketplace add ddinkov10/celetis
claude plugin install celetis@celetis
claude plugin marketplace add obra/superpowers-marketplace
claude plugin install superpowers@superpowers-marketplace
```

The cloud environment caches the result of a script that finishes within about five minutes. The
cache holds for about seven days, or until the script or the allowed hosts change, so a session can
start with an older engine in that time.

A cloud session runs the commands of a lane. The board and the auto mode of the daemon are not part
of a cloud session.

The GitHub proxy of a cloud session refuses branch deletions, so `land` moves the lane branch to the
lane base. A `land:` line names the branch that stays on GitHub. When the line says that the branch
has no own work, delete the branch from a local session. A landing in a cloud session archives no
prototype branch. The next landing on a computer archives the prototype branches of closed issues.

### Each machine: Codex only

Use a signed-in Codex CLI. The public HTTPS source needs no Git credentials, and Claude is not
required. Add the Git source, then install the plugin:

```bash
codex plugin marketplace add https://github.com/ddinkov10/celetis.git --ref main
codex plugin add celetis@celetis --json
```

`--ref main` selects the landed source, the branch of the engine. On a machine whose engine runs a
release, add the marketplace at that release tag instead:
`codex plugin marketplace add https://github.com/ddinkov10/celetis.git --ref v<X.Y.Z>`.
`celetis update` needs a Git source: it does not work with a local-path marketplace. A new step can
still start with a local source ("Updates"). For an unlanded check, load the checkout with the
existing host and authentication. See the
[Codex CLI reference](https://learn.chatgpt.com/docs/cli/reference).

Install Superpowers from its Git marketplace:

```bash
codex plugin marketplace add obra/superpowers-marketplace
codex plugin add superpowers@superpowers-marketplace --json
```

Or search for Superpowers in the `/plugins` screen of Codex or the desktop Plugins page. Start a new
chat, and check that the skills of both plugins are available. A missing required skill stops its
lane.

Codex saves user plugin choices in its configuration. A trusted product project can explicitly
enable celetis in `.codex/config.toml`:

```toml
[plugins."celetis@celetis"]
enabled = true

[plugins."superpowers@superpowers-marketplace"]
enabled = true
```

The [plugin configuration documentation](https://developers.openai.com/plugins/build/plugins)
describes project trust and enablement. Install the plugins of each host separately: a Claude
install does not provide the Codex installation.

Add the two browsers. The two `remove` commands delete an entry that the machine already has, also
the old `playwright` entry with no `--headless`, and exit 0 when it is absent. A run on a machine
with no entry, the old entry, or both entries leaves the same two entries.

```bash
codex mcp remove playwright
codex mcp remove playwright-window
codex mcp add playwright -- npx -y @playwright/mcp@latest --isolated --headless
codex mcp add playwright-window -- npx -y @playwright/mcp@latest --isolated
```

### Each machine: OpenCode

OpenCode has no Celetis plugin install. Install the engine ("First install"), and put `celetis` on
`PATH`. `/celetis:setup` with OpenCode in the hosts writes the plugin file
`.opencode/plugins/celetis.ts` ([OpenCode skills](docs/setup.md#opencode-skills-opencodepluginsceletists)).
So each OpenCode session in the project gets the Celetis skills of the engine that `celetis` runs.
Start a fresh session.

Superpowers needs OpenCode 2.0.4 or later. `/celetis:setup` with OpenCode in the hosts writes the
pinned Superpowers item into the `plugins` array of the project `opencode.json` ([OpenCode
permissions](docs/setup.md#opencode-permissions-opencodejson)). The project item is the only
Superpowers install: add no Superpowers entry to the global OpenCode configuration file
`~/.config/opencode/opencode.json`.

Celetis writes no global OpenCode configuration file of the maintainer. Setup writes only its owned
items of the project `opencode.json` and its owned file `.opencode/plugins/celetis.ts`. A step
session keeps the global configuration of the maintainer, so it gets its MCP servers. A step loads a
Superpowers skill with the `skill` tool by its bare ID, for example `writing-plans`. A missing
required skill stops its lane. A Claude Code or Codex install does not give Superpowers to OpenCode.

### Personal landing permission

The last step of a lane (`verify`, `chore`, `hotfix`, or `quick`) ends with `celetis --agent <host> land <n> '<subject>'`. On each machine that lands,
give each host one personal allow rule for `land`. One rule serves each issue, each subject, and the forms `land --branch` and `land --update`:

- Claude Code: add `mcp__plugin_celetis_celetis__land`, the MCP tool of `land`, to
  `permissions.allow` of the untracked `.claude/settings.local.json` of the product. Keep the other
  fields of the file. The rule has no folder scope: it allows `land` in each folder that a call
  names in the parameter `checkout`. A deny rule of a tool hides the tool from the session, and the
  agent then runs the form in the shell, as the entry text says. So a deny of an act names its tool
  and its shell forms, for example `mcp__plugin_celetis_celetis__land`,
  `Bash(celetis --agent claude land *)`, and on Windows the form of the PowerShell tool,
  `PowerShell(celetis --agent claude land *)`.
- Codex: put `prefix_rule(pattern=["celetis", "--agent", "codex", "land"], decision="allow")` in
  `~/.codex/rules/celetis-land.rules`. Keep the other rules.

An update changes no rule. The rules pin no Bun: the entry of the engine finds `bun` on `PATH`, as
`land` finds `git` and `gh`. The shared rules of the product keep the direct-merge restriction.

The rule of `issue` is optional: by default, the review of the host decides each `issue` call. A
Codex sandbox block of `issue` goes through the approval procedure of
`references/procedures/entry/codex.md`. The risk of the rule: an allow rule skips
the review of the host for each `issue` call. Each act with a file posts the text of a path that the
session names, so a session can post any file that it can read (for example a token file) on the
issue, and text from an issue can steer a session. Add the rule only when the host cannot run
`issue` through its review, for example Codex with the approval policy `never`. On Claude Code, it
is one rule for each `issue_*` tool that writes, for example
`mcp__plugin_celetis_celetis__issue_comment`: each `issue_*` tool other than the reads `issue_view`,
`issue_list`, `issue_state`, and `issue_epic-state`. On Codex, it is
`prefix_rule(pattern=["celetis", "--agent", "codex", "issue"], decision="allow")`. Each goes in the
file of the rule of `land`.

A Claude rule of an MCP tool names one tool, or each tool of the server with
`mcp__plugin_celetis_celetis__*`, which allows the write tools too. Codex compares argument lists,
and splits a shell script into commands only when each word is plain or quoted ([Codex
rules](https://learn.chatgpt.com/docs/agent-configuration/rules)). So the rule does not match a
script with a leading assignment, a quoted first word, or a substitution outside single quotes. A
single quote in the subject, or in the file of an act, becomes `'\''` and stops the split, so that
call needs approval. The Codex rule matches the bare name `celetis`: a call through a path, such as
`~/.local/bin/celetis`, matches no rule and needs approval. Codex runs a command that an `allow`
rule matches outside the sandbox. The `workspace-write` sandbox has no network access by default:
there `gh` cannot reach GitHub, and `issue` exits 6 before any write, unless its rule matches or an
approval lets it run outside the sandbox.

Before you rely on a rule, check that it permits `land` of its host, and that it refuses another
sub-command, the other host, and direct merge. This command shows the decision of a Codex rule. It
compares the argument list as given, so it does not show the shell split:

```sh
codex execpolicy check --rules ~/.codex/rules/celetis-land.rules celetis --agent codex land 1 'feat(x): y'
```

### Wire the project

The parts above stay by hand on each machine. Then start the host at the project root, in the main
checkout of the product project, and run `/celetis:setup` there. For a product in a subfolder of the
repository, the project root is that subfolder. A session at the Git top level of such a repository
reads no `.celetis.yaml`. A `celetis` command there that reads its checkout stops, except `celetis update`. Its message holds
`celetis: this folder is outside the project root <path>; start there`
([Operation values and freshness](docs/configuration.md#operation-values-and-freshness)). The [setup document](docs/setup.md) gives what setup writes, owns, preserves, and
reports, and the review of old wiring. The [configuration document](docs/configuration.md) gives the
fields of `.celetis.yaml`.

## The full loop

One request goes from free text to a change on the lane base. The example is a feature, the lane that
has each step.

**In a session by hand.** Start the selected host in the main checkout of the product project. In a
terminal, start Codex with `codex --no-daemon`, so its hooks use the environment of the current
pane. The table uses the Claude form `/celetis:<skill> <input>`. In Codex CLI or a desktop chat, use
the advertised skill name:
`Use the celetis:<skill> skill for <input>. Complete its Celetis entry before any response, including commentary.`,
or select that skill in the skill selector of the host. The desktop selector is optional
([Acceptance status](docs/workflow.md#acceptance-status)).

| You type | The session | It leaves on the issue |
|---|---|---|
| `/celetis:intake <the request>` | writes the intent in your words, looks for an open issue with the same reason and asks you on a match, and asks "proceed?". When the base is not the trunk, it shows the base and asks before the issue exists | a new issue `#<n>` with the intent and the label `needs-triage`, or the open issue with the same reason that you pick |
| `/celetis:triage #<n>` | picks the lane and the model and the effort level of its first step, and asks whether to go on | an `Effort: specify <model> <level>` comment with its reason, and the lane label, here `enhancement` |
| `/celetis:feature #<n>` | makes the lane worktree and runs `specify`: the design, in a conversation with you, then the model and the effort level of `plan` | an `Effort: plan <model> <level>` comment, and the spec that you approved, as the body of the issue |
| `/celetis:plan #<n>`, in a new session | writes the plan: your steps (the human acts of the lane), the build flow, tasks with a capability score, and a Verify phase; then it picks the model and the effort level of `implement` | an `Effort: implement <model> <level>` comment; a `## Plan` comment; `ready-for-agent` unless `ready-for-human` holds the issue, in which case the human hold stays and the agent label is removed |
| `/celetis:implement #<n>`, in a new session | builds the tasks in the flow that the `Execution:` line of the plan names (`inline`: the session builds each task and runs the verify gate of the project, then one review of the branch; `subagent`: an implementer, the verify gate of the project, and a review for each task), then the final review of the branch, and marks the change built; it picks the model and the effort level of `verify` | an `Effort: verify <model> <level>` comment; a `## Built` comment |
| `/celetis:verify #<n>`, in a new session | runs the Verify phase of the plan on the runtime of the project, and lands the change with `celetis --agent <host> land` | the runtime report; the change on the lane base, and a closed issue |

- Change work updates the affected current documentation in its existing tasks and reviews. [Current
  behavior documentation](references/procedures/behavior-documentation.md) also covers repairs and
  drift maintenance, and keeps the historical change records on GitHub.
- The plan and the runtime checks use [Runtime
  verification](references/procedures/runtime-verification.md). Its [Usage-limit
  exception](references/procedures/runtime-verification.md#usage-limit-exception) can permit landing
  with one host verified.
- A project can reuse [verification recipes](references/procedures/verification-recipes.md) through
  an optional `AGENTS.md` pointer. With no pointer or recipe, planning and verification go on as
  usual. `/celetis:create-verification` and `/celetis:maintain-verification` create and maintain
  the recipes on your explicit request ([Explicit
  operations](references/procedures/verification-recipes.md#explicit-operations)).
- On a yes, `intake` hands on to `triage`, and `triage` hands on to the lane, so the first three
  rows can be one session. `plan`, `implement`, and `verify` each start in a fresh context, and each one
  reads the issue again.
- A chat that already decided the work runs `/celetis:capture <#n or the request>` in that chat. The
  record goes on the issue as a `## Captured` comment, and the current step reads it as your answers
  and still runs each of its checks. `/celetis:plan #<n>` converts a captured plan in a fresh
  context; on a `bug` issue, `bug` hands on to `plan` in the same session.
- When you know the type, start the lane directly, with an issue key or with free text:
  `/celetis:bug the export stops on a report with no rows`. Free text first looks for an open issue
  with the same reason; on a match, you pick that issue or say that the request is a different one.
  From a checkout of another long-lived branch, you confirm the base before the issue exists
  ([The base of an issue](docs/workflow.md#the-base-of-an-issue)).
- A lane and each step after it work in the lane worktree of the issue,
  `.claude/worktrees/<n>-<slug>`, on the branch of the issue. `intake` and `triage` enter no
  worktree. Claude binds the returned path with its worktree tools. Codex binds every command, read,
  edit, and child brief to that exact path, and reads its `AGENTS.md` files; a shell `cd` alone does
  not bind later file tools, and an app-created detached checkout does not replace the lane
  checkout. Both hosts return to the main checkout for landing.
- The landing puts the change on the lane base by the `landing` field of `.celetis.yaml`. The lane base is the trunk, unless the issue or its epic names a branch. With `pr`,
  `celetis --agent <host> land <n> '<subject>'` waits for the checks, squash-merges the PR, and
  removes the worktree and the branch. With `merge`, it runs the `suite` file in the lane, and puts
  the tip on the lane base as one squash commit, with no PR. When GitHub refuses the deletion of the
  remote branch with HTTP 403, `land` moves that branch to the lane base and finishes. The branch then
  has no own work, and a person can delete it. A remote branch with commits that the landing did
  not see stays, and a warning names it. When a
  daemon runs, it runs one landing at a time, and a second `land` waits for its turn; with no
  daemon, `land` runs the landing itself. `docs/issue-tracker.md`, "Branches, PRs, merge", and
  `references/procedures/landing/landing.md` give the steps. `land --branch <branch>` lands a long-lived branch. The maintainer names the branch, and no step runs it (`docs/workflow.md`, "A landing of a long-lived branch"). A marked issue (`issue <n> also <branch>`) also reaches its marked branches. `land --update <branch>` merges the trunk into one branch with no issue (`docs/workflow.md`, "A marked issue").
- The other lanes are shorter. The skill `/celetis:bug` finds the root cause, posts it as a `## Root cause`
  comment, and hands on to `plan`. The skill `/celetis:chore` makes a change with no change of
  behavior. It verifies, commits, and lands in one session. The skill `/celetis:quick` makes one small change
  and lands it in one session. Only you can start it. The skill `/celetis:hotfix` fixes broken production in one
  session, and it ends with the ship acts of the project. When its landing stops, it prints your
  checklist: remove `ready-for-human` first, because `land` refuses while the label is on, then run
  `land` in your own shell, then do the ship acts. A request that spans some independent features
  becomes an epic, and each child issue runs its own flow.

**Through the daemon.** The daemon of the repository runs the steps. Start it once with `celetis
daemon start`. Then `celetis --agent <host> run <n>` sends one request to it and returns at once;
the daemon starts the next step of the issue in a new interactive session, in a new tab of the Herdr
app. An accepted start prints its accepted line, and a refusal prints the line of the daemon. Read
the progress with `celetis daemon status`. For each step, the run of the daemon:


The run asks the resolver for the next step (`celetis --agent <host> next-step <n>` prints a `run`
line with the command of the step, or a `stop` line with the reason). It checks that its engine
entry exists and serves the contract version that the plugin of the host needs ("Updates"). It
starts the selected interactive CLI in the main checkout, in a new tab of the Herdr app, with the
skill prompt of the host, a facts header, the step text, and the model and the effort level of the
step ([The start of a
step](https://github.com/ddinkov10/celetis/blob/main/engine/README.md#the-start-of-a-step)). It ends
the session when the issue shows that the step is done. With the default choice, it selects the
first eligible host of the effective order of the step at each session start: a host that can run the
step and that the project is wired for ([Agent selection and
model setup](docs/configuration.md#agent-selection-and-model-setup)); after a confirmed usage
refusal, it starts the same step on the next eligible host, and when all hosts are limited, it waits
for the earliest supplied reset, or for `celetis run retry <n> <wait id>` ([Usage-limit
recovery](https://github.com/ddinkov10/celetis/blob/main/engine/README.md#usage-limit-recovery)).
[How a step runs](docs/workflow.md#how-a-step-runs) gives the facts header and the step end.

The daemon works at an issue: write one with `/celetis:intake`, or open one in the tracker of the project. Then, for the
feature `#12`:

```bash
celetis --agent <host> run 12    # triage
celetis --agent <host> run 12    # specify: the session asks, and it waits for your approval of the design
celetis --agent <host> run 12    # plan
celetis --agent <host> run 12    # implement: it builds the change and marks it built
celetis --agent <host> run 12    # verify: it runs the Verify phase and lands the change
```

With each gate `manual`, one start runs one step. Each command returns at the answer of the daemon,
so read `celetis daemon status` before the next start. With a gate `auto`, a start goes on through
that step by itself. `celetis --agent <host> daemon auto on` turns on auto mode of the daemon: it
runs each `auto` step of each open issue whose lane `autoLanes` of `.celetis.yaml` names, where the
name `triage` stands for an issue with no lane, or of each open issue when the file has no
`autoLanes` (`docs/workflow.md`, "Gates"). With `autoLanes: []`, it starts nothing. The command `celetis --agent <host> chief --auto` opens the chief session and turns auto mode on, for the time that you are away ([Work while you are away](docs/workflow.md#work-while-you-are-away)). A Run press
on the agent board sends the same request to the daemon. The daemon
opens each session tab of a run in the background, also for a start from a terminal.

A run lives in the daemon, with its tabs, its lines, and its exit code: read them in `celetis daemon
status` (the `line` of its row) and in `<git common dir>/celetis/daemon/daemon.log`. It uses the
environment of the daemon from its start. `--agent` and `CELETIS_AGENT` travel in the request; a
variable that you export only in the shell of the command does not reach the run. [Start the
script](docs/workflow.md#start-the-script) says what stops a run.

The queue stays available as issues finish. Read its current identity before an action:

```sh
celetis --agent <host> queue status
celetis --agent <host> queue action '{"kind":"add","number":"12","step":"plan","expected":{"id":null}}'
```

The example adds to missing storage; for an existing record, use the ID from status. [The continuous
queue](https://github.com/ddinkov10/celetis/blob/main/engine/README.md#the-continuous-queue) gives
the actions, the record, and its conversion.

A step session follows the step text: it asks only for a decision that the issue does not hold, and
at a stop it puts the reason on the issue and adds `ready-for-human`. An attended `specify` session
of Claude Code or Codex, with no chief session and no link to a channel, has no step text. It waits for
your approval of the design, as a session by hand does. With a link, the question also reaches you as a
comment on a work item ([The channel](docs/workflow.md#the-channel)).

[The engine document](https://github.com/ddinkov10/celetis/blob/main/engine/README.md) holds the
daemon and the runs in full. `docs/issue-tracker.md` holds the labels, what lives on the issue, the
branches, and the order of the resolver.

## The skills

The table uses `/celetis:<skill>` as the shared skill notation and the Claude invocation. On Codex,
explicitly name or select the advertised `celetis:<skill>`, as "The full loop" says.

| Group | Skill | What it does |
|---|---|---|
| **Lanes** | [`/celetis:intake`](skills/intake/SKILL.md) | Writes the intent of a raw request onto an issue. It classifies nothing |
| | [`/celetis:triage`](skills/triage/SKILL.md) | Picks the lane of an issue whose type is not known, and sets the lane label |
| | [`/celetis:feature`](skills/feature/SKILL.md) | The lane for new behavior: the scope check that can make an epic, the worktree, and then `specify` |
| | [`/celetis:bug`](skills/bug/SKILL.md) | The lane for existing behavior that is wrong: the root cause with `superpowers:systematic-debugging`, the `## Root cause` report, and then `plan` |
| | [`/celetis:hotfix`](skills/hotfix/SKILL.md) | The lane for broken production: the root cause, a plan of one task, or two with its security review, `implement` and `verify` in one session, and the ship checklist |
| | [`/celetis:chore`](skills/chore/SKILL.md) | The lane for a change with no change of behavior: the change, the verify gate, the commit, and the landing |
| | [`/celetis:quick`](skills/quick/SKILL.md) | The lane for one small change that you want landed now, in one session. It shows the problem with a check that fails, changes the code, and lands the change with no reviewer. Only you can start it |
| **Steps** | [`/celetis:specify`](skills/specify/SKILL.md) | The design step. It adds the project context, prior-art research, a logic demo with your verdict for each logic decision, and bounded probes for critical design unknowns to `superpowers:brainstorming`. The spec that you approve becomes the body of the issue |
| | [`/celetis:plan`](skills/plan/SKILL.md) | The plan step. It adds to `superpowers:writing-plans` the choice of the build flow, a capability score for each task, and a Verify phase. It adds a check on the real product for each accepted scenario and each other transition of the machine of a logic demo. It adds the extract, motion-pass, design-review, finish-review, design document, e2e, and security-review tasks where a change needs them. It posts the plan on the issue |
| | [`/celetis:implement`](skills/implement/SKILL.md) | The build step. It runs the plan with `superpowers:executing-plans` or `superpowers:subagent-driven-development`, as the `Execution:` line of the plan says, and adds the verify gate at the end of each task. A build task that edits a web or mobile UI file runs `context` and reads the craft floor of `impeccable` before its first UI edit. With no `impeccable`, it reads the quality bar of the plugin instead. It ends with the final review and the build mark |
| | [`/celetis:verify`](skills/verify/SKILL.md) | The last step of the lanes `feature` and `bug`. It runs the Verify phase of the plan on the runtime of the project, in a fresh context with no history of the build, and lands the change. A hotfix runs it after `implement` in the same session |
| **Review and memory** | [`/celetis:polishing-code-comments`](skills/polishing-code-comments/SKILL.md) | Removes and tightens the comments of a diff or a file |
| | [`/celetis:lesson`](skills/lesson/SKILL.md) | Captures evidence from corrections, failed repairs, or explicit save requests as pending lesson proposals. An agent reviewer curates them at each landing. A landing can open an issue for a proposed check when the newest review of the lesson names three or more of its incidents. The check needs no separate authorization |
| | [`/celetis:lesson-review`](skills/lesson-review/SKILL.md) | Your optional review of pending drafts, or your audit, edit, supersession, or retirement of selected active lessons |
| | [`/celetis:record-architecture-decisions`](skills/record-architecture-decisions/SKILL.md) | Reads, writes, and migrates the records of `docs/adr/` |
| | [`/celetis:constitution`](skills/constitution/SKILL.md) | Writes and amends `CONSTITUTION.md` with your approval of the text. Only you can start it |
| | [`/celetis:doc-drift-sync`](skills/doc-drift-sync/SKILL.md) | Corrects drift of the documents from source and from approved intent; reports implementation defects and uncertain evidence |
| | [`/celetis:document`](skills/document/SKILL.md) | Writes the documents that the readers of the product need, by type (tutorial, how-to guide, reference, explanation), from the sources of the project, after your approval of the set. Only you can start it |
| | [`/celetis:docs-site`](skills/docs-site/SKILL.md) | Publishes the documents of the product as a public website with Docusaurus and GitHub Pages, after your approval of the plan of the site. Only you can start it |
| | [`/celetis:ideate`](skills/ideate/SKILL.md) | Finds a short list of grounded product-direction ideas with a fresh critique of each, and files each idea that you pick as an intent on a new issue. Only you can start it |
| **Principles** | [`attack-the-premise`](skills/attack-the-premise/SKILL.md) | Checks a shared premise after two fixes fail |
| | [`encode-lessons-in-structure`](skills/encode-lessons-in-structure/SKILL.md) | Uses structural prevention when a mistake or corrective instruction repeats |
| | [`make-operations-idempotent`](skills/make-operations-idempotent/SKILL.md) | Checks duplicate runs and recovery for operations that change persistent state |
| | [`separate-before-serializing-shared-state`](skills/separate-before-serializing-shared-state/SKILL.md) | Separates write targets or checks required synchronization for concurrent writers |
| | [`explain-the-number`](skills/explain-the-number/SKILL.md) | Checks the evidence for measured performance or quality results, and the gain ceiling of a planned improvement |
| | [`boundary-discipline`](skills/boundary-discipline/SKILL.md) | Checks trust boundaries when external input or validation changes |
| | [`model-the-domain`](skills/model-the-domain/SKILL.md) | Clarifies state combinations, branches, and repeated shape rules |
| | [`type-system-discipline`](skills/type-system-discipline/SKILL.md) | Uses types and compiler checks to prevent identified errors |
| | [`test-behavior-not-implementation`](skills/test-behavior-not-implementation/SKILL.md) | Checks required behavior through observable results |
| **Helpers** | [`/celetis:prototype`](skills/prototype/SKILL.md) | Builds throwaway code that answers a design question: a logic demo on the shell of the plugin, with an XState machine for each flow, or the live prototype of a look decision with the live variants behind one picker. After the pick, it puts a capture of the picked variant and of today on the issue |
| | [`/celetis:feedback`](skills/feedback/SKILL.md) | Files safe conversation evidence as an Intent in `github.com/ddinkov10/celetis` with `needs-triage`. Only you can start it |
| | [`/celetis:capture`](skills/capture/SKILL.md) | Records a design, a root cause, or a plan that a chat decided as a `## Captured` comment, and hands on to the current step. Only you can start it |
| | [`/celetis:accept-epic #<n>`](skills/accept-epic/SKILL.md) | Checks current parent acceptance and completes an epic when its evidence and children permit it. You start it, or the chief orders it with `run accept`; it creates no lane |
| | [`/celetis:assist #<n>`](skills/assist/SKILL.md) | Completes permitted work for the current block, records verified completion, and clears the hold. It asks for missing human contributions and leaves continuation to the normal run |
| | [`/celetis:coordinate`](skills/coordinate/SKILL.md) | The coordinator session that `celetis coordinator` or the Coordinator control of the board opens. It reports each run, answers a routine question of a run, and brings each product decision, consent, and host approval to you. While a chief session lives, it passes them to that session. Only that command and that control start it |
| | [`/celetis:chief`](skills/chief/SKILL.md) | The chief session that `celetis chief` opens above the coordinator session. It decides each question of a run for which no block holds. It orders starts and the acceptance of a finished epic, and reports each decision to you. It brings you the blocks and the holds. `celetis chief` starts it, and the daemon opens it again when its session is lost. The daemon also opens it for a question of an issue with a link to a [channel](docs/workflow.md#the-channel) |
| | [`/celetis:writing-for-agents`](skills/writing-for-agents/SKILL.md) | The reference for a document that an agent reads: a skill, or an `AGENTS.md` |
| | [`/celetis:create-verification`](skills/create-verification/SKILL.md) | Creates project-owned recipes and proves at least one core flow. Only you can start it |
| | [`/celetis:maintain-verification`](skills/maintain-verification/SKILL.md) | Reviews and exercises the whole existing verification map. Only you can start it |
| | [`/celetis:guide`](skills/guide/SKILL.md) | Says which command fits a goal. Only you can start it |
| | [`/celetis:setup`](skills/setup/SKILL.md) | Proposes and tests the worktree setup of a product project, writes the wiring in its main checkout, and commits and pushes the wiring after your yes. Only you can start it |

A skill holds only its own steps and judgment. A shared procedure is a module in `references/procedures/`. Examples are the entry (`entry.md`), the lane worktree (`worktree/worktree.md`), the landing (`landing/landing.md`), and the lookup of the external facts (`docs-lookup.md`). A module is a plain
Markdown file, not a skill: a step of a skill names it, and the session reads it whole when the step
comes. A general engineering principle has one canonical file in `references/principles/`, and a
principle can also be a native skill. The agent selects such a skill when its trigger applies, with
no issue, lane, or project configuration. On Claude Code the nine principle skills are agent-only:
`user-invocable: false` keeps each out of the `/` menu, so a person cannot type one. The `AGENTS.md` of this repository,
"Where agent text lives", gives the placement rule (ADR-0047 and ADR-0050).

These skills are explicit-only on both hosts:

- `accept-epic`, `capture`, `chief`, `constitution`, `coordinate`, `docs-site`, and `document`;
- `feedback`, `guide`, `ideate`, `setup`, `create-verification`, and `maintain-verification`.

Claude reads `disable-model-invocation: true`, and Codex reads
`policy.allow_implicit_invocation: false` in `agents/openai.yaml` of each skill. The daemon also starts `accept-epic`, for a `run accept <n>`. Guide reads its custom
part and gives advice; it starts no workflow command. Setup runs `celetis --agent <host> setup` in
the main checkout, and it enters no lane worktree.

Feedback uses the fixed Celetis tracker, and intake uses the product tracker. An explicit feedback
request files with no other go-ahead, returns the verified URL, and starts no lane. A failed or
uncertain write keeps a sanitized draft, and does not create another issue.

## The commands

A product project runs each command through the installed engine `celetis` ("First install").
`celetis help` prints the commands that a person types. Examples are `update`, `setup status`,
`intake`, `assist`, `run`, `queue`, `daemon`, `coordinator`, `chief`, `agents`, `visual`, and
`lesson-store`. The skills run the other commands. [The command manual](docs/commands.md) holds the
full list, the command table, the exit classes, and the other programs of the repository.

Claude Code also gets MCP tools for the agent forms of these commands (`engine/README.md`, "The MCP
server"). The server starts with `celetis --agent claude mcp`. Claude Code names a tool
`mcp__plugin_celetis_celetis__<tool>`, for example `mcp__plugin_celetis_celetis__capscore`. A
permission rule names one tool, so write one rule for each tool that you allow;
`mcp__plugin_celetis_celetis__*` allows each tool, the write tools too. A rule has no folder scope:
a rule that allows `mcp__plugin_celetis_celetis__issue_comment` or
`mcp__plugin_celetis_celetis__land` allows that act in each folder that a call names in the
parameter `checkout`.

## Updates

Run one command in a normal terminal:

```sh
celetis update
```

It reads three parts: the engine, the Celetis plugin of Claude Code, and the Celetis plugin of
Codex. Each part follows one ref of its own source: a branch, or a release tag `v<X.Y.Z>`. The ref
of the engine is the branch of its Git clone, or the release tag of its npm package ("First
install"). The source and the ref of a plugin are the native marketplace source of its host. Without
`--to`, a part on a branch moves to the head of that branch. A plugin on a release tag moves to the
newest release tag of its installed major, the major of the release that it follows. The engine
takes `dist-tags.latest` of npm when that version has the installed major. Else it takes the newest
published version with that major. Use `celetis update --to <ref>` to move each part to one branch
or one release tag. Each part then follows `<ref>`. Only `--to` moves a part that follows a release
to a new major.
[The compatibility promise](docs/compatibility.md) says what an update inside a major version keeps
working, from v4.0.0 on. [The upgrade guide](docs/upgrade-to-v4.md) gives each break from v3.x to v4.0.0
and the act that fixes it.
[The update rules](docs/install-and-update.md#the-parts-the-source-and-the-ref) give how each part
finds its source and ref, and how each target comes from its ref.

Before it asks anything, it checks the contract pair of the targets, and it stops with no change at
the first of these:

1. A part has an error: its line names the cause.
2. A project or local settings layer of the current folder declares the marketplace `celetis`
   with another source or ref than the user entry. For `.claude/settings.json`, run `/celetis:setup`
   in the project. Setup removes an entry that it owns; remove another entry by hand. For
   `.claude/settings.local.json`, remove that entry. Then run `celetis update` again, with the same
   `--to <ref>` if you gave one.
3. The Claude part moves its ref, and the user settings hold no entry
   `extraKnownMarketplaces.celetis`: add it as "Each machine: Claude Code" says, with
   `claude plugin marketplace add <source>#<ref>`, then run the update again.
4. The engine is not installed: run "First install".
5. No host has Celetis: install the plugin as "Wire a product project" says.
6. The parts that follow a release have two or more installed majors. A part on a branch does not
   count. Nothing changed. The line names each part that follows a release, with its release, and
   the command `celetis update --to v<X.Y.Z>` with the highest installed release. Run that command.
7. The pair of the targets does not match: the plugin at its target needs a contract version that
   the engine at its target does not serve, or a contract file of a target is missing or invalid.
   Nothing changed. Set one compatible source and ref for the parts; with one source,
   `celetis update --to <ref>` sets one ref. One source and one ref for all parts is the usual
   setup.

It exits 6 at the first stop, and 3 at each other stop. An engine installed before the feature
folders of the engine (#340) stops at stop 7. Its line says that it declares no served
contract versions. Run "First install" once (ADR-0114).
[The stops](docs/install-and-update.md#the-stops-before-the-prompt) give each stop in full.

The command asks nothing and prints `✓ Celetis is up to date: <label>.` when each part is at its
target. The label `<label>` is the release or the branch that the parts follow, for example `v4.1.0`. Else it
prints the offer: one row for each part that changes, named by its release or its branch, and what
the update brings. A part on a branch shows the titles of its new commits. A part on a release shows
the changelog of each release that the update brings. A list shows at most 5 entries, then a count
of the others. When a list is not available, one line says so, and the update goes on. Then it asks
`Update Celetis to <target>? Sessions keep running. [Y/n]` one time in an interactive terminal.
`<target>` is the release, or the branch with its new changes. Press Enter, or enter `y` or `yes`,
to permit that exact attempt. EOF or any other answer prints `Nothing changed.` With no interactive
terminal, it stops and exits 3. The stop line tells you to run `celetis update` in an interactive
terminal. No cache path, commit ID, or flag confirms an update.

`--to` can name a major higher than the lowest installed major of the parts that follow a release.
Then the command prints, before the question, one line for each major above that lowest installed
major. The lines stop at the major of `<ref>`. Each line is
`v<N> is a new major version. Read its upgrade guide first: <link>`. The link names the guide at the
tag `v<N>.0.0`. A part on a branch has no installed major and does not count. With no part on a
release, no such line comes.

After the confirmation, it updates Claude Code, Codex, and then the engine, and prints
`Updated to <target>. Open a fresh session to use the new skills.` The first failure stops the update and
exits 6. The report names the part that did not update and the cause. It prints one row for each
part with its state. When the report prints a repair command, run it. Then run `celetis update` again. A part at its
target is skipped. There is no retry inside one command.
[The prompt and the result](docs/install-and-update.md#the-prompt-and-the-result) give the output in
full.

After `✓ Celetis is up to date` or the `Updated` line, a plain `celetis update` can print one more line. The
engine must follow a release, and `dist-tags.latest` must have a higher major than the engine. The
line is `v<X.Y.Z> is a new major version: celetis update --to v<X.Y.Z>`. Then it prints
`Upgrade guide: <link>` for each major above the engine, up to the major of that version. Only the
last 100 majors get a guide line. The line asks nothing and changes no exit code.
`Nothing changed.`, a failure, `--to`, and `update check` print no such line.

After `✓ Celetis is up to date` or the `Updated` line, the update checks the project, when the main checkout of
the current folder holds a `.celetis.yaml` file. It runs `celetis setup status` of the installed engine in
that main checkout. Exit 3 prints `update: this project needs /celetis:setup: open a fresh session in <main checkout>, run
/celetis:setup, then run celetis daemon start`, and then the report. Another end, or no end in 60
seconds, prints `update: the check of this project did not complete; run celetis setup status in <main
checkout>`. The check changes no exit code.

Exit 0 with suggestions prints the first line below, then one `•` line for each suggestion. A `•` line holds
the text after `setup: suggestion: `, unchanged. Exit 0 with no suggestion prints nothing.

```text
update: a setup run is suggested for this project: open a fresh session in <main checkout> and run /celetis:setup
  • <subject>: <cause>
```

`celetis update check` is read-only. It prints one JSON array of the parts, and exits 0, or 6 when
a part has an error.

The rules of an agent for `celetis update check` and `celetis update` are the **Updates.** item of
[The contract](references/procedures/entry.md#the-contract): an agent runs the check only on an
explicit request, and never runs an update or answers its question. The report of a requested
check is in [the update module](references/procedures/updates.md).

The update check of the board reads the engine and only the plugin hosts in the effective agent
order of its project (`celetis agents read`). It starts no host outside that order, and its offer updates only
those parts. Its offer stays in the installed major, and the board shows no line of a new major.

The board gives a separate human confirmation. A direct click of a person on **Update and restart**
approves the exact offer that that board holds, for one attempt. An agent cannot click, script, or
approve a real installation update for the person. A terminal update still requires input in that
terminal
([ADR-0048](https://github.com/ddinkov10/celetis/blob/main/docs/adr/0048-direct-board-update-confirmation.md)).
A successful update approved in the update dialog of the board restarts the daemon that serves that
board on the installed engine; an update approved in a terminal does not restart the daemon.
[Start](https://github.com/ddinkov10/celetis/blob/main/engine/board/README.md#start) of the board
document gives the dialog, the reconnect, the restart, and **Restart needed**.

Sessions and the daemon can stay open: the updater never stops their processes. A fresh session
loads the updated skills and tools.
[The sessions and the daemon](docs/install-and-update.md#sessions-the-daemon-and-the-contract-check)
give what an open session does.

Before each new step session, the daemon compares the contract version in `contract.json` of the
plugin folder of the host of the session with the versions that it serves. When it does not serve
that version, it starts no session, and prints a line that says that the plugin needs contract
`<n>` and names the versions that the engine serves. Run `celetis update`, restart the daemon,
then send the request again. `intake` and `assist` make the same check before they start;
`--resume` has no such check. The check reads no Git source, so an installation whose marketplace
source is not Git, such as a local Codex marketplace, can start a new step.

After `celetis update`, restart the daemon with **Restart** in the board, or with
`celetis daemon stop`, then `celetis daemon start`. Until then, a `run` or `queue` form of
another revision refuses with exit 3. The refusal line names the side that is old, and the act:
restart the daemon, start a fresh session, or run the installed `celetis`. The restart also gives
the board the new engine.

An install or an update keeps the version folders that "First install" names. A daemon whose
version folder is gone prints a line that says that the engine version was removed after an update,
and exits 3.

The engine runs the updater of its own version folder. When the engine is broken or missing, run
"First install" again. The install refuses a link or `current` file whose version folder is gone,
and a version folder that holds another engine. Move the entry that the refusal names away, then run
the install again. An update rewrites no product file, and there is no automatic fallback to another
updater. A Claude Code marketplace clone with a local change is an error of the Claude part;
[the locks and the host updates](docs/install-and-update.md#the-locks-and-the-host-updates) name the
commands that discard the change.

In a clone of the Celetis repository that its maintainer marks with
`git config --global --add celetis.source <absolute path of the main checkout>`, a command does not
run the installed engine. It runs the
engine of the linked worktree where it runs, or the trunk copy of the repository in the main checkout
and for the commands that talk to the daemon. `install` and `update` still run the engine that you
start. In such a clone, a Claude Code session of the engine loads `plugins/celetis` of the engine that runs.
It uses `--plugin-dir`, in place of the installed plugin. A step, a resume, the coordinator, the chief,
`assist`, and `intake` start such a session. For a session of your own, start `claude --plugin-dir plugins/celetis` there, or use a
[shell function that adds the flag](docs/install-and-update.md#a-session-that-you-start-by-hand).
[The engine of a Celetis source](docs/install-and-update.md#the-engine-of-a-celetis-source) gives the
rules.
