# The gate runs only fast unit tests, and a daily run holds the integration tests and the browser tests

## Date

2026-12-27

## Related

- ddinkov10/celetis#119: the spec of this change, with the decisions of the maintainer.
  ddinkov10/celetis#490: the amendment that permits fast unit tests.
- ddinkov10/celetis#547, "Decisions": the decisions of the maintainer for the integration tests.
  ddinkov10/celetis#549: the amendment that permits them. ADR-0135: the workflow `daily`.
- ddinkov10/celetis#550: the amendment that permits the browser tests, with its comment "Decisions of
  specify of #550".
- ddinkov10/celetis#636: the amendment that runs the browser tests in verify, and selects them in a
  build task.
- ADR-0022: the verify gate is a fast check, and the full suite runs before the landing.
  ADR-0025: the toolchain runs on TypeScript and Bun.
- `classify` in `scripts/verify/roles.ts`, `toolPins` in `scripts/install-tools.ts`,
  `.github/workflows/test.yml`, `AGENTS.md`, "Verify gate", and Land step 3 of
  `skills/implement/SKILL.md`.
- ddinkov10/celetis#642: the amendment that defers the checks at the phone width.
- [ADR-0221](0221-a-person-starts-the-lane-quick.md): the lane `quick`, which only a person starts,
  has no `verify`.

## Context

The maintainer said: "remove all the tests and leave only, verify gate. also add in the
instructions to not write any tests." The reason is speed. The maintainer confirmed that this
follows the same need as ADR-0022, where the maintainer said: "every issue implementation and
verification takes too much time this is fast moving project i cant allow that".

The maintainer kept the method apart from the files: "Test Driven Development should be kept, just
i don't need test in the repo. these are separate things."

## Constraints and evidence

- The trunk at `4bc3cbc` tracked 82 files under `tests/`, and 17 test files in `board/`: 12 files
  `board/*.test.ts`, `board/test-support.ts`, and the 4 files of `board/fixtures/`.
- The full suite `tests/suite.ts` ran before each landing (ADR-0022). The token tests
  `tests/manual/step-prompt.ts` and `tests/manual/custom-part.ts` ran by hand.
- The gate depended on `tests/`: its job `text` ran `tests/text.test.ts`, and it read the pins from
  `tests/lib/tools.txt`.
- The workflow had the job `test`, with the steps "Verify gate" and "Full suite", and the job
  `processes`, which ran `tests/suite.ts --process` on `ubuntu-24.04` and `macos-14`.
- Three modes of the shipped code served only tests: `--test` of `scripts/capscore.ts`, `--outdir`
  of `scripts/build.ts`, and the native observer target of `scripts/build.ts`.
- With the landing `merge`, Land step 3 of `implement` runs "the full suite of the project in the
  lane (`AGENTS.md` names it; with no such line, the verify gate is the full suite)".
  `scripts/land.ts` runs no suite: its `check_suite` names are GitHub check suites.
- `tsconfig.runtime.json` includes each `**/*.ts` file on disk, tracked or not.
- `scripts/build.ts --check`, a job of the gate, needs exactly Bun 1.4.2.

## Decision

