# The agent text loads by part and by host, and the gate limits its size

## Date

2026-12-07

## Related

- [Issue #462](https://github.com/ddinkov10/celetis/issues/462): the spec (the body of the issue), with the sizes that it
  measured.
- [ADR-0047](0047-skills-load-shared-procedures-on-demand.md): the placement rules and the modules. This record replaces its clauses on the form and the load of a module, the host parts, the citer rule, and the entry contract.
- [ADR-0125](0125-each-agent-form-is-an-mcp-tool-that-runs-the-cli.md): the MCP tool of a form. This record replaces
  its clause on the source of a tool description.
- [ADR-0146](0146-codex-support-stays-as-it-is-until-the-maintainer-resumes-it.md): during the deferral,
  this change moved the Codex text into host files and kept its words.
- [ADR-0084](0084-the-agent-text-names-engine-outcomes.md): the citer rule of the gate. This record replaces its
  clause on the citers of a module.
- [ADR-0095](0095-the-shared-agent-text-lives-in-references.md) and
  [ADR-0050](0050-standalone-engineering-principles-have-canonical-rules.md): the folders of `references/` and the
  principles. They hold as they are.
- [ADR-0130](0130-the-agents-on-claude-code-call-the-mcp-tools.md): the contract digest covers no prose, so a change of
  prose needs no contract version.
- [ADR-0029](0029-the-repository-keeps-no-tests.md): the checks of this record are checks of the verify gate, and the
  record adds no tracked test.
- `scripts/verify/` (`agentText`, `checkCitations`, `checkSizes`, `readSizeLimits`), `scripts/size-limits.json`,
  `engine/lib/contract/entry-text.ts`, and `engine/lib/mcp/tools.ts` (`toolSet`, `descriptionOf`).

## Context

A step of a session reads a file whole, in one read (ADR-0047). The only way to load less text is a smaller file. The
design of ADR-0047 gave each procedure one file with its host-neutral text and a short part for each host. It
expected 3 to 6 lines of the other host in each module. The spec of #462 measured the real cost:

- `ui.md` held 8,397 words. A step that needed its "Captures" section, 1,227 words, read all of them.
- `dispatch.md` held 499 words of the Claude Code part and 1,191 words of the parts of the other hosts. A Claude Code
  step read both.
- The contract of `entry.md` had 1,709 words by the count of the gate (the issue body gives 1,717), and each
  invocation loaded all of them. Three rules in it apply only when a step reaches them: the update rules, the
  recovery of an issue write, and the reader CLI.
- The 63 MCP tools had 20,490 words of descriptions. A tool of an entry with many tools held the description of the whole entry. So each `issue_*` tool had about 400 words, and each `coordinator*` tool about 615.

Nothing limited the size of a file. A new rule or a new host part made a file larger, and no check noticed.

## Constraints and evidence

- The Claude Code documentation says that a skill names its supporting files and that Claude reads them when needed
  (ADR-0047). A split of a module into files that a step cites one by one uses this.
- `checkCitations` checks the references between the files, not the behavior of a session (ADR-0047). A split adds
  references, so the check must follow a folder, a host file, and a part file.
- The contract digest covers the declarations of the forms, not their prose (ADR-0130). A change of the text of a tool
  description or of the contract changes no contract version.
- The hard limit "No agent approval of an update" of `CONSTITUTION.md` must stay in the text that each invocation
  loads.
- A run of the gate on a probe input refused each of these cases. A `<host>` citation had a missing host file. A citation named a folder, with or without a trailing slash, or a path that no longer exists. A folder had one citer file. A file of a folder had no citer, the head file too. A folder file held a `celetis` form that the contract does not declare. A path had two `<host>` tokens, because only the first token expands. It passed a citer file
  with CRLF line ends, and a citation that ends in a period. The gate
  does not check that a cited part is the right part for its sentence.
- Probes of the size check: a module file of more than 100 lines with a `### Contents` heading fails. One with `## Contents` passes, also with a trailing space or CRLF line ends. A short file and a file of a subfolder are checked the same way. The function `readSizeLimits` refused a missing file, invalid JSON, a value that is not an object, a missing key, and an extra key. It also refused a value that is not a positive finite number.

## Decision

The agent text loads by part and by host. Eight rules make it so.

1. **The split rule.** A module that holds the text of one host, or that is larger than one operation needs, is a folder
   `plugins/celetis/references/procedures/<module>/`. The head file `<module>/<module>.md` holds the host-neutral text
   that starts the whole procedure. A part file holds one operation. A host file holds the text of one host. A module
   that has no host text and fits stays one file. The folders are `browser`, `component-research`, `design`,
   `dispatch`, `landing`, `lesson-curation`, `security`, `stop`, `ui`, `web-guidance`, and `worktree`. The folder is
   one level deep. The module `entry` is the same, with `entry.md` beside `entry/<host>.md`.
2. **The host files.** The host files are `claude.md`, `codex.md`, and `opencode.md` of the folder. Host-specific text
   lives only in them, except the entry block of the hook and the body of the Claude Code plugin agent
   `plugins/celetis/agents/worker.md`. A skill and a principle name no host tool. A folder with no host text, such as
   `ui`, has no host file. A `<host>` in a citation, as in `<plugin>/references/procedures/worktree/<host>.md`, names the
   three host files of the folder, and the gate needs each one tracked.
3. **The citation rule.** A citation names a file. A sentence cites the file of the part whose act it names, or the head file when it starts the whole procedure. The head file cites its parts at the step that needs them. A sentence
   that hands a file to a child agent also hands the host file of the child. A part file whose act needs a host file or
   another part cites it at that act. A citation of a folder alone, or of the path of a module that is now a folder,
   fails the gate.
4. **The citer rule.** A folder is one module. It needs two citer files among the `.md` files of the skill folders (each `SKILL.md` and each side file), `step-prompt.md`, and `procedures/entry.md`. Its own files do not count. A module that cites another module does not make it a citer. Each file of a folder, the head file too, needs a
   citer: one of those files, or a sibling file of its folder. A module of one file keeps the rule of two citers.
5. **The entry layout.** `entry.md` holds the contract and the entry line. The host part of each host is `entry/claude.md`, `entry/codex.md`, and `entry/opencode.md`. The function `entryParts(entry, claude)` in `engine/lib/contract/entry-text.ts` returns the entry line and the contract. The contract is the text of `entry.md` from "The contract", then `entry/claude.md`, which starts with `### Claude Code`. The hook embeds both files, and the block
   order is the facts, the contract, the Claude Code part, and the custom text. The entry line of each `SKILL.md` binds
   `<plugin>` and `<host>`, then reads `entry.md` and `entry/<host>.md`, each whole, in one read.
   It does so unless both blocks of the command hook came with the invocation (ADR-0219). A session with no
   hook reads the same two files.
6. **Three rules leave the contract.** They keep their words and move into modules that the contract cites. The updates
   rule is `updates.md`; the contract keeps the guard that an agent never confirms, scripts, or approves an update.
   The recovery of an issue write is `issue-create.md`, cited by `entry.md`, `epic.md`, `new-issue.md`, and the skill
   `ideate`. The reader CLI is `reader-cli.md`, cited by `entry.md`, the skill `guide`, and `ui/captures.md`. The
   contract has 1,433 words by the count of the gate.
7. **The tool description rule.** The description of a tool is the text of its own forms, then the description of each entry that owns them. The functions `descriptionOf` and `toolSet` in `engine/lib/mcp/tools.ts` build it. The text of a form is its `purpose`, or else its `help` summary. An entry with two or more tools keeps in its description only a fact that concerns
   each of its forms. A fact of one form is in the `purpose` of that form. The function `issueActList` is deleted. The function `commandRow` in `scripts/build.ts` writes the form purposes of such an entry into the command manual, so the manual states each fact once. No declaration and no contract version changes.
8. **The size limits.** The file `scripts/size-limits.json` holds one limit for each class. The function `checkSizes` of `scripts/verify/sizes.ts` fails with the file, its size, and its limit when a text is over its limit. The unit is the
   word, a run of non-space characters, which approximates tokens. Each limit is the largest size at the time of the
   change plus 10%, rounded up to the next 100:

   | Class | Text that it measures | Largest at the time | Limit |
   | --- | --- | --- | --- |
   | `contract` | The contract of `entry.md` with `entry/claude.md` | 1,433 | 1,600 |
   | `module` | Each `.md` file under `procedures/`, whole | 2,795 (`ui/ui.md`) | 3,100 |
   | `skill` | Each `SKILL.md` and `step-prompt.md`, whole | 4,618 (`plan`) | 5,100 |
   | `tool` | The description of each tool of `toolSet` | 288 (`lesson-store_index`) | 400 |

   A module file of more than 100 lines also needs a `## Contents` heading of level 2. A raise of a limit is an edit of
   `scripts/size-limits.json`, in the change that needs it. Principles, the maintainer documents, and `AGENTS.md` have
   no limit.

These clauses of earlier records are replaced, and each record is edited in place:

- ADR-0047 changes in these places. Rules 1 and 2: "Each module holds the host-neutral procedure, then a short `Claude Code` and `Codex` part." Rule 3: "A session reads a module whole when its step comes." A session reads the file that its step names. Rule 8: the target "under 100 lines". Rule 5: "the contract of `entry.md` with its Claude Code part". Rule 4: "each module has two or more citers among the skills and the step text". Rule 1: its alternative B. Also the point of its `## Reconsider when` that the host parts grow or a third host comes. Both are true now.
- ADR-0084 changes in rule 4. It says: "A module has two or more skill citers, or a skill and the step text." It also says: "`checkCitations` counts only the skills and the step text as citers of a module." The gate also counts `procedures/entry.md`, and a folder is one module.
- ADR-0125: "The descriptions come from the prose of the contract" (rule 7).
- ADR-0146: point 1, "The Codex code and the Codex parts of the modules stay as they are." This change moved the
  Codex text into `codex.md` files verbatim and ran no Codex check.
- ADR-0063, ADR-0080 (the record of the look decision), ADR-0100, ADR-0130, and ADR-0162 say that host text lives in
  the host parts of a module. Each now says the host files.

A record keeps a module path that it names as the path of its date (`dispatch.md`, `ui.md`, and the others of the folders above).

## Constitution

Read: `CONSTITUTION.md`, amended 2026-12-02.

- Serves: 2. Autonomous steps: a step loads the file of its part and of its host, and not the text of the other operations and hosts. So a session spends its attention on the act of the step.
- Serves: 3. Verified landing: the gate checks the new layout, the citations of each part, and the size of each class of text. So the check runs on the tip that lands.
- Hard limits and non-goals: none touched. The update rules move out of the contract. The guard that an agent never confirms, scripts, or approves an update stays in the contract, which each invocation loads. No wording of the limit changes.

## Alternatives considered

- **One file for each module, with a part for each host (ADR-0047, approach A).** It was the decision until this record.
  Dropped: the measured cost is large. A read of `ui.md` costs 8,397 words for a 1,227-word section, and `dispatch.md` holds 1,191 words of other hosts. The cost grows with each part.
- **Host-neutral modules plus one host file for each operation (ADR-0047, alternative B).** ADR-0047 rejected it for two
  reads, two or three files to edit, and a chain two levels deep. It is chosen now, with a smaller chain: a skill cites a part file or a host file directly. Only a head file that starts a whole procedure cites its parts.
- **A hook that inlines the files (ADR-0047, alternative C).** Still rejected, for the reasons of ADR-0047.
- **A contract of 1,300 words or fewer, the target of the spec.** The three moved rules keep their words, because a cut
  would change the rules. On 2026-12-07 the maintainer accepted the measured size of about
  1,440 words. The gate counts 1,433.
- **One limit for each file.** Dropped for one limit for each class, which the spec of #462 set and the maintainer
  accepted on 2026-12-07.

## Consequences

- A step reads the file of the part that it needs and the file of its host. The text of the other hosts and of the other
  operations does not load.
- A skill reaches a part through one read. A step that starts a whole procedure reaches a part through two reads: the head file, then the part. This is the cost of the chosen layout.
- A change of one operation is an edit of one part file. A change that touches every host is an edit of up to three host
  files.
- The Codex parts moved into `codex.md` files, with their words, and no Codex check ran (ADR-0146).
- A file below the largest of its class can grow to the limit with no notice. The gate says nothing about the words of a
  file under its limit.
- The limits follow the text at the time of the change. The contract is over the target of the spec by about 130 words.
- The records that name an old module path keep it as the path of their date. A reader who follows such a path finds the
  folder with the same name.
- The gate does not prove that the cited part is the right part for its sentence. A review reads that.

## Reconsider when

- A host loads a part of a file on request, so that a whole file is no longer the unit of a read.
- A fourth host comes, or a folder needs more than one level. Then three host files in each folder, or one level of folders, is no longer enough.
- A limit rises in a change more than once, because a class of text grows by its nature.
- A review finds a session that skips the head file and reads a part with no context. A review may also find a session that reads a part that does not fit its act.
