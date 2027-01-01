# Skills load shared procedures on demand, and entry is a facts block

## Date

2026-12-23

## Related

- [ddinkov10/celetis#105](https://github.com/ddinkov10/celetis/issues/105): the spec
  (`Spec: 2026-10-28`) and the plan, with its removal ledger.
- ADR-0013, ADR-0014, ADR-0015, ADR-0029, and ADR-0032: the earlier rules of the entry, the host
  operations, the configuration read, and the gate.
- ADR-0006: domain knowledge lives in `AGENTS.md`. ADR-0031: plugin development is independent of
  adoption. ADR-0041: dispatch evidence is agent-reported.
- `docs/procedures/`, `engine/hooks/entry.ts`, `engine/lib/config-core.ts`, `stepHeader` and
  `hostArguments` in `engine/lib/session.ts`, `requireSameRevision` in `engine/update.ts`,
  `step-prompt.md`, `checkCitations` in `scripts/verify/citations.ts`, `AGENTS.md` ("Where agent text
  lives"), `docs/hosts/claude-code.md`, and `docs/hosts/codex.md`.

## Context

Each skill entry loaded full host manuals before the task started, and most of that text was
about operations that the step did not reach. Inside the skills, the same procedures (the lane
start, the worktree, the project context, the child dispatch, the landing, and the stop) appeared
in several skills in different words. The step text of the runner repeated the entry reads and
overrode skill text, so a session had to reconcile layers before it did the task.

The maintainer wanted one architecture of the skills and the text that they load: a change of one
procedure is an edit of one file, and a new skill is its own procedure plus citations of modules.
Success is preserved behavior with less repeated procedure. The lower cost of entry is a result,
not the goal.

## Constraints and evidence

- At `0a5d1f8`, a first Claude Code entry got `docs/hosts/entry.md`, `docs/hosts/claude.md`, and
  `docs/configuration.md` twice (28,797 bytes, as raw content and again with line numbers), plus
  the raw YAML. Codex read three documents (31,171 bytes) itself. The Host entry line was about 420
  bytes in each of 19 skills, and `step-prompt.md` (5,838 bytes) told the session to read
  `entry.md` again, which the Claude hook had supplied.
- About 30 phrases of the skills ("using the host operations") expected the whole host manual in
  context. `chore` borrowed the landing of `implement`, with `custom.implement`, through a
  borrowed skill entry.
- On macOS, a case-insensitive file system, Claude Code loaded `docs/hosts/claude.md` as a nested
  `docs/hosts/CLAUDE.md` memory file when a session read a file in `docs/hosts/`.
- `docs/configuration.md` held a copy of this repository's `.celetis.yaml`, which drifted (the
  #105 comment of 2026-10-26).
- The prior art (read on 2026-10-28): the Agent Skills specification has three tiers of progressive
  disclosure and file references one level deep; the Claude Code skills documentation says that
  `SKILL.md` names its supporting files and that Claude reads them only when needed; the Claude
  authoring practices keep references one level deep and give a file over 100 lines a table of
  contents; Codex reads the whole `SKILL.md` only when it uses the skill. An `@path` import of
  `CLAUDE.md` loads eagerly with the file that imports it, the counter-pattern.
- Claude Code 2.1.312: `skill.prompt` fires when the engine expands a skill, and a hooks module
  imports the plugin's own files. The hook runtime has no Node and no DOM, and its budget is
  10,000 ms. The types do not say whether `$.fs.read` applies the file permissions of the session.
- The parser spike of the plan ran the vendored `yaml` 2.9.1 and the pure configuration core in the
  hook runtime of Claude Code 2.1.312: 14 cases gave the results of the Bun reader, in 11.68 ms and
  12.34 ms for all 14.
- In the build of #105, a child agent's `Read` of a file that its parent had read returned
  `file_unchanged` with no content.
- Codex CLI 0.165.0 has no Celetis hook. The runner passes the step text as
  `developer_instructions`. The Codex runner prompt came from a wording test: its second
  sentence, the startup sentence, changed first-response compliance from 0 of 5 to 5 of 5.
- No product used the current Celetis, so no product text had to move (ADR-0031).

## Decision

**Three layers and one placement rule.** Agent text has three layers: the entry, at each skill
invocation; the skill, `skills/<name>/SKILL.md`; and the module (ADR-0095, ADR-0183). A module is `references/procedures/<name>.md` or a folder `references/procedures/<name>/`. It loads when a step of a skill names it.
Text that two or more skills, or a skill and the step text, need is a module. Text that one skill
needs stays in it. A general engineering principle has its own canonical file, also with one or no
current callers (ADR-0050). Host-specific text lives only in the host files of modules (ADR-0183). The exception is the body of the Claude Code plugin agent `plugins/celetis/agents/worker.md`, which holds no Celetis rule (ADR-0174). A skill never names a host tool. No skill reads another skill's
`SKILL.md`, so no borrowed reference exists. Engine-enforced policy is not restated.
`custom.<skill>` reaches only its own invocation, and a product fact that two or more skills need
goes into the product's `AGENTS.md`. The maintainer documents are never read at entry (ADR-0095).
`AGENTS.md`, "Where agent text lives", holds the rule.

**Modules on demand, one level deep, with host files (ADR-0183).** A module is one file, or a
folder with a head file, part files, and the host files `claude.md`, `codex.md`, and `opencode.md`.
A session reads the file that its step names whole, in one read, when the step comes, and the host
file of its host. A module cites another module only for a branch that some runs take. A module file
has a word limit, and a file of more than 100 lines has a `## Contents` list. The module `entry.md`
owns the entry and the contract of an invocation. The worktree, landing, and dispatch operations
live in the modules of those procedures. One set of skills, one step text, and the shared procedures
serve both hosts (ADR-0014).

**Entry is a facts block.** Each skill holds one entry line: bind `<plugin>` from the loaded `SKILL.md` path and `<host>` from the running host. Then, unless both blocks of the command hook came with the invocation (ADR-0219), read `<plugin>/references/procedures/entry.md` and `<plugin>/references/procedures/entry/<host>.md` (ADR-0095, ADR-0183). On Claude Code, the native hook makes its permission-checked `Read` of the Git boundary and of `.celetis.yaml`. It parses and validates the text with `parseConfigText` and `validateConfig` (the configuration code of the engine, bundled into `plugins/celetis/hooks/entry.js`). It puts a block in its place: the host, the plugin root, the checkout, "The contract" of `entry.md` with `entry/claude.md`, and the custom text. It gives no host manual and no raw YAML. At a stop on a newer `schema`, the hook also
reads the install record of Claude Code and `config-schema.json` of an installed copy (ADR-0147).
`scripts/build.ts` embeds the contract at build time; there is no runtime read of plugin text. A
stop keeps the form `Celetis entry stopped: <path> <field>: <message>` and the native stop of each
later turn. For the skill `celetis:setup` and an older file, the hook puts the block with no custom
text and does not stop (ADR-0170). A hook that fails stops the entry. A hook that did not run leaves
the entry line, and the session takes "Entry without the hook", which uses the same native read. On a plugin copy with no `modules` line, a command hook gives two blocks for a `Skill` call (ADR-0219). It refuses the skill on an invalid file.
On Codex, the session takes "Entry without the hook". With a shell, the reader CLI gives full validation.
With no shell, a short rule list applies, and `createOperation` validates the full file before each
protected command. For a `file_unchanged` read, the hook reuses its parsed result for that path,
keyed by size and modification time; a changed stat or no result stops the entry. The skill `setup`
takes the configuration values from `config` of the output of `setup check` (ADR-0170). A step of
`guide` that needs a configuration value other than its custom text reads it with the reader CLI
only, not with a native read: on Claude Code, a second native `Read` of `.celetis.yaml` returns
`file_unchanged` with no content. On Codex with no shell, that step cannot get the value, and says
so. No model interprets the full schema at entry, and no runtime snapshot replaces the read at
entry. The optional absence of the file, the normal request for approval, and the stop on a denied
read or another read error stay (ADR-0013).

**A runner step gets a facts header.** `stepHeader` puts the step session, the issue, the step,
the host, the main checkout, the plugin root, and the landing mechanism before the step text. The
plugin root is the host-installed folder that `requireSameRevision` returns. Claude gets the text
through `--append-system-prompt`, and Codex through `developer_instructions`. The header holds no
custom text (ADR-0032). The step text holds only what differs in a step session and overrides no
skill. The Codex prompt keeps its first sentence byte for byte. Its new second sentence, the
startup sentence, is `Complete its Celetis entry before any response, including commentary.`, and
it needs a fresh compliance check.

**The host documents are maintainer documents.** `docs/hosts/claude-code.md` and
`docs/hosts/codex.md` hold the integration facts and an index of the module of each host
operation. `docs/hosts/entry.md` is gone, and `docs/hosts/claude.md` became `claude-code.md`.

**The gate checks the citations.** `checkCitations` in `scripts/verify/citations.ts` checks the skills, the modules, and the step text. Each `<plugin>/<path>` citation and each relative link names a tracked file. Each module has two or more citers among the skills, the step text, and `entry.md`. A module that cites another module does not make it a citer (ADR-0084, ADR-0183). Each `SKILL.md` holds the entry line once. No skill or module cites `docs/hosts/`. The check is a part of the verify
gate, and the rule of ADR-0029 that the gate runs only fast unit
tests stays.

**The removals.** The removal ledger of the plan of #105 maps each removed instruction to the
engine contract that enforces it or to the evidence of a no-op: the host-manual reads at entry,
the interpretation of the schema and the raw YAML at entry, the `file_unchanged` rule of the model,
the borrowed entry, the binding paragraph of the step text, the updater internals, the dispatch
counts and retry gating, and the rule that `guide` and `setup` need a human invocation. Text that
only moved into a module is no removal.

## Alternatives considered

- **B. Host-neutral modules, plus one host file for each operation.** Only the text of the
  selected host loads. Rejected at first: two reads for each operation and two or three files to edit for each change. Also rejected: a reference chain two levels deep, which the prior art warns about. ADR-0183
  chose it later, because the measured cost of one file for each module was large.
- **A. One file for each module, with a short part for each host.** It was the decision of this
  record until ADR-0183, which dropped it for the measured size of the files that a step read whole.
- **C. The hook inlines the imports when the skill expands.** Rejected: eager loading on Claude
  Code, two delivery paths to keep in step, because Codex still reads the files, and the logic of
  the architecture inside the hook.
- **Keep the host manuals at entry.** Rejected: each entry keeps loading the manuals, and the
  repeated procedures keep drifting.
- **The runner supplies the custom text.** Rejected: it replaces the permission-checked read
  (ADR-0032), and a lane entry must read the lane's file, which the runner cannot know.
- **The hook reads bytes with `$.fs.read`.** Rejected: its permission semantics are not
  documented.
- **A hook that did not run stops the entry.** Rejected: the fallback uses the same native read,
  so no new access path opens.

## Consequences

- A change of one shared procedure is an edit of one module. A new skill is its own steps plus
  citations, and the gate refuses a citation of a file that is not tracked.
- On Claude Code, an entry gives the facts and the contract, not the manuals. Codex reads
  `entry.md`, `entry/codex.md`, and the configuration.
- `chore` no longer applies `custom.implement`, and `lesson-review` no longer applies
  `custom.lesson`. A product fact that both skills of a pair need goes into the product's
  `AGENTS.md`, for example a landing rule or the lesson tags.
- The gate checks the citations, not that a session reads a module whole or follows it. The evidence
  of the live checks of both hosts stays on issue #105 (ADR-0089).
- **Residual risks.** The hook parses the text that `Read` returns, not the bytes, so the strict
  UTF-8 check of the reader holds at each command, not at entry. An edit that keeps both the size
  and the millisecond of the modification time can reuse a stale cached result. The Codex startup
  sentence needs its fresh compliance check. On Claude Code, a model-run entry after a hook entry
  in the same agent loop gets an unchanged result with no content and stops.

## Reconsider when

- A host documents a permission-checked byte read for hooks, or a skill-time file inclusion with
  the same checkout and permission semantics.
- Live checks show that a session reads a module in part, reads it before its step, or skips it.
- Codex gets a lifecycle hook that can make the entry.
- The host files of the modules grow past their limits, or a fourth host comes (ADR-0183).
- The Codex startup sentence loses first-response compliance.
