# Celetis updates require one chat approval

## Date

2026-12-02

## Related

- [Issue #98](https://github.com/ddinkov10/celetis/issues/98)
- [Updates](../../plugins/celetis/README.md#updates)
- [ADR-0014](0014-one-workflow-uses-explicit-host-operations.md)
- [ADR-0012](0012-the-harness-is-the-plugin-celetis.md): the automatic Celetis update policy before
  this change.

## Context

Package replacement can change files that a running consumer still reads. The maintainer chose
an exact update offer and a direct chat reply, then required full implementation with deterministic
checks while excluding live tests and changes to real installations.

## Decision

Keep target-bound apply under the existing update supervisor.
Normal Run, board, and exact Resume perform no Celetis update.
Their Codex sessions select the canonical active installed root with supported command-only Local
marketplace overrides. Validate native catalog precedence and source/cache version equality so
normal startup skips installation. Original local sources receive the same protection; Git
sources also retain their owned revision witness. A SHA ref alone is insufficient because native
metadata comparison includes the ref name and can force same-revision replacement.
Known concrete conflicts remain errors; unknown native policy does not disable ordinary use.

Claude selects the exact plugin-source SHA in a private settings marketplace and restores the
original native source with a second settings operation. Codex selects the exact Git ref through
one-command native overrides. Both validate the fresh enabled target and report partial state.
Codex's whole-marketplace operation must refuse when another plugin of that marketplace is
configured or listed, including disabled and not yet installed siblings. Normal starts and
single-Celetis application remain available. The validated Codex-native marketplace marker does
not count as a user package change; unrelated untracked and modified tracked files still do.
No persistent product pin is added. Neither arguments nor an environment value authenticate a user.

## Evidence and limits

Positive deterministic native-stub operations cover Run, board, exact Resume, target-bound apply,
subsequent check, source restoration, and failure state. The updater does not reopen replaced
control code for final validation. Narrow POSIX exec preserves PID and shared reader descriptors;
the parent-loss test checks protection through native foreground exit. Process inventory uses
profile identity and canonical package resources, with no environment values in diagnostics.

Stock native launches do not acquire Celetis admission, and native descendants may close inherited
FDs. The cooperating lock and process scan do not prove universal native admission or complete stock-native reader lifetime. File policy reads also cannot
certify unseen managed settings. Live successful cutover and direct-human acceptance were waived
and remain unverified; no real installation was updated by these tests.

## Alternatives considered

- Automatic latest replacement violates the explicit decision.
- Leases, package copies, daemons, and invented host controls do not supply the missing native proof.

## Consequences

Users receive useful check results and exact supported-path refusals. The full interface remains
available without weakening the native safety requirements. A supported successful update requires
a fresh session and new enabled-package discovery; exact Resume keeps the saved host and ID.
