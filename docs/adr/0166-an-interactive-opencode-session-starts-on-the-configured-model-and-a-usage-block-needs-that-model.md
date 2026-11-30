# An interactive OpenCode session starts on the configured model and a usage block needs that model

## Date

2026-11-30

## Related

- [Issue #413](https://github.com/ddinkov10/celetis/issues/413): the report of the cause and the options (the `## Root cause` comment of 2026-11-29, "Intended behavior"). The maintainer picked 1A, 2A, and 3A on 2026-11-30.
- [ADR-0161](0161-opencode-keeps-its-configured-model-and-the-engine-creates-the-session-at-the-variant.md): decisions 1 and 3 give the read of the configured model and the create of the session before the tab opens. This record applies them to an interactive session. Decision 4 gives the press of Enter.
- [ADR-0067](0067-local-agent-priority-and-usage-recovery.md): a usage observation comes from a native record, and a block belongs to the host. Both stay. This record narrows which OpenCode observation is a block.
- [ADR-0088](0088-one-adapter-for-each-host-holds-the-host-differences.md) and [ADR-0104](0104-a-host-states-what-it-can-run.md): the adapter holds the host difference, so no consumer compares a host with `'opencode'`.
- [ADR-0146](0146-codex-support-stays-as-it-is-until-the-maintainer-resumes-it.md): Codex support is deferred. The Codex and the Claude Code start arguments stay byte-equal, and no Codex host ran.

## Supersedes

- [OpenCode keeps its configured model and the engine creates the session at the variant](0161-opencode-keeps-its-configured-model-and-the-engine-creates-the-session-at-the-variant.md): in "Decision", item 4, the last sentence, "A Resume, an adopted session, an interactive session, and the coordinator get no press." The coordinator session and the session of `run assist` now get the press. A Resume, an adopted session, and a start from the CLI still get none.

## Context

The engine started an interactive OpenCode session (`assist`, `intake`, `visual`, the coordinator session, and the session of `run assist`) as `opencode -s <new id> --standalone --prompt <prompt>` and set no model. OpenCode 2.4.2 has no model flag for the TUI, so the TUI picked a model at startup. In the red repro of #413 it picked `opencode/deepseek-v4.1-flash-free` while the configured model was `opencode-go/deepseek-v4.1-flash`. The free model refused the turn with `provider.free-limit`, the usage read of the interactive session recorded `blocked` for the host `opencode` as a whole, and each later OpenCode start stopped with exit 3 until the reset time.

## Constraints and evidence

- The red repro of #413 (opencode 2.4.2, a lab of `scripts/herdr-lab.ts`): the start with `--prompt` and no created session ran on the free model. The start with no `--prompt` showed the configured model. A session made by `session.create` with the model of `readOpenCodeModel` kept that model and variant in the TUI, and kept `--prompt` in the input box until one Enter.
- An assistant message of `session export` holds `model: { id, providerID, variant }`. An `idle` turn holds `outcome` and `error`, and no model.
- opencode 2.2.5 on macOS (#413): `session.create` with no `variant` answers a session with the variant `default`. The check of the reply accepts that value when the configuration names no variant.
- A person can switch the model in the TUI before the first Enter. Then the first turn runs on another model than the engine gave the session.
- The search of the record store (`grep -n -i` over `docs/adr/*.md`) used these wordings: "no press", "get no press", "presses", "press Enter", "promptWaits", "interactive", "ses_", "startId", "-s <id>", "--standalone", "usage block", "startup pick", "types only", "no key". The matches in a decision clause are in "Supersedes". These other matches stay out:
  - ADR-0161, "Decision", items 1 to 3, 5, and 6, and each sentence of item 4 before its last one: they hold for a step session, and this record adds the same create and the same press for an interactive session. Its "Consequences" and "Reconsider when" stay true.
  - ADR-0067, "Decision": a block is per host, and a usage observation comes from a native record. Both stay true. The OpenCode read still records one block for the host, but only from a turn on the model of the attempt.
  - ADR-0097, "Constraints and evidence", the sentence "The daemon still types only the exit request, the notes, and the sends of the coordinator session": evidence of that record, not a decision clause. ADR-0128, "Related", has the same sentence as context.
  - ADR-0106, "Supersedes", the sentence "The engine still types no text into a host dialog, and no key into a run session": ADR-0155 replaced it in part, and the press of this record is no key into a host dialog.
  - ADR-0080 and ADR-0113, "no key to a dialog": it is about the end of a run session. The press goes in at the start, while the prompt waits, and never at a dialog.
  - ADR-0104, items about the OpenCode capability `interactive: true`: the capability stays.

## Decision

1. **An interactive OpenCode session starts on the configured model.** `interactiveArguments` of the OpenCode adapter makes the session before the tab opens, as `stepArguments` does (ADR-0161, decisions 1 and 3). A short private server runs in the main checkout, the engine reads the configured model with `readOpenCodeModel`, and calls `session.create` with the announced ID, the model, and the main checkout as `location.directory`. The reply must be that session with that model and variant. The TUI attaches with `-s <id> --standalone --prompt <prompt>`. A failed model read or create refuses the start before the tab opens, with the exit and the lines of the step start. The create line says that the session can exist with no message. This holds for each interactive session: `assist`, `intake`, `visual`, the coordinator session, and the session of `run assist`. The adapter makes the session, so no consumer compares a host with `'opencode'`.
2. **The variant is the variant of the configuration.** The session gets the `variant` of the configuration entry that gave the model, when that entry names one. Otherwise `session.create` has no `variant` field, and OpenCode uses the default of the model. An interactive session gets no Celetis level, so a model with no variant of a Celetis level starts.
3. **The prompt goes out by one Enter.** For a start from the CLI (`assist`, `intake`, `visual`, also in the tab that the board opens for each of them, because it runs the same command), the person presses Enter in the tab when the prompt waits in the input box. On some starts the TUI sends the prompt by itself. In a tab of the daemon (the coordinator session and the session of `run assist`), the daemon runs `submitPrompt` after the release of the start barrier: it presses Enter once, only while the session has no user message at or after the start, as ADR-0161 decision 4 does for a step. Its lines name the tab by the label `coordinator` or `#<n>`. A Resume, an adopted session, and a start from the CLI get no press.
4. **A usage block needs the model of the session.** A usage attempt carries `model`, `<providerID>/<id>`, of the session that the engine made: for a step session, the model of `stepArguments`; for an interactive session, the model of the created session; for a Resume, `info.model` of the export of its session, read in `prepareUsage`. The OpenCode usage read records `blocked` for a `failed` turn of the quota set only when the last `assistant` message before its `idle` message ran on that model. A turn on another model, a turn with no such message, and an attempt with no model give `unknown`. A saved attempt with no `model` is read as no model, and no migration changes it.

## Constitution

Read: `CONSTITUTION.md`, amended 2026-11-12.

- Serves: 2 Autonomous steps: a limit of a model that no OpenCode start of the project uses no longer stops the OpenCode starts of the daemon, and the daemon sends the prompt of its own interactive tabs.
- Tension: 2 Autonomous steps: a start from the CLI can need one Enter from the person. The person is at that tab, and the maintainer picked this in place of a server that lives as long as the session.
- Hard limits and non-goals: none touched.

## Alternatives considered

- **1B: a private server that lives as long as the session, and the prompt through its API.** ADR-0161 rejected it for a step, and the maintainer did not pick it here.
- **1C: `opencode mini --model … --prompt …`.** It is another interface than the TUI. The maintainer did not pick it.
- **2B: the variant that the TUI saved in its `model.json`.** The maintainer picked the variant of the OpenCode configuration.
- **3B: no usage record for an interactive OpenCode session.** It also drops a real block of the configured model, which the next start should know.
- **A press by the engine for a start from the CLI.** The maintainer picked the Enter of the person, who is at that tab.

## Consequences

- An interactive OpenCode start runs one short server, up to three API reads, and one create before the tab opens.
- A start that fails after the create, for example at the tab open, leaves one OpenCode session with no message.
- A person who switches the model in the TUI before the first turn runs that turn on the other model. A quota failure of that turn is `unknown`, so it blocks no start.
- A real block of the configured model still stops each later OpenCode start of the project until the reset time.
- The prompt submit of a daemon tab depends on the screen text of the TUI, as the step press does.
- Codex and Claude Code keep their start arguments. The adapters change only in the shape of the return value of `interactiveArguments`.

## Reconsider when

- OpenCode gives the TUI a model flag or a variant flag, or starts a new session on the configured model with `--prompt`.
- The TUI always sends `--prompt` of a session that exists before it attaches, or never does.
- A host other than OpenCode needs the model on its usage attempt.
