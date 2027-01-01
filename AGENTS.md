# AGENTS.md

Celetis is a software factory harness: the process and the runtime around coding agents that take
each change of a product through its lifecycle. The goal is intent to release. Today a change goes
from intent to the trunk, and each product project does its own release. This repository holds the
plugin `celetis` (skills and instructions for Claude Code and Codex) and the engine (the command
`celetis` and a daemon that runs the phases of the SDLC as workflows). It is also a product project
of its own plugin.

Maintainer documents, one line each:

- `plugins/celetis/README.md`: The install, the full loop, the skills, and the update rule.
- `plugins/celetis/docs/commands.md`: The generated command manual.
- `plugins/celetis/docs/compatibility.md`: What an update inside a major version keeps working.
- `plugins/celetis/docs/setup.md`: What setup writes.
- `plugins/celetis/docs/workflow.md`: The steps of a run as a session and a person meet them.
- `plugins/celetis/docs/issue-tracker.md`: The labels, the state of an issue, and the branches.
- `engine/README.md`: The daemon and the runs.
- `engine/board/README.md`: The board.
- `scripts/README.md`: The checks.
- `evals/README.md`: The evals of agent behavior.
- `docs/explanation/`: The explanation documents. `docs/adr/` and `.celetis/lessons/` hold the
  records.

## Plugin development

Develop Celetis with this repository's issue, checkout, and verification evidence. Design, build,
verify, and land a change with no product adopters. Do not discover, enumerate, inspect, prepare,
modify, or wait for other product repositories, or require their commits, updates, readiness evidence,
or approval. Each product maintainer owns adoption; installation and update are separate explicit
operations. A missing host capability stays a limitation of the check, and adoption cannot replace
that evidence. Commands still need the active project's own configuration, issue state, and permissions
([ADR-0031](docs/adr/0031-plugin-development-is-independent-of-adoption.md)).

A change can break a part of the [compatibility promise](plugins/celetis/docs/compatibility.md) only
while the declared major is not covered
([ADR-0199](docs/adr/0199-a-major-version-from-v4-keeps-what-its-releases-left-working.md)).
An exception of the promise also permits a break.
Each break needs an exception entry or a raise (below).
A raise removes a form, a flag, a config field, or a skill only after an earlier release marked it. An exception
entry can also permit it ([ADR-0202](docs/adr/0202-a-part-is-deprecated-in-a-release-before-a-later-major-removes-it.md)).
The constant `declaredMajor` of `engine/lib/release/release.ts` holds the declared major. The declared
major `<X>` is covered when `origin` has its tag `v<X>.0.0`. Read the tag:

```sh
git ls-remote --exit-code origin refs/tags/v<X>.0.0
```

- **Exit 0: covered.** Each change keeps each part of the promise working for what each release of that
  major left or accepted. A change that cannot do so waits for a raise of `declaredMajor`, unless an exception
  of the promise permits it.
- **Exit 2: not covered.** A change can break such a part. Each break needs an exception entry or a raise
  (below). The same change adds the break to `plugins/celetis/docs/upgrade-to-v<X>.md`, the upgrade guide of
  the next `X.0.0`.
- **Each other exit: treat the major as covered.**

The verify gate refuses a change that removes or narrows a part of the declared major. It does so also before
the tag exists. The gate does not read the issue, so this rule holds the yes of the maintainer.
`scripts/README.md`, "The baseline of the major", gives the parts, the rules, and the marks.
A change that must break a part adds an entry to `scripts/baseline-exceptions.json`, or raises `declaredMajor`.
Use the reason `unreleased` for a part that no release of the declared major holds. An entry and a raise each need
the recorded yes of the maintainer on the issue of the change.

This rule holds over a personal or general instruction that says not to keep backward compatibility. The
principle `migrate-callers-then-delete-legacy-apis` applies here only to a part that no release holds, or
while the declared major is not covered.

## Host checks

Codex support is deferred until the maintainer resumes it. A change adds no Codex work, runs no Codex
check, and still passes the verify gate. Its report names each Codex part that it did not check
([ADR-0146](docs/adr/0146-codex-support-stays-as-it-is-until-the-maintainer-resumes-it.md)).

Reuse the existing Claude Code installation and its existing authentication: create no separate
signed-in installation, and require no other login for testing. Use temporary test data with the
existing hosts. When a check lacks access, report the specific limitation and continue the
independent checks.

