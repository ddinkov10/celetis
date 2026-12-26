# The evals run in interactive sessions of their own runner

## Date

2026-12-26

## Related

- [Issue #622](https://github.com/ddinkov10/celetis/issues/622): the spec (the body of the issue).
- `evals/README.md`: the run, the result, the environment, and a new case.

## Context

Agents repeat failures in real use. No tool showed if a change of a skill, a procedure, a hook, or a command removes such a failure. The maintainer asked for an eval with the skills, the tools, the system prompt, and the instructions of a real session.

## Constraints and evidence

- Claude Code 2.1.358: each run of `claude plugin eval` is a `claude -p` child. Personal and project configuration files do not load in it, also when a scaffold script writes them (https://code.claude.com/docs/en/plugin-evals.md).
- An eval run must change no installation, daemon, or issue of the person who runs it.
- The verify gate needs no signed-in host, so it runs no eval.

## Decision

`evals/run.ts` runs each case 3 times by default, in an interactive session of Claude Code in a lab of `scripts/herdr-lab.ts`. The session uses the permission mode `auto` and `--setting-sources project,local`. The user settings, hooks, and plugins do not load. On macOS, a session has the real home folder, because the sign-in needs it (`scripts/lab/environment.ts`). The deny rules and the hooks of the user do not protect that folder. The user instructions load as `CLAUDE.local.md`. The lab sets three environment values. `evals/run.ts` holds them. A batch installs a snapshot of the checkout under test in a temporary `CELETIS_HOME`. Each run has a new project with the local tracker and a `gh` that always fails. The sessions get no tool of the `claude-artifacts` server.

## Constitution

Read: `CONSTITUTION.md`, amended 2026-12-02.

- Serves: 2 Autonomous steps: an eval shows if a change removes a failure that stops a session.
- Hard limits and non-goals: none touched.

## Alternatives considered

- **A. A runner of this repository (picked).** The session gets the skills, the hooks, the MCP server, and the engine of the checkout under test. It also gets a system prompt addition, a project `AGENTS.md`, and the user instructions.
- **B. `claude plugin eval`.** It is a shipped product with reports and a budget limit. It loads neither the project instructions nor the user instructions. It has no interactive session, and it installs no engine of the checkout under test.
- **C. Only unit tests and integration tests of the commands.** They are cheap and exact. They do not show what an agent does with a text.

## Consequences

- The repository owns the runner and its cases.
- A run uses the quota of the person. It leaves trust entries in `~/.claude.json` and transcripts in `~/.claude/projects`.
- The runner depends on the screen and the transcript format of Claude Code. A new version can break the runner, not the product.
- Codex and OpenCode have no eval.

## Reconsider when

- `claude plugin eval` loads project instructions and user instructions.
