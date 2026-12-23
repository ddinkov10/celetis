# The installed plugin owns the entrypoint

## Date

2026-12-23

## Related

- Issue #99.
- `bin/celetis.ts`, `engine/launcher.ts`, `engine/board/adapter.ts`, and `engine/plugin-update.ts`.
- ADR-0025 and ADR-0028.

## Context

A copied launcher can keep old behavior after the installed plugin changes. Each product then
needs a second delivery step. Runtime source and product configuration have distinct owners.
The installed package can supply the full command path without a product file.

## Constraints and evidence

Both hosts expose enabled package identity through supported native metadata. Task 1 of #99
proved one applicable canonical root, hostile argument paths, personal landing bindings, and
Claude loading of `../engine/hooks/entry.js`. Codex declares empty hooks. Codex splits a shell
script into argument lists only when each word is plain or quoted; a leading assignment, a
quoted first word, or an unquoted substitution keeps the whole script as one argument. So each
agent command starts with an unquoted `/usr/bin/env`, which makes the isolation assignments
plain arguments. On 2026-10-25, live Codex CLI 0.164.0 turns with temporary `forbidden` rules
split that form: one prefix that ends at `land` matched two issues and a hostile subject. The
same commands with a quoted first word did not split. `codex execpolicy check` matched that
prefix to no `root`, other script, other host, or inserted option. A machine path is not a
portable shared allow. Claude wildcards can span spaces. Claude does not strip `env`, so its
rule is the literal prefix with a final ` *`. The Claude package path holds the version, so
each Claude update needs a new binding; the Codex package path does not change.

Claude discovery accepts one enabled canonical root for a project. A project install can hold a
version other than the user install. On 2026-10-25, three products had the user root
`c8e681a7dc02` and a project root on another version. Discovery refuses that case as ambiguous.

ADR-0028 permits open consumers. Native replacement can remove resources that they still need.
It proves neither immutable resources nor automatic live skill reload. Existing process basenames,
argument boundaries, exact Resume, isolation, and updater safety remain required.

## Decision

Keep runtime basenames, separate board and hook modules, and maintenance programs under
`scripts/`. Native lookup remains in operations that need it. Build only browser and native-hook
delivery. Users need no installation build.

Skills bind the package that supplied their loaded file and explicitly select their host.
Shared rules keep direct merge restrictions.

The Celetis board adapter constructs fixed command arrays in-process. HTTP requests select only
host and issue; they supply no command path.

New setup owns no launcher. Existing launchers, related instructions, rules, attributes, and
ownership entries need a reviewed manual cutover. Preserve differing or unowned files and
truthful ownership until the owner approves that cutover. Preserve config and session bytes.

Each product keeps only the Claude user install. Setup writes and owns no project
`enabledPlugins.celetis@celetis`. A product with an owned entry gets a manual cutover: setup
preserves the entry and its ownership record and reports the cutover.

## Alternatives considered

- Keep the product copy: preserves two independent delivery paths and the stale-code failure.
- Add a forwarding stub: adds a second path and ownership without removing the product
  dependency.
- Permit arbitrary absolute board commands: breaks the generic project trust boundary.
- Use shared wildcard landing allows: does not bind a safe portable native command.
- Bind the exact `/bin/zsh -lc` landing script on Codex: needs a new rule for each issue and
  subject.
- Automatically fall back to another updater: executes code that the person did not select.
- Keep consumers alive through a private resource copy: adds lifetime control that ADR-0028
  explicitly removed.

## Consequences

One package owns command code. Products keep only their configuration and wiring. A full path
cutover is atomic because partial callers cannot serve a fresh product. Product readiness
and cutover are not conditions of the plugin landing. Open work may need a voluntary restart when
a replaced resource is needed. Fresh sessions load new skills. The native results above are
historical evidence. Under ADR-0029, the verify gate is the only check of a landing; the repository has no test fixtures or manual harnesses.

## Reconsider when

A required host gains a portable safe command binding or changes its shell-script split, rule
matching, native plugin discovery, module loading, or replacement semantics; or Bun source
delivery stops meeting the supported process and isolation contract.
