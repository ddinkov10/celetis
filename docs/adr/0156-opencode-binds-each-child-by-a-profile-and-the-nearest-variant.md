# OpenCode binds each child by a profile and the nearest variant

## Date

2026-11-29

## Related

- [Issue #316](https://github.com/ddinkov10/celetis/issues/316): the spec (the issue body). In this record, "Approaches", "The profile", "The pair", "The session", and "The execution report" name parts of that body.
- [The plan of #316](https://github.com/ddinkov10/celetis/issues/316#issuecomment-7255186849): the tasks of the build and the differential probe. "Task 5" names the task that writes this record.
- [ADR-0088](0088-one-adapter-for-each-host-holds-the-host-differences.md): one adapter holds each host difference. The profile rule and the report surface are host tables of the engine, typed `Record<Host, …>`, so no consumer compares a host with `'opencode'`.
- [ADR-0049](0049-the-engine-binds-dispatch-report-identity.md): the engine binds the host and the session of each report. The OpenCode report keeps that rule.
- [ADR-0053](0053-dispatch-replaces-a-child-when-its-pair-changes.md): a changed pair replaces the child. OpenCode uses the same rule.
- [ADR-0104](0104-a-host-states-what-it-can-run.md): the host capability. This record extends it, see "Supersedes".
- [ADR-0147](0147-the-config-file-records-its-schema-number.md): the schema number of `.celetis.yaml`. Its rule for a changed accepted set holds, so this change raises the number to 2.
- [ADR-0152](0152-the-engine-checks-the-board-requests-the-config-setup-and-the-updater-with-zod-schemas.md): its decision 10 holds, the Codex profile and the model ID have one definition. Its decision 7 changes, see "Supersedes".
- [ADR-0146](0146-codex-support-stays-as-it-is-until-the-maintainer-resumes-it.md): Codex support is deferred. This change adds no Codex work, and no Codex host ran.
- Named unchanged: [ADR-0015](0015-one-repository-yaml-config.md) (its root keys gain `opencodeProfiles`, and "no Codex profile is bundled" stays), [ADR-0019](0019-a-codex-child-with-no-profile-keeps-the-parent-model.md) (the Codex profile rules and the same-model retry floor stay for Codex), [ADR-0014](0014-one-workflow-uses-explicit-host-operations.md) (the profile maps the digits to models), [ADR-0041](0041-the-engine-owns-the-attempts-and-checks-each-dispatch.md) (its arithmetic order, including the clamp, stays; "use `dispatch` on both hosts" describes the step flows, and OpenCode runs no step `implement` before #315), [ADR-0016](0016-automation-is-required-on-cli-hosts-only.md) (the automation requirement names Claude Code and Codex only, and stays so), and [ADR-0110](0110-the-coordinator-chat-reads-the-session-record-of-the-host.md) (its session check already uses `isSessionId`).

## Supersedes

Only these clauses change. The records keep their historical text and evidence.

- [ADR-0104](0104-a-host-states-what-it-can-run.md), in part: in "Decision", item 2, the OpenCode value `dispatch: false` of `HostAdapter.capability`, which is now `dispatch: true`. The other capability values and the refusal rules of item 2 stay. In "Consequences", the sentence that names `dispatch` and `capscore` as refused for OpenCode. The other refusals of that list stay.
- [ADR-0152](0152-the-engine-checks-the-board-requests-the-config-setup-and-the-updater-with-zod-schemas.md), in part: in "Decision", item 7, the sentence "The accepted set did not change, so the digest in `engine/lib/config/schema.json` is written under `"schema": 1`, with no raise of `configSchema`." The accepted set changed, and `configSchema` is 2, see "Decision", item 4. The other sentences of item 7 stay.

## Context

Issue #316 asks that OpenCode run the subagent task loop of `implement`: `capscore` and `dispatch` with `--agent opencode`, with a model and an effort for each child. The adapter stated `dispatch: false`, so both commands refused. The value `interactive: true` came with #317 (OpenCode runs the interactive sessions), which wrote no record.

Codex binds each child by a profile in `codexProfiles` of `.celetis.yaml`: four ordered model slots, a reviewer minimum, and a runtime allowlist from the active dispatch surface. OpenCode has no effort control without a model. Its effort is a model variant, and each model lists its own variants. The variant names are not the same for each model, so an exact effort can be missing from a model.

## Decision

1. **OpenCode runs `dispatch`.** The OpenCode adapter states `{ steps: ['triage'], interactive: true, dispatch: true, landing: false, setup: false }`. `capscore` and `dispatch` accept `--agent opencode`. The refusal text of the other needs stays as it is.
2. **The profile rule is a host table.** `profileRules` of `engine/lib/capability/capability.ts` is typed `Record<Host, ProfileRule | null>`. Claude Code has `null`. Codex has `{ field: 'codexProfiles', required: false, effort: 'exact' }`. OpenCode has `{ field: 'opencodeProfiles', required: true, effort: 'nearest' }`. The binding reads the main checkout with no `--profile` for each host with a rule. The same-model retry floor applies to each host with a rule, so Codex keeps its floor.
3. **`opencodeProfiles` is a profile of `.celetis.yaml`.** Each key is a runtime identity, the dispatch surface (`opencode-<version>`). Each value has the shape of a Codex profile: four `modelId` slots and `reviewer: { rank, effort }`. A slot is `providerID/modelID` with no variant. `modelId` of `engine/lib/config/core.ts` accepts `:`, so `ollama/llama3:8b` is valid. It still refuses `#`, white space, and a leading `/`. The accepted set changed, so `configSchema` is 2, `engine/lib/config/schema.json` holds the digest of that value, `plugins/celetis/docs/configuration.md` has the row of schema 2, and `.celetis.yaml` of this repository sets `schema: 2`.
4. **The effort is the nearest variant.** For a binding with a `nearest` rule, the applied effort is `clampEffort(wanted, supported)` of `engine/lib/workflow/effort.ts`. `supported` is the variant list of the slot model in the runtime allowlist. A rubric `medium` on a model with the variants `high` and `max` applies `high`. The binding refuses a slot model with no level variant with `profile model has no effort variant`, so for OpenCode a variant is always left. The refusal `effort unavailable in active runtime` of `resolvePair` stays the general guard, and the `exact` rule of Codex reaches it. A variant with another name is not used. The reviewer minimum applies to the rubric rank and effort before the nearest variant, because "The pair" makes the clamp the last act of the pair. Codex keeps the `exact` rule: it refuses when its runtime does not list the effort.
5. **The runtime allowlist comes from the session.** The session writes `{ schema: 1, runtime, models: [{ id, efforts }] }` from a fresh `models` call, and passes it with `--runtime-models`. `id` is the model ID and `efforts` is its variant list. A model with no variant is left out. After the schema check of the file, the binding of `engine/lib/capability/binding.ts` makes four checks: the runtime identity matches the profile key (or the `runtime` of an explicit profile), each slot model appears in it, each slot model of a `nearest` rule lists a level variant, and the reviewer slot model lists the reviewer minimum exactly.
6. **The session ID check depends on the host.** `dispatch` reads the session variable with `sessionOf` of `engine/dispatch.ts`, which calls `isSessionId(host, value)` of `engine/lib/state/fields.ts`. A Claude Code or Codex value must be a UUID. An OpenCode value must be `ses_` and 26 letters or digits. A value such as `probe-1` for Claude Code or Codex is refused with `need a valid <variable>`. The private record of an OpenCode session is `opencode-<session>.json` in the dispatch folder, and `OPENCODE_SESSION_ID` names it.
7. **The report surface is a host table.** `surfaces` of `engine/lib/capability/dispatch-record.ts` is typed `Record<Host, Surface>`. It holds the spawn and resume tools, the prompt field, the address field, the isolation rule, the model control, the identity fields, the `marks` that find a JSON native result, the `launch` text rule, and `names`. OpenCode uses `subagent` for a spawn and a resume. Its native result is a text, and the `launch` rule reads the child from `(sessionID: <id>)` in that text. A spawn names `model` as `<model>#<effort>`. A resume names no `model`. A spawn is isolated when it names an `agent` and no `sessionID`. The native result is recorded as the child with a null model and a null effort, because the result names neither.

## Alternatives considered

- **The engine finds the slots from the model names** (`sonnet`, `opus`, and the others). It needs no config, but it works only with Claude models of one provider, and it breaks with each new model name. It is rejected: the engine does not guess the models (spec, anti-goal), and the product stays neutral.
- **No model control, each child keeps the parent model and effort.** It is the smallest change, but OpenCode applies an effort only through a model, so no child gets a pair. It is rejected: it does not meet "Done when" of #316.
- **A host comparison at each consumer** (`host === 'opencode' ? … : …`). It puts the facts of one host in many modules, against ADR-0088.
- **A silent default with the parent model when the profile is missing.** It sends a child with a model that the maintainer did not choose. The OpenCode profile is required, and a missing profile refuses.

## Consequences

- The reviewer minimum is checked on the reviewer slot only. When the applied rank is above the reviewer rank, and its slot model lists no variant at or above the minimum, the nearest variant is lower than the minimum: a reviewer minimum `{rank: 1, effort: high}` on a rank-2 score whose slot model lists only `low` applies `low`. The maintainer gives each slot at or above the reviewer rank a variant at or above the reviewer minimum.
- Each OpenCode version has its own profile key, so the maintainer adds a key after an OpenCode update. This is the cost that the Codex rule already has.
- A probe session ID for Claude Code or Codex must be a UUID. A probe that uses `probe-1` is refused.
- The Codex bands, the Codex retry floor, and the Codex exact-effort refusal stay. No Codex host ran for this change (ADR-0146), so the Verify report names the Codex parts that it did not check.
- OpenCode runs `dispatch`, but not the step `implement`. That step is #315. The model and effort of the step session are #319.
- The runtime premises were not observed when this record was written: the `general` agent is a subagent-mode agent, the shape of the `subagent` result, and the real variant names of the models. Verify of #316 observed that the result is a text that starts with `The subagent is working in the background (sessionID: `, not an object, and the `launch` rule follows it (fix task `verify-1`).

## Reconsider when

- #319 reuses the profile for the step session. Its profile shape is the reuse point, so a second profile does not follow.
- The `subagent` tool drops the `sessionID` identity or changes the text of its result. The `surfaces` entry of OpenCode changes, and no consumer changes.
- A model that the maintainer uses lists no level-named variant. The nearest rule then needs a new decision, not a fallback.