**The decisions of the maintainer** (spec of #119):

1. Remove every test. The verify gate is the only check of this repository. The reason is speed.
2. The rule "add no test" applies only to agents in this repository.
3. TDD stays as the method in the skills. Only the repository keeps no test.
4. `AGENTS.md` gets no TDD text.
5. The text rules go with the tests. ADR-0047 brings one text check back to the gate.
6. Of the shipped code, only the three test-only modes go. Exports and parameters that only tests
   use stay.
7. No last run of the hand-run step test.

**The decisions of the maintainer for this amendment** (spec of #490):

1. The suite runs inside `scripts/verify.ts` as a job, before each `merge` landing, and not only in
   `test.yml`.
2. The pure parse of the lock owner record moves into a module of its own, with no change of
   behavior, and the suite tests it.

Source of both: the reply "A" in the specify session of 2026-12-11, and the spec of #490. The issue's
"Decided by the maintainer" lists the reply at items 1 and 3.

**The decision of the maintainer for the daily run** (#547, "Decisions", 2026-12-20): "once a
day is ok and on fail to open issue".

**The decisions of the maintainer for the browser tests in a lane** (#636):

1. A build task of this repository runs only the browser test files of the screens that it changes.
   The step `verify` always runs all browser tests one time. Source: #636, "Done when", approved
   before the step `specify`.
2. "Always" has no exception, also for a change of documents only and for a hotfix. The maintainer
   answered "A" to the question that named the cost of about 5 minutes for each change, on
   2026-12-27 (#636, "Decisions of the maintainer").

`AGENTS.md`, "Verify gate", holds the rule.

**The decision of the maintainer for the phone width** (#642, 2026-12-27). The first words
are: "we lose too much time to check the agent board in mobile viewport." The next words are: "for now we
have to defer it and focus only on desktop viewport so we move fast". The maintainer also said: "later we
will go back to supporting it".

The unattended session of `specify` chose the form, and the maintainer did not approve it. The browser
tests have one project, `desktop` (1440×900). The phone layout and the phone branches of the tests stay
in the code. `AGENTS.md`, "The board", holds the rule.

**The three kinds of test.** A unit test is a tracked file `<name>.test.ts` in the same folder as its
tracked `<name>.ts` module. That folder is `engine/board/` itself, or one level or more below
`engine/lib/` or `engine/board/`. So `engine/lib` holds no test, and `engine/board/page/` holds
none. It imports its module, other engine modules, the packages of the engine, and `bun:test`. It
holds its data in the file and reads no fixture file. It starts no process, uses no network, and
performs no file act. A unit test reads no clock, no random source, and no ambient environment. The
gate runs each such file in the `unit` job with `scripts/unit-guard.ts` as its preload and a 30000 ms
per-test timeout. The timeout stops a waiting test, and a synchronous loop blocks the job until it
returns. The limit was 1000 ms. On 2026-12-20, at a machine load of about 1000, that limit failed good
tests in three gate runs, and one of them took 22367 ms. The guard denies each act of `scripts/unit-guard.ts` at the `import`, the `require`, and
the `process.getBuiltinModule` entry in Bun 1.4.4 on macOS. The probe of each act observed the
denial.

An integration test is a tracked file `tests/integration/<name>.test.ts`. It can start processes and
use files. It uses the real engine of its checkout. It runs each engine command and each fixture Git
command in a lab. The gate checks its format and its types, and never runs it. The workflow `daily`
runs it (ADR-0135).

A browser test is a tracked file `tests/browser/<name>.test.ts`. It opens the board of a real daemon in
a lab, in headless Chromium. Playwright Test runs it on Bun. The gate checks its format and its types,
and never runs it. The workflow `daily` runs it (ADR-0135). The step `verify` of a lane runs it too
(#636). The agent chose Playwright, and the maintainer did not approve that choice ("Decisions of
specify of #550").

**Each other test file stays out.** `classify` refuses each other tracked path with a test suffix.
Its line names the path and the three places above. `checkLayout` skips a unit test file. The test is
a companion of its module, not a peer.

These clauses narrow items 1 to 3 of #119. The repository keeps three kinds of test, and the gate
runs only the unit tests.

**The checks of the gate.** `scripts/verify.ts` sorts each tracked path and refuses a prohibited
program. It runs Biome, actionlint, the config read, the three `tsc` runs, `scripts/build.ts
--check`, the `unit` job, and `claude plugin validate .`. Its last line stays `verify: PASS`.

**TDD stays a method.** `plan`, `implement`, and `superpowers:subagent-driven-development` keep TDD
for each task. An agent here still writes a test while it works, and it commits no test that the
convention above does not meet.

**For this repository only.** Product projects keep their own tests and their own full suite. The
product roles "the verify gate" and "the full suite" stay: the rows "The verify gate" and "The full
suite" of `README.md`, "`AGENTS.md`", and Land step 3 of `implement`. This record does not replace
them.

## Constitution

Read: `CONSTITUTION.md`, amended 2026-12-02.

- Serves: 1 Intent to release: a build task and `land` wait for one fast check, the gate. A build
  task runs only the browser tests of its screens.
- Serves: 3 Verified landing: each change with a step `verify` runs all browser tests before it
  lands. The daily run does one real landing with the real engine, and runs the browser tests on
  `main`.
- Tension: 1 Intent to release: a change that does not touch the board waits about 5 minutes more in
  `verify`. The maintainer accepted this cost (#636).
- Tension: 3 Verified landing: a regression in code with no unit test and no browser test
  can pass the gate and `verify`, and land. Goal 1 is higher, and the maintainer accepted
  this risk for speed.
- Tension: 4 Product neutrality: the check of the general-text rule went with the tests, so only
  review finds a product word in a skill. Goal 1 is higher, and the tests went for speed.
- Tension: 3 Verified landing: a fault of the board that shows only at the phone width can land, and no
  daily run finds it. Goal 1 is higher, and the maintainer asked for this (#642).
- Hard limits and non-goals: none touched. The gate must still pass on the tip that lands.

## Alternatives considered

- **Two lanes.** The first lane makes the gate independent of `tests/`, and the second deletes the
  tests and changes the documents. The diffs are smaller. Rejected: the first lane alone gives no
  value, and the refusal of a tracked test file cannot land until the second lane.
- **Keep the files and stop running them.** Rejected: the maintainer wants no tests in the
  repository.
- **Move the text rules into gate code.** Rejected: the maintainer decided that these checks go with
  the tests. ADR-0047 later moves one text check into the gate.
- **Remove each export and parameter that only tests use**, for example `register` in
  `hooks/entry.ts`, or `exec` and `now` of `createBoard` in `board/server.ts`. Rejected by the
  maintainer: a removal edits shipped code, in part the trust boundary of the board, with no test
  left to show a break.
- **`Bun.WebView` in the integration tests, in place of Playwright.** It adds no package. Rejected: its
  API is experimental, and it has no role locators and no assertions that retry.
- **The runner `e2e`, in place of Playwright.** Rejected: its gain is mobile apps, and the board has none.
  It also needs Node.js.
- **A browser test with stubbed `/api` answers.** Rejected: it passes when the server or its data is broken.
- **A daily run, and no rule for a lane.** The former state. Rejected: each plan and each agent
  decided when to run the tests, and a build task of a board change often ran every file (#636).
- **A tool selects the files of a task** (`--only-changed` of Playwright). Rejected: it selects no
  test for an edit of a board page file, because the tests open the built page.
- **Two sizes, `desktop` and `phone`.** The former state. Dropped by #642: the maintainer said that
  the phone checks take too much time.
- **Keep the project `phone`, and select `desktop` with a flag or an environment variable** (#642).
  Rejected: a run that forgets the flag tests the phone again, and a variable adds an option that no
  one asked for.

## Consequences

- A build task and `land` of this repository wait for one fast check, the gate. A build task also
  runs the browser test files that `AGENTS.md`, "Verify gate", selects for it, and `verify` runs all
  browser tests one time.
- **A check of the pure logic, of one landing, and of the board.** The pure logic that a unit test
  covers has an automatic check, which runs in the gate. The daily run covers one landing, with the
  landing `merge` and the local tracker. A regression in that landing can still pass the gate, and it
  shows within about a day. The browser tests cover the board and the logic demo page, at one size, 1440×900.
  Phone faults can collect until the return of the phone (`scripts/README.md`, "The browser tests").
  Each `verify` runs them before the landing of a `feature`, `bug`, or `hotfix` change. A `chore`
  change and a `quick` change (ADR-0221) have no `verify`. So a fault that they check can pass the
  gate, and it shows in the daily run within about a day. The other code has no such check, and a
  regression there can pass the gate. The next plugin update delivers it to each product project. The
  maintainer accepted this risk for speed.
- **No check of the skill text, apart from the citations.** The text rules guarded the general-text
  rule, the host-entry line, the bundled links, and the Claude permission rule that blocks a direct
  merge. The gate checks the citations (ADR-0047). Only review finds a product word in a skill. The skills also lose the hand-run step test.
- **Product projects lose a tool.** Each product project used the hand-run step test of the plugin
  after a change of the celetis-flow part of its `AGENTS.md`. Step 13 of `setup` ("The hand-run
  test") and the `README.md` row "The celetis flow of the project" stop pointing to it, and no
  replacement exists.
- **A scratch test in the checkout enters the type check.** `tsconfig.runtime.json` includes each
  `**/*.ts` file on disk, so an untracked scratch test in a lane can fail the job `tsc runtime`. The
  refusal sees only tracked files. The agent chooses where it keeps a scratch test. The folder
  `.celetis/scratch/` is excluded from the compile (#456, #507); a scratch `.ts` file in another folder
  still enters it.
- **No CI before the landing.** With the landing `merge`, no landing waits for CI. The local gate
  with the pinned tools is the proof before the landing.
- The trap "The hand-run test quotes the skills" of `AGENTS.md` ends, because
  `tests/manual/step-cases.ts` is gone.

## Reconsider when

- A regression in `scripts/` reaches a product project, and a test would have caught it.
- A test of the pure logic costs more than 2 seconds, because an import of the engine is slow.
