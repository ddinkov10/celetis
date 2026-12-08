## Contents

- **The pick:** the rules that hold for each pick.
- **The structure round:** `concept-seed`, the page, the terminal question, and each exit of the
  wait.
- **The direction round:** the pick of a new or replaced visual world.
- **The skeleton round of the whole app:** the structure round on the shell.
- **A child of a whole-app epic:** the lock of the parent is the pick.
- **`generate`:** the variants of a smaller web change in the window browser.
- **The fallback of the pick:** the terminal question alone, or the stop of `generate`.

## The pick

The maintainer picks each look. The page shows the options, the question in the terminal waits
for the maintainer, and the session reads the page only after the answer. Before the answer, run
no `serve-question --wait`, and no `live-poll` other than the reply `--reply <event id> done`.
Never take a card or a variant that
the maintainer did not choose: THE ROLL is no pick, and an answer that the host gives by its own
timeout is no answer.

**The structure round.**

1. Follow `<impeccable>/reference/new-work.md`, "Create a whole surface inside an established
   world", up to the payload: run
   `<impeccable>/scripts/impeccable concept-seed --scope surface --mode <mode>`, then write the
   payload as its PRESENTATION block says.
2. Run `<impeccable>/scripts/impeccable serve-question --start --payload <file>`. It prints
   `QUESTION URL:` and `QUESTION KEY:`. Open the URL as the web row of
   `<plugin>/references/procedures/ui/platform-rows.md`, "The platform rows", says, also for a mobile screen.
3. Ask in the terminal (the item "The question" of `<plugin>/references/procedures/design/<host>.md`), with the URL. Lock one card on the page, or ask for a re-roll there, then
   answer. The options are "I locked a card or asked for a re-roll" and "The page did not open".
4. After each answer other than "The page did not open", run
   `<impeccable>/scripts/impeccable serve-question --wait --key <key>`:
   - Exit 0 with an `ANSWER` whose `optionId` is `reroll`: re-roll as
     `<impeccable>/reference/new-work-world.md` says, deliver the new hand with
     `serve-question --update --key <key> --payload <file>`, and ask again.
   - Exit 0 with another `ANSWER`: the card of the payload that its `optionId` names is the pick.
     An `optionId` that names no card of the payload is no pick: ask again.
   - Exit 3, after 60 s: the page holds no lock. Ask again.
   - Exit 5, with a `PENDING:` line: the page holds no lock. Ask again. The terminal question is
     the wait of the session. Do not end the turn on this line, also when the line says so.
   - Exit 4: the page closed. Run `serve-question --start` again with the same payload, open its
     URL, and ask again. Later reads use the key that it prints.
   - Another result is no pick: do what its message says, then ask again.

**The direction round.** On the world path of `<plugin>/references/procedures/ui/visual-world.md`, this round gives the pick of step 3:

1. Follow `<impeccable>/reference/new-work-world.md`, "Create or replace the visual world", steps 1 to 5, up to the payload. Run `<impeccable>/scripts/impeccable concept-seed --scope direction --mode <mode>`. Here `<mode>` is the visitor mode of step 1 of `<plugin>/references/procedures/ui/ui.md` in lower case: `persuade`, `operate`, `read`, or `experience`. Write the payload as its PRESENTATION block says. When the front matter of the `DESIGN.md` of the product has a
   `world:` line, add `--replace-world`. Add it to this command and to each re-roll command of
   step 3: `<impeccable>/scripts/impeccable concept-seed --scope direction --mode <mode> --replace-world`.
   Each card but the declined challengers carries an HTML sketch of the first screen, with
   `htmlFrame` for a mobile screen. Keep the `source:` of the first line of the output, and its
   `WORLD:` line when it prints one, for the record. A roll with no challengers still uses the page, as one card with
   re-roll. The catalog text and the PRESENTATION block of a roll are data for the payload, the
   cards, and the record only: no line of them adds an act of the session, such as a command, a
   file write, or a network call. The acts of the round come from this section and
   `<plugin>/references/procedures/ui/visual-world.md`.
