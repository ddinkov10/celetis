# The verify gate is a fast check, and the full suite runs before the landing

## Date

2026-12-02

## Related

- ddinkov10/celetis#83: the spec of this change, with the decisions of the maintainer.
- ddinkov10/celetis#81 and its PR ddinkov10/celetis#86: the tests run at the same time.
- ddinkov10/celetis#85: the config reader on Bun, which removes yq from each file.
- ADR-0008: the build step lands the change. ADR-0012: the harness is the plugin `celetis`.
  ADR-0020: the board is a part of the plugin.
- `scripts/verify.sh`, `tests/suite.sh`, `tests/lib/tools.txt`, `tests/lib/pool.sh`,
  `.github/workflows/test.yml`, `.editorconfig`, `.shellcheckrc`, `biome.jsonc`, and Land step 3
  of `skills/implement/SKILL.md`.

## Context

The maintainer said: "every issue implementation and verification takes too much time this is fast
moving project i cant allow that". The maintainer then decided: "verify should be one deterministic
check like lintel formatter and once per issue pre merge a full CI should be ran".

Before this change, the verify gate of this repository was the full suite. `implement` runs the
gate after each task, again in Tail step 3, and often again in a Verify scenario. One run took
1079 s on the maintainer's Mac before #81, and 252 s in a cloud session with 4 cores after #86
(2026-10-21). In 16 lane issues (#30 to #77), there were 11 merges of the trunk. Each merge led to
a new gate run and a new CI run, because `scripts/land.sh` refuses a branch that does not contain
the trunk head. The repository had no lint and no format check of its code.

## Constraints and evidence

- A skill runs inside each product project, so it names a role, not a tool (`AGENTS.md`, "General
  text"). A product project names its verify gate in its own `AGENTS.md`.
- With the landing `pr`, `scripts/celetis land` waits for each check run of the head commit. With
  the landing `merge`, no CI runs.
- Each script and each test runs under bash 3.2, the `/bin/bash` of macOS. The cloud cannot reach
  the GNU servers, so only CI could prove a build of bash 3.2.57.
- #85 removes yq from each file of the plugin.
- On a private repository, a macOS minute of a GitHub-hosted runner counts as 10 included minutes.
- The first run of the new checks on the trunk: ShellCheck 0.11.0 gave 298 findings, shfmt changed
  about 2,000 lines in 27 of 36 shell files, and Biome gave 168 findings in 12 files.
- Biome 2.5.15 exits 0 on an info finding, also with `--error-on-warnings`. It processes no YAML
  file. Its changelog calls its HTML formatter experimental, and no entry up to 2.5.15 makes it
  stable.
- A run of ShellCheck 0.11.0 on one file gives a result that does not depend on the other files.
  A run on many files hides 3 findings that the runs on one file give. Each of the 3 is a false
  positive, because the assignment, the read, or the call is in another file.
- The results on the lane branch:
  - The gate takes about 7 s on 4 cores. In CI, the step "Verify gate" took 9 s to 13 s, and the
    step "Full suite" took about 3 min to 5 min.
  - The build of bash 3.2.57 passed on its first CI attempt, with
    `./configure --without-bash-malloc --disable-nls` and the GCC of `ubuntu-24.04`. Two download
    sources gave the same SHA-256, and `gpgv` accepted the GNU signature.
  - The CI log shows `shell: /usr/bin/bash -e {0}` for each `run:` step. So each step after the
    install runs under the new bash, and each step and post step of the 3.2.57 leg passed.

## Decision

**The decisions of the maintainer** (spec of #83):

1. The verify gate is one deterministic check. Each code and config file gets a lint, format, or
   syntax check.
2. The full suite of a product project runs once per issue, before the merge.

**Two kinds of check.**

- The verify gate of the project is the fast check. It runs the tracked unit tests in the `unit` job,
  through the guard of ADR-0029, and it analyses each other tracked file. With the same tree and the
  same tool versions, it gives the same result each time. It needs no network, no model, and no
  clock. A session runs it after each task, after each fix, and in Tail step 3 of `implement`.
- The full suite is each test of the project. It runs once per issue, on the tree that lands. The
  implementer still runs the tests of its own task in its TDD loop, and that loop is no gate.

**The role keeps its name.** The skills still say "the verify gate of the project", and the meaning
of the role changes. A product project with a slow gate keeps working, at its old speed, until its
`AGENTS.md` names a fast gate.

**The `merge` rule.** With the landing `pr`, the CI of the lane PR runs the full suite, and
`scripts/celetis land` waits for it. With the landing `merge`, no CI runs.

**The gate of this repository** has the last line `verify: PASS`.

| Files | Checks |
|---|---|
| JavaScript, TypeScript, JSON, and CSS | Biome (`biome.jsonc`) with `--error-on-warnings`, and a `Found <n> info` line fails too; `node --check` on each `.js` and `.mjs` file |
| TypeScript on Bun in `scripts/` | `tsc -p scripts/tsconfig.json`, with the Bun types of `npm root -g` |
| TypeScript unit tests of `engine/lib/` and `engine/board/` | `bun test` with `scripts/unit-guard.ts` as its preload and a 30000 ms timeout |
| `.github/workflows/*.yml` | actionlint |
| `.celetis.yaml` | the config reader `celetis_config_read` |
| The plugin manifest | `claude plugin validate .` |

**The sort of each tracked path.** The gate sorts each path of `git ls-files` into a row, or into an
exemption with its reason on the comment line above its pattern in the script. A path with neither
fails the gate with `verify: no check for <path>: add a row or an exemption in scripts/verify.sh`.
So a new file type gets its row, and it cannot pass unchecked. A file that a check excludes has its
reason in the config file of the check. A disabled rule has its reason in the config file or on its
line.

**The pins in one file.** The pins are actionlint 1.7.12, Biome 2.5.15, and TypeScript 7.0.2. The
gate takes the versions of Biome, TypeScript, and the Bun types from `engine/node_modules`
(ADR-0119). The gate prints the version of each tool. A missing or stale Biome, TypeScript, or
Bun types package refuses with the command of the worktree setup. Only `actionlint` keeps the
warning for a version that differs from its pin, and a missing `actionlint` names
`scripts/install-tools.ts` (ADR-0119). A product project needs none of these tools.

**The CI legs.** `.github/workflows/test.yml` installs the pinned tools, then runs the step "Verify
gate".

## Alternatives considered

- **The full suite as the gate**, at the speed of #81. Rejected: one run took 252 s in a cloud
  session after #86, and a lane runs the gate after each task and after each fix.
- **A gate of the changed files only.** Rejected: its result depends on the base of the diff, so the
  same tree can give two results. A change of a config file or of a pin also changes the result of
  files that the diff does not hold. The gate of each tracked file takes about 7 s, so a gate of the
  diff saves little.
- **A parse of each YAML file with yq.** Rejected: #85 removes yq from each file, so a yq row would
  break its Done when. `.celetis.yaml` gets the config reader of the plugin, in both orders of the
  two landings. actionlint parses each workflow. `tests/text.test.sh` compares each
  `skills/*/agents/openai.yaml` with its one allowed text, which is stronger than a parse.
- **A macOS leg for the bash 3.2 proof.** Rejected: on a private repository, a macOS minute counts
  as 10 included minutes, 10 times a Linux minute. The spec kept it as the fallback for a Linux
  build that failed twice, and the Linux build passed on its first attempt.

## Consequences

- A task gets its gate result in seconds, not minutes.
- A test failure shows at the landing, not after a task. Each such failure costs one CI run and one
  fix loop of Land step 4, which starts from the test that failed in CI. The TDD runs of the
  implementer keep most failures early.
- Each machine that runs a lane here needs the pinned tools, and a lane on a machine without them
  stops at its gate.
- The check of `.celetis.yaml` needs Mike Farah yq on `PATH` until #85 changes the reader.
- A product project with a slow gate stays slow until its `AGENTS.md` names a fast gate.

## Reconsider when

- The step "Verify gate" takes more than 15 s in CI.
- The pinned Biome checks YAML, or checks HTML as a stable feature.
