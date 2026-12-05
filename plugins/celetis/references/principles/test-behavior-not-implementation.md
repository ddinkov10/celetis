# Test behavior, not implementation

## Applies when

A task designs, changes, or reviews a behavioral verification check, or the code that such a check exercises.

## Rule

Derive the expected result from the requirement. Exercise the real behavior through its input
and observable result. Identify a change that breaks the required behavior and must make the
check fail. Keep the check independent of internal structure that can change while the caller
observes the same behavior.

Make a check pass by a change of the code, not of the check. A check is a test, a probe, a gate,
a lint or CI rule, or a Verify oracle, with its configuration and fixtures. A value of the product
code is no check, also when a check exercises it. A change makes a check easier to pass when it
does one of these:

- It loosens a threshold, a tolerance, a timeout, a timer, or an expected value.
- It removes, skips, or stubs a check or a step of it, or records a failure as information.
- It gives the code a special case for the input of the check, or reads the expected value
  from the check.

Each such change needs a source that requires it: the approved spec, the plan, or a
recorded maintainer decision. When a check contradicts the code, keep the check. Run it on the code
that the task asks for, and report the contradiction with its failing output. A review does not pass
such a change with no source.

Use verification probes, gates, or tests that the project permits. This rule does not authorize
a tracked test where the project prohibits one.

## Check

Show that a change which breaks the required behavior fails the check. An internal refactor
that preserves the caller-visible behavior must pass.

A review reports one line of its own, also when it finds nothing: `Check gaming: none`. Else
the line lists each change that made a check easier to pass, as `<file>:<line>, <source>` or
`<file>:<line>, no source`.