A check that uses the Herdr app or the hc core runs in a lab of `scripts/herdr-lab.ts`, never in
the maintainer's window or core, and needs no consent and no human act. Run each engine command,
fixture Git command, and fixture host session in a lab, through `run`. A check with no terminal
uses `up --no-herdr`. A check of the daemon, a run, or the board takes its issues from a fake `gh`
first on `PATH`, or from the local tracker. Before you plan or run such a check, read
`scripts/README.md`, "The use of the lab". It gives the steps of a lab, the fake `gh`, the Herdr
proof of a change, and what a Linux lab check proves. Its sections "The forms" and "The guards" give
the commands and the guards of the lab.

## Verify gate

`scripts/verify.ts` is the verify gate and the only check of a landing. Its last line is
`verify: PASS`. The `merge` landing runs it as its suite. A tracked `<name>.test.ts` is a unit test
only when it sits beside its tracked `<name>.ts` module under `engine/lib/` or `engine/board/`, never
in `engine/board/page/` (ADR-0029). A unit test sits in a feature folder, never directly in
`engine/lib/`. It starts no process, uses no network, and performs no file act, and the guard
`scripts/unit-guard.ts` denies each such act. The gate runs each unit test file in the `unit` job. An
integration test is a tracked `tests/integration/<name>.test.ts`, and a browser test is a tracked
`tests/browser/<name>.test.ts`. The gate runs neither (`scripts/README.md`, "The integration tests"
and "The browser tests"). The gate refuses each other tracked test file with a message that names the
convention.

```sh
BUN_RUNTIME_TRANSPILER_CACHE_PATH=0 DO_NOT_TRACK=1 bun --no-env-file --no-install --config=/dev/null --no-macros scripts/verify.ts
```

- Install the locked packages of the engine, the devDependencies too, into `engine/node_modules`
  first, in a checkout with no full install, and again after a change of `engine/bun.lock`. A new
  lane worktree runs it as its worktree setup (`worktreeSetup` in `.celetis.yaml`). It comes before
  the tool install:

  ```sh
  bun --no-env-file --no-install --config=/dev/null --no-macros scripts/worktree-setup.ts "$PWD"
  ```

- Install `actionlint`, and with `--claude` Claude Code, into a private directory, then put its
  `bin` folder on `PATH`. On Windows, omit `--claude`. The pins and the flags are in
  `scripts/README.md`, "The pin installer":

  ```sh
  bun --no-env-file --no-install --config=/dev/null --no-macros scripts/install-tools.ts /absolute/private-tools --claude
  ```

- The `merge` landing runs the gate as its suite in the master daemon, with the environment of the
  shell of `celetis daemon start`, so start the daemon from a shell with that `bin` folder on
  `PATH`. With no daemon, `land` runs the suite in its own process, so run `land` from such a
  shell.
- The gate reads `git ls-files -z`: stage a new file before the gate. Give each new file type a
  check or an explicit role in `scripts/verify/roles.ts`.
- A change that moves code between files with no behavior change (a move, a split, an extraction)
  runs `scripts/move-probe.ts` before the commit. Each listed body passes, and the report gives the
  last line of the script. Read `scripts/README.md`, "The move probe", for the list and the command.
  The lesson `.celetis/lessons/move-code-by-byte-copy-and-compare-each-moved-body.md` asks for a
  probe that fails on a changed byte. Show no such control by hand. Unit tests of the gate show that
  the comparison of this probe fails one changed byte in a listed body.
- Author each first-party program in TypeScript. Bun 1.4.4 or later runs commands. After an edit of
  the source of a generated file, run `scripts/build.ts` (`--check` compares without writes). It
  uses exactly Bun 1.4.4 (`scripts/README.md`, "The build").
- Before a change of a package pin of the engine or of the packages of `website/`, read
  `scripts/README.md`, "The packages". Before a change of the declarations of
  `engine/lib/contract/contract.ts` or of the validation of `.celetis.yaml`, read
  `scripts/README.md`, "The contract version and the config schema": the gate refuses such a
  change that keeps the old digest.
- End-to-end tests use Playwright; read `scripts/README.md`, "The browser tests", before writing or running one:

  ```sh
  bun --no-env-file --no-install --config=/dev/null --no-macros --bun engine/node_modules/@playwright/test/cli.js test --config=tests/browser/playwright.config.ts
  ```

- The verify gate and the landing run no browser test. These rules say which step runs them
  ([ADR-0029](docs/adr/0029-the-repository-keeps-no-tests.md)).
