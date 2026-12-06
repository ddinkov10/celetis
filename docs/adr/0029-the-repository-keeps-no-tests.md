# The repository keeps no tests, and the verify gate is its only check

## Date

2026-12-02

## Related

- ddinkov10/celetis#119: the spec of this change, with the decisions of the maintainer.
- ADR-0022: the verify gate is a fast check, and the full suite runs before the landing.
  ADR-0025: the toolchain runs on TypeScript and Bun.
- `classify` in `scripts/verify.ts`, `toolPins` in `scripts/install-tools.ts`,
  `.github/workflows/test.yml`, `AGENTS.md`, "Verify gate", and Land step 3 of
  `skills/implement/SKILL.md`.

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

**No test in the tree.** The repository tracks no test file, no test fixture, no test helper, and
no hand-run test program or procedure. Git history keeps them. No archive stays in the tree, and no
option turns them on again.

**The gate refuses a tracked test file.** `classify` in `scripts/verify.ts` fails on a path whose
file name ends in `.test`, `_test`, `.spec`, or `_spec` before a JavaScript or TypeScript
extension. Its line is
`verify: test file: <path>: this repository keeps no tests (AGENTS.md, "Verify gate")`. These are
the four suffixes that `tests/suite.ts` found.

**The checks of the gate.** `scripts/verify.ts` sorts each tracked path, refuses a prohibited
program, and runs Biome, actionlint, the config read, the
three `tsc` runs, `scripts/build.ts --check`, and `claude plugin validate .`. Its last line stays
`verify: PASS`.

**TDD stays a method.** `plan`, `implement`, and `superpowers:subagent-driven-development` keep TDD
for each task. An agent here still writes a test while it works, and it commits no test.
`AGENTS.md`, "Verify gate", holds the rule "Add no test to the repository."

**For this repository only.** Product projects keep their own tests and their own full suite. The
product roles "the verify gate" and "the full suite" stay: the rows "The verify gate" and "The full
suite" of `README.md`, "`AGENTS.md`", and Land step 3 of `implement`. This record does not replace
them.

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

## Consequences

- A task and a landing of this repository wait for one fast check, the gate.
- **No automatic check of behavior.** A regression in `scripts/` (the runner, the locks, the
  resolver, the landing) or in the board passes the gate. The next plugin update delivers it to each
  product project. The maintainer accepted this for speed.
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
  `docs/superpowers/` is excluded from the compile (#456); a scratch `.ts` file in another folder
  still enters it.
- **No CI before the landing.** With the landing `merge`, no landing waits for CI. The local gate
  with the pinned tools is the proof before the landing.
- The trap "The hand-run test quotes the skills" of `AGENTS.md` ends, because
  `tests/manual/step-cases.ts` is gone.

## Reconsider when

- A regression in `scripts/` reaches a product project, and a test would have caught it.
