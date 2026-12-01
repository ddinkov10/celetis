# Model the domain

## Applies when

State combinations, growing branches, or repeated shape rules make a domain unclear.

## Rule

Identify the valid states, their relationships, and the rules repeated across branches or data
shapes. Choose a model that removes invalid states or gives each repeated rule one home. Keep
clear local logic when a new model would add structure without removing a concrete problem.

The concrete structures are:

- A state machine instead of scattered booleans or phase checks.
- A typed model instead of loose parameters.
- A map, a registry, or a discriminated union instead of branches across files.
- A reducer instead of ad hoc mutations.
- An index, a queue, or a normalized collection where the access pattern needs it.

These are the warning signs:

- A feature that adds one more branch to an if/else chain.
- A second boolean that must stay in sync with the first.

## Check

Show the invalid states or duplicated rules that the chosen model removes. If local logic is
sufficient, state why it remains clear and covers the required states.

If you choose a model, name its concrete structure. Show that it removes each warning sign
that is present.
