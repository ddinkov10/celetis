# OpenCode keeps its configured model and the engine creates the session at the variant

## Date

2026-12-02

## Related

- [Issue #319](https://github.com/ddinkov10/celetis/issues/319): the spec (the issue body). In this record, "Decisions of the maintainer" and "External facts" name parts of that body.
- [The start path](https://github.com/ddinkov10/celetis/issues/319#issuecomment-7259956403): the maintainer chose to create the OpenCode session with the model and the variant before the TUI attaches with `-s <id>`.
- [The failed path](https://github.com/ddinkov10/celetis/issues/319#issuecomment-7258593701): the probe of the first plan. The TUI start did not apply an agent entry or a variant of `OPENCODE_CONFIG_CONTENT`.
- [The probe of the start path](https://github.com/ddinkov10/celetis/issues/319#issuecomment-7260908022): the TUI keeps the model and the variant of a created session, but did not submit `--prompt` for it in the probe; a later Verify run showed that it submits `--prompt` by itself on some starts.
- [The prompt submit](https://github.com/ddinkov10/celetis/issues/319#issuecomment-7260948722): the maintainer chose that the engine presses Enter once when the prompt shows in the tab.
- [ADR-0099](0099-the-step-before-decides-the-model-and-the-effort-of-the-next-step.md): its decision 4, a Codex session keeps its configured model. OpenCode now does the same, and gets only the level.
- [ADR-0156](0156-opencode-binds-each-child-by-a-profile-and-the-nearest-variant.md): its "Reconsider when" names a reuse of `opencodeProfiles` for the step session. By the decision of the spec, the step session does not reuse it: the session keeps its configured model, so it needs no profile. Its nearest rule (`clampEffort`) is the rule of the step session too.
- [ADR-0067](0067-local-agent-priority-and-usage-recovery.md): a usage observation comes from a native record. The usage of OpenCode comes from the session export (`docs/hosts/opencode.md`, "Usage").
- [ADR-0088](0088-one-adapter-for-each-host-holds-the-host-differences.md) and [ADR-0104](0104-a-host-states-what-it-can-run.md): the adapter holds the host difference. The prompt submit is the adapter value `promptWaits`, so no consumer compares a host with `'opencode'`.
- [ADR-0146](0146-codex-support-stays-as-it-is-until-the-maintainer-resumes-it.md): Codex support was deferred when this change landed. The Codex start line kept its bytes, and no Codex host ran.

## Context

An OpenCode step session ran on the model and the variant of the OpenCode configuration of the maintainer: the engine applied no level, and the session record held `effort: null`. OpenCode 2.4.2 has no `--model` or variant flag for the TUI, and its root `model` keeps no variant. The first plan put an agent entry with a variant in `OPENCODE_CONFIG_CONTENT`; the probe showed that the TUI picked its own model and agent for a new session. A session that exists before the TUI attaches keeps its model and variant in the TUI, but on some starts the TUI then leaves `--prompt` in its input box until one Enter key, and on other starts it submits `--prompt` by itself.

## Decision

1. **The session keeps the configured model, and gets the level as a variant.** The engine reads the model of the OpenCode configuration in this order: the model of the default agent (`default_agent`, else `build`), then the root `model` of the last configuration source that has one, then `model.default` of the server. The engine maps no Celetis model to an OpenCode model.
2. **The level is `hostLevel` of the pair, clamped to the variants of the model.** A pinned or overridden level stays as it is; a decided or default level rises by the tier of the model of the pair (`tierRaise`). The applied variant is the highest variant at or below that level, else the lowest one (`clampEffort`). A model with no variant that is a Celetis level refuses the start with exit 3 and creates no session.
3. **The engine creates the session before the tab opens.** `stepArguments` of the adapter starts a short private server, `opencode serve --hostname 127.0.0.1 --port 0`, in the main checkout with the environment of the tab minus the OpenCode configuration variables of the daemon. It reads the model, selects the variant, and calls `session.create` with the announced ID, `{ providerID, id, variant }`, and the main checkout as `location.directory`, then ends the server. The reply must be that session with that model and variant. The TUI then attaches with `--standalone --auto -s <id> --prompt <prompt>`. A failed server start or model read, and a failed create, refuse the start with exit 6; the create line says that the session can exist with no message. A new start makes a new ID, so no start uses that session again.
4. **The engine submits the prompt once.** After the release of the start barrier of a new step, the run reads the screen of the tab every 250 ms, for at most 60 seconds, until it shows the prompt, and then presses Enter once, but only while the session has no user message at or after the start: the TUI submits `--prompt` of a created session by itself on some starts, and the engine asks the session check (`verifySession`) before each read and before the press. With no prompt in time, or a press that is not sent, it prints one line and presses nothing more. The coordinator session and the session of `run assist` also get the press (ADR-0166). A Resume, an adopted session, and a start from the CLI get none.
5. **The session record holds the applied level.** `HostAdapter` has no `appliesEffort`: each session record needs an `effort` level. A saved OpenCode record with `effort: null` is not valid, and no migration converts it.
6. **The session check reads the time of the user message.** An OpenCode session is verified by its entry in `session list` (ID and folder), the `info.id` of `session export`, and a `user` message whose `time.created` is at or after the start. The `created` time of the session is not checked, because the engine creates the session before the attempt starts.

## Alternatives considered

- **A map of Celetis models to OpenCode models in `.celetis.yaml`**, or a match by model name. The maintainer rejected both: the session keeps the model of the maintainer.
- **A start with no variant for a model with no level-named variant.** The maintainer rejected it: it needs a session record with no effort level.
- **An agent entry with a variant in `OPENCODE_CONFIG_CONTENT`.** The probe of the failed path showed that the TUI does not apply it.
- **A long-lived private server, and the prompt through its API.** The maintainer chose the press of Enter, which keeps the TUI start of the step session.

## Consequences

- An OpenCode step start runs one short server, two or three API reads, and one create before the tab opens.
- A start that fails after the create, for example at the tab open, leaves one OpenCode session with no message.
- At the upgrade, a running OpenCode step session keeps running, but the next read of its session record (a Resume, the usage watcher, or the next step start of that issue on any host) fails with `session: <file>: invalid schema-3 fields; preserve the record and repair its data` (exit 2). The act of the maintainer: after the session ends, set `effort` of that record to a level, or remove the record file.
- The prompt submit depends on the screen text of the TUI. A TUI that changes its input box, or that submits `--prompt` again after a failed turn, needs a new decision.

## Reconsider when

- OpenCode gives the TUI a model or variant flag, or a root `model` with a variant.
- The TUI always submits `--prompt` for a session that exists before it attaches.
- The step session of OpenCode needs a model other than the configured one.
