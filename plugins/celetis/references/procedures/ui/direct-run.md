## A direct run

A run of `/celetis:prototype` with no issue does steps 1 to 8 of `<plugin>/references/procedures/ui/ui.md`, "The procedure". It takes the same two paths and the
same stops. On the web, the hand-built path needs the word `hand-built` in the request. On the
`impeccable` path, the check, `shape`, the structure round or `generate`, and the pick as a
terminal question follow `<plugin>/references/procedures/design/design.md` and
`<plugin>/references/procedures/design/pick.md`.

- "The tools check" of `<plugin>/references/procedures/ui/captures.md` checks only the capture tool.
- Variant `0` follows the same rule: it exists only on sub-shape A (`<plugin>/references/procedures/ui/platform-rows.md`, "Where the variants live").
- The research of step 2 follows `<plugin>/references/procedures/prior-art.md`. Its findings go in the hand-over.
  They take the place of `## Prior art` in steps 2 and 3, and in the prompt of `generate`.
- The prototype checkout is `<main>/.claude/worktrees/prototype-<slug>` on the branch
  `prototype/<slug>`. `<main>` is the main checkout.
- Commit each round on `prototype/<slug>` before its question (step 7).
- The captures of step 8 stay in `docs/superpowers/captures/` of that checkout. After step 8, give
  their paths. The run posts nothing and writes no record.
- After step 8, give the two removal commands, to run after the user stops the prototype:
  `git worktree remove <path>` and `git branch -D prototype/<slug>`.
- The whole-app path needs an issue: a direct run takes one look decision for each screen.
- The world path needs an issue in `specify`: a direct run takes the columns that keep the world,
  and step 1 says so (`<plugin>/references/procedures/ui/visual-world.md`).