- **A build task** is each task of `implement`, and each task that `plan` adds (for example the design
  review). It is also each repair of a review, and each fix task of `verify`. For a build task:
  - Run the browser test files that open a screen that the task changes, and each browser test file
    that the task adds or edits. The logic demo page
    (`plugins/celetis/skills/prototype/logic-demo.html`) counts as a screen.
  - Several screens can share a part (for example a button, `app.css`, or the read of the board).
    For such a part, run the files of the screens that the task is meant to change. Do not run the files of
    each other screen that uses the part. A task that is meant to change each screen of the board
    (for example a new font) runs the files of each screen.
  - Shared test code is `scene.ts`, `fixture.ts`, `setup.ts`, and `playwright.config.ts` of
    `tests/browser/`, and `tests/lab.ts`. A task that edits only this code runs the test files that
    it made the edit for, and at least one.
  - A fix task of a failed browser test also runs the file of that test, also when the fix changes
    no screen.
  - In each other case, run no browser test.
  - Do not run all browser tests as a baseline, or as a check for breaks elsewhere. A task that
    needs a baseline runs it on its own files. A full run that a plan from before #636 orders
    in a task stays as the plan says.
  - The plan names the files in the task, from the test names and the pages that the files of
    `tests/browser/` open. When the task changes another screen than the plan says, add the file of
    that screen.
- **The step `verify`** runs all browser tests one time for each change, also for a change of
  documents only. This holds in each lane that has the step (`feature`, `bug`, `hotfix`). The plan
  names this run as a scenario of its Verify phase. When the plan does not name it, run it too.
  - The browser tests are not the full suite, which is `scripts/verify.ts`. So the rule that a
    Verify phase runs no full suite does not stop this run.
  - The scenario names each test that the `--list` output of the command gives. Each one passes, and
    none is skipped.
  - The scenario names its inputs: `engine/`, `tests/browser/`, `tests/lab.ts` and the files that it
    uses, and the logic demo page. A result keeps its value, and the run repeats, only by
    `plugins/celetis/references/procedures/runtime-verification.md`, "Evidence lifetime".
  - `plugins/celetis/references/procedures/e2e.md`, "The PASS", gives the result. A failure that is
    on `main` already is a FAIL too.

## General text

The text of this repository is read inside a product project, so it is general
([About the skills and the agent text](docs/explanation/agent-text.md)):

- **It names a role, not a part of a product:** "the verify gate of the project", "the trunk". A
  product line goes to the `AGENTS.md` of the product project (a fact that more than one step needs),
  to `custom.<skill>` in `.celetis.yaml` (an addition to one step), or nowhere (a permission rule or
  the verify gate of that project holds it already).
- **A path with no prefix is a path of the product project.** A skill, a module, a principle, and the
  step text cite a file of the plugin as `<plugin>/<path>`; in this repository it is
  `plugins/celetis/<path>`. The entry line of a skill binds `<plugin>` from the path of the loaded
  `SKILL.md`; on Claude Code, the `- plugin:` line of the entry block gives it. The step text takes
  `<plugin>` from the entry and compares it with the plugin root of its header. A relative Markdown
  link in a plugin file resolves relative to its containing file.
- **An ADR number says its store** in a skill, a module, a principle, and the step text: "ADR-0008 of
  the plugin `celetis`".

## Where agent text lives

Agent text has four layers:

| Layer | Home | Loads |
| --- | --- | --- |
| Entry | The facts block of the Claude Code hook, or `plugins/celetis/references/procedures/entry.md` with `entry/<host>.md` | At each skill invocation |
| Skill | `plugins/celetis/skills/<name>/SKILL.md` | When the skill is invoked |
| Procedure module | A file `plugins/celetis/references/procedures/<name>.md`, or a folder `plugins/celetis/references/procedures/<name>/` with a head file `<name>.md`, part files, and the host files `claude.md`, `codex.md`, and `opencode.md` | Each file when a step names that file |
| Principle | `plugins/celetis/references/principles/<name>.md` | When a step cites it, or when its wrapper skill is invoked |

One placement rule decides the home of each piece of agent text (ADR-0047, with the principle
exception in [ADR-0050](docs/adr/0050-standalone-engineering-principles-have-canonical-rules.md)):

1. **General principle.** One canonical file in `plugins/celetis/references/principles/`, with
   `Applies when`, `Rule`, and `Check` sections. A skill or a step cites it where it can apply, and
   restates no trigger.
