# UI Prototype

A UI prototype answers a look decision on the real screen. `impeccable` gives the options of a
new or replaced visual world of a web or mobile product, of a whole web or mobile screen, and of
a smaller web change, and the maintainer picks one on its page or
its overlay. Where `impeccable` has no variant source, or when the maintainer asks for them on the
web, the prototype builds **live variants** by hand ("The two paths"). Each variant renders in the
context of the **brief**, at each size of the platform row, behind the picker of
`<plugin>/skills/prototype/PICKER.md`. The maintainer uses the variants live and picks one.
The captures come after the pick, go on the issue, and stay after the landing.

If the question is about logic or a state model, this is the wrong branch. Use `<plugin>/skills/prototype/LOGIC.md`.

## Contents

- **The look decision:** what a look decision, the brief, and the design document are, and which
  steps follow the procedure.
- **The two paths:** the `impeccable` path and the hand-built path, by kind and size of change, and
  the ask for hand-built variants on the web.
- **The platform rows:** the live use, the switch, the sizes, the capture of each kind, and the keys.
- **Where the variants live:** the prototype checkout, and the two sub-shapes.
- **The procedure:** the ten steps, from the brief to the cleanup.
- **The visual world:** the test of a world, the first screen, the direction round, the
  hand-built world variants, the record, and the build.
- **The whole app:** the inventory, the diagnosis, the skeleton, the record, the rollout, and a
  child of a whole-app epic.
- **Captures:** the tools check, the hide of the picker, the file, the look before the post, the
  post, and the build beside the pick.
- **A direct run:** a run of `/celetis:prototype` with no issue.
- **Anti-patterns:** the results that fail a prototype.

## The look decision

A look decision is each change to what a person sees on screen, or to how the screen behaves. It
includes a change whose look the issue already describes. The **kind** is the platform of the
product: web, mobile, desktop, or terminal. The **design document** is `DESIGN.md` at the root of
the product, when it exists. `impeccable` reads and writes the same file.

The **brief** is one sentence that names the context in which each variant renders, for example
"the empty state of the list" or "the list with typical data". The session takes it from the issue
and the code, and shows it in step 1. It asks the maintainer no question about the brief. The brief
is not the brief of `shape`. On the whole-app path, the inventory of "The whole app" takes the
place of the brief. On the world path, the first screen of "The visual world" takes the place of
the brief.

- `specify` follows "The procedure" for each look decision.
- Only `specify` takes the column of a visual world ("The visual world").
- `bug` follows it when the maintainer answers that the fix needs a new look.
- A `bug` fix that restores a defined look, a regression too, builds no variants. Its evidence is
  the capture repro ("Captures").

## The two paths

| Kind | A visual world | The whole app | A whole screen | A smaller change |
| --- | --- | --- | --- | --- |
| Web | `impeccable`: the direction round; hand-built on the ask of the maintainer | `impeccable`: the diagnosis and the structure round on the shell ("The whole app") | `impeccable`: the structure round; hand-built on the ask of the maintainer | `impeccable`: `generate`; hand-built on the ask of the maintainer |
| Mobile | `impeccable`: the direction round | One look decision for each screen | `impeccable`: the structure round | Hand-built |
| Desktop | Hand-built world variants | One look decision for each screen | Hand-built | Hand-built |
| Terminal | Hand-built world variants | One look decision for each screen | Hand-built | Hand-built |

- `<plugin>/references/procedures/design.md`, "A whole screen or a smaller change", puts a change in one
  of the columns.
- **The ask for hand-built variants.** On the web, a visual world, a whole screen, and a smaller
  change take the hand-built path only when the maintainer asks for hand-built variants. The ask
  is a line with the word `hand-built` in the issue, in its newest `## Captured` record, or in a message of the
  maintainer in the session before step 3 starts. The session asks no question about the path, and
  step 1 shows the path. The whole web app takes the `impeccable` path, also after an ask: step 1
  then says that the ask does not apply to the whole app. Mobile has no hand-built form of a
  visual world.
- **The `impeccable` path** follows `<plugin>/references/procedures/design.md`: its check in step 1, and
  its pick in step 3. It has one new variant, `1`: the locked card or the accepted variant. The
  maintainer picks it before the picker, the check, and the captures. A failed `impeccable` check
  stops the look decision. The hand-built path is never a fallback that the session takes by
  itself, also not because of the CSP of a page.
- **The hand-built path** builds 3 new variants by default, 4 at most, and 2 at least, in step 3.
  The user uses them live, and picks one in step 7. On the web, it runs only "Can the session ask"
  of `<plugin>/references/procedures/design.md` and the tools check of "Captures": it needs no
  `PRODUCT.md`, no window browser, and no CSP bypass.
- On sub-shape A, on both paths, the variant `0` of today comes next to the new variants, and is
  not counted ("Where the variants live"). The whole-app path has no `0` ("The whole app").

## The platform rows

The platform row of a kind gives the live use, the switch of the variant, the sizes of the check,
and the form of the capture.

