# The board is a package of its own, and a contract with a version is its input

Source: ddinkov10/fwrh_calculator ADR-0015. Each issue number of this record is an issue of that repository. Each path of this record is a path of that repository at the date of this record, except the path of a record of this store. Each part of a product that this record names (such as the staging stack, the promotion, or the verify script) is a part of that repository.

## Date

2026-12-02

## Related

- #430 (this change), #415 (the landing for each repository; the build of #430 started after #415
  was on `master`), #431 (the lane flow in `ddinkov10/agent-board`)
- #416 (a session card shows when the step of its session is done), #428 (a New session button),
  and #429 (Go brings the terminal of herdr to the front): features of the board. The build of #430
  transfers them to `ddinkov10/agent-board`. These are their numbers of this repository.
- ADR-0003 (`docs/adr/0003-a-local-web-board-starts-each-step-in-herdr.md`): the board before
  this change
- ADR-0004 (`docs/adr/0004-the-board-shows-what-each-agent-asks-and-unblocks-a-stuck-card.md`) and
  ADR-0005 (`docs/adr/0005-herdr-gives-the-session-state-and-ends-each-step.md`): Resume, Open
  shell, the session cards from herdr, and the trust rules for the ids
- ADR-0007 (`docs/adr/0007-specify-is-a-step-of-the-runner.md`): `specify` is a step of the runner,
  and Run has one command
- ADR-0001 (`docs/adr/0001-agents-merge-lane-prs.md`): it records that the branch-protection API of
  GitHub answers 403 for this repository
- ADR-0008 (`docs/adr/0008-the-build-step-lands-the-change.md`), the record of #415: the flow with
  no `finish` step, and `landing.json` beside `gates.json`
- `scripts/agent-flow.sh`, `.claude/scripts/next-step.sh`, `.claude/agent-flow/board.json`,
  `docs/agents/agent-flow.md`, and the repository `ddinkov10/agent-board`

## Context

Until #430 the board lived in `.claude/agent-flow/board/` of this repository (ADR-0003). The
maintainer runs the agent flow in more than one repository on one machine, and wants the same board
in each repository with no change to its code. The board could not leave this repository, for three
causes:

- The server ran `scripts/agent-flow.sh` of its own checkout for the data and for Run, and it built
  `claude --resume '#<n> <step>'` for Resume.
- `place.mjs` read five `stop` texts of the resolver and held the step names. `view.mjs` held the
  lanes and the stages. The page named GitHub in fixed texts.
- A start was `node .claude/agent-flow/board/server.mjs`, so each repository needed a copy of the
  files.

The first second repository tracks its issues in Plane and opens no pull request. It has the same
four lanes, the same steps, and the same worktree and branch names
(`.claude/worktrees/<n>-<slug>`, `feat|fix|hotfix|chore/<n>-<slug>`). It has the skills only: no
script gives the next step of an issue, and no script starts a step.

## Constraints and evidence

The `specify` session of #430 read these facts on 2026-10-11, where a line gives no other date. The
spec on #430 gives the URL of each source.

npm:

- npm 11.19.1 is installed here, and `npm config get allow-git` prints `all`. npm 12.0.0 changed
  the default: "allow-git and allow-remote now default to none" (the release notes of npm 12.0.0).
- For `npx github:<owner>/<repo>`, npm 11.19.1 and npm 12.2.0 resolve the spec to a commit with
  `git ls-remote`, over https and then ssh. They download the tarball of that commit, and they run
  `git clone` when the download fails (`lib/git.js` of `npm/pacote`).
- For a git spec, npm runs an install step only when `package.json` has `preinstall`, `install`,
  `postinstall`, `prepack`, `prepare`, `build`, or `workspaces` (the same file).
- A git spec takes `#<commit-ish>` and `#semver:<range>`, and the default branch with neither.
  `npm exec` runs the one `bin` entry of a package, and it skips its prompt with `--yes` (the npm 11
  docs of `npm install` and `npm exec`).
- `npx` looks up the spec at each run, and it installs again when the resolved commit differs from
  the cached one (`libnpmexec` of `npm/cli`).
- `@npmcli/git` sets `GIT_ASKPASS=echo`, so git cannot ask for a password (`lib/opts.js` of
  `npm/git`).
