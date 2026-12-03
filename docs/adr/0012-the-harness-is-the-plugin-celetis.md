# The harness is the Claude plugin `celetis`, and each product project wires it in

## Date

2026-12-02

## Related

- ddinkov10/fwrh_calculator#435 (this change): the spec, the plan, and the comment
  `## Risk results`
- ddinkov10/fwrh_calculator#430: the board became a package of its own (ADR-0009). Part 4 of the
  related plan of its spec was "the harness in a repository of its own, with Copier"
- ddinkov10/fwrh_calculator#412: the superpowers plugin and its auto-update (ADR-0010)
- ddinkov10/fwrh_calculator#394: the last change of the harness in its first repository
  (ADR-0011). It landed before the move of the harness files
- ddinkov10/fwrh_calculator#442: the harness records in the ADR store of that product
- ddinkov10/fwrh_calculator#422: the runner and the board on a Windows host, with no bash file
- ddinkov10/agent-board#5: the lane flow in `ddinkov10/agent-board`. It was
  ddinkov10/fwrh_calculator#431, the number that ADR-0009 names
- ADR-0002 (`docs/adr/0002-loop-script-and-mod-run-the-agent-flow.md`): the runner, the gate
  rule, the lock, and the record of the steps with no progress
- ADR-0005 (`docs/adr/0005-herdr-gives-the-session-state-and-ends-each-step.md`): the step end
  through herdr
- ADR-0006 (`docs/adr/0006-domain-routing-and-the-domain-skills-go.md`): a custom part is no domain
  skill
- ADR-0008 (`docs/adr/0008-the-build-step-lands-the-change.md`): the landing script, its two
  mechanisms, and the marks of a landing on the issue
- ADR-0009 (`docs/adr/0009-the-board-is-a-package-of-its-own.md`): the package, contract 1, and
  the trust boundary
- ADR-0010 (`docs/adr/0010-the-superpowers-plugin-stays-and-updates-itself.md`): superpowers
  stays a plugin of its own, and its facts on the plugin records are evidence here
- ADR-0011 (`docs/adr/0011-a-step-session-hands-a-stop-to-the-issue.md`): rules 4 and 5 of the
  step text
- `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`, `scripts/celetis`,
  `scripts/root.sh`, `scripts/agent-flow.sh`, `scripts/worktree.sh`, `tests/text.test.sh`

## Context

Until this change the harness lived in `ddinkov10/fwrh_calculator`, the repository of the first
product that used it. ADR-0001 to ADR-0011 record how it grew there. At the time of the spec
(commit `040f54c` of that repository) it was 17 skills, one command, six scripts with four tests,
one step text, and four documents. That home had two defects:

- **A second product project could get the harness only as a copy, and each copy drifts.** The
  maintainer runs the agent flow in more than one repository (ADR-0008, ADR-0009).
- **The harness files named parts of that product**: its `backend` and `frontend` folders, its
  staging stack, and its promotion. So a copy did not run in another project with no edit.
  ADR-0009 gives the size: the harness without the board was about 50 files, and 35 of them named
  parts of the product.

The maintainer said: "I want to have one generalized harness, like the one that is in this repo,
to be installable like a plugin to multiple product projects, so they can reuse our pipeline flows
such as intake, triage, type lanes, specification, implementation, the wrapping around
superpowers", and: "my top priority is to up the harness changes and move it outside and install
it as plugin so i clean the repo from internal harness".

Two earlier texts pointed another way. One said that the harness can move to another
repository with no plugin. The spec of ddinkov10/fwrh_calculator#430, which moved the board out
as a package (ADR-0009), named Copier for the harness in its related plan. Copier is a tool that
copies a template into each repository.

This record is layer 1 of the request: the general harness is a plugin in a repository of its
own, the first product project runs on it, and the copy inside that project is gone. The
maintainer said: "layer one is everything that we will extract. So this project in particular can
work. After that, with new issues, we will add new functionality there, such as setup,
additionals, skills, agents".

The build of ddinkov10/fwrh_calculator#435 wrote this record when the scripts and their tests
were in the plugin repository. The documents and the skills were not there, no lane had run in
`ddinkov10/celetis`, and `ddinkov10/fwrh_calculator` still had its own copy of the harness. For
those parts this record holds the decision, and that issue holds the results.

## Constraints and evidence

