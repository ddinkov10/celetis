# Minimize reader load

## Applies when

A task writes, changes, or reviews code that a reader must trace.

## Rule

Reader load has two parts. The first part is the layers between a question and its answer. The
second part is the hidden or mutable state that the reader must hold.

Remove a layer that only forwards: a wrapper with one caller, an adapter with one
implementation, or a pass-through method.

Keep the scope of state small. Use a return value before a mutation. Use a local before a field.
Use a field before module state. Use module state before a global. Derive a value instead of
keeping two copies in sync. State an invariant once, at its boundary, not in each consumer.

## Check

Take each value that the change adds or touches. A new reader can find where the value comes from
and what can change it in under 30 seconds. Each
forwarding layer that the change adds has a second caller or a second implementation.
