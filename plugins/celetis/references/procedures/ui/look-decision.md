## The look decision

A look decision is each change to what a person sees on screen, or to how the screen behaves. It
includes a change whose look the issue already describes. The **kind** is the platform of the
product: web, mobile, desktop, or terminal. The **design document** is `DESIGN.md` at the project root, when it exists. `impeccable` reads and writes the same file.

The **brief** is one sentence that names the context in which each variant renders, for example
"the empty state of the list" or "the list with typical data". The session takes it from the issue
and the code, and shows it in step 1. It asks the maintainer no question about the brief. The brief
is not the brief of `shape`. On the whole-app path, the inventory of `<plugin>/references/procedures/ui/whole-app.md` takes the
place of the brief. On the world path, the first screen of `<plugin>/references/procedures/ui/visual-world.md` takes the place of
the brief.

- `specify` follows `<plugin>/references/procedures/ui/ui.md`, "The procedure" for each look decision.
- Only `specify` takes the column of a visual world (`<plugin>/references/procedures/ui/visual-world.md`).
- `bug` follows it when the maintainer answers that the fix needs a new look.
- A `bug` fix that restores a defined look, a regression too, builds no variants. Its evidence is
  the capture repro (`<plugin>/references/procedures/ui/captures.md`).

## The two paths

| Kind | A visual world | The whole app | A whole screen | A smaller change |
| --- | --- | --- | --- | --- |
| Web | `impeccable`: the direction round; hand-built on the ask of the maintainer, or when `impeccable` is missing | `impeccable`: the diagnosis and `generate` with the action `layout` on the shell (`<plugin>/references/procedures/ui/whole-app.md`); hand-built when `impeccable` is missing | `impeccable`: `generate` with the action `layout`; hand-built on the ask of the maintainer, or when `impeccable` is missing | `impeccable`: `generate`; hand-built on the ask of the maintainer, or when `impeccable` is missing |
| Mobile | `impeccable`: the direction round; hand-built when `impeccable` is missing | One look decision for each screen | Hand-built | Hand-built |
| Desktop | Hand-built world variants | One look decision for each screen | Hand-built | Hand-built |
| Terminal | Hand-built world variants | One look decision for each screen | Hand-built | Hand-built |

- "A whole screen or a smaller change" below puts a change in one of the columns.
- **The ask for hand-built variants.** On the web, a visual world, a whole screen, and a smaller
  change take the `impeccable` path. They take the hand-built path only when the maintainer asks for hand-built variants, or when `impeccable` is missing. The ask
  is a line with the word `hand-built` in the issue, in its newest `## Captured` record, or in a message of the
  maintainer in the session before step 3 starts. The session asks no question about the path, and
  step 1 shows the path. The whole web app takes the `impeccable` path, also after an ask, unless `impeccable` is missing. After such an ask, step 1
  says that the ask does not apply to the whole app. Mobile has a hand-built form of a
  visual world only when `impeccable` is missing.
- **An unattended session.** With `- unattended: yes` in the header of the session, `<plugin>/references/procedures/stop/unattended.md`, "The steps", gives the path and the pick for each kind.
- **A run that a chief reads.** With `- chief: yes` in the header, `<plugin>/references/procedures/stop/chief.md`, "The look decision", gives them.
- **The `impeccable` path** follows `<plugin>/references/procedures/design/design.md` for its check in step 1, and
  `<plugin>/references/procedures/design/pick.md` for its pick in step 3. It has one new variant, `1`: the locked card of the direction round or the accepted variant of `generate`. The
  maintainer picks it before the picker, the check, and the captures. A failed `impeccable` check
  acts as `<plugin>/references/procedures/design/design.md`, "Missing", says. The hand-built path is never a fallback that the session takes by
  itself, also not because of the CSP of a page. The one exception is a missing `impeccable` of that section.
- **The hand-built path** builds 3 new variants by default, 4 at most, and 2 at least, in step 3.
  The user uses them live, and picks one in step 7. On the web, it runs only "Can the session ask" of `<plugin>/references/procedures/design/design.md` and the tools check of `<plugin>/references/procedures/ui/captures.md`. When `impeccable` loads at the row "A hand-built variant", it also runs the item "The hook check" of `<plugin>/references/procedures/design/design.md`. The hand-built path needs no `PRODUCT.md`, no window browser, and no CSP bypass.
- On sub-shape A, on both paths, the variant `0` of today comes next to the new variants, and is
  not counted. The rule is in `<plugin>/references/procedures/ui/platform-rows.md`, "Where the variants live". The whole-app path has no `0` (`<plugin>/references/procedures/ui/whole-app.md`).

## A whole screen or a smaller change

The column of a visual world (`<plugin>/references/procedures/ui/visual-world.md`) takes a request for a new or replaced visual world, by its test of a world. The other columns keep the world. The whole-app column (`<plugin>/references/procedures/ui/whole-app.md`) takes a
change that revises the shell of a web app, or the arrangement of its screens as a whole. A whole screen
is a whole page, screen, or flow whose composition is open. It is a new screen, or an existing
screen that is redone as a whole. On the web, `generate` with the action `layout` gives its options. A section, card, step, or element inside an existing screen is
a smaller change, and `generate` gives its options. Each other change of several screens is one
look decision for each screen, and so is a whole-app revision of a kind other than web. Step 1 of
`<plugin>/references/procedures/ui/ui.md` shows the chosen path with the brief or the
inventory. A whole screen or a smaller change on mobile takes the hand-built path of that
procedure: `generate` is web only. A web change takes the hand-built path only when the maintainer asks for it
("The two paths"), or when `impeccable` is missing (`<plugin>/references/procedures/design/design.md`, "Missing").