Read on 2026-10-12 for Claude Code 2.1.296 (installed), where a line gives no other date. A source
`docs:<page>` is `https://code.claude.com/docs/en/<page>`.

The documents of Claude Code, on a plugin:

- A skill `review` of the plugin `my-plugin` is `/my-plugin:review` (docs:plugins-reference).
- Files in `bin/` of an enabled plugin are on the `PATH` of the Bash tool only, after the entries
  of the user, so a command of the user with the same name comes first
  (docs:plugins/components).
- `${CLAUDE_PLUGIN_ROOT}` is put into the body of a plugin skill at load. It is not in the
  environment of a Bash tool command, and its folder changes with each version
  (docs:plugins-reference).
- A plugin gives no permission rule: its `settings.json` applies only `agent` and
  `subagentStatusLine` (docs:plugins/components).
- A plugin whose declared dependency is missing does not load, and a dependency of another
  marketplace installs only with the setting `allowCrossMarketplaceDependenciesOn`
  (docs:plugins/dependencies).
- `plugin.json` needs only `name`. `marketplace.json` needs `name`, `owner`, and `plugins`, and a
  relative source of an entry starts with `./` (docs:plugins/manifest-reference,
  docs:plugins/marketplace-reference). `claude plugin validate <path>` exits 0 with warnings, and
  a missing `version` is a warning (docs:plugins/cli-reference).
- With no `version` in the manifest and in the marketplace entry, the version of a plugin is the
  commit. With a `version`, a user stays on a copy until the string changes (docs:plugins/loading,
  docs:plugins/host-marketplace).
- A `--plugin-dir` plugin takes the place of an installed plugin with the same manifest name
  (docs:plugins/loading).

The documents of Claude Code, on the install and the update:

- Claude Code does not fetch a plugin that only the project file enables, unless its marketplace
  entry has a relative-path source. Such a plugin needs no install record (docs:plugins/loading).
- `extraKnownMarketplaces` of a project file registers a marketplace after the workspace trust
  dialog. An entry takes `source` and an optional `autoUpdate`. A cloud session adds no such
  marketplace (docs:settings-reference).
- Claude Code clones a private marketplace with the git credentials of the machine and never
  prompts. For `owner/repo` it uses SSH when the key works, else HTTPS. A token in the
  environment works only through a credential helper (docs:plugins/install,
  docs:plugins/host-marketplace).
- Auto-update is off by default for a marketplace that is not official. An interactive session
  runs the update pass at most 10 minutes after its first message and keeps the versions that it
  loaded (docs:plugins/loading; ADR-0010 has the rule in full).
- `claude plugin update <plugin>` takes `--scope <user|project|local|managed>`. With no scope it
  updates the most specific record of the current project. The documents do not say if it
  refreshes the marketplace first; `claude plugin marketplace update [name]` does
  (`claude plugin update --help`, docs:plugins/cli-reference).
- `claude plugin list --json` prints an array. Each record has `id`, `version`, `scope`,
  `enabled`, and `installPath`, and a `project` record has `projectPath` (a run of the command).
- Claude Code removes the folder of an old version in a background cleanup 14 days after an
  update, "so a session that already loaded the old version keeps running" (docs:plugins/loading,
  "Cleanup of previous versions").

The documents of Claude Code, on a skill and on a permission rule:

- A `` !`<command>` `` line of a skill runs through bash before Claude gets the skill, in the
  current folder of the session shell. Its output takes the place of the line, and its stderr
  goes into the text. "A failed command aborts the entire skill invocation". The setting
  `disableSkillShellExecution` turns such lines off, for plugin skills too (docs:skills).
- An injected command never prompts. Outside auto mode, a permission check that does not return
  allow aborts the invocation, and `allowed-tools` pre-approves a command. The documents also
  say: in auto mode the skill loads with an instruction to run the command first (docs:skills).
  The probes below correct this sentence for a command that only reads.
- `disable-model-invocation: true` makes a skill start only from `/name`. The documents name no
  substitution in a supporting file of a skill (docs:skills).
- `Bash(scripts/celetis land *)` matches `scripts/celetis land` with or with no arguments, and
  not `./scripts/celetis land`: a rule matches the text before its first `*` (docs:permissions).
- In `claude -p`, a skill that the prompt names with `/skill-name` runs, and the session shows no
  trust dialog (docs:headless).

Other facts:

