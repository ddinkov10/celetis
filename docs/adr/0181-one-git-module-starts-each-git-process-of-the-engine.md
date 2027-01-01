# One git module starts each git process of the engine

## Date

2026-12-07

## Related

- [Issue #460](https://github.com/ddinkov10/celetis/issues/460): the spec (the body of the issue), with the probe
  of a Biome plugin.
- [ADR-0004](0004-the-board-shows-what-each-agent-asks-and-unblocks-a-stuck-card.md) and
  [ADR-0149](0149-the-board-shows-one-issue-and-polls-the-local-refs.md): a polled read of the board gives git no
  optional locks.
- [ADR-0143](0143-a-held-change-lands-only-by-its-released-content.md): the SSH rule of a press, decision 6.
- [ADR-0138](0138-the-engine-of-a-release-installs-from-npm.md): the read of the stamp tag, decision 5.
- [ADR-0029](0029-the-repository-keeps-no-tests.md): the change adds no tracked test.

## Context

Three git lessons, of the eight lessons of #460, asked each git process of the engine for the same settings.
They were no optional locks for a polled read, the prompt-free environment for a network call, and that
environment again after a merge. Each lesson proposed a check that was never built, so each session applied the
text by hand.

The settings lived in several places. The landing press and the updater each built an environment of their own.
A new git call that skipped the helper took no setting, and a merge could drop the environment of one call.

Probe 1 of the spec tried a rule in Biome. A GritQL pattern matched `run('git', args)` with two arguments and not
`run('git', [...], { cwd })`, and each scoped pattern with `$...` reported nothing in four attempts.

## Decision

One module, `engine/lib/process/git.ts`, starts each git process of the engine. It exports `runGit` (a result),
`spawnGit` (the exit code of a spawned child), and `git` (the output, or a `HostError`). A caller passes no
`env`.

- **Each process** gets `GIT_OPTIONAL_LOCKS=0`. This equals `--no-optional-locks`.
- **Each network call** (`clone`, `fetch`, `ls-remote`, `pull`, and `push`) also gets `GIT_TERMINAL_PROMPT=0`,
  `GCM_INTERACTIVE=false`, an empty `GIT_ASKPASS`, and `SSH_ASKPASS_REQUIRE=never`. The module reads
  `core.sshCommand` for each call and applies the SSH rule of ADR-0143, decision 6. A call that a person runs in a
  terminal gets the same environment.
- **Two scopes** change the base. The scope `{ ceiling }` drops each inherited `GIT_` variable except the two TLS ones,
  and sets `GIT_CEILING_DIRECTORIES`. The scope `{ outside: true }` drops them too. It stops repository discovery,
  reads no Git configuration file, takes a 30-second default timeout, and gets the network environment.
- **The gate** refuses a direct start. `checkGitSpawns` of `scripts/verify/git-spawns.ts` reads each tracked `.ts` and `.tsx`
  file of `engine/` except the module. It refuses a call of `run`, `runProcess`, `spawn`, `spawnSync`, `execFile`,
  `execFileSync`, `Bun.spawn`, or `Bun.spawnSync`. The call has `'git'` or an array that starts with it as its first
  argument. It refuses a template `Bun.$` whose text starts with `git `. An alias that an import names counts as
  its callee.

`unattended` of the press and `unattended` of the module are deleted, with the `env` parameters that carried them.

## Constitution

Read: `CONSTITUTION.md`, amended 2026-12-02.

- Serves: 1 Intent to release: a change spends no tokens on the hand check of three lessons.
- Serves: 3 Verified landing: the gate, which runs on the tip that lands, refuses the mistake.
- Hard limits and non-goals: none touched.

## Alternatives considered

- **A flag check of `status` and `diff`.** A rule that each such call has `--no-optional-locks`. Rejected: it covers
  one of the three lessons, and each caller still builds its own environment.
- **A Biome GritQL plugin.** Rejected after probe 1: the pattern misses a call with a third argument, and a scoped
  pattern reported nothing. The rule stays in the token checks of the gate, beside `checkImports`.

## Consequences

- A new git call takes the environment by default, and a merge cannot drop it from one call.
- The gate read the 266 tracked `.ts` and `.tsx` files of `engine/` at the lane tip and refused none. A probe on a
  scratch map refused each form above, and an alias of an import, and passed each call in the module.
- A program name in a variable (`run(program, args)`) is not seen. A process start under another name is not
  seen: an injected executor parameter, a `const` alias outside an import, or a bare `$` of `bun`. The same probe
  passed each of these. A probe of the final gate also passed four forms: `Bun.spawn({ cmd: ['git', 'status'] })`,
  `spawnSync('/usr/bin/git', [])`, `execSync('git status')`, and a template `Bun.$` whose text is only `git`.
- The rule reads `engine/` only. A file of `scripts/` or of another folder is not read.
- A network call that a person runs, for example `setup push`, also takes no prompt.
- ADR-0004 and ADR-0149 stay true, because the environment equals the flag. Decision 6 and a consequence of
  ADR-0143 now name the module, and give its rule to the landing that a Land press starts. Decision 5 of ADR-0138
  names the module in place of `unattended`.

## Reconsider when

- A git process of the engine starts under a name that the rule does not see, and a mistake lands.
- Biome can scope a pattern by the path of the file and match a call with any argument list.