2. **Shared procedure.** Text that two or more callers need is a module that they cite.
3. **Own procedure.** Text that one skill needs stays in its `SKILL.md`, or in its folder.
4. **Host-specific text** lives only in modules, in the host files of a module folder. Skills
   and principles never name a host tool. The exceptions are the entry block of the hook and the
   body of the Claude Code plugin agent `plugins/celetis/agents/worker.md`, which holds no Celetis
   rule.
5. **Engine-enforced policy** is not restated. A skill names the command and the outcomes to act on.
6. **Product text** goes to `custom.<skill>` for one skill, or to the `AGENTS.md` of the product for
   a fact that two or more skills need.
7. **Maintainer document.** `plugins/celetis/docs/`, `docs/hosts/`, and the ADRs are never read at
   entry. A skill or a module cites a named section of one when a step needs a definition, and
   never cites `docs/hosts/`. No agent text cites `engine/README.md`, `engine/board/README.md`, or
   `scripts/README.md`, because the installed plugin has no `engine/` and no `scripts/`.

A module is self-contained: it cites another module only for a branch that some runs take. No
skill reads another skill's `SKILL.md`. A module file over 100 lines has a `## Contents` list. Each contract, module file, skill, and tool description stays under its size limit in
`scripts/size-limits.json` ([ADR-0183](docs/adr/0183-the-agent-text-loads-by-part-and-host-and-the-gate-limits-its-size.md)).

`checkCitations` of `scripts/verify/citations.ts` and `checkContract` of `scripts/verify/contract.ts`
check this text. Before you write or change it, read `scripts/README.md`, "The checks of the agent
text", for each exact rule and its known limits.

## Celetis workflow

The lanes of this repository are the skills of the plugin itself, on the issues of
`ddinkov10/celetis` (`plugins/celetis/README.md`, "The full loop"). The landing is `merge`: after the
local verify gate, `celetis --agent <host> land <n> '<subject>'` runs `suite` on the commit and puts
one squash commit on `main` with no PR. The landing is the last act of a change.

- This repository deploys only its documentation site, with `.github/workflows/docs.yml` on each
  push to `main` that changes an input of the site (ADR-0135, ADR-0138).
- A release is a separate act of the maintainer (`scripts/release.ts <X.Y.Z>`; ADR-0118). Add no
  `version` to the manifests on `main`: a machine that follows `main` stops at that copy.
- For installation changes, follow `plugins/celetis/README.md`, "Updates".
- The maintainer starts the daemon and turns auto mode on; an agent starts a run only when its task
  says so, and with a number. The chief session can order the start of a run. Only the maintainer
  starts the chief together with auto mode (`celetis chief --auto`). After a failed run, the chief can
  turn auto mode on again in that case only.
- A change of `plugins/celetis/skills/`, `plugins/celetis/step-prompt.md`, `engine/`, or `scripts/`
  changes the behavior of each product project, so its lane is `bug` or `feature`, not `chore`.

## The board

`engine/board/` is the board of the engine (ADR-0020). For a change there, follow these rules:

- Keep the trust boundaries of the trust files. `engine/board/README.md`, "The trust boundary",
  names each trust file and maps it to its rules.