- agent-board v1 reads its config from the constant path `.claude/agent-flow/board.json`, and an
  entry of that config starts a file inside the main checkout. The repository
  `ddinkov10/agent-board` is private, and a workflow of another repository cannot read it.
- The resolver finds a live landing in the process list with the pattern `*land.sh*`, and the
  runner finds a live runner with `*agent-flow.sh*`.
- Before this change, the marketplace `dinq` of the private repository `ddinkov10/dinq-harness`,
  with the entry `"source": "./"`, was installed at the `user` scope on the machine of the
  maintainer (`~/.claude/plugins/installed_plugins.json`).
- The worktree guard (ADR-0011): a session in a lane worktree refused `bash --version`, a `for`
  loop with `gh`, and two compound commands with git, and it ran
  `git -C <folder outside the worktree> rev-parse --git-dir`. So the build made each change of
  the plugin repository in a session outside a worktree.
- On 2026-10-12 `ddinkov10/celetis` was private and empty. gh 2.100.0 moves an issue with
  `gh issue transfer`, and `gh label create <name> --force` updates a label that is there.
- In `ddinkov10/fwrh_calculator`, `docs/adr/README.md` and the deployment runbook were the two
  documents outside `AGENTS.md` that named a lane command.

The probes. The build made them on 2026-10-12 on the Mac of the maintainer, with the plugin
`celetis@celetis` from `ddinkov10/celetis`. `P` was a new repository whose `.claude/settings.json`
held the marketplace and the two enabled plugins, and no permission rule. A turn was
`claude -p --no-session-persistence --permission-mode <mode> '/celetis:probe'` in `P`. The comment
`## Risk results` on ddinkov10/fwrh_calculator#435 holds each result with the name of its
evidence file. The files are in the lane worktree of that issue, and they go with it at the
landing. R1 to R5 are the risks of the spec. A "ruling of the build session" is a decision that
the build session made on these results. It is not a result of a probe.

- **R1, the wiring from the project file only: not shown.** Before each install, a turn in `P`
  did not load the plugin, and it added no marketplace and no record. Limit: a `-p` turn shows no
  trust dialog, so `P` was not a trusted workspace, and the probe does not show what an
  interactive session does after the trust dialog. The two commands of the Decision gave a
  `user` record at the head of `main` with no prompt (the clone used SSH), and
  `scripts/celetis capscore 1 0 1 1 1 0` then ran in `P`.
- **What the two commands write.** `claude plugin install` puts `"celetis@celetis": true` into
  `enabledPlugins` of `~/.claude/settings.json`. `claude plugin marketplace add` puts the
  marketplace into `extraKnownMarketplaces` there, with no `autoUpdate`.
- **R5, the lookup of the launcher: holds.** `claude plugin list --json` took 0.67, 0.72, 0.68,
  0.68, and 0.68 s in five runs in `P`, against a limit of 1.5 s. A second set of five gave a
  median of 0.70 s.
- **R4, the line of the custom part: holds.** The line of the Decision is a ruling of the build
  session. With that line in a throwaway skill, a turn in `default`, in `auto`, and in `dontAsk`
  gave the text of the custom file, with no tool call and no error text. After
  `cd .claude/agent-flow`, the Skill tool gave the same text. After `EnterWorktree`, it gave the
  custom file of the lane branch. In a worktree with no custom file, the skill showed no error,
  and it got the text that "With no custom file" in the Decision names.
  - The permission check is active in these turns: a control skill with a line that writes a
    file did not load in `default` and in `dontAsk` (`Shell command permission check failed`). In
    a `-p` turn, a failed check gives an empty answer and exit code 0.
  - In `auto`, a line that only reads ran when the skill loaded, with no tool call. The control
    line, which needs an approval, went to the model, and the model ran it with the Bash tool.
  - No turn loaded a skill and then entered a worktree. "Which checkout" in the Decision follows
    from the time at which the line runs.
  - In a folder that is no git repository, the shell text of the line prints one `fatal:` line
    of git on stderr and exits 0. No turn loaded a skill in such a folder.
  - Limit: each turn was a `-p` turn in `P`, which was not trusted and had no permission rule.
    No turn probed the line together with the `allow`, `ask`, and `deny` rules of a product
    project.
