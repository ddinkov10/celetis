## The design document after the build

The design document task of a plan whose `## Prototype` record is on the world path
(`<plugin>/references/procedures/ui/visual-world.md`) runs this section, after the design
review. The implementer of the task runs it, on either flow.

- **On web and mobile.** Invoke `impeccable` as the item "The check" of `<plugin>/references/procedures/design/<host>.md` says. Then run `document` by its reference, `<impeccable>/reference/document.md`, in scan mode, from the root
  of the product. Its answers come from the approved spec, and the task asks the maintainer no
  question of `document`. For an existing `DESIGN.md`, the choice is "overwrite", because the
  spec replaces the world. The qualitative language of its Step 3 is the locked card and the
  direction contract of the `## Prototype` record. When `document` still stops for an answer that
  this list does not give, take the hand-written path below, and the report says so.
- **The check of the tokens.** After the run, each color and font token of the built token or theme
  source occurs in the front matter of `DESIGN.md`. When a color token or a font token of that
  source is missing there, for example after a thin scan of a native theme file, write it there by
  hand from that source, and the report names each token that the task wrote by hand.
- **The commit.** After a full run of `document`, the task commits `DESIGN.md` and
  `.impeccable/design.json` in one commit that references the issue. This is the only place where
  a lane commits `.impeccable/design.json`. On the hand-written path, the task commits only
  `DESIGN.md`, in one commit that references the issue: first it restores a tracked
  `.impeccable/design.json` to its committed state, and removes an untracked one. Before the task
  ends, remove each other untracked file that it wrote under `.impeccable/`, so that
  `git status --porcelain` shows none of them.
- **A replaced seeded world.** When the `## Prototype` record says that the direction round
  replaced a seeded world, the task tells `document` that this world replaced the seeded one.
  After the run, `DESIGN.md` has no `world:` line, and `.impeccable/design.json` has no
  `seededFrom` key. The task removes a line or a key that stays, and the report names it. On the
  hand-written path, the hand-written `DESIGN.md` has no `world:` line, and the report names a
  tracked `.impeccable/design.json` that still holds `seededFrom`.
- **The hand-written path.** On desktop and terminal, and when the skill or `document` is missing
  at build time, write `DESIGN.md` by hand from the built code: in the sections of the existing
  `DESIGN.md`, else in the eight canonical sections of `document` (Overview, Colors, Typography,
  Layout, Elevation & Depth, Shapes, Components, Do's and Don'ts), with token front matter. The
  report says that `document` did not run, and names a tracked `.impeccable/design.json` that the
  task did not refresh.
- **A new run** of the task after an interruption writes `DESIGN.md` again from the same build,
  and commits only a non-empty diff.
