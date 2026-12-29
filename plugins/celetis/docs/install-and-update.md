# Install and update of a machine

[The plugin README](../README.md) gives the steps to install and to update. This page gives the
details: the requirements, what the engine install makes, and the rules of `celetis update`.

## Requirement details

- macOS, Linux, or native Windows for the daemon. On Windows, the daemon and its children open no
  console window, the daemon leaves the job of its terminal, and its socket folder is private to the
  user. The engine installs from Git Bash, and runs from Git Bash, PowerShell, and `cmd`
  ([Acceptance status](workflow.md#acceptance-status)).
- The selected host CLI: Claude Code 2.1.299 or later, or Codex CLI 0.162.1 or later. These versions
  are a floor, not proof of the full workflow ([Acceptance
  status](workflow.md#acceptance-status)). On Windows, the host on `PATH` is its native program
  (`claude.exe`, `codex.exe`); an npm `.cmd` or `.bat` shim is refused with exit 3 and a line that
  names the file. On a Claude Code release before 2.1.299, the entry hook makes no entry, and the
  session takes "Entry without the hook" of `references/procedures/entry.md`, as on Codex. A Codex
  release before 0.162.1 is not supported.
- On Claude Code, a plugin copy whose `hooks/hooks.json` has no `modules` line runs no native entry
  hook. A command hook then checks `.celetis.yaml` before a Celetis skill loads through the `Skill`
  tool. It needs a `celetis` on `PATH` whose engine has the `entry` command. Without it, the skill
  loads with no check, and the session makes the entry itself.
  A command typed with `/` also gets no check, because it makes no `Skill` call. On Windows with no
  Git Bash, the command hook can fail, and the skill then loads with no check.
- Claude Code 2.1.354 or later is recommended, not required. The Claude Code documentation names
  that version for Opus 5.6 and Sonnet 5.6
  ([Model configuration](https://code.claude.com/docs/en/model-config)). On the Anthropic API, the
  model aliases `opus` and `sonnet` gave these two models on 2.1.357. They gave Opus 5.5 and
  Sonnet 5.5 on 2.1.299 and 2.1.353.
- `gh` (logged in), Bun 1.4.4 or later, `git` 2.31 or later, and the engine `celetis` ("First
  install") on `PATH`. No jq or Perl runtime is needed. On macOS and Linux, the engine starts Bun
  through `env -S`: the `env` of macOS and of GNU coreutils 8.30 or later has `-S`; the `env` of
  busybox does not.
- Git credentials for GitHub that need no prompt for an https URL: a credential helper, or a
  `url.<ssh>.insteadOf` rule and an ssh key. The first install and `celetis update` read the public
  plugin repository through its https URL.
- Access to the npm registry, or to the registry of your Bun configuration, when the Bun cache does
  not hold the locked packages of the engine. The first install and `celetis update` install them
  from it; an offline update with a cold cache stops with exit 6.
- Superpowers, installed and enabled on the selected host: the lanes call its `superpowers:*`
  skills.
- The commands of a lane use only the REST API of GitHub (`gh api`), so they also work where a proxy
  refuses GraphQL, as in a Claude Code cloud session. The exception is `issue <n> priority`: it also
  uses GraphQL, and it exits 6 where a proxy refuses GraphQL. The board and the auto mode of the
  daemon also use GraphQL.
- The branch of the main checkout is current. The lane base is the trunk, unless the issue or its epic names another branch. The trunk is the field
  `trunk`, else the default branch of the repository on GitHub. The config, and the custom part of a
  step that the script starts, come from the main checkout (`configuration.md`, "Fields and
  defaults"). After each landing, `celetis --agent <host> land` moves the main checkout when it is on
  the lane base. With the landing `merge`, it also first fast-forwards a clean main checkout on the
  lane base that is only behind `origin/<lane base>`. A checkout on the lane base with uncommitted
  changes is a refusal with exit 6. So is a checkout with commits that `origin/<lane base>` lacks. Each refusal
  names that work. A checkout on another branch or on a detached HEAD is no
  refusal. With the landing `merge`, `land` lands and leaves that checkout as it is. When the lane base is the trunk, it also prints a line
  that says that the main checkout did not move. After that line, or after a merge by other means,
  run `git pull` in the main checkout.
- For Codex children with model tiers, the profile and the current runtime allowlist from
  `capability.md`. With no profile, each Codex child keeps the model of the parent. The
  dispatch surface must support the resolved model and effort on isolated starts and same-pair
  follow-up. In the task loop, `dispatch` returns the action `replace` when the effective pair of a
  child changes ([Dispatch records](capability.md#dispatch-records)). CLI and desktop
  capabilities can differ.
- For a look decision and a visual bug: `gh` 2.99.0 or later on github.com, and the capture tool of
  the platform row (`references/procedures/ui/captures.md`). A Claude Code cloud session needs no
  `gh` 2.99.0 for the captures (ADR-0139 of the plugin `celetis`). The `impeccable` path takes a new
  visual world of web or mobile, the whole web app, a whole web screen, and a smaller web change.
  A look decision on that path also needs the `impeccable` skill. With no `impeccable`, the look
  decision takes the hand-built path with the quality bar of the plugin
  (`references/procedures/ui/quality-bar.md`). A build task and the design review check that bar. The
  session checks for `impeccable` and never installs it, which is no plugin dependency. When the
  product has no `PRODUCT.md` or no `DESIGN.md`, the look decision runs `init` or `document` with
  the maintainer (`references/procedures/design/product-files.md`). A look
  decision on the `generate` path also needs the window browser, and the host reviews its
  `browser_run_code_unsafe` call (`references/procedures/design/page-csp.md`). Each browser
  check (a Verify scenario of a web UI, the captures, the component research, the design review)
  needs the background browser. A scenario that is an e2e test uses the headless browser of the e2e
  runner instead. Both browsers are Playwright MCP servers, and the plugin installs
  and configures neither (`references/procedures/browser/browser.md`, "The two browsers").
  The server `playwright` is the background browser, with `--isolated` and `--headless`. The server
  `playwright-window` is the window browser, with `--isolated` and no `--headless`. Each machine
  adds them as [Each machine: Claude Code](../README.md#each-machine-claude-code) and
  [Each machine: Codex only](../README.md#each-machine-codex-only) say.
  On Claude Code, `/celetis:setup` turns on the detector hook of `impeccable` on the machine that
  runs it. On each other machine, run setup, or `/impeccable hooks on` in the main checkout
  ([setup](setup.md#the-design-hook)).
- For the security review of a change that touches a trust boundary: the optional skill
  `security-audit`, which you install with
  `npx skills add https://github.com/cloudflare/security-audit-skill --skill security-audit --global`.
  The session checks for it and never installs it. With no skill, the review does not run, and the
  lane goes on (`references/procedures/security/security.md`, "The check").
- For the research of a UI component, optional tools that you install: a code-search tool (for
  example the grep.app MCP server), a web fetch or scrape tool, and the background browser. The
  session uses each one that it has, and records a limit for each missing one
  (`references/procedures/component-research/component-research.md`).
- For a lane of a web product, the optional skill `modern-web-guidance`, which you install at user
  scope: `claude plugin marketplace add GoogleChrome/modern-web-guidance` and
  `claude plugin install modern-web-guidance@googlechrome`, or
  `codex plugin marketplace add GoogleChrome/modern-web-guidance` and
  `codex plugin add modern-web-guidance@googlechrome`. The build, the task review, and the research
  of a web UI consult it (`references/procedures/web-guidance/web-guidance.md`). The session never installs or
  updates it, and it is no plugin dependency. When the skill is unavailable, for any cause, the step
  prints one line and goes on (`references/procedures/web-guidance/web-guidance.md`, "Unavailable"). Each consult
  runs `npx` with network access, and sends anonymous telemetry to Google unless the shell sets
  `DISABLE_TELEMETRY=1`.
- For the e2e tests of a web, Android, or iOS product, an optional e2e runner. Only `/celetis:setup`
  installs one, the runner `e2e`, and only after your yes. A lane never installs a runner. With no
  runner, the lane goes on with no e2e test. The runner `e2e` 0.26.1 needs Node
  `^22.22.3 || >=24.8.0`. A mobile target also needs Xcode or the Android SDK
  ([setup](setup.md#the-e2e-runner)).
- On macOS, herdr-core 0.1.19 (`hc`) with its running server, and the open window of the Herdr app
  0.1.18 (`herdr-app`), for each run and for the board: each session runs in a tab of the Herdr app
  (ADR-0058, ADR-0062). The host reports its status to herdr-core with no integration: Claude Code
  since 2.1.295, and Codex 0.166.0. A host release that reports no status gets no step end and no
  session card.
- For the board: a Chromium browser.

[The engine document](https://github.com/ddinkov10/celetis/blob/main/engine/README.md#requirements)
gives the requirements of the engine, and [the board
document](https://github.com/ddinkov10/celetis/blob/main/engine/board/README.md) gives the
requirements of the board. The [configuration document](configuration.md) gives the repository
schema and the commands that install Bun.

## The engine install

An older install can leave a version folder that is a Git clone at a release tag. `celetis update
check` shows an `error` part for it that names `bunx celetis@latest install`. When the newest
release has the revision of that folder, the install refuses the folder as another engine. Move the
folder away, and run the command again. Then move away the launcher entry that the next error names,
and run the command one more time.

`<base>` is `CELETIS_HOME` when that variable is not empty, else the home folder; set it for each
process that runs `celetis`. The engine refuses a `CELETIS_HOME` that is not an absolute path, and
the install then exits 2. The install makes these entries:

- `<base>/.local/share/celetis/versions/<revision>/` holds one of two kinds of engine. For a branch,
  it is a Git clone of the source of the checkout at that full revision, on its branch. For a
  release, it is the unpacked package with no `.git`, and the record `.celetis-package.json` holds
  its version, revision, and integrity. The install refuses a version folder that holds another
  engine.
- `<base>/.local/share/celetis/versions/<revision>/engine/node_modules/` holds the packages that
  `engine/bun.lock` of that revision locks, installed with
  `bun install --frozen-lockfile --production --ignore-scripts`: no lifecycle script runs. The
  packages come from the Bun cache, or else from the registry of your Bun configuration. A revision
  with no `engine/bun.lock` refuses with exit 3, and a failed package install prints the output of
  Bun and exits 6. Each refusal leaves the engine unchanged and makes no version folder. A version
  folder that is already there gets no new package install.
- On macOS and Linux, `<base>/.local/bin/celetis` is a symbolic link to the file `engine/celetis` of
  the current version folder. An install replaces the link atomically; a running daemon or board
  keeps its own version folder.
- On Windows, `<base>/.local/bin/` holds two shims: `celetis` for Git Bash, and `celetis.cmd`
  for PowerShell and `cmd`. Both read the current revision from
  `<base>/.local/share/celetis/current`. A partial set of these three entries reads as no engine,
  and the next install writes the absent entries. A shim is an entry of the engine when it runs
  `versions/<revision>/engine/celetis` of `<base>/.local/share/celetis/`. Each install and each
  update writes the shim text of its own revision over such a shim when the text differs. Each
  other file at these two paths is not an entry of the engine. With such a file, the install, the
  update, and the update of the board refuse. A board act that runs the engine refuses too: a new
  tab, a change of the agent order, and a hold. The MCP server refuses when its session runs no
  installed engine and is outside a Celetis source checkout. An install or an update that runs
  through a `celetis.cmd` of an earlier engine can replace that running file. Then `cmd` can print
  `The system cannot find the path specified.` and end with a status that is not 0. The install or the update
  is complete.

An install keeps the three newest version folders, the current one, the installed version that runs
that install, and the version folder of each daemon that answers its status read. It removes the
other version folders, but none when a daemon socket gives no clear answer. It changes no file
outside `<base>/.local/share/celetis/` and its own entries in `<base>/.local/bin/`. When
`<base>/.local/bin/celetis`, or `celetis.cmd` on Windows, is there and is not an entry of the
engine, the install refuses and changes nothing: move that entry away, then run the install again.
An install that stopped partway leaves a staging folder in `versions/`, or a renamed version folder
that it began to remove. Each name starts with a dot, and the next install removes each. When it
cannot remove one, it fails before it changes the engine: remove the folder that the error names,
then run the install again.

`celetis --version` prints `<X.Y.Z> (<full revision>)` for the engine of a release, and the full
revision for the engine of any other commit.

## The engine of a Celetis source

A Celetis source is a clone of the Celetis repository that its maintainer marks once with
`git config --global --add celetis.source <absolute path of the main checkout>`. The mark lives
outside the repository, so no folder can mark itself. Before it runs a command, also help and
`--version`, the entry `celetis` checks the top of the Git checkout of the current folder. That top
is a Celetis source checkout only when `engine/celetis` is a file,
`plugins/celetis/.claude-plugin/plugin.json` has the `name` `celetis`, and the real path of the
main checkout of that top equals the real path of one value of `celetis.source` in the global Git
config. A value that is not an absolute path marks nothing. The check reads the mark with no Git
variable of the environment, so `GIT_CONFIG_GLOBAL`, `GIT_CONFIG_COUNT`, a local or system config,
and a parent folder cannot mark a folder. `HOME`, `USERPROFILE`, and `XDG_CONFIG_HOME` still
select the global config file of Git. A `celetis.source` value in the local config of a repository
marks nothing. A read that fails, or no
equal value, makes the folder a product folder.

| Where the command runs | The engine that runs it |
| --- | --- |
| A linked worktree of a Celetis source that Git registered | The engine of that worktree, its files as they are |
| The main checkout of a Celetis source | The trunk copy of the repository |
| A product checkout, or no checkout | The installed engine |

These rules complete the table:

- `land`, `queue`, `run`, `coordinator`, `chief`, `assist`, `accept-epic`, `intake`, `daemon`, and `sauron` use the
  trunk copy, also in a linked worktree. So a client and the daemon keep one revision. To check a changed form of such a
  command in a linked worktree before the landing, run its script there by its path:
  `bun --no-env-file --no-install --config=/dev/null --no-macros engine/<name>.ts --agent <host> <arguments>`.
  The script skips the entry, so the code of the worktree runs.
- `install`, `update`, an internal form of `daemon` (an argument that starts with `--`), and the hosts
  `codex` and `opencode` (`--agent`, else `CELETIS_AGENT`) never pass: the engine that you started
  runs them.
- A linked worktree is registered only when its Git folder is in `<git common folder>/worktrees` and
  `git worktree list` of the main checkout names its top. A folder with a `.git` file or an admin folder
  of its own that names a Celetis source uses the trunk copy.
- The entry runs the selected engine with the same arguments and the same environment, and exits with
  its exit code. When the selected engine is the entry itself, the entry runs the command, so a passed
  command never passes again. On Windows, the pass adds one Bun process.

In a source, the trunk engine can read a newer schema than the installed plugin of the session.
The `/celetis:setup` step stops before it writes a newer `.celetis.yaml` while the plugin copy reads
an older schema. Run `celetis update`, start a new session, and run setup again.

The trunk copy is `<git common folder>/celetis/versions/<full revision>/`, a Git clone of the main
checkout at that revision with its locked packages, and `<git common folder>/celetis/current` holds
its revision. When `current` is absent, the first command that needs the trunk copy installs it at
`HEAD` of the main checkout, and prints `celetis: installs the trunk copy at <12>` to stderr. A main
checkout on no branch refuses as the install does. A failed install prints its line and exits 3 or 6,
and no other engine runs the command. A linked worktree with no `engine/node_modules` gives the error
of its own engine: run the worktree setup of that worktree.

`celetis daemon start` in a Celetis source also reads the remote trunk tip. It fetches the branch of
the main checkout from `origin`, for at most 30 seconds. The daemon revision is the revision of the
running daemon, or with no daemon the revision of the trunk copy that starts it. When that revision
is a strict ancestor of the tip, the command asks
`daemon: the remote trunk is at <12>; the daemon is at <12>. Move to <12>? [Y/n] `:

- Enter, `y`, or `yes` moves the daemon to the tip. With a running daemon, the command sends the move
  request and prints `daemon: the daemon moves to <12>; the board shows the progress`. The daemon
  restarts on the tip as at a landing
  ([The master daemon](https://github.com/ddinkov10/celetis/blob/main/engine/README.md#the-master-daemon)).
  The daemon reads the remote trunk tip again and accepts only that tip. A refused request prints
  the line of the daemon, for example while a landing runs, or
  `update: <12> is not the remote trunk tip <12>; check again` when the remote trunk moved after
  the question. A daemon that does not answer in 120 seconds gives `daemon: warning: <cause>; the daemon stays at <12>`.
  With no daemon, the command installs the trunk copy at the tip, moves `current` to it, and starts
  the daemon on it. It then prints `daemon: board http://127.0.0.1:<port>`, the line that
  `celetis daemon status` prints. A failed install prints
  `daemon: warning: the install of <12> failed: <error>; the daemon starts at <12>`, and the daemon
  starts from the engine of the command.
- `n`, other text, or the end of the input moves nothing.
- With no terminal on the input or the output, also with a piped answer, the command asks nothing and
  prints `daemon: the remote trunk is at <12>; the daemon is at <12>; update from the board`.

A read that fails prints
`daemon: warning: the remote trunk cannot be read: <reason>; the daemon stays at <12>`
(`starts at <12>` with no daemon). A remote trunk that does not contain the daemon revision prints
`daemon: the remote trunk at <12> does not contain the daemon revision <12>; the daemon does not move`.
The start still exits as the row of `daemon` in [The commands](commands.md) says. The board offers
the same move ([The board](https://github.com/ddinkov10/celetis/blob/main/engine/board/README.md#start),
"Open work during updates").

### A session that you start by hand

A session that you start with `claude` loads the installed plugin. Claude Code loads a plugin for one
project only through `--plugin-dir` or `CLAUDE_CODE_PLUGIN_DIRS`, and project settings cannot set
either one. Set the `celetis.source` mark first. Each shell function below reads it. In a checkout of a marked
source, the function adds `--plugin-dir <top>/plugins/celetis`. `<top>` is the top of that checkout.
In each other folder, it runs `claude` with no change.

In PowerShell:

1. Open the profile with `notepad $PROFILE`. When the file does not exist, run
   `New-Item -Force $PROFILE` first.
2. Paste this function, then save the file:

   ```powershell
   function claude {
     $extra = @()
     $top = git rev-parse --show-toplevel 2>$null
     if ($LASTEXITCODE -eq 0 -and (Test-Path "$top/plugins/celetis")) {
       $common = git rev-parse --path-format=absolute --git-common-dir
       $main = [IO.Path]::GetFullPath((Split-Path $common -Parent)).TrimEnd('\')
       foreach ($src in @(git config --global --get-all celetis.source)) {
         if ($src -and [IO.Path]::IsPathRooted($src) -and
             [IO.Path]::GetFullPath($src).TrimEnd('\', '/') -ieq $main) {
           $extra = '--plugin-dir', [IO.Path]::GetFullPath("$top/plugins/celetis")
           break
         }
       }
     }
     $real = Get-Command claude -CommandType Application, ExternalScript | Select-Object -First 1
     & $real @extra @args
   }
   ```

3. Open a new PowerShell window, and run `Get-Command claude`. The `CommandType` column shows
   `Function`. When PowerShell says that running scripts is disabled, run
   `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`, then open a new window.

In Git Bash:

1. Open the file with `touch ~/.bashrc; notepad ~/.bashrc`.
2. Paste this function, then save the file:

   ```bash
   claude() {
     local top main src
     if top=$(git rev-parse --show-toplevel 2>/dev/null) &&
       main=$(cd "$(git rev-parse --path-format=absolute --git-common-dir)/.." && pwd -P) &&
       [ -d "$top/plugins/celetis" ]; then
       while IFS= read -r src; do
         [ -d "$src" ] && [ "$(cd "$src" && pwd -P)" = "$main" ] && { set -- --plugin-dir "$top/plugins/celetis" "$@"; break; }
       done < <(git config --global --get-all celetis.source)
     fi
     command claude "$@"
   }
   ```

3. Open a new Git Bash window, and run `type claude`. The output starts with `claude is a function`.
   On the first start, Git Bash can show a warning that `~/.bash_profile` is missing. It then makes
   that file, and that file loads `~/.bashrc`.

In the main checkout, such a session loads the working files, so its skills can differ from the trunk
copy that runs the commands. The PowerShell function compares paths with no case check, and it does
not resolve symlinks or junctions.

## The update

### The parts, the source, and the ref

It reads three parts: the engine, the Celetis plugin of Claude Code, and the Celetis plugin of
Codex. Each part follows one ref of its own source: a branch, or a release tag `v<X.Y.Z>`. An absent
ref and `HEAD` mean the default branch of the source. The ref of the engine is the branch of its Git
clone, or the release tag `v<X.Y.Z>` of its npm package
([First install](../README.md#first-install)). The source and the ref of a plugin are the native
marketplace source of its host: for Codex, the marketplace `celetis`. For Claude Code, the order is:

1. With a user entry `extraKnownMarketplaces.celetis` in `settings.json` of the Claude configuration
   folder, the part takes its source and its ref from that entry.
2. A project or local settings layer of the current folder that declares `celetis` with another
   source or ref is then a stop (stop 2 of the list below). A managed settings layer is not read for
   the source and the ref.
3. With no user entry, the part takes them from the last settings layer that declares the
   marketplace `celetis`, a managed layer last, or else from the record `celetis` of
   `plugins/known_marketplaces.json`.

A short ref, of a marketplace source or of `--to <ref>`, names only the branch `refs/heads/<ref>` or
the tag `refs/tags/<ref>`, never a longer ref that ends with `<ref>`. A release form `v<X.Y.Z>`
names only the tag. `ddinkov10/celetis` of Claude Code and
`https://github.com/ddinkov10/celetis.git` of Codex and of the engine are one source. Refs compare
by their full name, so the `HEAD` of Claude Code and the `main` of Codex and of the engine are one
ref, `refs/heads/main`. The target of a part comes from its ref:

| Ref of the part | Target of `celetis update` | Target of `celetis update --to <ref>` |
| --- | --- | --- |
| a branch | the head of that branch | the head of the branch `<ref>`, or the commit of the release tag `<ref>` |
| a release tag | the commit of the newest release tag of the source with the installed major | the head of the branch `<ref>`, or the commit of the release tag `<ref>` |

The installed major of a part is the major of the release that it follows. Only `--to` moves a part
that follows a release to a new major.

For the engine, a release is a version of the npm package `celetis`. `BUN_CONFIG_REGISTRY` selects
the registry, and the default is `https://registry.npmjs.org`. The target of an engine on a release
is `dist-tags.latest` of the package when `latest` has the installed major. Else the target is the
newest published version with that major. The target is not the newest tag. `latest` can be older
than the installed version, and the target is still `latest`. With `--to v<X.Y.Z>`, the engine takes
that version of the package. With a branch, the engine takes Git. So `--to` moves the engine between
the two kinds in both directions. These are errors of the engine part: a registry that is down, an
error answer, a malformed document, a version that the registry lacks, a package whose tag
`refs/tags/v<X.Y.Z>` of `https://github.com/ddinkov10/celetis.git` is absent or on another commit
than the revision in the package, and a registry integrity of the installed version that differs
from its record.

No Git config file, of the system or your own, applies to the read of that tag, so `http.proxy` or
`http.sslCAInfo` there does not apply. For a proxy or a CA, set environment variables, such as
`HTTPS_PROXY` and `GIT_SSL_CAINFO`.

### The target ref and `--to`

"Newest" is the numeric order of the three numbers of the tag, and each plugin part reads the tags
of its own source. A part that follows a release is an error part when its source has no release of
the installed major. Its line names the major and the source. A host with no CLI on `PATH`, or with
no Celetis, is skipped. At a stop of the list below, the command prints one row for each part, with
the part name and its state. The state of an installed part is its release or branch, for example
`main`. It is `up to date: <label>` when the part is at its target. It is
`<label>, the marketplace copy is refreshed` when only the marketplace clone of the Claude part
differs. It is `<ref> → <target ref>` when the target ref is another ref. The row of a skipped part
gives `skipped: <reason>`, and the row of an error part gives `error:` and the first line of the
error.

`celetis update --to <ref>` names one ref, a release tag `v<X.Y.Z>` or a branch, for all three
parts. After the move, each part follows `<ref>`, and a later `celetis update` follows that branch
or the major of that release. A move to an older release is allowed. It exits 2 with the usage line, and
reads no part, when `<ref>` starts with `-`, holds a control character, has the start of a release
tag but not its exact form (such as `v01.0.0` or `v1.0.0-rc1`), or is not a valid branch name for
`git check-ref-format --branch`. A ref that the source of a part lacks, and a tag of the source that
is no release tag, is an error of that part, and its line names the ref. These are also errors of
the engine part, so no part moves:

- A `<ref>` at the commit of the installed engine, when the engine follows another ref:
  `update: the engine follows <full ref> at <revision>, and <full target ref> is the same commit; the engine cannot move between two refs at one commit`.
- A version folder at the target revision that holds another engine:
  `update: <folder> holds another engine than <full target ref>; move it away, then run celetis update again`.

### The stops before the prompt

Before it asks anything, it checks the contract pair of the targets: `plugins/celetis/contract.json`
at the target of each plugin, and `engine/lib/contract/versions.json` at the target of the engine.
It reads them from the Git source of each part, or from the downloaded package after it checks the
integrity and the tag. A part at its target uses the file of its installed folder. It runs no code
of a target. Then it stops with no change at the first of these:

1. A part has an error. A failed fetch or read of a contract file is an error of its part, and its
   line names the path, the source, the target, and the reason.
2. A project or local settings layer of the current folder declares the marketplace `celetis` with
   another source or ref than the user entry. The layer is `.claude/settings.json` of the project
   root, or a `.claude/settings.local.json` that the policy check reads. The user entry is the entry
   after the update, at the target ref when the Claude part moves its ref. For `.claude/settings.json`, the line tells you to
   run `/celetis:setup` in the project. Setup removes an entry that it owns; remove another entry by
   hand. For `.claude/settings.local.json`, the line tells you to remove that entry. Then run
   `celetis update` again, with the same `--to <ref>` if you gave one. On a machine that follows
   `main`, a layer with the source of the user entry and no ref is no stop for `celetis update`,
   and a stop for `celetis update --to v<X.Y.Z>`. On a pinned machine, it is a stop until that
   entry is removed. The step start checks of the daemon do not read this rule.
3. The Claude part moves its ref, and the user settings hold no entry
   `extraKnownMarketplaces.celetis`. The line tells you to add the marketplace as
   [Each machine: Claude Code](../README.md#each-machine-claude-code) says, with
   `claude plugin marketplace add <source>#<ref>`. Run that command, then run the update again.
4. The engine is not installed: run [First install](../README.md#first-install).
5. No host has Celetis: install the plugin as
   [Wire a product project](../README.md#wire-a-product-project) says.
6. The parts that follow a release have two or more installed majors. A part on a branch does not
   count. The line names each part that follows a release, with its release. For example:
   `update: the parts follow different major versions (claude v5.0.0, engine v4.1.0); run celetis update --to v5.0.0`.
   The release in the command is the highest installed release. `celetis update --to <ref>` skips
   this stop, so it completes a stopped move.
7. The pair of the targets does not match. When the engine target has no valid file of served
   versions, it prints one line that says so. Else it prints one line for each plugin target whose
   version the engine target does not serve: the plugin at its target needs contract `<n>`, and the
   engine at its target serves the named versions. A plugin target that declares no valid version
   gets one line that says so. Each line says that nothing changed, and tells you to set one
   compatible source and ref for the parts.

It exits 6 at the first stop, and 3 at each other stop.

An engine installed before the feature folders of the engine (#340) stops `celetis update` at the
stop of the pair with
`update: the engine at <target> declares no served contract versions; nothing changed; …`, and
changes nothing. Run [First install](../README.md#first-install) once to cross the change
(ADR-0114).

The parts can be at different revisions when their contract versions match. After a stop of the
pair, set one compatible source and ref for the parts; with one source, `celetis update --to <ref>`
sets one ref. One source and one ref for all parts is the usual setup.

### The prompt and the result

A part is named by its release or its branch, for example `v4.1.0` or `main`. A label drops
`refs/tags/` and `refs/heads/`. A commit ID and an integrity value stand in no label. A row is the
part name (`engine`, `Claude Code plugin`, or `Codex plugin`) and its state.

The command asks nothing and prints `✓ Celetis is up to date: <label>.` when each part and the
marketplace clone of the Claude part are at their target. The label `<label>` is the release or the branch that
the parts follow. When they follow different refs, it names each part:
`engine v4.1.0, Claude Code plugin main`.

Else it prints the offer: `An update of Celetis is available:`, and one row for each part that
changes. The state is `v4.0.0 → v4.1.0` for a move to another ref. It is `main, 7 new changes` for a
branch. It is `main, another commit` when no list of changes is available. It is
`v4.2.0 → v4.1.0, an older version` for a move to an older release, and that move has no list.

Below the rows, the offer shows what the update brings. A part on a branch shows the titles of the
new commits of that branch, the newest first: `7 changes, the newest first:`, or `1 change:`. The
type of a title goes, and its scope stays. A part on a release shows the changelog of each release
after the installed one, up to the target: `Changelog of v4.1.0, 12 changes:`, or
`Changelog of v4.0.1 to v4.1.0, 3 changes, the newest first:`. The release commit holds that
changelog (ADR-0118). A list shows at most 5 entries. When it has more, the line `  and <N> more`
follows, with a link when the source is on GitHub. The link is the compare view of a branch that
starts at a release, or the changelog file of the target tag. When two parts have two ranges, each
list starts with the part names, for example `engine, 2 changes, the newest first:`.

A release that came before the changelog has no file. Then one line replaces the list:
`The changelog of v4.0.0 is not available: the release has no changelog.`
A branch can lack its list too. Then the line is, for example,
`The list of changes is not available: the installed commit is not in the history of main.`
The update goes on in both cases.

Then it asks `Update Celetis to <target>? Sessions keep running. [Y/n]` one time in an interactive
terminal. `<target>` is the release, for example `v4.1.0`. For a branch it is
`main with these 7 changes`, `main with this change`, or `the checked commit of main` when no list
is available. When the parts have different targets, the question is
`Update the parts above? Sessions keep running. [Y/n]`. With `--to`, the guide lines of a new major
come after the offer and before the question (below). Press Enter, or enter `y` or `yes`, to permit
that exact attempt. The command checks again the revisions that it read before it changes a part.
EOF or any other answer leaves each part unchanged and prints `Nothing changed.`
With no interactive terminal, it stops and exits 3. The stop line tells you to run `celetis update`
in an interactive terminal. No cache path, commit ID, or flag confirms an update.

`--to` can name a release of a higher major than the lowest installed major of the parts that follow
a release. Then the command prints, before the question, one line for each major above that lowest
installed major. The lines stop at the major of the release. Each line is
`v<N> is a new major version. Read its upgrade guide first: <link>`. A move from v4 to v6 prints the
line of v5 and the line of v6. The link is
`https://github.com/ddinkov10/celetis/blob/v<N>.0.0/plugins/celetis/docs/upgrade-to-v<N>.md`. The
question keeps its text and its one answer. A move to the same major, to an older major, or to a
branch prints no such line. A part on a branch has no installed major and does not count. With no
part on a release, no line comes.

After confirmation, it updates each part that is not at its own target, not on its target ref, or
(for Claude Code) has its marketplace clone at another commit, in this order: Claude Code, Codex,
and then the engine. A plugin whose target ref is another ref moves that ref ("The move of a ref"
below). It prints one progress row: `Updating`, then ` ✓ <part>` for each part that it completes,
and ` ✗ <part>` for a part that fails. Then it checks the installed parts and their contract pair
again. The first failure stops the update and exits 6. It prints on stderr
`update: the <part> did not update: <cause>`. When no part was open, the line is
`update: the update stopped: <cause>`. The other lines of the cause follow. Then one row for each
completed part and each incomplete part. A row is the part name, padded to 20 columns, and
`<label> updated` or `<label> not updated`. The label of a part that is not updated is the ref that the part
follows now. A part that is now in an error state gives `error: <first line>`. The last line is
`Run celetis update again. A part that is already updated is skipped.` There is no retry: a new
attempt is a new command and a new answer.
At the end it prints `Updated to <target>. Open a fresh session to use the new skills.` `<target>`
is the target of the question. `Updated the parts above.` replaces it when the question named
the parts. It prints no color when
the stream is not a terminal, when `NO_COLOR` is set, or when `TERM` is `dumb`.

After `✓ Celetis is up to date: <label>.` or the `Updated` line, a plain `celetis update` can print one
more line. The engine must follow a release, and `dist-tags.latest` must have a higher major than
the engine. The line is `v<X.Y.Z> is a new major version: celetis update --to v<X.Y.Z>`. `<X.Y.Z>`
is `dist-tags.latest`. Then it prints `Upgrade guide: <link>` for each major above the engine, up to
the major of that version, in ascending order. The links have the form above. Only the last 100
majors get a guide line. The guide lines before the question of `--to` have no such limit. The line
asks nothing and changes no exit code. After the `Updated` line, the value comes from the discovery that the
apply runs again. So a new major that ships while the question is open shows its line. The confirmed
move keeps its target. `Nothing changed.`, a failure, `--to`, and `update check` print no such line,
and the board shows none.

After `✓ Celetis is up to date: <label>.` or the `Updated` line, the update checks the project. The main checkout of
the current folder must hold a `.celetis.yaml` file. The update then runs `celetis setup status` of the
installed engine in that main checkout, and it waits at most 60 seconds. The host is `--agent`, then
`CELETIS_AGENT`. With neither, it is `claude` when installed, else the first installed plugin host. With no
installed plugin host, no check runs.

Exit 3 prints `update: this project needs /celetis:setup: open a fresh session in <main checkout>, run
/celetis:setup, then run celetis daemon start`. Then it prints the report of `setup status` unchanged.
Each other end prints `update: the check of this project did not complete; run celetis setup status in
<main checkout>`. No end in 60 seconds prints the same line.

Exit 0 with suggestions prints the first line below, then one `•` line for each suggestion:

```text
update: a setup run is suggested for this project: open a fresh session in <main checkout> and run /celetis:setup
  • <subject>: <cause>
```

A `•` line holds the text after `setup: suggestion: ` of one report line, unchanged. Exit 0 with no
suggestion prints nothing. These lines come after the lines above and change no exit code.
`Nothing changed.`, a failure, and `update check` run no check.

`celetis update check` is read-only. It prints one JSON array of the parts. An installed part gives
its folder, source, full ref (`ref`), target ref (`to`), installed revision, and target. The Claude
part also gives `clone`, the `HEAD` of its marketplace clone. Another part gives `skipped` or
`error`. After the JSON, it prints the line or lines of the stop on stderr when the list above gives
a stop. It exits 0, or 6 when a part has an error.

### The agent and the board

The rules of an agent for `celetis update check` and `celetis update` are the **Updates.** item of
[The contract](../references/procedures/entry.md#the-contract): an agent runs the check only on an
explicit request, and never runs an update or answers its question. The report of a requested
check is in [the update module](../references/procedures/updates.md).

The board gives a separate human confirmation. A direct click of a person on **Update and restart**
approves the exact offer that that board holds, for one attempt. The browser supplies only an opaque
offer identifier. The updater checks all installed identities before the first change, and each part
again before its replacement. A changed source, ref, target, scope, registration, sibling set, or
installation requires a new check and decision. An agent cannot click, script, or approve a real
installation update for the person. A terminal update still requires input in that terminal.
[ADR-0048](https://github.com/ddinkov10/celetis/blob/main/docs/adr/0048-direct-board-update-confirmation.md)
records this exception to the terminal-only confirmation of ADR-0028.

A successful update approved in the update dialog of the board restarts the daemon that serves that
board on the installed engine; an update approved in a terminal does not restart the daemon.
[Start](https://github.com/ddinkov10/celetis/blob/main/engine/board/README.md#start) of the board
document gives the dialog, the reconnect, the restart, and **Restart needed**. This policy
supersedes the consumer-exit rule of ADR-0027; see ADR-0028 and
[ADR-0077](https://github.com/ddinkov10/celetis/blob/main/docs/adr/0077-the-master-daemon-hosts-the-board-and-restarts-as-a-successor.md).

### Sessions, the daemon, and the contract check

Codex and Claude sessions and the daemon can stay open. The updater never stops their processes, or
requires the Codex daemon to stop. A fresh session loads the updated skills and tools; running work
can lose old cache files. Restart a session or the daemon if it still needs a resource that the host
replaced. The tool calls of an open Claude Code session run the installed engine when it serves the
contract version of the tools of the session, so the session needs no reconnect. When it does not,
and an update removed the start folder of the session, a call gives exit 3 and a line that tells you
to start a fresh session. A session server that does not run from the install picks the engine of a
call in a Celetis source checkout. It runs the trunk copy of the call's checkout while that copy's
`versions.json` serves the contract and the digest of the session. A root of another shape, or of
another repository, has no trunk copy. Else it runs its
own root while the folder of its engine exists. Else the call gives exit 3 with that line. A call
whose `checkout` is in no Celetis source checkout runs the installed engine when it serves. Else it
gives exit 3. With no installed engine, the line is
`celetis: no engine is installed, and this session runs a Celetis source engine only in a Celetis source checkout; install the engine, then call again`.

An install or an update keeps the version folders that [First install](../README.md#first-install)
names. A daemon whose version folder is gone prints a line that says that the engine version was
removed after an update, and exits 3.

Before each new step session, the daemon compares the contract version in `contract.json` of the
plugin folder of the host of the session with the versions that it serves. When it does not serve
that version, it starts no session, and prints a line that says that the plugin needs contract `<n>`
and names the versions that the engine serves. When the file is missing or holds no valid version,
the line says that the plugin declares no valid contract version in that file. Run `celetis update`,
restart the daemon, then send the request again. `intake` and `assist` make the same check before
they start; `--resume` has no such check. So a host that updates its plugin by itself to a contract
version that the engine does not serve stops each new step until `celetis update` and a restart of
the daemon. The check reads no Git source, so an installation whose marketplace source is not Git,
such as a local Codex marketplace, can start a new step. The host lookup of the plugin folder keeps
its refusals, such as a plugin that is not installed, is disabled, or is ambiguous.

In a [Celetis source](#the-engine-of-a-celetis-source), some Claude Code sessions start with
`--plugin-dir <root>/plugins/celetis`: a step, a resume, the coordinator, the chief, `assist`, and `intake`. There, `<root>` is
the folder of the engine that runs the command. It loads the skills and the step text of that engine in
place of the installed plugin, and the new-step contract check and the update policy do not apply to it:
the engine and its plugin are one copy. `visual`, a Codex session, and an OpenCode session keep the
rule above. The line `claude --resume` that the daemon prints for a stopped run names no `--plugin-dir`.

After `celetis update`, restart the daemon with **Restart** in the board, or with `celetis daemon
stop`, then `celetis daemon start`. Until then, a `run` or `queue` form of another revision refuses
with exit 3. The refusal line names the side that is old, and the act: restart the daemon, start a
fresh session, or run the installed `celetis`. The restart also gives the board the new engine.

The engine runs the updater of its own version folder. When the engine is broken or missing, run
[First install](../README.md#first-install) again. The install refuses a link or `current` file
whose version folder is gone, and a version folder that holds another engine, such as a damaged
folder of the same revision. Move the entry that the refusal names away, then run the install again.
An update rewrites no product file, and there is no automatic fallback to another updater.

### The locks and the host updates

The update of a host plugin holds the updater lock of the profile of that host. A busy lock refuses
the attempt; running sessions do not hold this lock. The update has a deadline of 120 seconds, and
cleans up its child processes. Under the lock, it checks the offered identity and target again; a
change refuses this attempt. A failure
keeps the native diagnostics and reports the observed partial state.

The update of the engine holds `<base>/.local/share/celetis/install.lock`, so a second install or
update refuses while it runs. It installs the target into a staging folder with its locked packages,
checks its source, ref, and revision, or for a package its integrity and identity, and then switches
the engine as [First install](../README.md#first-install) says. A package target with a changed
integrity since the offer is refused. A terminal update stops the clone and the install after 120
seconds each. An update that the board runs sets no time limit on them.

Claude keeps its native installation scope. The update first fetches the exact target into the
marketplace clone, and checks it out detached. A failed fetch or checkout stops the update before
the plugin moves. When only the clone differs, the update moves the clone and runs no native update.
A local change in the clone is an error of the Claude part. The line names the two commands that
discard the change: `git -C "<clone>" reset --hard` and `git -C "<clone>" clean -fd`. When the clone
cannot be read, or the fetch or the checkout fails, run `claude plugin marketplace update celetis`,
then `celetis update`. The pin shows no credential or host-key prompt, so a source that needs a new
login or an unknown SSH host key fails.

For the native update of Claude, the updater registers a private catalog of the approved source at
the exact target SHA for one native update. It restores the saved marketplace entry before it
removes the catalog and releases the lock, also after a native failure, a timeout, or an
interruption. Project settings stay unchanged, and the user settings change only by the move of a
ref (below). When the restoration fails, the error includes the observed native state. When the
registration still points to the catalog or cannot be read, the updater keeps the catalog and
reports its path. Repair the native registration before you remove that catalog or make a new
attempt.

The Codex update changes only the selected source and target, and refuses when the Celetis
marketplace has other configured or listed plugins, also disabled or pending ones. Other
marketplaces stay unchanged. For both hosts, the updater then checks that the installation is
enabled and at the full target revision. For Codex, that is the `HEAD` of the marketplace clone with
its install record, and the plugin cache must equal `plugins/celetis` at that revision. Product
configuration, authentication, and unrelated plugin policies stay unchanged. Setup writes no Celetis
marketplace entry. Keep automatic update of the marketplace `celetis` off: the policy check refuses
a machine where the effective `autoUpdate` of that marketplace is not `false`, when a settings layer
or the native marketplace record sets it. A successful update starts no workflow.

### The move of a ref

A plugin whose target ref is another ref (a release that has a newer
tag) moves its ref under the updater lock of its host:

- Claude Code moves the ref before its update. It sets only the member `ref` of
  `extraKnownMarketplaces.celetis.source` in `settings.json` of the Claude configuration folder, for
  a `github` or a `git` source. It refuses with no write when that entry is missing or changed since
  the offer, when the file holds ambiguous JSON, or when the file changed since its first read. Then
  it runs `claude plugin marketplace add --scope user --json -- <source>#<ref>`, where `<source>` is
  the `repo` of a `github` source or the `url` of a `git` source. That add (Claude Code 2.1.328)
  writes the user settings again with the same values in its own layout: a two-space indent, LF line
  ends, and its own order of members. When the add fails, the report says that the user entry pins
  the new ref and that the add failed, and prints
  `repair: claude plugin marketplace add <source>#<ref>`. Run that command, then run
  `celetis update` again: the Claude part then updates with no move.
- Codex moves the ref after its update. It runs `codex plugin marketplace remove celetis`, then
  `codex plugin marketplace add <source> --ref <ref>`, where `<source>` is the configured URL. A
  marketplace with other configured plugins refuses with no change. When the add fails, Codex has no
  marketplace `celetis`, and the report prints
  `update: codex has no marketplace celetis; repair: codex plugin marketplace add <source> --ref <ref>, then run celetis update --to <ref> again`.
  After that add, the Codex part is at its target, and the next update skips it.
- The engine installs the target as [First install](../README.md#first-install) says, and its
  version folder holds the ref.

The first failure stops the update with the report above. After a failed Codex add, the row of the
Codex part is `Codex plugin        <label> not updated`. After a failed Claude add, the row of the
Claude part is the `error:` row of "The catalog ref" below. Run the repair command that the report prints, when it prints one. A part at its
target is skipped, so the same command again then completes a move that stopped.

### The catalog ref

Claude Code keeps the source of the marketplace in two places: the user entry
in `settings.json`, and the record of `plugins/known_marketplaces.json`, which names the catalog
that it fetched. When the `ref` of the two differs (an absent ref is `HEAD`), the Claude part is an
error part:

`update: the Claude marketplace catalog in <known_marketplaces.json> follows <a>, and the user entry in <settings.json> pins <b>; run claude plugin marketplace add <source>#<b> in a folder with no project entry of celetis, then run celetis update again`.
Run that command as printed. When the user entry has no ref, the command has no `#<b>`.
