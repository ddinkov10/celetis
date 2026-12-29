# The blocks and the recommendation of a decision

A question of a session gets its answer from the maintainer, or from a session that decides for the
maintainer. This file says which answers need the maintainer, and how a session decides each other
question.

## The rule

1. Name the options, the recommended option, and its reason. The recommendation is the option that is
   best in the long term. The order is: the binding decisions of the project, then
   `<plugin>/references/procedures/prior-art.md`, "The recommendation", then the simplest option that
   fully meets the issue. The place of an option in a list is no reason.
2. With no clear recommendation, take the option that is easiest to undo.

## What still blocks

This section applies to each question that a session asks. An answer to a question that an item
holds needs the words of the maintainer. When nobody can tell whether an item holds, it holds.

An item holds only with a named fact. For an open fact, run the smallest check that settles it. When
no permitted check can settle it, sort the choice as if the worse answer is true. Sort each choice by
itself.

1. **No way back.** The act destroys data outside the lane, or it has an outside effect that nobody
   can undo, and the issue does not order it. Examples are a forced write to a shared branch, a
   published package, and a payment.
2. **Only a person can do it.** Examples are a secret, a login, a device, a trust prompt, the approval
   of an update, and a refusal by a guard of the host. Take no other route around a guard. The start
   of the chief together with auto mode (`celetis chief --auto`, or its alias `celetis sauron`) is
   this item too: only the maintainer runs it.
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
undone is no block: the answer to the question gives it.