- Check a UI change in Chromium at 1440×900. No UI check has a second size.
- **The phone checks are deferred** (#642). The phone width is each width below 720 px. Until the
  maintainer ends the deferral:
  - A step runs no check, test, capture, scan, or review at the phone width. This covers the board and
    the logic demo page (`plugins/celetis/skills/prototype/logic-demo.html`).
  - This holds also when a skill, a module, a lesson rule, or `impeccable` names the phone, a mobile
    viewport, or each size. Do only the desktop part. This is no conflict with the lesson rule and no
    reason for a stop.
  - The phone layout stays in the code. Remove no phone rule only because of the deferral. A new or
    changed part needs no phone layout, unless its spec or plan orders one.
  - Fix no finding that shows only at the phone width.
  - A spec or a plan from before #642 can name the phone width. Build the phone layout that it orders.
    Leave out its checks, captures, and browser tests at that width. A missing phone result is then no
    FAIL and no missing evidence. Give a phone-only test of such a lane the tag `@phone`.
  - An issue that asks only for something at the phone width waits for the return of the phone. A step
    that starts on it puts it on hold with that reason.
  - Only the maintainer ends the deferral. `scripts/README.md`, "The browser tests", gives the steps of
    the return.
- Edit the global rules of the board in `engine/board/page/app.css`, and write each other rule as
  utilities of its owner component.

A look decision of the board uses these two facts:

- The kind is web. Its row is the default row of `prototype` with one difference: the only size is
  1440×900 (`plugins/celetis/references/procedures/ui/platform-rows.md`, "The platform rows").
- The UI command of the board is its dev server, in the form of `engine/board/README.md`, "Start".
  Run it from the root of the checkout, after the install of "Verify gate":

  ```sh
  BUN_RUNTIME_TRANSPILER_CACHE_PATH=0 DO_NOT_TRACK=1 bun --no-env-file --no-install --config=/dev/null --no-macros engine/board/dev.ts --board <board url>
  ```

  `<board url>` is the URL of a running board, which `celetis daemon status` prints. The command
  prints `board dev: http://127.0.0.1:<port>` when it listens, and it rebuilds the page on a change
  of the source. It is POSIX shell syntax: on Windows, run it in Git Bash.

## The engine layout

Put a new file of the engine library or the board in a feature folder (ADR-0114):

- `engine/lib/` holds only feature folders. A file directly in `engine/lib/` goes
  into the folder of its feature.
- Name a folder by a noun of the engine (`daemon/`, `run/`, `host/`), never by the kind of code
  (`types/`, `utils/`). A folder nests one more level for a sub-feature or one peer of a set
  (`host/claude/`).
- The head file of a folder has the name of the folder (`queue/queue.ts`). The other files drop
  the prefix that the folder states (`queue/actions.ts`).
- Two `.ts` or `.tsx` files of one folder of `engine/lib/` or `engine/board/`, at any depth, never share the
  part before the first hyphen: give them a folder.
- Each import names the real file; the engine has no `index.ts` or `mod.ts`.

`checkLayout` of `scripts/verify/layout.ts` refuses a file directly in `engine/lib/` and a pair of the
fourth rule. The other rules have no check.

## External facts

For the lookup of `plugins/celetis/references/procedures/docs-lookup.md`, read `claude --version`.
A Codex or OpenCode fact comes from the documents of that host, recorded as `(latest)`. Claude's
documents are `https://code.claude.com/docs/en/<page>`. Codex's are `https://learn.chatgpt.com/docs/`.
Check the current CLI help and active tool schema
before using a host operation. `plugins/celetis/docs/workflow.md`, "Acceptance status", separates
observed versions from open runtime checks (ADR-0014).

## Traps

Facts that no one file states. A line is here only when the code and the other documents
do not state its fact, and a line goes when its fact stops being true (ADR-0006).

- **The trust mark decides which engine runs here.** With the real path of the main checkout in
  `git config --global --get-all celetis.source`, `celetis` runs the engine of the lane or the trunk
  copy, else the installed engine. Check a changed daemon command by its script path
  ([The engine of a Celetis source](plugins/celetis/docs/install-and-update.md#the-engine-of-a-celetis-source)
  gives both rules). A normal session still reads the installed plugin; a
  `--plugin-dir plugins/celetis` session reads the skills of the checkout. Record checks of the
  checkout and checks of the installed engine separately.
- **A script file keeps its name.** `engine/<name>.ts` keeps the same sub-command basename.
  Skills, product instructions, board commands, and personal landing rules refer to that command.
  On macOS and Linux, one basename also identifies a lock owner: `engine/lib/state/locks.ts` accepts a
  daemon only when its process command line contains `daemon.ts`. A rename makes a live owner
  look stale. The daemon can then end a session during a landing, or two daemons can take one
  issue. On Windows, owners match by PID and creation time instead (ADR-0034).
- **The skills table of `plugins/celetis/README.md` is written by hand.** A new skill or a removed skill also changes
  the README, and no check fails when it does not. A new command, form, act, or exit class goes into
  `engine/lib/contract/contract.ts`; `scripts/build.ts` writes from it the help block, the command table, and
  the exit-class table of `plugins/celetis/docs/commands.md`, and the act table of
  `plugins/celetis/docs/issue-tracker.md`.
- **The skill `writing-for-agents` is vendored** from `mattpocock/skills`
  (ddinkov10/fwrh_calculator#265).

<!-- CELETIS:START -->
## Celetis

Use the installed `celetis` skills for changes in this project.
Follow an explicitly requested Celetis skill. For a new request with no
recorded intent or lane, start with `celetis:intake`. For an existing issue,
follow its current Celetis step.

Keep project-specific instructions outside this block. Celetis setup
refreshes the text between these markers.
<!-- CELETIS:END -->
