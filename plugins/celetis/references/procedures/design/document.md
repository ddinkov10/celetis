## The design document after the build

The design document task of a plan runs this section, after the last design task of the plan. On
desktop and terminal, it runs after the build tasks. The implementer of the task runs it, on either
flow.

- **The condition.** Outside the world path (`<plugin>/references/procedures/ui/visual-world.md`),
  first run `<plugin>/references/procedures/design/extract.md`, "The diff test". When the lane diff
  adds or changes no token and no UI component, make no change and no commit.
  Outside the world path, when the root of the product has no `DESIGN.md`, write none. The report names
  `/impeccable document` as the act of the maintainer.
- **On web and mobile.** Invoke `impeccable` as the item "The check" of `<plugin>/references/procedures/design/<host>.md` says. Then run `document` by its reference, `<impeccable>/reference/document.md`, in scan mode, from the root
  of the product. Ask the maintainer no question of `document`. These changes apply:
  - "When to run": for an existing `DESIGN.md`, the choice is "merge" outside the world path. On
    the world path, it is "overwrite", because the spec replaces the world.
  - Step 3: on the world path, its qualitative language is the locked card and the direction
    contract of the `## Prototype` record. Outside it, keep the language of the existing
    `DESIGN.md`. For a new token or component, take the language from the spec and its
    `## Prototype` record. Also use the named rules of `DESIGN.md`.
  - Step 5: show nothing and offer nothing. The report names each changed section.
  - The `world:` line and the `seededFrom` key stay as the reference says. "A replaced seeded
    world" below keeps its rule.
  - When `document` still stops for an answer that this list does not give, take the hand-written
    path below. The report names the question.
- **The check of the tokens.** After a full run of `document`, each color and font token of the built token or theme
  source occurs in the front matter of `DESIGN.md`. When a color token or a font token of that
  source is missing there, for example after a thin scan of a native theme file, write it there by
  hand from that source, and the report names each token that the task wrote by hand.
- **The commit.** After a full run of `document`, the task commits `DESIGN.md` and
  `.impeccable/design.json` in one commit that references the issue. On the hand-written path, the task commits only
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
- **The hand-written path.** Take this path on desktop and terminal, and when the skill or
  `document` is missing at build time. Outside the world path, merge the changed tokens and
  components into the sections and the token front matter of `DESIGN.md`. On the
  world path, write `DESIGN.md` by hand from the built code. Use the sections of the existing
  `DESIGN.md`, else the sections of `<impeccable>/reference/document.md`,
  "The markdown body: eight sections (canonical order)". Add token front matter.
- **A new run** of the task after an interruption writes `DESIGN.md` again from the same build,
  and commits only a non-empty diff.
- **The report.** The first line of the task report is below. `design.json not refreshed` names
  a tracked `.impeccable/design.json` that the hand-written path restored.

  `Design document: <document | hand-written: <the cause> | no change: <the reason>>; diff read: <each file | none>; decision: <each token or component | none>; sections changed: <each | none>; tokens written by hand: <each | none>; act of the maintainer: </impeccable document | none>; design.json not refreshed: <the path | none>`