- **R3, the update before a step: holds.** The two commands of the Decision are the default of
  decision 8 of the plan. The probes confirmed that default, and the build session kept it by a
  ruling. `claude plugin update celetis@celetis --scope user` alone refreshes the marketplace
  clone and moves the `user` record: in five runs it got a new commit in about 5.5 s, and a new
  turn then printed the new version. But after a refresh of that clone it makes no fetch for
  about 30 s. 3 s after a refresh it printed
  `celetis is already at the latest version (eef069313c98)` in 0.64 s with exit code 0, while
  `main` of `origin` was at `5202ff8`. Directly after that, the two commands moved the `user`
  record to `5202ff806686`. The documents state a rule of 30 seconds for the refresh before an
  install (docs:plugins/loading).
  - Times of the two commands, for a repository of about ten files: 5.55 s and 0.67 s with a
    new commit, and about 3.6 s and 0.65 s with nothing new. For a new commit the first command
    makes a full new clone.
  - Exit codes: each run of the two commands exited 0, also with nothing new. A plugin name
    that does not exist exited 1. No probe shows a fetch that fails (no network, no
    credential).
  - `claude plugin update celetis@celetis` with no `--scope`, in a checkout that has a `project`
    record, moved only that record, and a new turn did not get the new version.
  - A turn in `P` loaded the folder of the `user` record, also when the `project` record of `P`
    was newer. Limit: the documents say that a project-scope plugin loads only after the trust
    check, and `P` was not trusted. So the turns do not show which record an interactive session
    in a trusted checkout loads.
  - `claude plugin uninstall celetis@celetis --scope project` removes the entry of the plugin
    from `enabledPlugins` of the project file.
  - No update removed a version folder. The folders that no record named had a marker
    `.orphaned_at`. No probe shows the cleanup after 14 days.
- **R2, `autoUpdate` in a project file: holds.** ADR-0010 records that this was not tested. The
  probe was one interactive session in the trusted checkout of `ddinkov10/celetis`. The project
  file of that checkout holds the key on the entry `celetis`, and the entry `celetis` of
  `~/.claude/settings.json` had no `autoUpdate`. Before the session, the `user` record, the
  `project` record of that checkout, and the marketplace clone were at `6793272cdd9d`, and
  `main` was at `8943f2d5ea39`. 3 min 18 s after the start of the session, the two records and
  the clone were at `8943f2d5ea39`, and no `claude plugin` command ran. So the key of the
  project file is sufficient for `celetis` in a trusted folder, and the new version reaches the
  next session. The probe is one run, in a checkout that has a `project` record.
- **A session in a trusted checkout with the project file makes a `project` record.** One
  headless turn in the checkout of `ddinkov10/celetis`, after its project file was there, made
  a `project` record of that checkout at the version of the `user` record. The update before a
  step moves only the `user` record, and the auto-update of R2 moved the two records.
- **V5 of the Verify phase: the runner updates the plugin before a step.** On 2026-10-13 the
  runner, started in a lane worktree of `ddinkov10/fwrh_calculator`, moved the `user` record
  from `8943f2d5ea39` to `652f410a7375` in 7 s, with no command by hand. The transcript of the
  session that it started holds only the folder of the new version.
- **V5b of the Verify phase: a session loads the version of the `user` record.** The check ran
  on 2026-10-13, directly after that update of the runner. The `user` record of
  `celetis@celetis` was at `652f410a7375`, and the `project` record of the trusted checkout of
  `ddinkov10/celetis` was at `8943f2d5ea39`, behind it. One interactive session in that checkout
  (`claude --permission-mode auto '/celetis:guide …'`) got the path
  `…/cache/celetis/celetis/652f410a7375/docs/agent-flow.md`. So a session loads the version of
  the `user` record, also when the `project` record of its checkout is behind, and the update
  before a step needs no third command.

The scripts and their tests, at the date of this record:

- Each script test of the plugin passes in `scripts/verify.sh`, under `/bin/bash` 3.2 of macOS,
  and in the workflow on Linux. Each test of a script starts it from a folder with a space.
- A script that reads the product project stops outside a git repository with the `fatal:` line
  of git: `worktree.sh`, `land.sh`, `next-step.sh`, and `agent-flow.sh`. The script is in the
  folder of the plugin, so only the current folder names the product project. `capscore.sh` and
  `root.sh` read no product project and run in each folder.

## Decision

The general harness is the Claude plugin `celetis`. It lives in the repository `ddinkov10/celetis`,
which is also its marketplace. A product project holds no skill, no script, and no document of the
harness. It gives its product parts in three places: its `AGENTS.md`, its config, and its custom
parts. It also holds its wiring, its worktree setup, its decision store `docs/adr/`, and its lesson
store. `ddinkov10/fwrh_calculator` is the first product project,
and `ddinkov10/celetis` is the second: it runs its own lanes on its own landed plugin.