| Kind | Live use | Variant switch | Sizes | Capture |
| --- | --- | --- | --- | --- |
| Web | The browser pane of the host, else the default browser | `?v=<key>` and the picker of `<plugin>/skills/prototype/PICKER.md` | 1440×900 and 375×812 | A PNG screenshot from the background browser (`<plugin>/references/procedures/browser.md`, "The two browsers") |
| Mobile | A simulator or an emulator | The launch argument `--prototype-variant <key>` and the overlay of `<plugin>/skills/prototype/PICKER.md`, "Mobile and desktop" | A small phone near 375×667 points or 360×640 dp, and a large phone near 430×932 points or 412×915 dp | A screenshot of the simulator or the emulator |
| Desktop | The app window | The launch argument `--prototype-variant <key>` and the overlay of `<plugin>/skills/prototype/PICKER.md`, "Mobile and desktop" | The smallest window that the app allows (800×600 when it sets no minimum), and 1920×1080 | A window screenshot |
| Terminal | A terminal pane | The forms of `<plugin>/skills/prototype/PICKER.md`, "The terminal" | 80×24 and 160×48 (columns×rows) | A VHS tape: `Screenshot` writes a PNG of still output, and `Output` writes a GIF of moving output |

- A variant key is `0` or `1` to `N`, by `<plugin>/skills/prototype/PICKER.md`, "Celetis rules". `0` is
  **Today**: the screen as the trunk has it. It exists only where "Where the variants live" says.
  `1` to `N` are the new variants. A missing, unknown, or out-of-range value of the switch opens
  on `1`, also the value `0` when the prototype has no `0`.
- The `AGENTS.md` of the product names its kind and each difference from the default row, for
  example a tablet size. When the page itself uses a key of the picker, `AGENTS.md` names the
  replacement key.
- When `AGENTS.md` names no kind, take the kind from the code, and show it in step 1.
- A product with two kinds, for example a web app and a mobile app, uses the row of the screen that
  the change touches.
- A mobile size is the simulator or emulator device that is closest to it.
- A VHS tape sets the terminal size with `Set Columns` and `Set Rows`. These two do not combine
  with `Set Width` or `Set Height`.
- The desktop row has no checked source. The first product of the desktop kind checks it and names
  each difference in its `AGENTS.md`.

## Where the variants live

The variants live in the prototype checkout: the branch `prototype/<n>-<slug>`, never the lane
branch (`<plugin>/docs/issue-tracker.md`, "Branches, PRs, merge"). The prototype uses live data
where the product can give it, as its `AGENTS.md` says. When real use cannot reach the context of
the brief, a fixture of the prototype makes it. The prototype has no `?state=` parameter, also not
a hidden one.

From the lane worktree, `git worktree add -b prototype/<n>-<slug>
<main>/.claude/worktrees/prototype-<n>-<slug>` checks out the prototype (`<main>` is the main
checkout). Install there what the dev server of the project needs. A capture script is committed
with the variants; install a tool that such a script needs with no change to a tracked file.

- **Sub-shape A: an existing screen hosts the variants (preferred).** The variants render on the
  route, window, screen, or command that already exists. Its data, its parameters, and its auth
  stay; only the rendering changes. A new section, card, or step inside an existing screen is
  sub-shape A too. A variant next to the real header, the real navigation, and real data shows the
  problems that an empty screen hides. Sub-shape A also hosts the variant `0`, **Today**, on both
  paths: the existing screen with the code of the trunk, unchanged (step 3).
- **Sub-shape B: a new throwaway screen (last resort).** Use it only when no existing screen can
  host the thing. Follow the routing or navigation convention of the project, and put the word
  `prototype` in the path or the name. Sub-shape B has no variant `0`, because a new screen has no
  today.

The captures go in `docs/superpowers/captures/` of the prototype checkout. Git ignores that
folder, so no branch holds a capture.

## The procedure

Do the steps in this order. The build of the variants starts after step 2. On the whole-app path,
"The whole app" changes steps 1, 3, 4, 5, 8, and 9, and puts the diagnosis between step 1 and
step 2. On the world path, "The visual world" changes steps 1, 3, 7, and 9.

1. **The brief and the row.** Take the kind and its row from `AGENTS.md` or the code, and the path
   from "The two paths". Then run the checks of `<plugin>/references/procedures/design.md`: "The check"
   and "Can the session ask" on the `impeccable` path, and "Can the session ask" on the hand-built
   path. A failed check is the stop that the file names. On the `impeccable` path, run `shape`
   only for its discovery questions, without its states question, and for the brief of `shape`.
   Skip its Phase 2, the direction or the concept choice of `<impeccable>/reference/new-work.md`:
   the structure round or `generate` of step 3 gives the options. The "States and ranges" part of
   the brief of `shape` is no list that the prototype renders. Write the brief by "The look
   decision", from the issue and the code, on both paths. Read `DESIGN.md` when it exists. Run the
   tools check of "Captures". Show the path, a whole screen or a smaller change on the `impeccable`
   path, the brief, the kind, and the row to the user. Ask no question about the brief or the path.
   If anything else is unclear or the user must make a decision, ask about that point and wait for
   the answer. Otherwise, continue without a follow-up question.
