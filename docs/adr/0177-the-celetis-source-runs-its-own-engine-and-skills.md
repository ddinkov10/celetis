# The Celetis source runs its own engine and skills

## Date

2026-12-29

## Related

- [Issue #435](https://github.com/ddinkov10/celetis/issues/435): the spec. In this record, "approach A", "approach B",
  and "approach C" name approaches of that spec.
- [CONSTITUTION.md](../../CONSTITUTION.md), amended 2026-12-02: the hard limit "No agent approval of an update" and its
  exception for the copy of the trunk that the daemon of the Celetis repository runs.
- [ADR-0042](0042-one-celetis-program-for-both-hosts.md), "The entry" and "The layout": the entry `celetis`, the install for
  the user, and its version folders stay. The trunk copy is a second store under the Git common folder, and it reuses
  the install of a version folder. `celetis install` and `celetis update` never pass to another engine.
- [ADR-0073](0073-the-runner-commands-are-clients-of-the-master-daemon.md),
  [ADR-0076](0076-the-board-presses-are-requests-of-the-master-daemon.md), and
  [ADR-0078](0078-the-master-daemon-runs-each-landing.md): "With no daemon, a form refuses", "After `celetis update`, the
  maintainer restarts the daemon", and "The landing needs a running daemon of the same revision" stay true (the last one with the exception that
  [ADR-0124](0124-land-runs-the-landing-when-no-daemon-runs.md) already makes for a landing with no daemon). The 120
  seconds of ADR-0073 are the wait of a runner form for its answer. The 120 seconds of Decision 7 below are a wait for a
  successor, and they apply to `land` only.
- [ADR-0085](0085-the-plugin-lives-in-plugins-celetis.md), Decision 8: `claude --plugin-dir plugins/celetis` stays the
  loop of a checkout. Its evidence line "`assist` and `intake` start the host with no `--plugin-dir`" is the state of
  that time.
- [ADR-0097](0097-a-coordinator-session-steers-the-runs-for-the-maintainer.md), the bullet "The old contract version goes":
  `requireContract` still refuses a plugin that needs a contract that the engine does not serve, in each session that
  runs it. A Claude Code session in a Celetis source does not run it (Decision 8), because its plugin and its engine are
  one tree that the verify gate compares.
- [ADR-0118](0118-versioned-releases-and-a-pin-for-each-machine.md),
  [ADR-0134](0134-the-update-pins-the-claude-marketplace-clone.md), and
  [ADR-0138](0138-the-engine-of-a-release-installs-from-npm.md): the release and the update rules for the install for the
  user stay. Only the maintainer's release and update bring this decision to the machine (Decision 9).
- [ADR-0146](0146-codex-support-stays-as-it-is-until-the-maintainer-resumes-it.md): Codex support was deferred when this record was made. The change
  preserved Codex and OpenCode session behavior and ran no Codex check.
- [ADR-0171](0171-a-raise-of-the-config-schema-keeps-the-file-at-the-number-of-the-installed-engine.md) and
  [ADR-0173](0173-verify-and-land-are-a-step-of-their-own.md): each stays. A later change can remove the parts of ADR-0171
  that this decision makes unnecessary in this repository.
- [ADR-0187](0187-a-confirmed-move-follows-the-remote-trunk-in-a-celetis-source.md): a confirmed move to the remote trunk tip
  adds one place where `current` moves, and a second cause of the successor spawn (Decision 4).
- [ADR-0194](0194-the-sessions-of-a-celetis-source-follow-the-trunk-copy.md): this record replaces Decision 3 and
  Decision 4 below.
- [ADR-0224](0224-a-chief-session-decides-for-the-maintainer.md): the command `chief` runs the trunk copy, and the chief session gets the skills of the engine that starts it.

## Context