- `engines` is advisory unless `engine-strict` is set (the npm 11 docs of `package.json`).
- `npx` reads `.npmrc` of the start folder (for example `node-options`, `script-shell`, and `git`),
  and it puts each `node_modules/.bin` of the start folder and of its parent folders first on
  `PATH`. The review of the trust boundary in the `specify` session found this.
- On the npm registry, `agentboard` 0.9.1 is taken, and `agent-board` has no package.

herdr 0.9.3 (installed):

- A plugin pane is a terminal command: "Runtime action registration and native non-terminal plugin
  UI are not part of plugin v1." `herdr plugin install <owner>/<repo>` is for the user, not for a
  repository, and version 1 has no `plugin update` (the plugin docs of herdr 0.9.3).
- `herdr api snapshot` carries `protocol` (22) and `version`. An agent row has `terminal_id`,
  `pane_id`, `tab_id`, `agent`, `agent_status`, `cwd`, and `foreground_cwd`, and a tab row has
  `tab_id` and `label` (a run of the command).
- The docs say that a JSON client "should ignore unknown fields". They give no deprecation policy,
  and 0.9.2 and 0.7.5 had breaking changes (the changelog of herdr 0.9.3).

GitHub:

- The branch-protection API of GitHub answers 403 for this repository, which is private on a
  personal plan (ADR-0001). `ddinkov10/agent-board` is a private repository of the same account, so
  this record takes it that GitHub protects no tag there.

The build of #430 gave these results for the seven risks of the spec:

- **R1 holds: `npx` runs a git spec of a private repository with no install step.** npm 11.19.1 ran
  `PORT=4512 npx --yes github:ddinkov10/agent-board` in a repository with no config, and the board
  started. So each doc names the `npx` command, and no `npm install -g` pair.
- **R4 holds: `npx` runs a package whose `package.json` has `"private": true`.** The key stays.
- **R5, a build session runs `git` and `gh` in a second repository: it holds in part.** A plain
  `git -C <folder>` command for the second repository ran in the build session. The permission
  classifier of the session denied the one command that makes the repository
  (`gh repo create … --push`), and the maintainer ran it in the session prompt.
- **R3 is not checked: on npm 12, `--allow-git=root` allows the spec of the command line.** This
  machine has npm 11.19.1. npm 12 refuses a git spec by default, and the README of the package
  gives `--allow-git=root` for it.
- **R6 is not checked by the build: the desktop app starts `npx` from the entry `board` of
  `.claude/launch.json`.** The maintainer starts the board from that entry after the landing.
- **R2 holds for the tag form: `#semver:^1` resolves the newest `v1.*` tag.** The build made the
  tag `v1.0.0`. Then `npx --yes 'github:ddinkov10/agent-board#semver:^1'` started the board at the
  commit of that tag, in a repository with a config and in a repository with no config.
- **R7 holds: `gh issue transfer` keeps the labels of an issue when the new repository has labels
  with those names.** `gh label clone` copied the labels of this repository to the new one. Then
  #416, #428, and #429 went there as its issues #1, #2, and #3, each one with its label.
- The workflow of the package ran the suite on Ubuntu with Node 22 and with Node 24, and the suite
  passed on each.
- The entry file of the package (`cli.mjs`) uses `git rev-parse --path-format=absolute`, which is
  new in git 2.31.0. So the package needs git 2.31 or later, where the spec names 2.30.
- Two records of `docs/adr/` had the number 0014 when the build wrote this record, so its number is
  0015. The spec on #430 names no number.

## Decision

The maintainer made these decisions in the `specify` session of 2026-10-11:

- **The data owns the lanes, the steps, the stages, and the stop reasons.** The page and the
  placement of the cards take them and the tracker name from the document (`flow.lanes`,
  `flow.stages`, `flow.steps`, `reason`, and `act`). Each issue has one explicit state from a
  list that the board owns: `ready`, `starting`, `aside`, `stuck`, `dirty`, `blocked`, and
  `done`. The page and the placement hold no step, no stage, no `stop` text, and no tracker name.
- **The work is one lane with three parts: change in place, lift, switch.** #430 stays one issue
  with one plan and one PR here. Part 1 changed the board in `.claude/agent-flow/board/`. Part 2
  moved the history of that folder into the new repository with `git subtree split`. Part 3
  removed the folder here.
- **The build session makes the private repository, pushes to it, and tags `v1.0.0`.** The
  approval of the spec is the approval of those acts. R5 above gives the one act that the
  maintainer did.