2. **The research.** In `specify` or `bug`, add the guidelines of the platform to the
   `## Prior art` section that the step wrote (`<plugin>/references/procedures/prior-art.md`, "What to find"), with
   no second search for the same problem. For a look decision of a new problem, add its findings to the same
   section. For a look decision that adds or changes a UI component, follow
   `<plugin>/references/procedures/component-research.md`: its findings go to the same section, with no
   second search of a component that the section already covers. On the hand-built path, each
   variant follows a pattern that the research found, and keeps each line of
   `### Required behavior`. When the research found none, the variant says so and names the source
   of its idea. Step 2 is complete when its findings are in `## Prior art`: when a child agent does
   the research, wait until it returns. Then show the maintainer the models and the lines of
   `### Required behavior` in one short message, with no question.
3. **The variants.** Start only when step 2 is complete: no variant, no baseline element, and no
   `generate` round comes before it. Use the component library and the styles of the project, and
   keep the data reads above the variants, so only the rendering changes. Each variant renders on
   the real screen in the context of the brief.
   - **A whole screen on the `impeccable` path.** Run the structure round and its pick by
     `<plugin>/references/procedures/design.md`, "The pick". The locked card is the one new variant,
     `1`. Build its structure on the real screen, in the context of the brief.
   - **A smaller web change.** The prototype shows the real screen. When the change adds an
     element, its first rendering is the target of `generate`: it follows the strongest found model
     and keeps each line of `### Required behavior`. Run `generate` on the element and its pick by
     "The pick" of the same file. The accepted variant is the one new variant, `1`.
     The overlay is the only review channel before the accept: make no capture before it.
   - **The hand-built path.** On this path, build the set of new variants by these rules:
     - **The count.** Build 3 new variants by default, 4 at most, and 2 at least. More dilute the
       comparison.
     - **The name and the axis.** Each new variant has a key, a name that names its direction (for
       example "Quiet", "Editorial", or "Dense", never "Option 1"), and a named axis: layout,
       density, personality, motion, or interaction model. No two variants take the same position
       on one axis. Two variants that differ only in color or copy count as one: replace one of
       them with a real alternative. List the names and the axes before you write the code of a
       variant.
     - **The pattern.** Each new variant follows a pattern that the research of step 2 found, and
       keeps each line of `### Required behavior`.
     - **The craft bar.** Each new variant meets the craft floor of
       `<plugin>/references/procedures/design.md`, "The lane points". The motion values come from
       `DESIGN.md` and `impeccable`. Animate `transform` and `opacity` where you can, set the
       correct `transform-origin`, and handle reduced motion. Each new variant keeps the rules of
       `DESIGN.md`, or its cost names the rule that it changes. A terminal variant meets the rule of
       `<plugin>/skills/prototype/PICKER.md`, "The terminal", in place of the craft floor.
     - **It fully works.** Each new variant has real interactions and realistic content of the
       product: no dead button, no lorem ipsum, and no part that the user must imagine.
     - **Cut what converged.** When two variants converge during the build, cut one, and name the
       cut in the hand-over of step 7. When a cut leaves fewer than 2 new variants, build a
       replacement.
   - **The variant of today.** On sub-shape A, on both paths, the variant `0` renders the existing
     screen with the code of the trunk, unchanged, with the same data reads as the other variants,
     in the context of the brief. The prototype adds only the switch around it. Variant `0` is not
     a pattern, and it has no cost. When the context of the brief does not exist on the screen
     today, `0` shows the screen as a person first sees it with typical data, and the hand-over
     says that the context does not exist today.
4. **The picker.** Render the picker or the form of the row, by
   `<plugin>/skills/prototype/PICKER.md`, on every path, also with one item: the `impeccable` path
   with no `0` (sub-shape B, or the whole app) has only the item `1`. The item `0` comes first when
   the prototype has it, and a URL with no `v` opens on `1`, as
   `<plugin>/skills/prototype/PICKER.md`, "Celetis rules", says. The swap of a variant is instant
   and re-mounts the variant. `R` replays when a variant has motion. The picker shows only
   the names: the axis, the pattern, and the cost go into the table of step 7.
5. **The check.** Open each variant at each size of the row, in the context of the brief. Check
   keyboard use: the focus order, a visible focus, and each action with keys. Check the craft bar of
   step 3, a clean console on the web, and each interaction of the variant. Fix what the check
   finds in a new variant. Check variant `0` only for the view, and fix nothing in it. A problem of
   today that the check finds goes into the hand-over as a finding of today. Make no capture in
   this step. On the web, the check runs in the background browser
   (`<plugin>/references/procedures/browser.md`, "The two browsers"). A page that asks for a sign-in
   follows `<plugin>/references/procedures/browser.md`, "A page behind a sign-in".
6. **The live opening.** Start the prototype with one command, and open it as the row says. On the
   web, open the browser pane of the host when the session has one, else the default browser:
   `open <url>` on macOS, `xdg-open <url>` on Linux, `cmd /c start "" "<url>"` on Windows. Give
   the URL and the keys of the picker too. For a terminal program, give the command with its switch
   values.
