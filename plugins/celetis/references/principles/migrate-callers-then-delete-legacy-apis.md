# Migrate callers, then delete legacy APIs

## Applies when

A change replaces an interface, and both of these facts hold. No external user depends on the
backward compatibility of the old interface. The project can take a coordinated breaking change.

## Rule

Move each caller to the new interface. Then delete the old interface and its compatibility code.
No fallback, shim, alias, or migration path stays. Change the checks so that they assert the new
contract. Delete each check that protects only the old implementation.

Aim for the verified end state, not for a smooth intermediate state. An intermediate break is
acceptable when you plan it, limit its scope, and can reverse it. Declare where a break is
acceptable. Keep the checks of the touched parts active during the move. Run the full static and
runtime checks at the end.

## Check

A search finds no caller of the old interface and no compatibility code. The checks assert the
new contract, and the full checks pass at the end state.
