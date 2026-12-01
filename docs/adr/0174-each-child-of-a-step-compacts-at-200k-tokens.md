# Each child of a step compacts its context at 200K tokens

## Date

2026-12-01

## Related

- [Issue #426](https://github.com/ddinkov10/celetis/issues/426): the spec (the body of the issue). In this record,
  "Measurements", "Approaches", "Design", and "Risks" name parts of it. The plan is the latest `## Plan` comment of the
  issue ([comment](https://github.com/ddinkov10/celetis/issues/426#issuecomment-7321301793)).
- [ADR-0146](0146-codex-support-stays-as-it-is-until-the-maintainer-resumes-it.md): this change adds no Codex work and no
  Codex check.
- [ADR-0031](0031-plugin-development-is-independent-of-adoption.md): each product maintainer owns adoption. This record
  names no step of a product project.
- [ADR-0173](0173-verify-and-land-are-a-step-of-their-own.md): its "Alternatives considered" rejects compaction for the
  session of Verify and Land, a main step session. This record compacts only the children of a step, and the main
  session keeps its own compaction rule.
- [ADR-0041](0041-the-engine-owns-the-attempts-and-checks-each-dispatch.md) and
  [ADR-0053](0053-dispatch-replaces-a-child-when-its-pair-changes.md): the dispatch records, the checked identity of each
  call, and the replacement of a child for a changed pair stay. The engine accepts a report of any `subagent_type` that is
  text and not `fork` (`engine/lib/capability/dispatch-record.ts`), so the engine does not change.

## Supersedes

Only this clause changes. The accepted record keeps its historical text and evidence.

- [Skills load shared procedures on demand, and entry is a facts block](0047-skills-load-shared-procedures-on-demand.md),
  in part: in "Decision", "Three layers and one placement rule", the sentence "Host-specific text lives only in modules,
  and a skill never names a host tool." The body of the Claude Code plugin agent `plugins/celetis/agents/worker.md` is
  host-specific text outside a module. It holds no Celetis rule, and a skill still never names a host tool.

## Context

The maintainer asked to "improve the token efficiency and keep the quality bar the same." The child agents of a step use
most of the input tokens of a build, and no child compacts, so each later request of a long child reads its whole history
again.

The spec measured the local Claude Code transcripts of this repository: 818 child transcripts with a change on or after
2026-11-01 (Claude Code 2.1.332 and 2.1.333), 4,473M input tokens in total, with input tokens as
`input_tokens + cache_read_input_tokens + cache_creation_input_tokens` of each API request:

- The largest context of a child has a median of 115,769 tokens, a 90th percentile of 275,993, and a maximum of 670,661.
- 68.8% of child input comes from requests above 150K context, 50.6% above 200K, 22.4% above 300K, and 1.9% above 500K.
- The 818 transcripts have 0 `compact_boundary` entries.
- No single tool source carries the growth: own re-read output is 13–22% of the input of a role, file reads 12–18%,
  briefs and review packages 4–6%, and git diffs, plugin text, and images about 2% or less each.
- A simulation of an earlier compaction (the context falls to the first request plus 15,000 tokens, and the compaction
  request reads the full context) saves 14.0% at a window of 300K, 28.7% at 200K, 38.8% at 150K, and 49.1% at 100K.

The limits of these numbers: one machine, one month, and one repository; the roles come from the child descriptions; the
15,000-token size after a compaction and the ratio of 3.5 characters per token are assumptions; and the simulation does
not model a change of behavior after a compaction. The saving is an estimate, not a measured result. The maintainer
picked the window of 200K, the one with fewer compactions, on 2026-12-01.

## Constraints and evidence

- Claude Code 2.1.333: a subagent definition can set `autoCompactWindow` to a token count of 100000 or more, to compact
  that subagent earlier; it requires v2.1.296 or later. Subagents compact automatically as their own context fills, and
  each compaction writes a `compact_boundary` entry with `preTokens` to the subagent transcript. A plugin agent lives in
  the `agents/` folder of the plugin and registers as `<plugin>:<name>`. With no `tools` field, a subagent inherits
  every tool available to subagents. Source: https://code.claude.com/docs/en/sub-agents
- Claude Code 2.1.333: `CLAUDE_AUTOCOMPACT_PCT_OVERRIDE` and `CLAUDE_CODE_AUTO_COMPACT_WINDOW` apply to the main
  conversation and the subagents together. Source: https://code.claude.com/docs/en/env-vars
- Claude Code 2.1.333: after a compaction, Claude Code re-reads up to five files that it read or edited, and re-injects
  the project `CLAUDE.md` and invoked skill bodies. Source: https://code.claude.com/docs/en/context-window
- Claude Code 2.1.333: the settings index has no key for tool-result clearing. Source:
  https://code.claude.com/docs/en/settings-reference
- Claude Code 2.1.333: `claude plugin validate` does not check the fields of a plugin agent. In the probe of the plan
  session on a scratch copy of `plugins/celetis` (2026-12-01), it exited 0 for an agent file with `name: [worker`, for
  one with no `description` (a warning only), and for one with `autoCompactWindow: 5000`. In the build, it listed
  `agents: celetis:worker` under "Provides" and exited 0 for the agent of this record.
- Claude Code 2.1.333: the `init` event of `claude -p --plugin-dir plugins/celetis --output-format stream-json --verbose`
  listed no `celetis:worker` in `agents` before the agent file, and listed it after the file.
- The mutation cases of `checkAgents` in the build: the agent file of this record gave no error; `name: [worker`, no
  `description`, `autoCompactWindow: 5000`, no `autoCompactWindow` line, an added `tools: Read`, an added
  `model: sonnet`, `name: worker2`, and an empty body each gave exactly one error. The key `autoCompactWindo` in place
  of the window gave two errors: the unknown key and the missing window.

## Decision

1. **The agent.** `plugins/celetis/agents/worker.md` defines the plugin agent `celetis:worker` with
   `autoCompactWindow: 200000`. It has no `tools`, `disallowedTools`, `model`, `effort`, `maxTurns`, or
   `omitClaudeMd` field, so the child keeps the tools and the context of `general-purpose`, and the dispatch applies the
   model and the effort of the pair. Its body keeps the role of `general-purpose`: a child that does the task of its
   prompt fully and returns a short report. The body holds no Celetis rule; the brief of the step carries the rules. Its
   `description` says that a Celetis step spawns it for each child of the child dispatch, so that no session picks it for
   other work.
2. **The dispatch.** The "Claude Code" part of `plugins/celetis/references/procedures/dispatch.md` spawns and replaces
   each child with `subagent_type: "celetis:worker"`, in the task loop and in "One child". A resume with `SendMessage`
   does not change.
3. **The gate check.** `checkAgents` of `scripts/verify.ts` reads each `plugins/celetis/agents/<name>.md`. It refuses a
   file with no frontmatter between two `---` lines, frontmatter that is not a YAML map, a key other than `name`,
   `description`, and `autoCompactWindow`, a `name` that is not the base name of the file, an empty or missing
   `description`, a missing `autoCompactWindow` or one that is not an integer of 100000 or more, and an empty body.
4. **The placement rule.** The body of the plugin agent is host-specific text outside a module, next to the entry block
   of the hook (`AGENTS.md`, "Where agent text lives", rule 4).
5. **The other hosts.** The Codex part and the OpenCode part of `dispatch.md` do not change.

## Constitution

- Serves goal 2, Autonomous steps: a cheaper child lets the daemon run more steps within the usage limits of the
  maintainer.
- Serves goal 3, Verified landing: the gate check refuses an agent file that loses its window or adds a field that
  changes the tools, the model, or the effort of a child.
- Hard limits and non-goals: none touched.

## Alternatives considered

- **Earlier compaction for each child.** Picked: it is the industry standard, Claude Code supports it, and it needs no
  engine change. Its cost is a summary in the middle of a task, which can drop a detail.
- **Tool-result clearing (observation masking).** It has the best quality evidence (Lindenbauer et al., arXiv
  2508.21433), and the Claude API has `clear_tool_uses_20250919`, but Claude Code 2.1.333 has no control for it. Rejected
  for now; it stays an option for a later issue.
- **An environment window for the whole step session.** `CLAUDE_CODE_AUTO_COMPACT_WINDOW` also compacts the main step
  session, which the spec puts out of scope, and only a session that the daemon starts gets it. Rejected.
- **Text rules for narrower reads.** File reads are 12–18% of child input, and an earlier trial estimated about 0.9% for
  the reviewer part. Too small for this issue. Rejected.

## Consequences

- On Claude Code, each child that a step starts by the child dispatch compacts when its context reaches 200,000 tokens.
- The search of the build found these sites that start a child without the child dispatch module, and they keep their
  old type:
  - `plugins/celetis/references/procedures/design.md`, "The design review", step 1: the two assessments of the `critique`
    command of `impeccable`, which start as sub-agents by the reference of `impeccable`.
  - `plugins/celetis/references/procedures/ui.md`, "The diagnosis": the "Two isolated assessments" of the `layout`
    reference of `impeccable`.
  - `plugins/celetis/references/procedures/component-research.md`, "The reference question", and
    `plugins/celetis/references/procedures/ui.md`, step 2 "The research": a child agent that does the component
    research. The text names "the dispatch" and does not cite the module. "One child" of the module covers each child
    that a step starts, so a session that applies it there uses `celetis:worker`.
- The saving of about 29% is a simulation. The Verify phase of the plan measures the input and the findings of the same
  review with `general-purpose` and with `celetis:worker`.
- A model whose window is not larger than 200,000 tokens gets no earlier compaction; the field has no effect there.
- A compaction can drop a detail that a child needs. The brief, the plan, the report, and the review package stay on
  disk, and Claude Code re-reads up to five recent files.
- A product project gets the agent with the plugin; each product maintainer owns that adoption (ADR-0031).
- Codex is not checked (ADR-0146): whether the Codex plugin reads the folder `plugins/celetis/agents/`, and the Codex
  part of `dispatch.md`.

## Reconsider when

- Claude Code gets a control for tool-result clearing.
- A measurement of real builds, or the trial of the Verify phase on a later host, shows a loss of findings or no saving
  of input.