The maintainer made these decisions in the `specify` session of 2026-10-12:

1. **A Claude plugin takes the place of the Copier approach.** The maintainer said: "yes it
   replaces the copier approach".
2. **The open harness changes land before the build.** The maintainer said: "first finish what
   the harness has to udpate from the issues and then move it outside of the repo".
   ddinkov10/fwrh_calculator#394 was the open one.
3. **Layer 1 is the move, and each later function is a new issue**: a setup command, add-on
   parts, verify scripts, another tracker, and the other product projects.
4. **`ddinkov10/dinq-harness` is not the home.** That repository is a fork of superpowers with
   the plugin `dinq-harness`. The maintainer said: "dinq harness is gone, it's a dead end, skip
   it". The lane skills keep their calls to the upstream `superpowers:*` skills (ADR-0010).
5. **The name is `celetis`**: the repository, the plugin, and the prefix `/celetis:`. A
   repository with that name held an earlier attempt. The maintainer deleted it and made the new
   one, so that the build makes none: "as prerequisite i can create the new one so the agent
   doesn't have issues". The earlier attempt also had a global command `celetis` on the machine
   of the maintainer, which the maintainer removed.
7. **The lanes run in `ddinkov10/celetis`, and the agent board is set up there.** The maintainer
   said: "the lanes should work there, and agent board should be set up".
8. **The promotion parts and the verify gate stay in each product project.**
9. **A step takes a custom part from the product project.** The maintainer said: "with an option
   to add a custom part of the prompt in each step", and: "that custom part to be injected into
   the generalized prompt". An add-on is not for each project: "verifications done on a real
   device, for example, emulator or such spikes are add-ons that not all projects needs".
10. **The config folder keeps the name `.claude/agent-flow/`.** The maintainer said: "Keep the
    config folder as is, it will open a new separate set of issues on both repos, so the agent
    board and the celetis in union change the paths".
11. **The harness ADRs get a copy in `ddinkov10/celetis`, with numbers from ADR-0001.** The
    maintainer said: "celetis copy of ADR should start from 1 not 7".
12. **A session by hand keeps working on a Windows host.** The maintainer said: "session by hand
    is good to be working even if not full auto is possibl through cli or agent baord". The
    runner and the board on a Windows host stay with ddinkov10/fwrh_calculator#422.
13. **No automation outside `ddinkov10/fwrh_calculator` names a harness command or a harness
    path.** The maintainer was asked about a daily job, a shell alias, and a routine, and said:
    "no".
14. **The later issues have an order**, below. The setup command comes after the first product
    project that gets the plugin by hand: "Step three will be the first one that we will see
    what we have to address as a setup".
15. **The ADR store of `ddinkov10/fwrh_calculator` gets no record of the move.** The session
    proposed a short record there that points to this one. The maintainer said: "the product
    project ADR Sshould care only about the product project ADR not outside scope, open separate
    issue in this repo to handle this". ddinkov10/fwrh_calculator#442 is that issue.
16. **The CI of `ddinkov10/celetis` skips the contract check of the board, and a later issue
    ends that difference.** The maintainer chose the skip over a credential as a secret of the
    repository: "CI skips this one check, but note as separate issue to handle this divergence".

**Calls of the session.** The maintainer did not make these choices. Each one is a choice of the
`specify` session, which the maintainer could correct at the review of the spec:

- **A product project uses the skills of the plugin directly, and nothing copies a skill into a
  project.** One copy on the machine gets each fix at once.
- **The name `agent-flow` stays in each place in layer 1**: the config folder, the runner
  (`scripts/celetis agent-flow`), the lock folder `<git common dir>/agent-flow/`, the git config
  key `agent-flow.gate.<step>`, and the line prefix `agent-flow: `. A rename of one part gives
  two names for one thing.
- **The root of the repository is the marketplace**: `.claude-plugin/marketplace.json` has one
  entry. The id is `celetis@celetis`.
- **The skills are in one flat folder**, and the README groups them.
- **The scripts stay bash.** A move and a rewrite in one change cannot be checked against each
  other. The script files keep their names, because the resolver and the runner find a live
  script by its name in the process list.
