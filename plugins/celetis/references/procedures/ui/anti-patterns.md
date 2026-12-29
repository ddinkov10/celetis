## Anti-patterns

A step number in this file is a step of `<plugin>/references/procedures/ui/ui.md`, "The procedure".
With `- chief: yes` in the header of the session, `<plugin>/references/procedures/stop/chief.md`, "The look decision", replaces three items. They are the items on the live variants, the live opening, and a capture before the pick.

- **Variants that differ only in colour or copy.** That's a tweak, not a prototype. Real variants disagree on a named axis, and two such variants count as one (step 3).
- **A variant named "Option 1".** The name of a variant names its direction.
- **A padded set.** A set that keeps a converged variant to reach 3 is weaker than two truly distinct directions: cut it (step 3).
- **Sharing too much code between variants.** A shared `<Header>` is fine; a shared `<Layout>` defeats the point. Each variant should be free to throw out the layout.
- **Wiring variants to real mutations.** Read-only prototypes are fine. If a variant needs to mutate, point it at a stub: the question is "what should this look like", not "does the backend work".
- **Promoting the prototype directly to production.** The variant code was written under prototype constraints (no tests, minimal error handling). Rewrite it properly when you fold it in.
- **A text or ASCII list of options in place of the live variants, on the hand-built path.** The maintainer uses the live variants, and the table of step 7 comes with them. The terminal question of `<plugin>/references/procedures/design/pick.md`, "The fallback of the pick", is no such list: it is the question channel of `impeccable`.
- **A sketch or a variant that skips its check of the craft floor.** See `<plugin>/references/procedures/design/design.md`, "The craft floor".
- **Variants before the brief or before the research.** Step 1 and step 2 come first.
- **A state switch or a state parameter.** Each variant renders in the context of the brief, from live data or a fixture (`<plugin>/references/procedures/ui/platform-rows.md`, "Where the variants live").
- **A picker that the product theme styles.** The picker is chrome (`<plugin>/skills/prototype/PICKER.md`, "Celetis rules").
- **A variant `0` that the session rewrites, restyles, or fixes.** Variant `0` is the code of the trunk, unchanged, or the comparison is false. A problem of today goes into the hand-over as a finding of today.
- **A direction question before the first variants.** The first `generate` round takes its direction from the research (`<plugin>/references/procedures/design/pick.md`, "The pick").
- **A table that pre-picks a variant.** The table sells each variant honestly; the one recommendation comes after it (step 7).
- **A question for the pick before the user could use the variants, on the hand-built path.** The pick comes after the live opening.
- **A forced form for a free-text answer.** The session keeps a free-text answer verbatim, and asks one follow-up question only when it cannot tell the variant or the part (step 7).
- **A second pick after an `impeccable` lock or accept.** The lock or the accept is the pick.
- **A look that the session chose.** The maintainer picks each look. THE ROLL, a recommended variant, and an answer that the host gives by its own timeout are no pick. With `- unattended: yes` in the header of the session, `<plugin>/references/procedures/stop/unattended.md` replaces this rule. With `- chief: yes`, a pick of the chief that `<plugin>/references/procedures/stop/check.md` accepts is a pick too.
- **A capture before the pick.** The captures come after the pick, on both paths (step 8).
- **A diagnosis that fixes.** The diagnosis changes no file of the product, and runs no "Apply" of the `layout` command (`<plugin>/references/procedures/ui/whole-app.md`).
- **A shell variant that changes the visual world.** Each variant of the shell of the whole app keeps the color, the type, and the components of `DESIGN.md`.
- **A question about the inventory.** The session takes the inventory from the code and `AGENTS.md` (`<plugin>/references/procedures/ui/whole-app.md`).
- **A capture on a branch.** The captures go on the issue as attachments.
- **A capture that shows a secret.** Its view gets example data.
- **A capture comment with a `## ` first line.** Its first line is one of the plain lines of `<plugin>/references/procedures/ui/captures.md`.
