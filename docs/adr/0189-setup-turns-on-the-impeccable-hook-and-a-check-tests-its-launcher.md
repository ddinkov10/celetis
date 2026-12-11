# Setup turns on the impeccable hook, and a check tests its launcher

## Date

2026-12-11

## Related

- [Issue #469](https://github.com/ddinkov10/celetis/issues/469): the spec of this record. Its "Approaches" name the options that this record rejects.
- [Issue #467](https://github.com/ddinkov10/celetis/issues/467): the epic. Its decision 3 (2026-12-08) asks for project scope, "so each machine writes its own path". The probe of #469 changed that premise, see "Context".
- [ADR-0060](0060-impeccable-gives-the-options-of-web-and-mobile-look-decisions.md): the lane never installs or updates `impeccable`, and never runs `doctor`. This record keeps that rule. [ADR-0191](0191-the-lane-keeps-design-md-current-with-init-extract-and-document.md) lets the lane run `init`, `extract`, and `document` at named lane points. [ADR-0190](0190-the-component-research-reads-the-components-of-the-product-first.md) lets it run `extract` as the read of rung 1 of the component research. In this record, setup is not the lane, and it runs only the CLI verbs `hooks status` and `hooks on`.
- [ADR-0146](0146-codex-support-stays-as-it-is-until-the-maintainer-resumes-it.md): no Codex part changes, and no Codex check runs.
- [ADR-0186](0186-the-plugin-cites-the-references-of-impeccable-and-states-only-its-changes.md): Celetis text names the CLI verb and the reference of `impeccable`, and writes no hook form of its own.

## Context

Setup did not turn on the detector hook of `impeccable`. On one maintainer's Mac, the account `settings.json` called a launcher path of another machine. Its guard `[ ! -f … ] ||` skipped the hook with no message, and no step saw the fault.

Epic #467, decision 3, asked for `impeccable hooks on` in project scope, so that each machine writes its own path. The probe of #469 (macOS, `impeccable` 4.13.1) changed the premise. The scope follows where the skill is installed. Celetis cannot select it:

- With a skill in `.claude/skills/impeccable`, `hooks on` writes only `.claude/settings.local.json`, with a `${CLAUDE_PROJECT_DIR}` command.
- With a skill only in the account folder, `hooks on` writes the account `settings.json`, with the absolute launcher path of that machine.

Each machine still writes its own path, because a machine whose hook check does not pass runs `hooks on` itself. The aim of decision 3 holds, in a new form.

## Constraints and evidence

- `hooks status` printed `wiring .claude: wired` for an account settings file whose launcher path did not exist. Its `wiring` line is no proof that the hook runs.
- In a lane worktree of a project-scope install, `hooks status` printed `wiring .claude: not wired (missing or stale entries)`. Claude Code reads the main checkout's `.claude/settings.local.json` in a lane on macOS and Linux, as its settings page says (2.1.340).
- A lab probe on macOS (Claude Code 2.1.340) observed that read. The main checkout had an untracked `.claude/settings.local.json` with SessionStart and UserPromptSubmit command hooks. The lane came from `git worktree add` and had no `.claude` folder. A `claude -p` session that started in the lane ran both hooks, with `$PWD` the lane. The probe used a generic hook, not the hook of `impeccable`. No run on Linux or Windows was observed.
- `hooks on` exited 0 with `No design harness is wired.` when no skill was installed. Its exit status is no proof either.
- A probe of #491 (2026-12-11, `impeccable` 4.13.1) ran `hooks on` on a copy of the enabled `.impeccable/config.json` of this repository. The hash went from `9e5a022c…` to `fe8cda72…`; each item of each `files` array moved to its own line. A second run kept the second hash. `biome check` with the checkout's `biome.jsonc` refused the layout (exit 1).
- A hand-written account command of the form `[ ! -f "$HOME/…" ] || "$HOME/…" hook` counted as `wired`.
- On Windows, a lane session reads its own `.claude/settings.local.json`. The Windows form of the command that `hooks on` writes was not observed.

## Decision

On Claude Code, setup runs the hook check first. A pass line runs no `hooks on`. When the check
does not pass and the hook is not off, setup runs `hooks on` and then the check again. Setup writes
no hook entry itself.

The hook check of `plugins/celetis/references/procedures/design/hook.md` decides. The check:

- reads the first `state:` line of `hooks status`, and no `wiring` line. The tool writes it before the product text, which can forge a later `state:` line;
- finds each entry of `impeccable` in the settings files that the session reads;
- tests that each launcher named by an entry exists, with `test -f`. It runs no hook command.

The look decision runs the same check. A failure names the cause and one repair action: `/impeccable hooks on` in the main checkout on this machine. The line of a hook that is off has no repair action.

The per-machine files are on no trunk. Each machine runs setup, or `/impeccable hooks on`, once.

The spec of #469 records that the maintainer picked this approach (A) on 2026-12-09.

## Constitution

Read `CONSTITUTION.md`, amended 2026-12-02.

- Serves 1, Intent to release: a UI change gets the detector hook on each edit, or the maintainer sees why not.
- Serves 2, Autonomous steps: a hook that cannot run is a line of the hand-over, not a hold or a stop. A repeat setup run writes no product file when the hook works.
- Serves 4, Product neutrality: setup runs the command of a skill that the product project installs. The text names no part of a product project.
- Hard limits and non-goals: none touched.

## Alternatives considered

- **B. Setup writes its own hook entry with a `$HOME` path.** Rejected. It copies the wiring of `impeccable` into Celetis, against ADR-0186. After the consent, `impeccable context` can rewrite it as stale. On Windows, a lane worktree does not read the main checkout's settings file.
- **C. An engine command (`celetis setup`) runs `hooks on` and the check.** Rejected. The engine would have to find the skill as each host does. ADR-0060 rejected the same design for the same reason.
- **D. Run `hooks on` on each setup run.** Rejected. The tool rewrites the shared config in its own JSON layout even when the hook is enabled. A repeat run then changes a product file and fails a project formatter.
- **Trust `hooks status`.** Rejected. The probe showed that it reports `wired` for a launcher path that does not exist.

## Consequences

- Each machine gets the hook with one user act: run setup, or `/impeccable hooks on`. A machine whose hook check passes runs no `hooks on` and writes no hook file.
- The check proves only that each of SessionStart, PostToolUse, and Stop has an entry whose launcher exists. It does not run the hook.
- On Linux, the check passes a lane on the source of the settings page, with no observed run. A wrong page there gives a pass line for a hook that does not run in a lane.
- An account settings file copied to another machine breaks the hook there. The hook check reports it. Celetis does not repair it.
- A release of `impeccable` can change the hook command form or the status lines. The check can then name a wrong cause.
- Windows is not checked yet. Decision 6 of #467 plans a Verify pass on Windows by the maintainer, and that pass checks it.

## Reconsider when

- `impeccable` gives a hook form that Celetis can use without a path of one machine, or a status line that proves the hook runs.
- `impeccable` gives a status line that proves the shared config needs no write.
- Claude Code resolves the launcher of an account hook on each machine, as it does for `${CLAUDE_PLUGIN_ROOT}`.
- The Windows check changes the form of the launcher that the check reads.