- **The lane flow in `agent-board` is a second issue, #431.** The build transfers #416, #428, and
  #429 to `ddinkov10/agent-board`.

**Calls of the session.** The maintainer approved the other design sections of the spec without a
read, so each of these is a choice of the `specify` session:

- A URL of the data is a link only when it starts with `https://` or `http://`.
- A `step` can be outside the lane of its `type`, and a session whose issue has no row shows the
  label of its tab.

**Decisions of the plan.** The plan of #430 made these decisions on the code:

- **The layout of the board is flat.** Each file of the board stays at the root, so the history
  of each file holds. The chat files, the update files, and the theme files of the page have
  folders of their own. No folder has the name `test`: Node runs each `.mjs` file of such a
  folder as a test.
- **The card states.** `starts`, `dirty-tree`, and `no-progress` keep their names in the page. One
  state, `blocked`, takes the place of `needs-info` and `ready-for-human`: its label is `reason`,
  its icon is `person`, and its tone is `needs`.
- **The first state that matches wins**, in this order: `done`, `starting`, `aside`, `dirty`,
  `stuck`, `blocked`, `ready`.
- **A press of Open shell starts no read of the data.** The causes of a read are data older than
  60 seconds, a session card that is gone, a press of Run or Resume, and a press of Refresh.
- **The start runs in the main checkout only, with a clean `PATH`.** The entry file refuses a
  start in another checkout, and it removes each `node_modules/.bin` item from `PATH`, so a
  planted `git` or `herdr` in such a folder does not run.

## Alternatives considered

- **The board keeps `LANES`, `STAGES`, and `STOPS`.** Each flow change then needs a board release,
  and each repository must move at the same time.
- **The lanes are in the config file.** Two places must then agree on the step names.
- **A public package on the npm registry.** The `specify` session recommended it: it needs no setup
  on npm 12. But the source is then public, and it needs an npm account.
- **A copy of the board in each repository, with Copier.** Each copy can drift, and agents do not
  read the board.
- **A herdr plugin.** A plugin pane is a terminal only, so the page needs a rewrite as a TUI.
- **The name `agent-flow-board`, or `herdr-agent-board`.** The board already has the name
  `agent-board` in its log line and in its browser storage keys.
- **A `board` section in a `flow.json`.** #415 makes no such file, so its spec and its plan would
  change first.
- **`agent-board.json` in the root of the repository.** The maintainer chose the file beside
  `gates.json` and `landing.json`.
- **Config entries that name a program from `PATH`, with a second placeholder `{step}`.** With
  files of the main checkout only, the server starts `herdr`, `git`, and those files, and no other
  program.
- **All the work in the new repository first.** That repository has no lane flow and no gate.
- **An epic with three children.** The maintainer kept one issue, one plan, and one PR.
- **A stop in which the maintainer makes the empty repository, or also pushes and tags.** The
  maintainer chose that the build session does these acts.
- **`agent-board` gets the harness now.** The maintainer chose this first, and then moved the work
  to #431: the harness without the board is about 50 files, and 35 of them name parts of this
  product.
- **`npm install -g 'github:ddinkov10/agent-board#semver:^1'` once, and then `agent-board`.** This
  was the form of the spec for a failure of R1. R1 holds, so no doc names it.
- **A JSON Schema file for the contract.** Not now: the tables are the text of the contract, and
  `agent-board check` is its one executable form.
- **A setting for the worktree folder, the tab label, the workspace label, or the source of the
  sessions.** The two repositories have the same values, so a setting with one value is not
  necessary. The config refuses an unknown key, so a later setting cannot be a silent change.

## Consequences

- The history of the new repository holds the commits of the lane branch of part 1. `master` of
  this repository gets one squash commit, so the two histories differ for that part.
- herdr states no compatibility policy for its CLI, and minor releases had breaking changes. The
  board was checked against herdr 0.9.3 (protocol 22).
- The lane icons are the one place where the board knows four names of a flow: `bug`, `feature`,
  `chore`, and `hotfix`. A lane with another key gets the neutral icon.
- #417, #418, #422, and #394 name the board and stay here: each one has a part in the resolver, the
  runner, or the scripts.

## Reconsider when

- A flow change needs a new state.
- herdr gets a plugin UI that is no terminal.
