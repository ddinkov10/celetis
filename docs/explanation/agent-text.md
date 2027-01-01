# About the skills and the agent text

A Celetis session is a coding agent that follows text. That text has a size, a home, and a time
when it loads. This document explains how the skills, the procedure modules, and the principles
steer an agent. It also explains why one copy of this text serves both Claude Code and Codex.

The gate limits the size of each class of text.

[About Celetis](overview.md) gives the whole product. [About the lifecycle of a
change](change-lifecycle.md) explains the lanes that the skills implement. [About the daemon and its
runs](daemon-and-runs.md) explains how a run starts a session that reads this text. [About the
records](records.md) explains the decision records that this document cites.

## The problem

The first design loaded a lot of text at each skill entry. A first entry on Claude Code loaded three
documents, and one of them two times, and most of that text was about host operations that the step
never reached. Inside
the skills, the same procedures appeared in several skills in different words: the lane start, the
worktree, the project context, the child dispatch, the landing, and the stop. The step text of a
run repeated the entry reads, so a session had to reconcile layers before it did the task
([ADR-0047](../adr/0047-skills-load-shared-procedures-on-demand.md), "Context" and "Constraints and
evidence").

The maintainer wanted one architecture for the skills and the text that they load. A change of one
procedure must be an edit of one file. A new skill must be its own steps plus citations of shared
text. The record names success as preserved behavior with less repeated procedure. The lower cost of
entry is a result, not the goal.

## The parts

Agent text has four layers. [`AGENTS.md`](../../AGENTS.md#where-agent-text-lives) holds the table of
the layers and the rules that place each piece of text. This section explains what each layer does.

```mermaid
flowchart TD
  hook["plugins/celetis/hooks/entry.js<br/>(Claude Code)"] -->|facts block, contract, and Claude Code part| skill
  commandhook["command hook on the Skill tool<br/>(Claude Code, no native hook)"] -->|contract block and facts block| skill
  entrymd["references/procedures/entry.md and entry/*.md<br/>(read by the session)"] -->|contract and host part| skill
  stepprompt["plugins/celetis/step-prompt.md<br/>(a run only)"] --> skill
  skill["skills/*/SKILL.md"] -->|cites at a step| modules["a file of references/procedures/"]
  skill -->|cites at a step| principles["references/principles/*.md"]
  skill -->|one reader| own["a file in the folder of the skill"]
  skill -.->|a named section| docs["plugins/celetis/docs/*.md"]
```

The diagram shows what a skill loads and when. The next sections give the same facts in words.

### The entry

The entry is the first text of an invocation. It tells the session where the plugin is and what the
whole invocation must obey. Each `SKILL.md` holds one entry line. With no entry from a hook, that line sends the session to
the module `plugins/celetis/references/procedures/entry.md` and the host file
`plugins/celetis/references/procedures/entry/<host>.md` of the running host. The module holds the contract of the invocation. It lists the paths, the command form, the issue writes, the rules for custom text, and the guard on an update. Each host file holds the part of one host: `claude.md`, `codex.md`, or
`opencode.md`. Three rules that apply only when a step reaches them are modules that the contract
cites: `updates.md`, `issue-create.md`, and `reader-cli.md`.

On Claude Code, a native hook makes the entry. The hook is `plugins/celetis/hooks/entry.js`, built
from `engine/hooks/entry.ts`. It reads the checkout and `.celetis.yaml` with the permission-checked
`Read` of the host, and it puts a block in place of the entry line. The block holds the facts, the
contract with the Claude Code part, and the custom text.

A plugin copy with no native hook module runs a command hook on the `Skill` tool instead. It puts two
blocks beside the skill: the contract with the Claude Code part, and the facts with the custom text.
The session that gets both blocks reads no entry file. On Codex, no hook exists, so the session reads
`entry.md` and `entry/codex.md` itself. When no hook gives the entry on Claude Code, the session takes the
same path as Codex. See [ADR-0047](../adr/0047-skills-load-shared-procedures-on-demand.md), "Decision",
"Entry is a facts block", and [ADR-0183](../adr/0183-the-agent-text-loads-by-part-and-host-and-the-gate-limits-its-size.md),
"Decision", rule 5.

### The skill

A skill is a `SKILL.md` file in `plugins/celetis/skills/<name>/`. It holds the steps that only this
skill needs. It does not copy a shared procedure. At the step that needs one, it cites a module by
path. The `bug` skill, for example, cites `lane-start.md`, `worktree/worktree.md`,
`diagnosis.md`, and `prior-art.md` at the steps that use them. A skill cites the file of the part that
its step needs, not the whole module.

A skill never names a host tool. A skill also never reads the `SKILL.md` of another skill.

### The procedure module

A procedure module is text that two or more skills, or a skill and the step text, need. It lives in
`plugins/celetis/references/procedures/`. A session reads a file whole, in one read, when a step
names that file, and not before. A module that holds the text of one host, or that is larger than one
operation needs, is a folder. The folder `dispatch/` shows the form. Its head file `dispatch.md` holds
the host-neutral text that starts the whole procedure. A part file, such as `task-loop.md`, holds one
operation. A host file (`claude.md`, `codex.md`, or `opencode.md`) holds the text of one host, for
example which tool spawns a child agent. A step reads the head or the part that it needs, and the file
of its host. The text of the other hosts does not load. A folder with no host text, such as `ui/`, has
no host file. A module that has no host text and fits stays one file.

A sentence that hands a file to a child agent also hands the host file of the child. A module file of
more than 100 lines has a `## Contents` list. A module cites another module only for a
branch that some runs take, so the reads stay one level deep.

### The principle

A principle is a general engineering rule, for example `make-operations-idempotent`. It has one
canonical file in `plugins/celetis/references/principles/`, with the sections `Applies when`, `Rule`,
and `Check`. It holds no workflow and no host procedure. A skill that is named for the principle
reads the file and applies it to the task. A lane skill cites the same file at the step where the rule
can apply. For example, `plan` lists the principles and puts the path of each applicable one into the
task text, not a copy of the rule.

The home of a principle does not depend on how many callers it has. A rule kept only inside a lane
cannot serve an ordinary task, and copies in several callers can diverge
([ADR-0050](../adr/0050-standalone-engineering-principles-have-canonical-rules.md), "Context"). No
entry scan loads the principles as a group, because that would add rules that do not apply to the
task.

### The step text of a run

A step session that the daemon starts adds two more texts. The session of `specify` can start
without the step text ([the workflow document](../../plugins/celetis/docs/workflow.md), "The
session of `specify`"). On OpenCode, it gets the step text. On Claude Code, it gets the step text only in two cases. The chief is on duty at the start of the step, or the issue has a link to a channel. On Codex, it gets none. The daemon puts a facts header before the step text: the issue, the step,
the host, the main checkout, the plugin root, and the landing mechanism. The header also has a line for a step that a chief reads, and for a recovery. Claude gets the text
through `--append-system-prompt`, and Codex through `developer_instructions`.
`plugins/celetis/step-prompt.md` holds only what differs in a step session. It overrides no skill
([ADR-0047](../adr/0047-skills-load-shared-procedures-on-demand.md), "Decision", "A runner step gets
a facts header").

### The documents for people

`plugins/celetis/docs/` holds documents that people read. An agent does not read them at entry. A
skill or a module cites a named section of one only when a step needs a definition.

## Why this shape

### Load on demand

The shape follows a pattern that other agent tools use. The Agent Skills specification has three
tiers of progressive disclosure, and the Claude Code documentation says that a skill names its
supporting files and that Claude reads them only when needed
([ADR-0047](../adr/0047-skills-load-shared-procedures-on-demand.md), "Constraints and evidence").
So the entry is a small facts block, and a module loads when its step comes.

The first design of this shape kept one file for each module, with a short part for each host. It
expected 3 to 6 lines of the other host in each module. The measured cost was larger: the module
`ui.md` held 8,397 words, and a step that needed its "Captures" section read all of them. The module
`dispatch.md` held 1,191 words of the parts of the other hosts, and a Claude Code step read them. So
the project now splits a module into files by part and by host. A step reads only the files that it
needs ([ADR-0183](../adr/0183-the-agent-text-loads-by-part-and-host-and-the-gate-limits-its-size.md),
"Context" and "Decision"). The cost is a chain of up to two reads when a step starts a whole
procedure: the head file, then the part.

The project also considered a hook that inlines the modules when the skill expands. The record rejects
it because it loads eagerly on Claude Code and it keeps two delivery paths in step. It also puts the logic
of the architecture inside the hook
([ADR-0047](../adr/0047-skills-load-shared-procedures-on-demand.md), "Alternatives considered").

### One copy for both hosts

One set of skills, one step text, and the shared procedures serve both hosts
([ADR-0047](../adr/0047-skills-load-shared-procedures-on-demand.md), "Decision"). Three decisions
make this work.

1. **Host text lives in one place.** Host-specific text lives only in the host files of the
   modules. Skills and principles never name a host tool. The exceptions are the entry
   block of the hook and the body of the Claude Code plugin agent `plugins/celetis/agents/worker.md`,
   which holds no Celetis rule ([`AGENTS.md`](../../AGENTS.md), "Where agent text lives").
2. **The entry differs in delivery, not in content.** Claude Code gets the contract and its Claude Code
   part from the native hook or from the command hook. Codex reads the same `entry.md` and its own `entry/codex.md`. Both sessions
   follow the same contract text.
3. **The commands are the same program.** Each command has the form `celetis --agent <host>
   <command>`. One installed program runs it for both hosts. The user asked for "a single celetis on
   path to work under claude/codex" and the plugins give the skills, the hook, and the documents
   that skills cite ([ADR-0042](../adr/0042-one-celetis-program-for-both-hosts.md), "Context" and
   "Decision").

The entry also has a host file for OpenCode, `entry/opencode.md`. On OpenCode, the workflow runs each step, the landing, the
interactive sessions, the subagent dispatch, and setup. The interactive sessions are assist, intake, visual, the
coordinator, and the chief (see
[the workflow document](../../plugins/celetis/docs/workflow.md)).

### Custom text and product facts

A product project can add text to one skill. It sets `custom.<skill>` in `.celetis.yaml`, and the entry
loads that string for that invocation only. The custom text cannot remove a rule of the skill. A
product fact that two or more skills need goes into the `AGENTS.md` of the product. The daemon does
not supply custom text. The native hook gives it through the permission-checked read of the host. The
command hook gives it through the engine's read ([ADR-0219](../adr/0219-a-command-hook-makes-the-entry-where-the-native-hook-cannot-run.md)), which ignores the host's read rules. A lane entry
must read the file of its own lane ([ADR-0047](../adr/0047-skills-load-shared-procedures-on-demand.md),
"Alternatives considered").

### The folders

The folders of `plugins/celetis/` say what each file is. At one time, `plugins/celetis/docs/` held 46
files, and 41 of them were not documents for people. The folder name did not say what they were
([ADR-0095](../adr/0095-the-shared-agent-text-lives-in-references.md), "Context"). The layout rule
now has three parts:

- `references/` holds agent text that more than one caller can load: the modules and the principles.
- A file that only one skill reads lives in the folder of that skill. The guide and the template of
  the skill `record-architecture-decisions` are an example.
- `docs/` holds only documents that people read.

The record considered a separate folder for each layer at the plugin root, a folder of each skill
for everything that skill reads, and a folder with no skill inside `skills/`. It chose one
`references/` folder. A shared file cannot live in the folder of one skill, because no skill reads
the `SKILL.md` of another skill, and a module has two or more callers. The hosts give the folder no meaning, and the Claude Code plugin check passes
with it ([ADR-0095](../adr/0095-the-shared-agent-text-lives-in-references.md), "Constraints and
evidence" and "Alternatives considered").

## How the project keeps the text sound

The verify gate checks the references between these files. The function `checkCitations` in `scripts/verify/citations.ts` checks these rules. Each citation and each relative link names a tracked file. Each module has two or more citers. Each file of a module folder has a citer. Each `SKILL.md` holds the entry line once. No skill, module, or principle cites a host document. When other agent files cite a procedure module file only by section, the gate requires names for its sections ([ADR-0086](../adr/0086-the-gate-checks-cited-sections-and-link-fragments.md)). It does not check that a cited part is the right part for its sentence. Another check, `checkSizes`, compares the contract, each module file, each skill, and each tool description with `scripts/size-limits.json`. So a text cannot grow with no notice. The gate checks the references and the sizes, not the behavior. It does not prove
that a session reads a file whole or applies a rule. Those facts need separate evidence
([ADR-0047](../adr/0047-skills-load-shared-procedures-on-demand.md), "Consequences";
[ADR-0183](../adr/0183-the-agent-text-loads-by-part-and-host-and-the-gate-limits-its-size.md), "Consequences";
[ADR-0050](../adr/0050-standalone-engineering-principles-have-canonical-rules.md), "Consequences").

The text of this repository is also general. It names a role, such as "the verify gate of the
project", and never a part of one product. See the section "General text" of
[`AGENTS.md`](../../AGENTS.md) for the rule.

## Related reading

- [`AGENTS.md`](../../AGENTS.md#where-agent-text-lives): the layers and the placement rules.
- `plugins/celetis/references/procedures/entry.md` and `plugins/celetis/references/procedures/entry/<host>.md`:
  the entry, the contract, and the host part, as the session reads them.
- [The plugin README](../../plugins/celetis/README.md#the-skills): the table of the skills.
- [ADR-0047](../adr/0047-skills-load-shared-procedures-on-demand.md),
  [ADR-0050](../adr/0050-standalone-engineering-principles-have-canonical-rules.md), and
  [ADR-0095](../adr/0095-the-shared-agent-text-lives-in-references.md): the decisions behind this
  design.
- [ADR-0183](../adr/0183-the-agent-text-loads-by-part-and-host-and-the-gate-limits-its-size.md): the split
  of a module by part and by host, and the size limits.