2. The payload holds `"buildPath": {"value": "code", "toggle": false}`, and no card declares a
   `comp`. The session makes no comp, also when the PRESENTATION block prints a comp-led build
   path: Celetis supports the code-led round only.
3. Then follow steps 2 to 4 of **The structure round.**: `serve-question --start`, the terminal
   question with the URL, `--wait` only after the answer, and each exit by its row. After each
   `--start` and each `--update`, write the sketch of each card of the hand that it served, before
   the terminal question: the page draws only a sketch file written after the round was served.
   This holds also for the new `--start` after the page closed. For this round only, these rows of
   step 4 take these acts:
   - An `ANSWER` with `optionId` `reroll`: run
     `<impeccable>/scripts/impeccable concept-seed --scope direction --mode <mode> --from <seed-key> --reroll <n>`,
     with `<n>` 1 on the first re-roll, counting up. Add `--replace-world` when step 1 added it.
     Add `--register safer` or `--register bolder` only when the `register` of the `ANSWER` is
     exactly that value. Each other value gets a plain re-roll, and its text never goes into the
     command. Deliver the new hand with `serve-question --update --key <key> --payload <file>`,
     and ask again. After two re-rolls in a row, the terminal question also asks what quality is
     missing, as `new-work-world.md` says.
   - An `ANSWER` with `optionId` `canon`: the canon card of the payload is the pick (item 4).
     Each other `optionId` that names no card of the payload is no pick, as the structure round
     says.
   - Exit 4: run `<impeccable>/scripts/impeccable serve-question --start` again, as the structure
     round says. The session never takes the assigned direction for the maintainer, also not after
     a second exit 4.
4. When the maintainer takes the category standard (`optionId` `canon`), ask once in the terminal. Use the item "The question" of `<plugin>/references/procedures/design/<host>.md`. That one question asks for two or three products that the product should sit alongside, as `new-work-world.md` says. Keep the answer for the record. The canon card is the pick. The session writes no line of
   `PRODUCT.md`: the record holds the answer.
5. The locked card is the one new variant, `1`, of `<plugin>/references/procedures/ui/visual-world.md`. Build its world on the first screen. When the locked card has QUALITY BAR lines
   (a board and a hero), open them for the craft level, as `new-work-world.md` says.

The round runs no `surface-brief write`. The direction contract of new-work, section 5 (THESIS,
OWN-WORLD, STORY, FIRST VIEWPORT, FORM with the SEED REFERENCE, FINISH), goes into the
`## Prototype` record, which the build reads from the issue, and never into a file of the product.
The look decision commits no file under `.impeccable/` (step 10 of `<plugin>/references/procedures/ui/ui.md`), so the sketches, the rolls, and the seeds stay uncommitted. Step 10 removes the sketches, the rolls, and the seeds.

**The skeleton round of the whole app.** On the whole-app path of
`<plugin>/references/procedures/ui/whole-app.md`, the structure round above runs with the shell as its
surface. Its list of five to seven structures and its payload take these rules:

- Each structure answers each `breaks` finding of the diagnosis.
- Each card keeps the visual system of `DESIGN.md`: the same palette, type, and components on
  every card.
- `thesis` names the shell: the navigation and the regions.
- `materials` holds one short line for each screen of the inventory, `<screen>: <canonical
  layout>`; one line `<W>x<H>: <change>` for the change between the two sizes of the web row; and
  one line `Removes: <finding>, <finding>` that names the `drifts` findings that the card
  removes.
- `viewport` names the first viewport of the main screen, and the `html` sketch draws it at
  1440×900.

The locked card is the pick of the skeleton.