7. **The hand-over and the pick.** First commit the round on the prototype branch, with a message
   that references `#<n>`. Then give the live opening and the keys.
   - On the `impeccable` path, the lock or the accept of step 3 is the pick. Give the locked card
     or the accepted variant, and ask for no second pick. Variant `0` adds no pick. After the
     accept of `generate`, `1` is the accepted code, and `0` is the component of the trunk next to
     it. A maintainer who prefers today asks for a new round, or rejects the design.
   - On the hand-built path, give one table, then the recommendation, then the question:
     - **The table.** Give one row for each new variant, in this table:

       | Key | Variant | Axis | Pattern | When it is the right choice | Its cost |
       | --- | --- | --- | --- | --- | --- |

       The table sells each variant honestly and pre-picks none. `0` has no row: name it as the
       baseline, with no recommendation for it, and give each finding of today of step 5.
     - **The recommendation.** After the table, recommend one new variant. Give a reason from the
       product, its personality and how often a person uses the part, not from the look alone. Name
       each cut of step 3.
     - **The question.** Ask by `<plugin>/references/procedures/design.md`, "Claude Code" and
       "Codex". Question 1 is "Which variant?", with one option for each new variant by its key and its name.
       The recommended variant comes first, with "(Recommended)" at the end of its label. Question 2
       is "Build it, or riff on it?", with the options "Build this variant" and "Riff: a new round
       around this variant". Ask the two questions in one ask when the host part says that its
       question tool takes two. Else ask them one after another: question 2 comes only after an
       option of question 1.

   On the hand-built path, act on each answer of the question by this table:

   | The answer | The act |
   | --- | --- |
   | An option of question 1, and "Build this variant" | The pick is that variant. Go on with step 8. |
   | An option of question 1, and "Riff: a new round around this variant" | A new round around that variant ("The riff" below). |
   | Free text for question 1, and "Riff: a new round around this variant" | When the free text names one variant, a new round around that variant ("The riff" below). Else one follow-up question. |
   | An option of question 1, and free text for question 2 | Read the free text with the option, by the rows of free text below. |
   | Free text that names variants, parts, or Today ("1 with the list of 3", "0") | A build answer. Keep it verbatim, and ask no second question. A pick of Today alone keeps the look of the trunk: the verdict says so, and the build folds in no variant. |
   | Free text that asks for a new round around a key ("riff 2") | A new round around that variant. |
   | Free text that asks for a new direction in words, with no key | A new round by step 3 with that direction, then steps 4 to 7 again. No variant carries over. |
   | Free text from which the session cannot tell the variant or the part | One follow-up question. When its answer still names none, ask the question of the pick again. |
   | An answer and another request | Act on the answer, then do the other request as usual. |
   | An unrelated request while the question is open | Do it as usual. The question stays open. |
   | An answer that the host gives by its own timeout | No answer: ask again. |

   **The riff.** On the hand-built path, keep the prototype checkout and the commit of the round.
   The riffed variant moves, unchanged, to key `1`. The new round adds 2 or 3 new variants around it
   by step 3, 4 at most in the round. `0` stays `0`. Each round is committed on the prototype branch
   before the next round starts. The record names a variant by its round and its key, and names the
   key of the riffed variant in the round before. Then do steps 4 to 7 again.

   On the hand-built path, a session that cannot ask stops as
   `<plugin>/references/procedures/design.md`, "Can the session ask", says.
8. **The captures.** Make no capture before the pick, on both paths. After the pick, the build
   answer of step 7 or the lock or the accept of step 3, capture the picked variant, or each variant
   that a free-text answer names. Capture `0` too when the prototype has it. A pick of Today alone
   captures only `0`. Make one capture at each size of the row, and post them in one comment, `0`
   first, as "Captures" says. Hide the picker or the overlay of step 4 for each capture, on the web
   as "Captures" says: the alt text names the variant, and the record of step 9 describes it. On
   the web, the captures run in the background browser
   (`<plugin>/references/procedures/browser.md`, "The two browsers"). A page that asks for a sign-in
   follows `<plugin>/references/procedures/browser.md`, "A page behind a sign-in".
9. **The record.** Write the `## Prototype` section of the spec or of the root-cause report
   (`<plugin>/docs/issue-tracker.md`, "What lives on the issue"):
   - the question and the path;
   - the kind and each difference from its default row;
   - the brief;
   - the branch, and the commit of each round;
   - when the prototype has variant `0`, that variant and its captures;
   - on the hand-built path, the table of each round, and the recommendation and its reason;
   - each cut variant;
   - for the structure round, each dealt card with its name, its `kind`, and one line, and the
     locked card;
   - for `generate`, the accepted variant and each tuning of `generate`;
   - on the hand-built path, each answer of the pick, verbatim: both questions and any free text,
     with each variant named by its round and its key;
   - the link of each capture comment, and each capture with example data;
   - the verdict and its reason. On the `impeccable` path, the verdict is the lock or the accept of
     the maintainer.
10. **The cleanup.** Stop the prototype. The rounds are already committed (step 7). Commit any
    capture script with a message that references `#<n>`, push the branch, and remove the checkout
    with `git worktree remove` (`<plugin>/docs/issue-tracker.md`, "Branches, PRs, merge").
    Commit no file that the look decision wrote under `.impeccable/`. Before the removal of the
    checkout, remove each such untracked file, so that `git status --porcelain` shows none of
    them. The build of the lane folds the chosen variant into the real code. It writes the variant
    again under the rules of production code.