- **The history of `ddinkov10/celetis` starts new.** Each commit that brings harness files names
  the commit of `ddinkov10/fwrh_calculator` that they come from,
  `29422924717bb6d53f12a2c8ac19e052eee6b493`.
- **`ddinkov10/celetis` lands with the mechanism `pr`.**
- **The plugin declares no dependency on superpowers.** The settings file of each product
  project enables the two plugins.
- **The numbers of the ADR copies come from the store at the time of the build.** "The ADR
  copies", below, holds the rule of a copy.
- **A project can have a custom part for each skill.** `ddinkov10/fwrh_calculator` gets two:
  `hotfix.md` and `implement.md`.

**The plugin.** It holds 18 skills in four groups: the lanes (`intake`, `triage`, `feature`,
`bug`, `hotfix`, `chore`), the steps (`specify`, `plan`, `implement`), review and memory
(`critic-loop`, `polishing-code-comments`, `lesson`, `lesson-review`,
`record-architecture-decisions`, `doc-drift-sync`), and the helpers (`prototype`,
`writing-for-agents`, `guide`). `guide` was a command, and it is a skill that only the user
starts. The plugin also holds the scripts, the step text, and the documents. It has no `bin/` folder, no
hook, and no declared dependency.

**The commands.** In a session, a skill of the plugin is `/celetis:<skill>`, and a skill that
starts another skill names it the same way. A skill cites a document of the plugin as
`${CLAUDE_PLUGIN_ROOT}/docs/<file>`. The runner starts a step as before, with two changes: the
first prompt is `/celetis:<step> #<n>`, and the step text comes from the plugin. The session name
stays `#<n> <step>`, and the `step` field of contract 1 keeps the bare step name. The resolver
prints `run /celetis:<step> #<n>`, and its line for a finished issue is `stop #<n> is finished.`,
with no hint.

**The wiring.** Each machine runs `claude plugin marketplace add ddinkov10/celetis` and
`claude plugin install celetis@celetis` one time: R1 is not shown. The `.claude/settings.json` of a
product project enables `superpowers@superpowers-marketplace` under `enabledPlugins`, and it holds
the `deny` rules of the project. A plugin gives no permission rule.

**The worktree setup.** The worktree command makes the worktree and the branch from the default
branch of `origin`. It reads that name from the code host of the project only when it makes a new
branch. It then runs the worktree setup of the project in the new worktree, with the main checkout
as its argument and with stdout sent to stderr. So the setup can print, and the path of the
worktree is the only stdout line. A non-zero exit removes the new worktree and prints
`worktree setup failed`. A project with no worktree setup gets no setup. The marker of a setup that
is done is `<git dir of the worktree>/agent-flow-setup-done`: a file in the working tree makes the
tree dirty. A lane worktree that the old harness made has no such marker, so its setup runs one
more time.

**A custom part.** It is the custom entry of one skill of the plugin in the config of a product
project. Its text is an addition to one step. It cannot remove a rule of the general skill, and it
is no domain skill (ADR-0006).

- **Which checkout.** A skill that is the first prompt of a session, as in each step that the
  runner starts, reads the custom part of the main checkout. A skill that loads after
  `EnterWorktree` reads the custom part of the lane branch. So the sentence of the spec "a lane
  reads the custom part of its branch" holds only for a skill that loads inside the lane
  worktree.

