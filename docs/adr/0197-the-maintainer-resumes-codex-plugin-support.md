# The maintainer resumes Codex plugin support

## Date

2026-12-11

## Related

- [Issue #494](https://github.com/ddinkov10/celetis/issues/494) records the maintainer's decision.
- This record supersedes [ADR-0146](0146-codex-support-stays-as-it-is-until-the-maintainer-resumes-it.md).

## Context

The maintainer paused Codex support on 2026-11-26 because the maintainer had no access to Codex CLI.
Shared plugin text continued to change during the pause.

## Constraints and evidence

The maintainer confirmed access to Codex CLI on 2026-12-11 and made the decision in a Codex session.
`codex --version` reported `codex-cli 0.177.1` in that session.

## Decision

The maintainer resumes Codex support. Codex plugin work and runtime checks can proceed.
Use current Codex documentation and check the installed CLI version and help for each host fact.
The verify gate must pass. Report each Codex part that did not receive a runtime check.

Land this decision first. A separate issue brings the Codex plugin up to parity with the Claude
Code plugin where Codex has a corresponding capability. That issue records the limits of parity.
Engine changes belong to later work, including the selection of the installed engine on Codex.

## Constitution

Read: `CONSTITUTION.md`, amended 2026-12-02.

- Serves: 1. Intent to release: Codex plugin fixes can proceed through the normal workflow.
- Serves: 3. Verified landing: Codex access makes runtime checks possible.
- Hard limits and non-goals: none touched.

## Alternatives considered

- Keep the deferral. The access limitation that justified it has ended.
- Change the plugin and engine together. The maintainer chose to verify plugin parity in its own issue.

## Consequences

- Historical records retain the checks that ran and the checks that were omitted during the pause.
- This decision establishes no new runtime coverage for the plugin.

## Reconsider when

- The maintainer loses access to Codex CLI.
- A host capability changes the scope of plugin parity.
