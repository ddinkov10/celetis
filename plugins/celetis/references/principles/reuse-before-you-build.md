# Reuse before you build

## Applies when

A task needs functionality that the project, the standard library, the platform, an installed
dependency, or an established library can supply.

## Rule

Before you write the functionality, look for it in this order:

- The code of the project.
- The standard library and the platform.
- A dependency that the project already installs.
- An established, well-maintained library.

Read the documentation and the types of a candidate before you decide that it lacks the
capability.

Use the first candidate that meets the requirement, in the way that the surrounding code uses it.
Follow the rules of the project for a new dependency.

Write your own implementation only for a stated reason. Examples are a missing capability, a
license or security limit, and a dependency cost that is larger than the code.

## Check

For each new piece of general functionality, record the candidates that you checked and the
result. Each own implementation has its stated reason.
