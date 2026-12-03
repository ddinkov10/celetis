# One workflow uses explicit host operations

## Date

2026-12-02

## Related

- [ddinkov10/celetis#21](https://github.com/ddinkov10/celetis/issues/21): full Codex workflow support.
- ADR-0005: herdr session state. ADR-0008: the guarded landing path.
- ADR-0009: the separate board and contract 1. ADR-0010: Superpowers remains a dependency.
- ADR-0012: the installed plugin and product wiring. ADR-0013: explicit custom-file reads.
- `scripts/celetis`, `scripts/lib/host.sh`, `scripts/lib/session.sh`,
  `scripts/plugin-update.pl`, and `docs/hosts/`.

## Context

The maintainer needs to use Claude Code, Codex CLI, and Codex desktop on the same product project
and switch hosts between steps. A second procedure tree would permit the lane rules to drift.
Host names and cache paths cannot reliably select an installed package or a saved session.

## Constraints and evidence

- The existing manifests install on Codex. No separate package or generated skill copy is needed.
  Codex 0.162.1 installed celetis from a private Git ref and refreshed it with the normal
  marketplace commands. A local-path source cannot serve the runner's Git upgrade command.
- Codex 0.162.1 provides `skills/list`, effective `config/read`, `thread/read`, and
  `thread/turns/list`. The production adapter uses these APIs without a discovery model turn.
  The current CLI has `execpolicy check`, and no plugin-validation command. Its policy checker
  allowed the three documented landing prefixes and denied the direct merge prefix.
- Claude Code 2.1.299 supplied the current saved user-turn fields. Its final model suites stopped
  on the account quota. Version 2.1.300 was later observed; no final live parity result is inferred.
- Superpowers 7.0.0 installed through its Git marketplace on Codex. herdr 0.9.3 reports the current
  Claude v10 and Codex v8 integrations. Installation alone does not prove trusted startup.
- agent-board 2.0.0 at tag commit `e36283b` reads the current config path and contract 1. Its
  contract checker and some live actions passed. Full Run, no-progress, and exact Resume remain
  incomplete. A newer local board checkout is not the released dependency.
- Bash 3.2.57, Perl 5.34.1, and Node 26.11.1 are the observed local runtimes. Shell fixtures and
  the final local gate use Bash 3.2; live model checks stay separate from deterministic CI.
- A Codex refresh changed an installed skill's sibling file in place while an existing app-server
  still advertised that path. No supported per-session package pin is proved. Update serialization
  alone does not satisfy stable active resources.

Official references checked on 2026-10-15:
[Codex CLI](https://learn.chatgpt.com/docs/cli/reference),
[plugin packaging](https://developers.openai.com/plugins/build/plugins), and
[command rules](https://learn.chatgpt.com/docs/agent-configuration/rules).
`plugins/celetis/docs/workflow.md`, "Acceptance status", records the current status and the open
checks. The proof of a run stays on its issue. These observations
do not certify a minimum version for full workflow parity.

## Decision

Keep one set of 18 skills, one step text, the current manifests, and all public script filenames.
The resolver's output stays the common state contract.

Installation and lookup select the active host. Claude keeps its install records; Codex uses its
enabled skill metadata. Each host installs its own celetis and Superpowers packages. A manual skill
writes an explicit host prefix before every sub-command. Human terminal and board calls retain the
current bare form, which selects the project default. Product permissions use the host's actual
rule mechanism. The landing script remains the required agent path, with its existing
deterministic checks. Claude keeps native `Read` for a custom file. A restricted probe that rejects
an operation does not prove that the provider lacks file access. The issue state, lane paths,
landing mechanisms, Superpowers procedure, and board contract stay shared.

Select a new step by explicit `--host`, environment, the project config, then Claude. Reject
invalid selection or metadata. Record the exact host, issue, step, main checkout, and verified
session ID in one current schema. Resume uses that record and the shared issue lock, without
refresh or an automatic watcher. Git compare-and-set locks recognize a live runner or registered
foreground after owner loss. Owner release waits for the foreground's actual exit; a submitted
exit prompt is not process completion.

Keep capability digits portable. At dispatch, map them through a profile validated against the
active surface's actual models and efforts, when the project has a Codex profile. With no Codex
profile, each child keeps the model of its parent. Ship no Codex model defaults and substitute no
Claude alias. A repair keeps the child identity when the pair of the child does not change.

Codex remains opt-in until the acceptance matrix of the required CLI surfaces passes. Stable
active resources, changed-pair same-child repair on the required CLI surfaces, final model suites,
and live workflow/board checks remain release requirements. Desktop-only child controls are
optional evidence. A supported resource solution or an explicit spec change
must resolve the resource gap. No alternate transport is approved by this record.

## Alternatives considered

- Duplicate the workflows for Codex: each later rule would need two edits and two drift checks.
- Guess installation cache paths: enabled state and installation identity would remain unchecked.
- Reuse a session name for resume: labels can repeat and do not establish saved identity.
- Add old-format readers: the current contract requires strict metadata and records.
- Copy a package or hold only a refresh lock: neither binds all later reads of an active session.
- Treat installation or a text-only turn as full acceptance: neither exercises native tools,
  trust, foreground lifecycle, or landing.

## Consequences

Both hosts share product state and the guarded shell operations. Host-specific failures stop at
their boundary with a setup action. The local gate can check package structure without model
access. Permission rules reduce command mistakes within each host's
scope; they do not create a complete sandbox around every possible merge route.

Live acceptance remains material work. The implementation must not claim full support or ship
while the required CLI checks or stable resources remain unresolved.

## Reconsider when

- A host stops supporting the shared manifests or supplies an immutable installed-resource handle.
- The current API cannot identify an enabled package or a persisted exact session.
- Native desktop tools can apply changed model and effort to the same child identity.
- Live tests show that a shared procedure needs a different host operation or a stronger guard.
