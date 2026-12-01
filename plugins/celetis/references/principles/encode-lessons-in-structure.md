# Encode lessons in structure

## Applies when

A mistake repeats, or the same corrective instruction is needed again.

## Rule

Record the mistake and the condition that lets it recur. Use a permitted type, interface,
validation rule, lint rule, or verification gate to reject that mistake. Keep a rule as text
when its correct use requires judgment that the structure cannot express.

Use a check that the project permits. This rule does not authorize a tracked test where the
project prohibits one.

When more than one structure can reject the mistake, choose the strongest that the project
permits. In order of strength, the first structure is an invalid state that cannot compile.
The second is a lint rule or a banned interface that fails the gate. The third is one
canonical helper, and the last is a runtime check. Agents copy the guard that the
surrounding code uses, so a weaker guard becomes the next template.

## Check

Show that the structural constraint rejects the recorded mistake. If the rule remains text,
record why its use requires judgment.

When more than one structure can reject the mistake, name the chosen structure. Show that
the project permits no stronger structure in the order of the rule.
