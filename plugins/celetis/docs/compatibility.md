# The compatibility promise

This document is for the maintainer of a product project. It says what an update inside one major
version of Celetis keeps working, and what it does not cover.

The promise starts at v4.0.0. No promise covers a release before it. The
[upgrade guide of major 4](upgrade-to-v4.md) gives the breaks from v3.x to v4.0.0.

## What a major keeps working

A release of a major keeps these parts working for each earlier release of the same major:

1. **The product project.** The parts are `.celetis.yaml` at each schema number of the major,
   `.celetis-lock.yaml`, the wiring that setup wrote, and the record stores. Each is read with no act
   of yours. New wiring is a suggestion and never stops the work.
2. **The issues.** An issue in flight goes on at its next step. This covers its labels, its headings, its
   markers, its spec, its plan, and its build record. This holds for both trackers.
3. **The machine.** Each runtime record of the engine is read, or converted with the unfinished work
   kept.
4. **The contract.** Each contract version that a release of the major served stays served. A contract
   version holds the commands, their forms and flags, the exit classes, the declared line forms, and
   the MCP tools. JSON output can get new keys, and an existing key keeps its name and its meaning. So
   a session that is open during an update can finish.
5. **The skills.** The name of each skill that a person invokes stays, and so does the input that the
   skill accepts.

An update inside a major needs only these acts:

- The update.
- A restart of the daemon.
- A fresh session for the new skills.

A break that a release ships by mistake is a bug. A later release of the same major repairs it.

## The exceptions

1. **Security.** A security fix can break a covered part when no compatible fix exists.
2. **Bugs.** A fix of a bug can change behavior that differs from its document.
3. **Outside tools.** These are Bun, a host CLI, Herdr, Superpowers, `git`, and `gh`. A release raises
   the minimum version of a tool only in one of two cases. The older version no longer works with
   Celetis for a cause outside Celetis, or the older version has a security fault. The behavior of the
   tool itself is not covered.
4. **Text for people.** Messages, help, documents, the wording of the skills, and the look of the board
   are not covered.
5. **Internals.** The files of the engine are not covered. The protocol between the daemon, its clients,
   and the board page is not covered. A daemon and a client of different revisions still need a restart.
6. **A part that no release holds.** It is not covered. So a machine that follows a branch has no promise
   between releases.
7. **The way back.** It is not covered: an older release need not read what a newer release wrote.
8. **A move to another major.** It is not covered. The upgrade guide gives its acts.

## How a part goes

A later major removes a form, a flag, a config field, or a skill only after an earlier release marked it. The path has three steps:

1. A change marks the part, adds its replacement, and moves its uses.
2. A release of the major ships the mark.
3. The change that starts the next major removes the part and adds it to the upgrade guide.

Each use of a marked part gives one warning line. The line changes no exit code. It leaves the stdout of a form or a flag as it was:

| Part | Line | Place |
| --- | --- | --- |
| A form | `celetis: deprecated: dispatch close <n> <task>: <text>; a later major version removes it` | stderr of the command |
| A flag | `celetis: deprecated: dispatch close <n> <task> --<flag>: <text>; a later major version removes it` | stderr of the command |
| A config field | `setup: deprecated: .celetis.yaml: <field>: <text>; a later major version removes it` | stdout of `setup status` |
| A config field | `celetis: deprecated: .celetis.yaml: <field>: <text>; a later major version removes it` | stderr of `daemon start` |
| A skill | `celetis: deprecated: skill <name>: <text>; a later major version removes it` | shown to the person by the skill |

These parts have no mark: the contract versions, the exit classes, the labels, the headings, the line forms, and the
runtime records. Only the upgrade guide gives their removal.

Exceptions 1 and 2 can skip the mark. Each such removal needs an exception entry in the repository of Celetis, with the
recorded yes of the maintainer of Celetis.