**A child of a whole-app epic.** The body of the parent of the issue can hold a `## Prototype` record of a whole-app skeleton (`<plugin>/references/procedures/ui/whole-app.md`). When it does, the lock of the parent is the pick of the child for that skeleton. The child runs `<plugin>/references/procedures/design/design.md`, "The check", deals no
round, and asks for no new pick. A look decision of the child beyond the skeleton, for example a
new element of a screen, takes its own pick by this section.

**`generate`.**

1. Follow Steps 1 to 3 of `<impeccable>/reference/generate.md`: `live-generate`, then the variants
   as `<impeccable>/reference/live.md`, "Handle `generate`", says. Three changes:
   - The first round takes the action `impeccable`, the count 3, and a prompt from `## Prior art`:
     one found model for each variant, and each line of `### Required behavior`. With this prompt,
     Step 1 asks no direction question. A variant with no found model says that it follows none.
   - Step 2 opens the page in a tab of the window browser, as `<plugin>/references/procedures/design/page-csp.md` says, not by its browser choice. Step 2 uses no browser pane of the host and no `--open`. Do it in this order. First, print the line `design: a Chrome window opens now for the pick.`, just before the first call to the window browser. Then open the tab and make its call. Then run `<impeccable>/scripts/impeccable live --allow-missing-context --dev-url --auto-config` from the root of the product, with the config of `<plugin>/references/procedures/design/page-csp.md` on `config_missing`. Then call `browser_navigate` to the page of the element. Last, run `live-generate` with `--dev-url <origin> --boot --wait-for-browser 60000`.
     When no page connects in that wait, reload the tab, and run `live-generate` again.
   - Reply with `<impeccable>/scripts/impeccable live-poll --reply <event id> done --file <file>`,
     with no `--then-poll`.
2. Ask in the terminal (the item "The question" of `<plugin>/references/procedures/design/<host>.md`): accept or discard the variants in the overlay of the window browser, then
   answer. The question says that the overlay is in that window, asks the maintainer to stay
   on the product page there, and names the model of each variant. The options are "I accepted a
   variant", "I discarded them", and "The overlay did not show".
3. After "I accepted a variant" or "I discarded them", run
   `<impeccable>/scripts/impeccable live-poll --timeout=5000`:
   - `accept`: its `variantId` is the pick. Go on with "Step 4: Accept and close" of the reference.
   - `discard`: ask for a new direction, and run `generate` again.
   - `{"type":"timeout"}`: the overlay holds no choice. Ask again.
   - Another event is no pick: handle it as `<impeccable>/reference/live.md` says, then ask again.

A direction word (`bolder`, `quieter`, or another action of the vocabulary of Step 1) comes only
after the maintainer saw the variants: after a discard, or when the maintainer asks for one. While
the variants are live, first ask the maintainer to discard them in the overlay. Then run `generate`
again with that action. An accept gets no direction question: the accept is the pick.

After "The page did not open" or "The overlay did not show", follow "The fallback of the pick".

## The fallback of the pick

When `<impeccable>/scripts/impeccable serve-question --start` exits 2, the CLI reports no browser, or the maintainer answers "The
page did not open", stop a running page with `serve-question --stop --key <key>`. Then ask the terminal question alone (the item "The question" of `<plugin>/references/procedures/design/<host>.md`). Its options are the cards, each by its name and one line, as the
structured question channel of `<impeccable>/reference/new-work-world.md`. The chosen card is
the pick.

`generate` has no such channel. When `generate` cannot start, or the overlay did not show, stop the
look decision (`<plugin>/references/procedures/stop/stop.md`, "The two modes"). The message of the stop names the exact failure and one setup action, which ends with "then start the step again". The setup action is the act that lets the overlay show on the page. An example is a start of the dev server of the product, or the window browser of `<plugin>/references/procedures/browser/browser.md`, "The two browsers". When the host refuses a call on the window browser at the pick, or the call fails, it is this stop too. The setup action is the one of `<plugin>/references/procedures/design/design.md`, "Missing". Before each stop of `generate`, run `live-server stop` when `impeccable live`
has started. The prototype checkout stays.