**The general text.** No skill, script, or document of the plugin names a part of a product. A
product line of the old harness has one of three homes: the `AGENTS.md` of the product project,
for a fact that more than one step needs (the plugin names the role, for example "the verify gate
of the project"); a custom part, for an addition to one step; or no home, when a rule of
`.claude/settings.json` or the gate holds it already. A skill changes only where it names a
product part, a path of the harness, or a command name.

**The ADR copies.** ADR-0001 to ADR-0011 are the copies of ddinkov10/fwrh_calculator ADR-0007
to ddinkov10/fwrh_calculator ADR-0017, in the same order: the number of a copy is the old number
minus 6, and its file keeps its slug. A copy changes only in its numbers. Each reference to one
of those eleven records has the new number, apart from one sentence of ADR-0008 that quotes two
issue texts (Consequences). Each reference to a record of that product has
`ddinkov10/fwrh_calculator ` before it, as in ddinkov10/fwrh_calculator ADR-0005. Line 3 of a
copy names its source. No other text changes, so an issue number in a copy is an issue of
`ddinkov10/fwrh_calculator`. The records stay in that repository too.

**`ddinkov10/celetis` as a product project.** Its `.claude/settings.json` enables the superpowers
plugin and denies `gh pr merge`. Its landing is `pr`, each gate is `me`, and its board has the port
4404, so its board runs beside the board of the first product project on 4403. The repository needs
no worktree setup and no custom part. A session there loads the installed plugin, which is the
landed `main`, not the files of the checkout. `claude --plugin-dir plugins/celetis` loads the files
of the checkout for a test of a change.

**Decisions of the plan.** The plan of ddinkov10/fwrh_calculator#435 made eighteen decisions.
The parts above hold three of them: the install record ("The wiring"), the marker and the trunk
("The worktree setup"), and the map of the ADR copies ("The ADR copies"). Eight decisions are on
the way and the order of the build, not on the plugin. The plan and the order of the build are on
ddinkov10/fwrh_calculator#435.

**The later issues**, in the order that the maintainer approved. They are issues of
`ddinkov10/celetis` unless the line names another repository.

1. The rename of `agent-flow` to `celetis-flow`, with an issue in `ddinkov10/agent-board` for
   the config path. It is first, so that no new product project gets the old path.
2. The plugin in `porftolio-rebalancer`, by hand. Its issue records each file that the hand work
   wrote, and each general part that is still not in the plugin.
3. A setup command that asks about a project, writes its files, and sets up the agent board. It
   is built from the record of step 2.
4. The add-on parts, for example a check on a real device or an emulator.
5. The plugin in `norla`, as the first user of the setup command. It is a mobile app, so it
   comes after the add-on parts.
6. With no order between them: a setup that writes verify scripts for a product project, a fully
   local flow with no issue tracker, and Plane as the issue tracker.

Two issues have no place in the order: the contract check of the board in the CI (decision 16),
and a runner that stays open for more than 14 days (Consequences).

## Alternatives considered

- **Copier: a template that copies the harness into each repository.** The related plan of the
  spec of ddinkov10/fwrh_calculator#430 named it. Each copy can drift, and ADR-0009 rejected
  Copier for the board for that cause.
- **A copy of each skill in each project, which the plugin writes or updates.** The maintainer
  asked which is best: skills that the plugin applies to a project, or skills that the project
  uses directly with its custom parts injected. A project can then edit each line of a step. But
  a copy drifts, and a fix must reach each copy.
- **The fork `ddinkov10/dinq-harness` as the home.** It holds the plugin `dinq-harness` in a
  fork of superpowers. The maintainer said that it is a dead end (decision 4).
- **The wiring from the project file only**, with no command on a machine. The documents allow
  it for a relative-path entry. "The wiring" in the Decision gives the cause against it.
- **A declared dependency on superpowers.** The two plugins come from two marketplaces, so the
  dependency needs one more setting, and a plugin whose dependency is missing does not load.
- **Folders for the groups of the skills.** They need a `skills` list in the manifest and give
  nothing more.
- **The rename of `agent-flow` in this change.** The board reads a fixed config path, so the
  rename is one change in two repositories together. It is the first later issue.
- **A credential of `ddinkov10/agent-board` as a secret of the CI**, so that the CI runs the
  contract check. The maintainer chose the skip (decision 16).
- **A short record in the ADR store of `ddinkov10/fwrh_calculator` that points to this one.**
  The maintainer rejected it (decision 15).
- **A marker of the worktree setup in the working tree.** It makes a new worktree dirty unless
  each product project ignores the file.

## Consequences

- One copy of the harness serves each product project on a machine, and a fix reaches each one
  with no copy step. A product project holds its wiring, its config, its custom parts, its
  worktree setup.
- **The costs of direct use.** Each command has the prefix `/celetis:`. A project can only add
  text to a general step. The repository has no branch protection, so each process that has the
  git credential of the maintainer can push to `main`.
- **One version for each machine (R9).** The product projects of a machine always run the same
  version, and a project cannot stay on an older one.
- **A Windows host (R10).** The Bash tool of a Windows host is Git Bash, and the scripts run
  there. The check passed on 2026-10-14 on
  Windows 11 Pro 10.0.26200 with Git for Windows 2.40.0, Claude Code 2.1.299, `gh` 2.83.2, and
  `jq` 1.8.1, at `df5c78e` with the plugin record at `df5c78ef723f` at the `user` scope (the
  `## Windows check` comment on ddinkov10/fwrh_calculator#435): the two install commands exit 0,
  a clone with `core.autocrlf=true` keeps LF, a headless `/celetis:guide` turn answers with
  `scripts/celetis next-step` and shows its custom part, `scripts/celetis next-step --open`
  prints one row and `scripts/celetis worktree 3` prints a path under `.claude/worktrees/`, and
  with no `jq` on `PATH` the launcher prints `celetis: jq is not on PATH` and exits 1. The
  interactive `/` menu was not checked.
- **The Windows path limit.** In a clone with a path of about 135 characters,
  `scripts/celetis worktree 3` stops with `error: unable to create file
  docs/adr/0004-the-board-shows-what-each-agent-asks-and-unblocks-a-stuck-card.md: Filename too
  long`, and it leaves the local branch. The worktree adds `.claude/worktrees/<n>-<slug>/` (up
  to 50 characters) and the longest tracked path is 79 characters, so a clone path of more than
  about 130 characters goes past the limit of 260. A clone under `C:\Users\<name>\PROJECTS\` is
  far below it. `git config --global core.longpaths true` removes the limit.
- **The order of the acts after a probe.** The worktree command with `--remove <n>` refuses while
  the issue is open and its branch has no merged PR, so the issue closes first and the worktree
  goes after it.
- **Each machine needs two commands one time.** The install enables the plugin at the `user`
  scope, so each session of that machine loads it, in each folder.
- **The plugin is on in each folder of a machine.** A session in a project that is not wired
  also lists the 18 skills, and a lane skill that starts there from free text makes a GitHub
  issue. Layer 1 keeps the install at the `user` scope. The documents give a way to limit this,
  which is not shown here: `"celetis@celetis": false` in `enabledPlugins` of `~/.claude/settings.json` turns
  the plugin off at the `user` scope, and the project file of a wired project turns it on
  (docs:plugins/loading, "Disabled in user settings but still loads", read on 2026-10-13).
- **A runner process that stays open keeps the folder of its own version** for its resolver.
  Claude Code removes that folder 14 days after an update. After that, the
  automatic runner (the form with no number, which is the form that stays open) cannot start
  `next-step.sh`. It prints `agent-flow: stop cannot read the open issues from GitHub` one time,
  and bash prints a `No such file or directory` line each 60 s. A runner with numbers prints
  `agent-flow: #<n>: next-step.sh printed no line` for each number. The first line points at
  GitHub, and the cause is the removed folder. The cure is a new start of the runner. Layer 1
  does not fix this.
- **A change of a custom part on a lane branch reaches a step that the runner starts only after
  it is on the trunk and in the main checkout** ("Which checkout" in the Decision).
- **The permission rules are the work of each product project.** The plugin gives none. A rule
  matches the text of a command.
- **Two names stay until the rename:** the plugin is `celetis`, and each place that the call
  "The name `agent-flow` stays" lists keeps the name `agent-flow`.
- **The CI of the plugin repository does not check contract 1.**
- **A change on a lane branch of `ddinkov10/celetis` reaches no session before it lands**, unless
  the session starts with `--plugin-dir` ("`ddinkov10/celetis` as a product project" in the
  Decision).
- **The copies have two number systems in one text.** ADR-0005 is a record of this store, and
  ddinkov10/fwrh_calculator ADR-0005 is a record of that product. A copy that quotes a number of
  an issue text holds that number with the repository before it: ADR-0008 says that the spec on
  its issue names it ddinkov10/fwrh_calculator ADR-0012. A number with no `ADR-` before it did
  not change: ADR-0009 gives its own number as 0015.
- **The ADR store of `ddinkov10/fwrh_calculator` keeps the eleven records** with their old
  numbers until ddinkov10/fwrh_calculator#442 decides on them. The two stores can then differ.
- **The Windows check passed on 2026-10-14** (R10 above, with the `## Windows check` comment on
  ddinkov10/fwrh_calculator#435 as its record).

## Reconsider when

- The runner or the board must run on a Windows host with no bash
  (ddinkov10/fwrh_calculator#422).
- Claude Code changes the load of a plugin, or the output of `claude plugin list --json`.
- A second maintainer uses the harness.
- An interactive session in a trusted checkout loads a `project` record that is behind the
  `user` record.
- A runner stays open for more than 14 days in normal use.
- A product project must remove or change a rule of a general step, and an addition is not
  enough.
