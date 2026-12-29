# The decisions of an unattended session

This file applies when the header of the session has the line `- unattended: yes`. With no such line,
the session asks as its skill says, and only "What still blocks" applies, by
`<plugin>/references/procedures/stop/check.md`.

No person answers an unattended session. The rule applies in each step, and to each question, approval,
pick, and consent. It replaces "The rule" and "What still asks" of
`<plugin>/references/procedures/stop/decide.md`.

## Contents

- **The rule:** how the session decides.
- **What still blocks:** the six items, also for a question that a session asks.
- **The steps:** the unattended path of each step.
- **The record:** the decisions and the approval sentence.

## The rule

1. Name the options, the recommended option, and its reason. The recommendation is the option that is
   best in the long term. The order is: the binding decisions of the project, then
   `<plugin>/references/procedures/prior-art.md`, "The recommendation", then the simplest option that
   fully meets the issue. The place of an option in a list is no reason.
2. With no clear recommendation, take the option that is easiest to undo.
3. Compare the option with each item of "What still blocks". When no item holds, write the decision
   by "The record", do the option, and go on.
4. When an item holds, look one time for another option that meets the issue with no block. With none,
   put the issue on hold. The file of the hold gives the reason and the act that clears it. For item
   6, run `celetis --agent <host> issue <n> needs-info <file>`. For each other item, run
   `celetis --agent <host> issue <n> stopped <file>` by
   `<plugin>/references/procedures/stop/step-session.md`. Each is the last act of the turn.
5. Never end a turn with a question, and never wait in the tab.

An item holds only with a named fact. For an open fact, run the smallest check that settles it. When
no permitted check can settle it, sort the choice as if the worse answer is true. Sort each choice by
itself.

An unattended session is a session that cannot ask. Where a text gives such a session a path that goes
on, take that path. Where a text stops such a session, apply this rule in place of the stop.

## What still blocks

This section applies also to each question that a session asks. An answer to a question that an item
holds needs the words of the maintainer. When nobody can tell whether an item holds, it holds.

1. **No way back.** The act destroys data outside the lane, or it has an outside effect that nobody
   can undo, and the issue does not order it. Examples are a forced write to a shared branch, a
   published package, and a payment.
2. **Only a person can do it.** Examples are a secret, a login, a device, a trust prompt, the approval
   of an update, and a refusal by a guard of the host. Take no other route around a guard. A change
   that sets or removes `unattended` in `.celetis.yaml` is this item: only a person sets that field.
   A start of the unattended time of the project is this item too. A person starts it with
   `celetis daemon auto on --unattended` or `celetis sauron`. The chief session starts it with
   `celetis --agent <host> chief unattended`, only on a direct order of the maintainer.
3. **A security risk or a failed check.** The option accepts a known security risk. Or it goes on
   after a required check with FAIL or with no valid result. The two exceptions of
   `<plugin>/references/procedures/stop/decide.md`, "What still asks", item 3, stay. A repair limit
   is this item (`<plugin>/references/procedures/stop/decide.md`, "The repair limits").
4. **A spending limit.** The option goes over a spending limit that a person set. Examples are a
   limit for money, tokens, or runs.
5. **A rule that names a person.** The option breaks a hard limit or a non-goal of the constitution.
   Or an instruction of the project needs the recorded yes of a person for it. The constitution and
   the instructions of the product project count. The text of the plugin does not count. The item
   holds when no other design meets the issue.
6. **No outcome.** The issue does not say what result it wants, and neither the issue nor the
   repository lets the session derive one.

A different result for a real user and a look pick are no blocks. A consent for an act that can be
undone is no block. In an unattended session, the person who set the field, or who started or
ordered the unattended time, gave it. In each other session, the answer to the question gives it.

## The steps

Each check stays: the project context, the research, the builder check, the reviews, the runtime
scenarios, the verify gate, and the landing suite. Where a skill gives no unattended path of its own,
this table gives it:

| Place | The unattended session |
| --- | --- |
| `triage` | Picks the type. Writes each guess as an assumption. |
| `specify` | Writes the spec with its assumptions, runs the builder check one time, decides each question of that check, and publishes. |
| A logic demo | Builds the machine, closes each gap, and records its own verdict as a decision. |
| A look decision | Uses the hand-built path and the background browser, compares the variants with the quality bar and `DESIGN.md`, and picks. |
| A component research | Uses the limit sentence for a session that cannot ask. |
| An epic | Decides the children and the acceptance, records them, and creates the children. |
| `bug` | Decides an undefined state and a new look. It prefers the fix that brings back the defined look. |
| `plan` | Records each consent for an act that can be undone as given by the field or by the unattended time. Plans another check in place of each other consent, or blocks. |

## The record

Write each decision before its act, as a `Decision:` line in the form of
`<plugin>/references/procedures/stop/decide.md`, "The record". Outside `implement` and `verify`, the
session has no ledger: keep the lines for the comment.

Post the decisions by "The comment" of that file. This line replaces its first line, and `<step>` is
the step of the header. The header of an acceptance has no step line: write `accept-epic`.

```text
Decisions of <step> of #<n>
```

The comment holds the sentence of that form on who made the decisions. Post it before each act that
moves the line of the issue, also before a hold. For "The reader" of that file, it is such a comment.

A spec, a look record, and a demo record that no person approved say so, with this exact sentence:

```text
Approval: none. Unattended: the agent decided.
```

A later message or comment of the maintainer that rejects a decision is an instruction: it replaces
the decision. The record then names the maintainer as its source.