## The visual world

The world path is the look decision of a change that creates or replaces the visual world of a
product: its palette, its type, its materials, and its signature. A look decision takes the column
of a visual world when the issue, its newest `## Captured` record, or a message of the maintainer
before step 3 asks for a new or replaced visual world. The session takes the column from the
issue, shows it in step 1, and asks no question about it. "The procedure" applies, with the
changes of this section.

**The test of a world.** A world change replaces the palette and the type of the whole product
together, and with them its materials and signature. A request that keeps the type, changes only
colors or one accent, or adds a mode such as dark mode is no world change: it takes the existing
columns, which keep the world, and step 1 says why.

**An existing screen.** The column needs an existing screen of the kind, so the prototype is
always sub-shape A, with variant `0` ("Where the variants live"). A product with no screen of
the kind does not take the column: step 1 says so, and the maintainer starts a screen of that kind
as its own issue.

**A world and a shell in one request.** When the request also revises the shell ("The whole
app"), step 1 says that the issue does the world only. The hand-over of step 7 names the shell
part as a new request for `/celetis:intake`. The session creates no issue for it, and the record
of step 9 names the part that it left out.

**Other steps.** Only `specify` takes the column. In `bug`, and in a direct run, a request for a
new world takes no column of a visual world: the look decision takes the columns that keep the
world, and step 1 says so. In `bug`, the hand-over names the world part as a new request for
`/celetis:intake`, and the session creates no issue for it.

**The first screen.** The world path has a first screen: the screen that the new world must prove
itself on, for example the main screen with typical data. It takes the place of the brief, by
"The look decision": the session takes it from the issue and the code, shows it in step 1, and
asks no question about it. Each rule that names the brief reads the first screen, also "The build
beside the pick" of "Captures".

**Step 1.**

- On web and mobile, run `<plugin>/references/procedures/design.md`, "The check", with the
  commands of the lane point of the direction round and of the design document. With no
  `PRODUCT.md`, its stop of "Missing" applies. Run `shape` only for its discovery questions and
  its brief, as for the other columns, and take the visitor mode (Persuade, Operate, Read,
  Experience) of the first screen from it. Its Phase 2 stays skipped: the direction round of
  step 3 gives the options.
- On the hand-built form, run only "Can the session ask" of that file and the tools check of
  "Captures", as on the hand-built path.
- Show the column, the path, the first screen, the kind, and the row.

**Step 3, web and mobile.** Run the direction round and its pick by
`<plugin>/references/procedures/design.md`, "The pick". The locked card is the one new variant,
`1`. Build its world on the first screen (its palette, its type, its materials, and its
signature) through the tokens or theme of the product, with the data reads unchanged. Variant `0`
follows step 3.

**Step 3, the hand-built form** (desktop, terminal, and the web on the ask). Step 3, "The
hand-built path", holds, with these rules for this column:

- **The count.** Build 3 new variants by default, 4 at most, and 2 at least.
- **The name and the axis.** Each variant is one world, and its name names that world, never
  "Option 1". The axis column of the table of step 7 says `world`. Two worlds that share their
  palette family, or their type voice, count as one. For this column, this rule takes the place
  of "Two variants that differ only in color or copy count as one".
- **The pattern.** Each world takes its source from the research of step 2 or from the audience's
  world, and the variant names the source.
- **The craft bar.** On the web, each text color meets WCAG 2.2 SC 1.4.3 (4.5:1 for text, 3:1 for
  large-scale text). On a desktop app, each color works in each appearance that the product
  supports today (light, dark, increased contrast). On a terminal program, each world keeps a form
  with no color for a non-TTY output, `NO_COLOR`, `TERM=dumb`, and `--no-color`, and the rule of
  `<plugin>/skills/prototype/PICKER.md`, "The terminal", holds.
- "It fully works", "Cut what converged", variant `0`, the picker, the check, the live opening,
  the table, the recommendation, the pick in one ask, and the riff stay as steps 3 to 7 say.

**Step 7.** On the hand-built form, the axis of each row of the table is `world`. With a shell
part, the hand-over names it as a new request for `/celetis:intake`.

**Step 9.** The `## Prototype` section also holds:

- the column and the first screen;
- with a shell part, the part that the issue left out;
- on the direction round, the mode, the `source:` of the roll, the seed reference, each dealt
  card with its name, its `kind`, its verdict, and one line, each re-roll with its register, the
  seeded world that the round replaced (the `world:` value of `DESIGN.md`) when the round added
  `--replace-world`, the full text of the locked card (its thesis, palette, materials, viewport, risk, and each raised
  line), the direction contract of `<plugin>/references/procedures/design.md`, "The pick", and
  the answer about the products to sit alongside when the maintainer took the category standard;
- on the hand-built form, the hand-built record of step 9.

**The build.** The spec says that the build applies the picked world to the whole product in one
change, through its tokens or theme, so that the trunk never shows two worlds. A product with no
token or theme layer gets one in the build, and the screens read their values from it. The scope
check of `<plugin>/references/procedures/epic.md` runs at the start of the lane only. The design
review covers the first screen and the rest state of each other top-level screen of the kind
(`<plugin>/references/procedures/design.md`, "The design review"), and the design document task
writes `DESIGN.md` from the built world (`<plugin>/references/procedures/design.md`, "The design
document after the build").

## The whole app

The whole-app path is the look decision of a change that revises the shell of a web app, or the
arrangement of its screens as a whole: the navigation, the regions, and the layout of each
screen. The visual world of `DESIGN.md` (the color, the type, and the components) stays. A change
of the visual world takes the column of "The visual world". A change inside one screen
takes the column of a whole screen or of a smaller change. The session takes the path from the
issue and the code, and shows it in step 1. "The procedure" applies, with the changes of this
section.

**The inventory.** In step 1, the inventory takes the place of the brief. Take it from
the code and `AGENTS.md`, and ask the maintainer no question about it.

- A **screen** is each route or top-level view of the app.
- A **structural state** of a screen is its rest state, and each state that changes the
  arrangement of the screen: an open panel, a drawer, a dialog, a menu, or a second pane.
- Each screen gets a kebab-case key. Each structural state gets the key `<screen>-<state>`, for
  example `list-rest` or `list-open-drawer`.
- The sizes are the sizes of the web row of "The platform rows".

Step 1 shows the inventory, with the number of its screens, its states, and its captures, in
place of the brief.

**The diagnosis.** It comes after step 1 and before step 2. It changes no file of the product: a
fixture stays in the prototype checkout ("Where the variants live"). From the `layout` command of
`impeccable`, it runs only `<impeccable>/reference/layout.md`, "Two isolated assessments", and
not its spatial thesis or its "Apply". The fixes come from the skeleton and the build.

1. **The captures.** Make one capture of each structural state of the inventory at each size, of
   the product as it runs today, by "Captures". The live data and the fixtures follow "Where the
   variants live".
2. **The layout assessment.** For each screen, answer each question of part 1 of "Two isolated
   assessments" with rendered or source evidence. Answer one more question for the app as a
   whole: do the shared regions (the navigation, the header, the panels) keep one place and one
   behavior on each screen and at each size?
3. **The mechanical scan.** After the assessment, run
   `<impeccable>/scripts/impeccable detect --json --scope layout --viewport <W>x<H> <url>` once
   for each screen at each size. Keep its output out of the assessment. A screen with no URL of
   its own gets no URL scan: run
   `<impeccable>/scripts/impeccable detect --json --scope layout <files>` once on the source
   files of its view, and name the screen in the post. A scan that exits 1 did not scan its
   target: name that screen and size in the post. A clean scan is no proof of a good structure.
4. **The findings.** Write one line for each finding:
   `- <grade> · <key> · <size> · <question or rule> · <evidence>`. The grade is `breaks` (a task
   or a size does not work), `drifts` (two screens solve one need differently), or `minor`.
5. **The post.** Write the body to a file. Its first line is the diagnosis line of "Captures",
   "The post". The body holds the commit of the app that the captures show, the inventory with
   its keys, and the findings. Post the captures as attachments, as "The post" says. Keep the
   URL of each comment.
6. **The hand-over.** In one short message with no question, show the maintainer the number of
   findings of each grade, the three most important findings, and the link of each diagnosis
   comment. Then go on to step 2.

**A new entry.** On a new entry of the step, reuse the newest complete diagnosis of the issue
(each part from 1 to k) when no commit after its commit changes a file of the app. Else make a
new diagnosis. A new entry posts no second copy of a complete diagnosis.

**The skeleton.**

- Step 2 adds the canonical layouts of the platform and its guidelines to `## Prior art`, as for
  each look decision.
- Step 3 runs the structure round on the shell, by
  `<plugin>/references/procedures/design.md`, "The pick". The findings of the diagnosis go to the
  round as constraints, next to the lines of `### Required behavior`. The locked card is the one
  new variant, `1`. Build its structure on the real app: on each screen, in each structural state
  of the inventory. The skeleton has no variant `0`, because the captures of the diagnosis already
  show today.
- In steps 4, 5, and 8, the prototype has no state switch. The real navigation of the app, or a
  fixture of the prototype, reaches each key of the inventory. The picker has the one item `1`. The
  check and the captures cover each key at each size, and the captures come after the lock. A
  capture of the prototype is `1-<key>-<size>.png`.
- In step 9, the `## Prototype` section also holds the full text of the locked card (its thesis,
  each line of its `materials`, and its `viewport`), and each key that the prototype covered.
- The spec says that the build updates only the layout parts of `DESIGN.md` (the shell, the
  regions, and the breakpoints), to describe the built skeleton. Its visual world stays.

**The record.** The spec, or the body of the epic parent, holds a `## Diagnosis` section before
`## Prior art`: the link of each diagnosis comment, the inventory with its keys, and the number
of findings of each grade (`<plugin>/docs/issue-tracker.md`, "What lives on the issue").

**The rollout.** After the lock, the look decision does steps 4 to 10. Then run the scope check
of `<plugin>/references/procedures/epic.md`, "A whole-app revision". The removal of the lane of
an epic deletes the local prototype branch (`<plugin>/docs/issue-tracker.md`, "Branches, PRs, merge"), so
the children build from the text of the locked card and the capture comments of the parent.

**A child of a whole-app epic.** When the body of the parent holds a `## Prototype` record of a
whole-app skeleton, the child takes that skeleton as its look, by
`<plugin>/references/procedures/design.md`, "The pick". In that case, the look decision of the
child:

- runs step 1 with the part of the inventory on its own screens, and runs no diagnosis;
- builds the locked skeleton on its own screens in step 3, and makes their captures in step 8;
- writes, in step 9, a `## Prototype` section that links the record of the parent, names its
  screens and the keys of their structural states, and links its own capture comments.

## Captures

A capture is a screenshot or a terminal recording of one variant at one size. The captures of
step 8 use this section. The view GIFs of `<plugin>/skills/prototype/PICKER.md`, "The terminal",
are no capture, and they are not posted on the issue. For still terminal output, the capture of a
key is the output under the header of that key. The capture repro of a visual bug in `bug`, and
the after-fix capture of a Verify scenario of `plan`, use it too: one capture of what fails, at one
size, with no variants. The diagnosis of "The whole app" uses it too: one capture of each key of its
inventory at each size, with no variants. The build beside the pick uses it too ("The build beside the pick" below).

**The tools check.** Run it before the build, and before the first capture of a repro. Get the
`tracker` of the project from the reader CLI of the entry contract
(`<plugin>/references/procedures/entry.md`, "The contract"). The two `gh` lines hold only for the
tracker `github`. With the tracker `local`, the check is only the capture tool, because the engine
stores a capture as a blob: the check runs no `gh` and does not stop for a missing `gh`.

- With the tracker `github`: `gh --version` prints 2.99.0 or later. The `--attach` flag came in 2.99.0.
- With the tracker `github`: `gh repo view --json url --jq .url` prints a URL that starts with
  `https://github.com/`. GitHub Enterprise Server does not support `--attach`.
- With each tracker, the capture tool of the row is there: on the web the background browser
  (`<plugin>/references/procedures/browser.md`, "The two browsers" and "The role of a server"),
  else the simulator or the emulator, the app, or VHS.

A failed check stops the step before the build. The stop names the update of `gh` or the setup of
the tool. There is no fallback: the captures go only on the issue. In a step session, hand the
stop to the issue by `<plugin>/references/procedures/stop.md`, "A stop in a step session".

**The hide.** On the web, a capture hides the picker or the overlay of step 4 through the `style`
property of its element, for example `element.style.display = 'none'`, with no added style sheet:
the CSP of the page blocks an added style sheet, not the `style` property. The capture tab is a new
tab with no call of `<plugin>/references/procedures/design.md`, "The page CSP".

**The file.** Put each capture in `docs/superpowers/captures/` of the checkout that took it. A capture
of a Playwright MCP server follows `<plugin>/references/procedures/browser.md`, "The output files".
A label is a short kebab-case name of what the capture shows, for example `long-title`.

- A capture of a variant is `<variant>-<size>.png`, or `.gif` for moving terminal output, for
  example `1-1440x900.png`. Its alt text is `<key> <name>, <size>`, for example
  `1 Quiet, 1440×900`. A capture of variant `0` is `0-<size>.png`, with the alt text
  `0 Today, <size>`.
- A capture of the skeleton of "The whole app" is `1-<key>-<size>.png`, with the key of the
  inventory.
- A capture repro or an after-fix capture is `<label>-<size>.png`, for example
  `long-title-375x812.png`, with the alt text `<label>, <size>`.
- A capture of the diagnosis has no variant: name it `<key>-<size>.png`, for example
  `list-open-drawer-375x812.png`, with the alt text `<key>, <size>`.
- The build beside the pick has two files at each size: the pick is `pick-<key>-<size>.png`, and
  the build is `build-<size>.png`. On the whole app, each name has the key of the inventory too:
  `pick-1-<key>-<size>.png` and `build-<key>-<size>.png`.

**Look before the post.** Read each capture. When a capture shows a secret, a token, or data that
the issue must not hold, give that view example data and make the capture again. The record names
each capture with example data. A capture on the issue of a public repository is public.

**The post.** Write the body to a file. Its first line is one of these plain lines:

- `Captures: <the question>` for the captures of step 8, with `part <i> of <k>` at the end when
  the captures need more than one comment;
- `Capture repro: <label>, <size>` for the repro of a visual bug;
- `After-fix capture: <label>, <size>` for the capture of a Verify scenario;
- `Diagnosis: the layout of the whole app` for the diagnosis of "The whole app", with
  `part <i> of <k>` at the end when the captures need more than one comment;
- `Build beside the pick: <the question>` for the build beside the pick.

The first line is never a `## ` heading. The resolver reads each comment that starts with `## `,
and such a comment ends a current landing refusal (`<plugin>/docs/issue-tracker.md`, "Resolving an
issue's state"). Post with one `--attach` for each capture:

```sh
celetis --agent <host> issue <n> comment <body file> --attach '<file>#<alt text>'
```

One comment holds at most 50 files, and each image is at most 10 MB. More captures go into more
comments, each with its own first line. The act prints the URL of each comment. Keep it for the
hand-over and the record.

**The build beside the pick.** The plan of a look decision gets this Verify scenario, on every path.
It runs after the build, and renders the pick again from the prototype branch:

1. Read the branch and the commit of the round of the pick from the `## Prototype` record. When the
   commit is missing from the local repository, run `git fetch origin <branch>` first. Then run
   `git worktree add --detach <scratch>/pick <commit>`, with a scratch folder outside the lane
   worktree. Install there what the dev server of the project needs.
2. Start the pick as the row says, open it on the key of the pick, and hide the picker ("The hide").
   Make the capture of the pick at each size of the captures of the pick.
3. Start the build, and capture it in the context of the brief at each size of the captures of the
   pick. When real use cannot reach that context, change no tracked file of the lane worktree: run
   `git worktree add --detach <scratch>/build HEAD` from the lane worktree, put the fixture of the
   brief from `<scratch>/pick` into it, and start the build there. When no fixture reaches the
   context in that copy, the scenario has no PASS, and the report says why.
4. Post one comment with the first line `Build beside the pick: <the question>`. For each size, it
   holds the capture of the pick, then the capture of the build. For a merge or a free-text answer,
   read the verbatim answer from the record, and make one capture of the pick for each variant that
   the answer names. For a pick of Today alone, the capture of the pick is the capture of `0`. On
   the whole app, the pair covers each key of the inventory.
5. Compare each pair by eye, with no pixel diff: the build writes the variant again under the rules
   of production code. A difference of the layout, the hierarchy, the primary action, or the axis
   of the variant is a FAIL that the build fixes. A difference of production rules (real copy,
   tokens, or error handling) is no FAIL. For a merge, compare each part with the variant that the
   answer takes it from.
6. After the post, remove each detached worktree with `git worktree remove <scratch>/pick`, and
   `git worktree remove <scratch>/build` when it exists.

## A direct run

A run of `/celetis:prototype` with no issue does steps 1 to 8. It takes the same two paths and the
same stops. On the web, the hand-built path needs the word `hand-built` in the request. On the
`impeccable` path, the check, `shape`, the structure round or `generate`, and the pick as a
terminal question follow `<plugin>/references/procedures/design.md`.

- The tools check checks only the capture tool.
- Variant `0` follows the same rule: it exists only on sub-shape A ("Where the variants live").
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
  and step 1 says so ("The visual world").

## Anti-patterns

- **Variants that differ only in colour or copy.** That's a tweak, not a prototype. Real variants disagree on a named axis, and two such variants count as one (step 3).
- **A variant named "Option 1".** The name of a variant names its direction.
- **A padded set.** A set that keeps a converged variant to reach 3 is weaker than two truly distinct directions: cut it (step 3).
- **Sharing too much code between variants.** A shared `<Header>` is fine; a shared `<Layout>` defeats the point. Each variant should be free to throw out the layout.
- **Wiring variants to real mutations.** Read-only prototypes are fine. If a variant needs to mutate, point it at a stub: the question is "what should this look like", not "does the backend work".
- **Promoting the prototype directly to production.** The variant code was written under prototype constraints (no tests, minimal error handling). Rewrite it properly when you fold it in.
- **A text or ASCII list of options in place of the live variants, on the hand-built path.** The maintainer uses the live variants, and the table of step 7 comes with them. The terminal question of `<plugin>/references/procedures/design.md`, "The fallback of the pick", is no such list: it is the question channel of `impeccable`.
- **Variants before the brief or before the research.** Step 1 and step 2 come first.
- **A state switch or a state parameter.** Each variant renders in the context of the brief, from live data or a fixture ("Where the variants live").
- **A picker that the product theme styles.** The picker is chrome (`<plugin>/skills/prototype/PICKER.md`, "Celetis rules").
- **A variant `0` that the session rewrites, restyles, or fixes.** Variant `0` is the code of the trunk, unchanged, or the comparison is false. A problem of today goes into the hand-over as a finding of today.
- **A direction question before the first variants.** The first `generate` round takes its direction from the research (`<plugin>/references/procedures/design.md`, "The pick").
- **A table that pre-picks a variant.** The table sells each variant honestly; the one recommendation comes after it (step 7).
- **A question for the pick before the user could use the variants, on the hand-built path.** The pick comes after the live opening.
- **A forced form for a free-text answer.** The session keeps a free-text answer verbatim, and asks one follow-up question only when it cannot tell the variant or the part (step 7).
- **A second pick after an `impeccable` lock or accept.** The lock or the accept is the pick.
- **A look that the session chose.** The maintainer picks each look. THE ROLL, a recommended variant, and an answer that the host gives by its own timeout are no pick.
- **A capture before the pick.** The captures come after the pick, on both paths (step 8).
- **A diagnosis that fixes.** The diagnosis changes no file of the product, and runs no "Apply" of the `layout` command ("The whole app").
- **A skeleton card that changes the visual world.** Each card of the whole app keeps the color, the type, and the components of `DESIGN.md`.
- **A question about the inventory.** The session takes the inventory from the code and `AGENTS.md` ("The whole app").
- **A capture on a branch.** The captures go on the issue as attachments.
- **A capture that shows a secret.** Its view gets example data.
- **A capture comment with a `## ` first line.** Its first line is one of the plain lines of "Captures".
