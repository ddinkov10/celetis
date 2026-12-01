# Subtract before you add

## Applies when

A task adds, refactors, or rewrites code or agent text in an existing system.

## Rule

Remove before you build. Before the addition, delete dead code, unused options, redundant
checks, and references with no new content.

After the removal, build the structure first, then the details. Get to the smallest version that
works before an investment in polish.

Give each decision one source of truth. When the same choice appears in two places, put it in
one place and pass its result.

Make the smallest change that meets the requirement. Build for the observed use, not for a
speculative case. Add no validator, parser, guard, option, or configuration that the requirement
does not need.

## Check

List what the change removed, and each removal candidate that it kept, with the reason. Show that
each decision that the change touches has one home. Show that each added element serves a stated
requirement.