One machine has one engine and one Claude Code plugin for the user, and every project uses them. A change to Celetis is
usable in this repository only after the machine updates, and that update also moves every product project to the unreleased
change. A lane that raises a schema cannot run on the installed copy at all, because the installed copy reads the old schema
(the lane of #423). The maintainer wants "to make fast improvements working here, but other products wired on the same system
to use the official released version."

This decision changes clauses of earlier records, and each record that it changes states the current decision in whole:
[ADR-0148](0148-a-session-server-follows-the-installed-engine.md) (the pick of a source server and the fourth line of code 3,
the caller in a source checkout, the effect of an update and of `celetis daemon start`),
[ADR-0077](0077-the-master-daemon-hosts-the-board-and-restarts-as-a-successor.md) (the landing as a second cause of a restart),
[ADR-0124](0124-land-runs-the-landing-when-no-daemon-runs.md) (the wait of `land` after a 503 answer), and
[ADR-0090](0090-a-contract-version-replaces-the-same-revision-rule.md),
[ADR-0085](0085-the-plugin-lives-in-plugins-celetis.md), [ADR-0042](0042-one-celetis-program-for-both-hosts.md), and
[ADR-0094](0094-the-lesson-store-lives-in-celetis-lessons.md) (the session that runs no runner check).

## Constraints and evidence

- Claude Code 2.1.334 (installed; documents at `https://code.claude.com/docs/en/plugins/loading.md`): `--plugin-dir` loads a
  plugin directory in place for one session, and it replaces a same-named installed marketplace plugin, silently. Claude Code
  loads a plugin of one project only through `--plugin-dir` or `CLAUDE_CODE_PLUGIN_DIRS`, and project and local settings
  cannot set that variable (`https://code.claude.com/docs/en/plugins/create.md`). Managed settings can turn both off with
  `disableSideloadFlags` (`https://code.claude.com/docs/en/plugins/cli-reference.md`).
- Prior art, read on 2026-12-02. rustup: a directory override selects the toolchain of a directory tree, and the `cargo` on
  `PATH` is a proxy that runs it ([overrides](https://rust-lang.github.io/rustup/overrides.html)). Go: with
  `GOTOOLCHAIN=auto`, the `go` command switches to the toolchain that `go.mod` names before it runs
  ([toolchains](https://go.dev/doc/toolchain)). mise: a shim on `PATH` runs the version that the current directory selects
  ([shims](https://mise.jdx.dev/dev-tools/shims.html)). The compiler of rust runs its own build through a linked
  toolchain while other projects keep the release
  ([rustc-dev-guide](https://rustc-dev-guide.rust-lang.org/building/how-to-build-and-run.html)). VS Code runs an extension
  under development in a separate host while the normal instance keeps the installed extensions
  ([testing](https://code.visualstudio.com/api/working-with-extensions/testing-extension)). nginx starts a new master while
  the old master stops its workers gracefully ([control](https://nginx.org/en/docs/control.html)).
- The install of a version folder is complete or absent, keeps the three newest folders, and refuses a foreign folder
  (ADR-0042, ADR-0091, ADR-0092). The daemon restart keeps the contract of ADR-0077: the old daemon detaches its runs, and
  the successor adopts them.
- The folder check works only from a copy that holds it. The copy that is installed for the user gets it only from a release
  and an update by the maintainer, so the first start needs the order of Decision 9.
- The premise that the native entry hook of a `--plugin-dir` plugin runs is not confirmed. Decision 8 depends on it: a session
  of a source gets its entry block only when that hook loads.

## Decision

The entry `celetis` checks the folder of the command and passes the command to the engine of that folder when the folder is
a Celetis source that the maintainer marked. This is approach A of the spec. The maintainer picked it on 2026-12-02.

1. **The Celetis source checkout, and the trust mark.** `isSourceCheckout` of `engine/lib/source/source.ts` is true for the
   top folder of a Git checkout when all three hold: `engine/celetis` is a file, `plugins/celetis/.claude-plugin/plugin.json`
   has the `name` `celetis`, and the real path of the main checkout of that top equals the real path of one absolute value
   of `git config --global --type=path --get-all celetis.source`. The third test is the trust mark. A value that is not an
   absolute path marks nothing, so a relative value cannot mark the current folder of a command. The maintainer marks a
   repository once with `git config --global --add celetis.source <absolute path of the main checkout>`. The file names
   alone cannot decide, because any clone can hold them, and a clone of another repository would then run its own code in a
   product folder. On 2026-12-03 the maintainer decided that the mark lives outside the repository
   ([#435](https://github.com/ddinkov10/celetis/issues/435#issuecomment-7360805577), after the security review). This
   replaces the mark `celetis.source = true` in the local config, chosen on 2026-12-02, because a folder that ships its own
   `.git` folder can carry that local mark. The check reads the mark with no Git variable of the environment and with
   `GIT_CEILING_DIRECTORIES`, so no Git variable (also `GIT_CONFIG_GLOBAL` and `GIT_CONFIG_COUNT`), no local or system
   config, and no parent folder can mark a folder. `HOME`, `USERPROFILE`, and `XDG_CONFIG_HOME` still select the global
   config file of Git. A read that fails, or no equal value, gives false, so a read error never
   sends a product project to another engine. A linked
   worktree of a source checkout is a **lane checkout** only when Git registered it: its Git folder is in
   `<git common folder>/worktrees`, and `git worktree list` of the main checkout names its top. A `.git` file or an admin
   folder that the folder supplies gives no lane checkout. The main checkout of a source repository is the **main source
   checkout**.
2. **Which copy runs.** `selectEngine` gives the engine root from the folder, the command, and the host:

   | Where the command runs | The engine that runs it |
   | --- | --- |
   | A lane checkout | `<lane checkout>/engine/celetis`, its files as they are |
   | The main source checkout | The trunk copy (Decision 4) |
   | A product checkout, or no checkout | The installed engine, as before |

   Three rules complete the table. The daemon commands `land`, `queue`, `run`, `coordinator`, `chief`, `assist`, `accept-epic`, `intake`,
   `daemon`, and `sauron` run the trunk copy also in a lane checkout. The landing and the daemon run the trunk copy. The
   revision guard of ADR-0148 refuses a client of another revision. A lane that changes such a command checks it by running
   its script by path: `bun --no-env-file --no-install --config=/dev/null --no-macros engine/<name>.ts --agent <host> ...`.
   `install`, `update`, an internal form of `daemon` (an argument that starts with `--`), and the hosts `codex` and
   `opencode` never pass, so the engine that the person started runs them. Each copy applies the same rule, so a passed
   command selects its own root and runs, and it never passes again.
3. **The folder check in the entry.** `engine/launcher.ts` calls `selectEngine` before `help` and `--version`. When the
   selected root is another root, the launcher runs `<root>/engine/celetis` with the same arguments and the same
   environment, and it returns that exit code. The MCP server is the command
   `celetis --agent claude mcp`. The check therefore passes the whole server at its start. `pickEngine` of
   `engine/lib/mcp/engine.ts` picks the engine of each call (ADR-0194, Decision 1). A server that does not run from the
   install runs the trunk copy for a call in a Celetis source checkout. It runs that copy of the call's checkout while
   it serves the contract and the digest of the start entry. Else it runs its own root while its folder exists. Else the call refuses with
   `celetis: an update removed the engine version of this session; start a fresh session`. A call whose `checkout` is in
   no Celetis source checkout keeps the rule of ADR-0148. It runs the installed engine when it serves, and else it gives
   code 3 with the line of ADR-0148. A lane checkout with no `engine/node_modules` gives the error of its own engine, and
   no other copy runs in its place.
4. **The trunk copy, and `current`.** The trunk copy is a Git clone of the main checkout at one revision of the trunk. It
   lives at `<git common folder>/celetis/versions/<full revision>/`, and the file `<git common folder>/celetis/current`
   holds one revision and a newline. It reuses `installVersion` of `engine/lib/install/installation.ts`, which is split from
   `installEngine`, so the layout, the package install, the atomic rename, and the refusals are those of the install for the
   user. The prune keeps the three newest folders, the folder that `current` names, and the folder of each live session. It
   keeps also the folder of each daemon that answers. The install for the user and the trunk copy have separate locks. The lock `installLock` keeps its wait of 0. The lock `trunkLock` (the
   lock name `trunk`) waits up to 300 seconds, because a concurrent first command waits for a clone and a dependency install.
   The file `current` moves in four places. It is written at the first install, when it is absent: the first command that needs
   the trunk copy installs it at `HEAD` of the main checkout and prints `celetis: installs the trunk copy at <12>` to
   stderr. It moves in `startSuccessor` of `engine/lib/daemon/server/successor.ts`, right before the spawn of a successor. A
   landing or a move that a person confirmed (ADR-0187) causes that successor. It moves at a landing in a process with no daemon. It
   moves in `celetis daemon start` with no daemon, after a person confirmed the remote trunk tip (ADR-0187). It does not move
   when a landing or a move installs a newer folder while a daemon runs. The
   reason is the window of a restart: a `land` client that starts in the stop window must run the revision of the stopping
   daemon, get the 503 answer, and wait (Decision 7). A stop during the restart cancels the spawn, so `current` stays.
5. **The landing installs the trunk copy.** After a landing in a source repository, `installLanded` of
   `engine/lib/source/stage.ts` fetches the trunk and installs the trunk copy of the new tip inside the landing line, in the
   daemon or in the `land` process. It prints `land: installs the trunk copy at <12>` and
   `land: the trunk copy at <12> is installed`. A failed install keeps the earlier copy, does not change the landing
   outcome, and prints `land: warning: the trunk copy at <12> did not install: <cause>; the daemon keeps <12>` (with no daemon:
   `...; the trunk copy stays at <12>`). The next landing installs again. In the daemon, a `land` client that leaves does
   not stop this install, because the change is already on the trunk; a stop of the daemon does. The copy is made from a commit of the trunk, never
   from the working files of the main checkout, and the landing already verified that commit.
6. **The daemon moves to the landed trunk.** When the landing line is empty and the staged revision differs from the revision
   of the daemon, `nextStage` gives `restarting.handover`, and the daemon restarts on the staged copy as a successor
   (ADR-0077). A landing that waits in the line runs first, so a restart never ends a landing. `moveTrunkCopy` moves
   `current` before the spawn. When that move fails, the daemon prints
   `daemon: cannot move the trunk copy to <12>: ...; run celetis daemon start` and exits 6. Runs continue across the restart,
   because the successor adopts them. A stop during the restart cancels the successor, as in ADR-0077. The old daemon writes
   `daemon/successor.json` before it closes its socket, with the PID and start time of the due process and the revision of
   `current` before the restart; the successor removes it after its identity file. A record whose process is gone is not due.
   A `celetis daemon stop` that finds no daemon while a successor is due creates `daemon/successor.claim`; the old daemon
   (before its move of `current`) and the successor (before it takes `daemon`) check it, and the first one to create the file
   decides. With the claim of the stop, the restart ends with no daemon and `current` goes back to its revision before the
   restart, so `current` stays, and the stop prints `daemon: the stop cancels the restart; no successor starts`. An update of the install
   for the user does not restart this daemon. Between a landing and the restart, the old daemon reads the landed
   `.celetis.yaml`, and ADR-0171 keeps that file readable for the previous engine.
7. **The `land` client waits for a successor.** After a 503 answer, `land` prints
   `land: the daemon stops; waits up to 120 seconds for a daemon that takes the request` and reads `findDaemon` each second.
   A daemon of its own revision gets the request again. For a daemon of another revision, `land` runs the entry of that revision
   (`daemonEntry`: in a source checkout, the folder under the trunk copy store, else the installed engine at that
   revision) and returns its exit code. With no such entry, `land` exits 3 with the line of ADR-0148. A repost that cannot connect counts as no daemon
   yet, and the wait goes on while no daemon runs. After 120 seconds, `land` prints `land: blocked:` with the first 503
   line and exits 6. A `land` that finds no daemon, or cannot connect, while a successor is due (Decision 6) waits in the same
   way and never lands in its own process; after 120 seconds it prints
   `land: blocked: the daemon restarts and takes no request yet; run the land again after its start` and exits 6. The client cannot know the cause of a restart, so this applies in each project.
8. **The skills.** In a Celetis source, each Claude Code session that the engine starts (a step, a resume, the coordinator, `assist`, and `intake`) gets `--plugin-dir <root>/plugins/celetis`, where `<root>` is the folder of the engine that
   runs (`sourcePlugin` and `sessionPlugin` of `engine/lib/contract/check.ts`). The chief session starts with that flag too
   (ADR-0224). The step text, the entry hook, and the
   skills of that session come from the engine that starts it, and `requireContract` and `requireUpdatePolicy` do not run for
   it, because the session does not load the installed plugin. `visual`, Codex, and OpenCode keep the old rule. The daemon
   sessions keep the main checkout as their start folder (the maintainer decided this on 2026-12-02), so a lane's own skills load
   only in a session that the maintainer starts in that lane with `claude --plugin-dir plugins/celetis`. The resume line that
   the daemon prints names no `--plugin-dir`.
9. **The first start.** The folder check works only from a copy that holds it. The order: the change lands on the trunk, the
   maintainer makes a release with the release script, and the maintainer runs `celetis update` in a terminal. Then, in the
   main checkout, the maintainer runs `git config --global --add celetis.source <absolute path of the main checkout>`,
   `celetis daemon stop`, and `celetis daemon start`. Before that, a session here runs the installed copy, as before. No
   agent runs the update.

## Constitution

Read: `CONSTITUTION.md`, amended 2026-12-02.

- Serves: 1 Intent to release: a change of Celetis reaches use in its own repository at its landing, and each product project
  runs a release.
- Serves: 2 Autonomous steps: a lane that raises a schema runs with no hand repair, and a landing during a restart waits
  instead of a refusal.
- Serves: 3 Verified landing: a landing moves the daemon of this repository only to a trunk tip that passed the verify gate at
  its landing. A tip that this checkout did not land moves it only by the confirmed move of ADR-0187.
- Hard limits and non-goals: the hard limit "No agent approval of an update" conflicted with the automatic move of the daemon
  after a landing. The amendment of 2026-12-02 (the spec on [#435](https://github.com/ddinkov10/celetis/issues/435),
  "Decisions of the maintainer", item 5) states that the copy of the trunk that the daemon of the Celetis repository runs
  after a landing is not an installation for the user.

## Alternatives considered

- **B. An environment that the daemon sets** (the development-host pattern of VS Code). The installed entry stays as it is, and
  the daemon starts each session with a `PATH` that finds the engine of the worktree first. Rejected: a session or a command
  that starts another way silently runs the released copy, so the behavior depends on how the work started.
- **C. A second installation through `CELETIS_HOME`.** Rejected: one fixed installation cannot follow each lane worktree, and on
  macOS and Linux the link on `PATH` ignores `CELETIS_HOME`.
- **A source detected by its file names alone.** Rejected for the reason in Decision 1: a clone of another repository would run
  its own code in a product folder.
- **A fallback from a broken lane copy to another copy.** Rejected: a defect of a lane copy must show in that lane, and a
  process must never run a mix of two revisions.
- **A `current` that moves at each install.** Rejected: a `land` client in the stop window would run the new revision against
  the old daemon, get a refusal, and not wait (Decision 4).
- **Sessions of the daemon that start in the lane worktree.** Not chosen: the maintainer decided that they keep the main
  checkout as their start folder on 2026-12-02 (Decision 8).

## Consequences

- A landed change is live for the daemon and for the main checkout with no update command. A lane runs its own engine
  for each command except the daemon commands (Decision 2). The daemon commands, `land` included, run the trunk copy. A
  product project runs only the installed copy.
- The first command in a clean main checkout installs the trunk copy: a clone and a package install. A cold package cache with
  no registry exits 6.
- A broken engine in a lane stops the commands and the tools of the sessions in that lane. The daemon commands are the
  exception, because they run the trunk copy. No fallback runs. The maintainer repairs it from a session in the main checkout.
- A session that the maintainer starts in a dirty main checkout loads the working files as its skills, and its commands run the
  trunk copy. A difference shows as a usage error or a skill that names an act that the trunk copy lacks. A session that moves
  into a lane keeps the skills of the folder where it started.
- A lane that changes the form of a daemon command can get a usage error from the trunk copy until it lands. The verify gate and
  the check by the path of the script cover the form.
- `disableSideloadFlags` in managed settings turns off `--plugin-dir`, and then a session that the engine starts in a source
  does not start. This machine has no such setting.
- The pass of a command runs one more Bun process.
- A copy from before this change has no rule and runs its command itself. The folder check is live on this machine only
  after the first start of Decision 9.
- Not checked: Codex and OpenCode (ADR-0146).

## Reconsider when

- Claude Code adds a project setting that loads a plugin, or stops replacing a same-named installed plugin.
- A second source repository, a fork, or a product project needs its own copy: the mark and the file names then need a different
  design.
- The maintainer wants other projects to follow a channel or a pin other than the installed copy.
- The install of the trunk copy is slow or fails often enough that a landing ends with the warning line each time.
- The extra Bun process of a pass costs time that a person notices, or the entry starts to need a cache of the selection.
- Work starts on source-engine selection for Codex.
