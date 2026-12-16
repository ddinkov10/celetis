# One repository YAML file owns Celetis setup

## Date

2026-12-16

## Related

- ddinkov10/celetis#32: the approved single-config spec and implementation plan.
- ADR-0009, ADR-0012, ADR-0013, and ADR-0014: the setup storage before this record.
- `scripts/celetis`: `celetis_config_main` and `celetis_config_read`.
- `scripts/board.sh`, `docs/configuration.md`, and `docs/hosts/entry.md`.
- [ADR-0195](0195-the-agent-order-and-every-celetis-choice-live-in-celetis-yaml.md): the agent order is a field of
  `.celetis.yaml`, with a local override in `.celetis.local.yaml`.
- [ADR-0210](0210-a-product-project-is-the-folder-of-its-celetis-yaml.md): the project root is the folder of the nearest `.celetis.yaml`.
- agent-board v2.2.1: tag object `87ac68cdbfb8dc81d8ead968ae832f375534c3db`,
  commit `2014361f365e03e18169ed75d602b729e25e03bb`.

## Context

A maintainer had to coordinate JSON files, Git settings, a Bash setup file, custom Markdown
files, and model profiles for one repository. The approved design selects one YAML file and
manual replacement. Literal strings can hold scripts and instructions without JSON escapes or
one process for each line. Both hosts must use the same repository setup while keeping their
native configuration and permissions.

## Constraints and evidence

- Shell readers require `jq`. The reader rejects invalid YAML, lossy YAML features, and schema errors before work.
- Shell conversion makes no JSON config file.
- Main owns operational settings, a new lane owns its setup, and the active checkout owns each
  skill addition. One regular, readable file is selected; files are not combined.
- Released agent-board v2.2.1 passed its independent stdin-config contract and source gate
  (322 tests). The tag supports generic JSON input, executable validation, selected-agent Run,
  unprefixed Resume, and explicit refusal of producer-default changes. This prerequisite is separate from adapter and real UI acceptance.
- Codex desktop isolated binding is BLOCKED, and it is optional evidence. Managed Claude setup
  and complete child bootstrap are UNRUN. Stable resource lifetime, changed-pair same-child
  controls, and full live workflows remain release requirements on the required CLI surfaces. A CLI or quoted result does not prove desktop behavior.

## Decision

Store Celetis-owned repository setup in `.celetis.yaml` at the project root of the checkout. The project root is the first folder that holds `.celetis.yaml`, going up from the start folder to the Git top level. Else it is the Git top level. The schema owns
`landing`, `gates`, `board`, `worktreeSetup`, `custom`, and `codexProfiles`. No Codex profile
is bundled. Use literal blocks for multiline instructions, with their
parsed newlines intact. Reject invalid supplied config rather than substitute defaults.

Keep `--agent` above `CELETIS_AGENT`, above the first host of the agent order (`.celetis.local.yaml`, else
`.celetis.yaml`; ADR-0067, ADR-0195), above `claude`. Claude applies outside a Git checkout and when the main checkout
has no `.celetis.yaml` in a folder that Git lists. Old project Git settings have no effect. Keep saved-record keys named `host`. Resume selects the saved
host and exact session ID and rejects an explicit conflict.

Native entry reads the whole active file once for each skill invocation, then applies only
`custom.<skill>`. Handoffs create a new entry. No checkout or config
means no optional addition; an invalid, ambiguous, unreadable, symlink, or denied config stops it, except an older
`.celetis.yaml` at the entry of the skill `celetis:setup`.
Entering a skill never executes setup.

The board start validates the main config, refuses a lane start, and takes its port from YAML,
below inherited `PORT`.

Replace old setup manually. Account for every old value and instruction, keep native host files
and runtime state, and stop old runners before cutover. Add no fallback, no automatic migration of
the setup that came before the YAML file, and no dependency installer. The only settings generator
is the setup command (ADR-0017).

## Alternatives considered

- Keep `.celetis.yaml` at the Git top level only. This is one fixed place. A product that is one subfolder of a shared repository cannot scope its setup. Dropped for such a product (ADR-0210).
- Keep the separate files and Git defaults: fewer parser changes, but the maintainer still has
  several sources to coordinate and host-specific storage for shared setup.
- Put script and instruction strings in one JSON file: uses the existing parser, but multiline
  text requires escaping and makes review harder.
- Generate a board JSON file or retain old readers: avoids the board release dependency, but
  creates another source and hides incomplete manual replacement.
- Bundle model defaults: makes a new install easier, but cannot establish the active dispatch
  surface's supported models and efforts.

## Consequences

One file owns setup and preserves the existing checkout and session rules. Shell consumers gain
a pinned parser requirement.

The cutover breaks old setup until each repository is prepared.
This storage decision does not close any remaining host or live board acceptance gap.

## Reconsider when

- A required repository setting cannot fit this schema without external Celetis setup files.
- A supported host mechanism supplies deterministic file-only config access with the same
  checkout, invocation, and permission semantics.
- The parser or plugin update model changes the manual cutover requirements.
