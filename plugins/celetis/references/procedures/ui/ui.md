# UI Prototype

A UI prototype answers a look decision on the real screen. The skill `impeccable` gives the options of a
new or replaced visual world of a web or mobile product. It also gives the options of a whole web
screen, of the whole web app, and of a smaller web change. The maintainer picks one on its page or
its overlay. Where `impeccable` has no variant source, the prototype builds **live variants** by hand (`<plugin>/references/procedures/ui/look-decision.md`, "The two paths"). The prototype does the same on the web when the maintainer asks for hand-built variants, or when `impeccable` is missing. Each variant renders in the
context of the **brief**, at each size of the platform row, behind the picker of
`<plugin>/skills/prototype/PICKER.md`. The maintainer uses the variants live and picks one.
The captures come after the pick, go on the issue, and stay after the landing.

If the question is about logic or a state model, this is the wrong branch. Use `<plugin>/skills/prototype/LOGIC.md`.

## Contents

- **The look decision, The two paths:** the look decision, the brief, and the two paths, in `<plugin>/references/procedures/ui/look-decision.md`. It also gives the ask for hand-built variants and the column of a change.
- **The platform rows, The UI command, Where the variants live:** the rows, the UI command, and the prototype checkout, in `<plugin>/references/procedures/ui/platform-rows.md`.
- **The procedure:** the ten steps, below.
- **The visual world:** the world path, in `<plugin>/references/procedures/ui/visual-world.md`.
- **The whole app:** the whole-app path and a child of a whole-app epic, in `<plugin>/references/procedures/ui/whole-app.md`.
- **Captures:** the captures, in `<plugin>/references/procedures/ui/captures.md`.
- **A direct run:** a run of `/celetis:prototype` with no issue, in `<plugin>/references/procedures/ui/direct-run.md`.
- **The quality bar:** the floor with no `impeccable`, and of an unattended look decision, in `<plugin>/references/procedures/ui/quality-bar.md`.
- **Anti-patterns:** the results that fail a prototype, in `<plugin>/references/procedures/ui/anti-patterns.md`.

## The procedure

Do the steps in this order. The build of the variants starts after step 2. On the whole-app path,
`<plugin>/references/procedures/ui/whole-app.md` changes steps 1, 3, 4, 5, 8, and 9, and puts the diagnosis between step 1 and
step 2. On the world path, `<plugin>/references/procedures/ui/visual-world.md` changes steps 1, 3, 7, and 9.
With `- unattended: yes` in the header, `<plugin>/references/procedures/stop/unattended.md`, "The steps", replaces each question, the live opening, and the pick. With `- chief: yes`, `<plugin>/references/procedures/stop/chief.md`, "The look decision", does so.

1. **The brief and the row.** Take the kind and its row (`<plugin>/references/procedures/ui/platform-rows.md`, "The platform rows") from `AGENTS.md` or the code.
   On the web, read the UI command (`<plugin>/references/procedures/ui/platform-rows.md`, "The UI command") before each other act of the step. On the web, with
   neither a UI command nor page files in `AGENTS.md`, stop by
   `<plugin>/references/procedures/stop/stop.md`, "The two modes". The stop has this setup action:

   > Add a command that serves the UI and rebuilds it on a change of the source, name it in
   > `AGENTS.md`, then start the step again.

   The session adds no such command and writes no such line itself. This stop comes on each path, before each check of
   `<plugin>/references/procedures/design/design.md`. It holds also where
   `<plugin>/references/procedures/ui/whole-app.md` and `<plugin>/references/procedures/ui/visual-world.md` change step 1. Then take the path
   from `<plugin>/references/procedures/ui/look-decision.md`, "The two paths". Then run the checks of `<plugin>/references/procedures/design/design.md`. On the `impeccable` path, run "The check" and "Can the session ask". On the hand-built path, run "Can the session ask". Act on a failed check as "Missing" of that file says. On the `impeccable` path, run `shape`
   by `<impeccable>/reference/shape.md`. Run only its "Phase 1: Discovery interview", without the
   states question, and its "Phase 3: Write the brief". Skip its "Phase 2: Resolve the design
   direction": `generate` or the direction round of step 3 gives the options. The "States and ranges" part of
   the brief of `shape` is no list that the prototype renders. Write the brief by `<plugin>/references/procedures/ui/look-decision.md`, "The look decision", from the issue and the code, on both paths. Read `DESIGN.md` when it exists. Run the
   tools check of `<plugin>/references/procedures/ui/captures.md`. Show the path, a whole screen or a smaller change on the `impeccable`
   path, the brief, the kind, and the row to the user. With a missing `impeccable`, also show the line of a look decision of "Missing". Ask no question about the brief or the path.
   If anything else is unclear or the user must make a decision, ask about that point and wait for
   the answer. Otherwise, continue without a follow-up question.
2. **The research.** In `specify` or `bug`, add the guidelines of the platform to the
   `## Prior art` section that the step wrote (`<plugin>/references/procedures/prior-art.md`, "What to find"), with
   no second search for the same problem. For a look decision of a new problem, add its findings to the same
   section. For a look decision that adds or changes a UI component, follow `<plugin>/references/procedures/component-research/component-research.md`. The findings of the component research go to the same section. Run no second search of a component that the section already covers. On the hand-built path, each
   variant follows a pattern that the research found, and keeps each line of
   `### Required behavior`. When the research found none, the variant says so and names the source
   of its idea. Step 2 is complete when its findings are in `## Prior art`: when a child agent does
   the research, wait until it returns. Then show the maintainer one short message, with no question.
   It gives the models, the lines of `### Required behavior`, and the `Outcome:` line of `### In the product`.
3. **The variants.** Start only when step 2 is complete: no variant, no baseline element, and no
   `generate` round comes before it. Use the component library and the styles of the project, and
   keep the data reads above the variants, so only the rendering changes. Each variant renders on
   the real screen in the context of the brief. When the outcome of the research is reuse or drift, the variants follow
   `<plugin>/references/procedures/component-research/component-research.md`, "The outcome".
   - **The craft bar.** On each path, each new variant meets
     `<plugin>/references/procedures/design/design.md`, "The craft floor". The motion values come from
     `DESIGN.md` and `impeccable`, or from the quality bar when `impeccable` is missing. Animate `transform` and `opacity` where you can, set the
     correct `transform-origin`, and handle reduced motion. On the hand-built path, a new variant keeps the
     rules of `DESIGN.md`, or its cost names each changed rule. A new visual world replaces
     `DESIGN.md`, so this rule does not hold there.
   - **A whole web screen on the `impeccable` path.** Run `generate` with the action `layout` on
     the real region of the screen, and its pick, by `<plugin>/references/procedures/design/pick.md`, "The pick".
     A new screen first gets a minimal route by the routing convention of the product, with the
     real header, navigation, and data reads. The route hosts the region (sub-shape B of
     `<plugin>/references/procedures/ui/platform-rows.md`, "Where the variants live"). The accepted variant is
     the one new variant, `1`. The round and the build of `1` follow
     `<plugin>/references/procedures/design/design.md`, "The craft floor". The overlay is the only review channel before the accept: make no
     capture before it.
   - **A smaller web change.** The prototype shows the real screen. When the change adds an
     element and the outcome is not reuse or drift, its first rendering is the target of `generate`. It follows the strongest found model
     and keeps each line of `### Required behavior`. Run `generate` on the element and its pick by
     "The pick" of the same file. The accepted variant is the one new variant, `1`.
     The round and the build of `1` follow `<plugin>/references/procedures/design/design.md`, "The craft floor".
     Make no capture before the accept.
   - **The hand-built path.** On this path, build the set of new variants by
     `<plugin>/references/procedures/design/design.md`, "The craft floor", and by these rules:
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
     - **It fully works.** Each new variant has real interactions and realistic content of the
       product: no dead button, no lorem ipsum, and no part that the user must imagine.
     - **Cut what converged.** When two variants converge during the build, cut one, and name the
       cut in the hand-over of step 7. When a cut leaves fewer than 2 new variants, build a
       replacement.
   - **The variant of today.** On sub-shape A (`<plugin>/references/procedures/ui/platform-rows.md`, "Where the variants live"), on both paths, the variant `0` renders the existing screen with the code of the trunk, unchanged. The variant `0` uses the same data reads as the other variants, in the context of the brief. The prototype adds only the switch around it. Variant `0` is not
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
   keyboard use: the focus order, a visible focus, and each action with keys. Check each new variant,
   on each path, against the craft bar of step 3. That check holds the rendered check of
   `<plugin>/references/procedures/design/design.md`, "The craft floor". Also check a clean console on the web, and each interaction of the variant. Fix what the check
   finds in a new variant. Check variant `0` only for the view, and fix nothing in it. A problem of
   today that the check finds goes into the hand-over as a finding of today. Check each variant against `<plugin>/references/procedures/ui/anti-patterns.md`. On the web, the check runs in the background browser
   (`<plugin>/references/procedures/browser/browser.md`, "The two browsers"). A page that asks for a sign-in
   follows `<plugin>/references/procedures/browser/browser.md`, "A page behind a sign-in".
6. **The live opening.** Start the prototype with one command, and open it as the row says. On the
   web, that command is the UI command, and a static product opens its page file
   (`<plugin>/references/procedures/ui/platform-rows.md`, "The UI command"). On the web, open the browser pane of the host when the session has one, else the default browser:
   `open <url>` on macOS, `xdg-open <url>` on Linux, `cmd /c start "" "<url>"` on Windows. Give
   the URL and the keys of the picker too. For a terminal program, give the command with its switch
   values.
7. **The hand-over and the pick.** First commit the round on the prototype branch, with a message
   that references `#<n>`. Then give the live opening and the keys. The hand-over holds each fail line or off line of the hook check
   (`<plugin>/references/procedures/design/hook.md`), and the `Product files:` line when the check printed one.
   When "Missing" of `<plugin>/references/procedures/design/design.md` gave the line of a look decision, the hand-over holds that line too.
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
     - **The question.** Ask as the item "The question" of `<plugin>/references/procedures/design/<host>.md` says.
       Question 1 is "Which variant?", with one option for each new variant by its key and its name.
       The recommended variant comes first, with "(Recommended)" at the end of its label. Question 2
       is "Build it, or riff on it?", with the options "Build this variant" and "Riff: a new round
       around this variant". Ask the two questions in one ask when the item "The question" says that its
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
8. **The captures.** Make no capture before the pick, on both paths. After the pick, the build
   answer of step 7 or the lock or the accept of step 3, capture the picked variant, or each variant
   that a free-text answer names. Capture `0` too when the prototype has it. A pick of Today alone
   captures only `0`. Make one capture at each size of the row, and post them in one comment, `0`
   first, as `<plugin>/references/procedures/ui/captures.md` says. Hide the picker or the overlay of step 4 for each capture, on the web as `<plugin>/references/procedures/ui/captures.md` says. The alt text names the variant. The record of step 9 describes it. On
   the web, the captures run in the background browser
   (`<plugin>/references/procedures/browser/browser.md`, "The two browsers"). A page that asks for a sign-in
   follows `<plugin>/references/procedures/browser/browser.md`, "A page behind a sign-in".
9. **The record.** Write the `## Prototype` section of the spec or of the root-cause report
   (`<plugin>/docs/issue-tracker.md`, "What lives on the issue"):
   - the question and the path;
   - with a missing `impeccable`, the cause of the line of "Missing", and the source of "The craft floor" of the new variants;
   - the kind and each difference from its default row;
   - the brief;
   - the branch, and the commit of each round;
   - when the prototype has variant `0`, that variant and its captures;
   - on the hand-built path, the table of each round, and the recommendation and its reason;
   - each cut variant;
   - for `generate`, the accepted variant and each tuning of `generate`;
   - on the hand-built path, each answer of the pick, verbatim: both questions and any free text,
     with each variant named by its round and its key;
   - the link of each capture comment, and each capture with example data;
   - the verdict and its reason. On the `impeccable` path, the verdict is the lock or the accept of
     the maintainer.
10. **The cleanup.** Stop the prototype: on the web, the instance of the UI command. The rounds are already committed (step 7). Commit any
    capture script with a message that references `#<n>`, push the branch, and remove the checkout
    with `git worktree remove` (`<plugin>/docs/issue-tracker.md`, "Branches, PRs, merge").
    Commit no file that the look decision wrote under `.impeccable/`, except the commits of `<plugin>/references/procedures/design/product-files.md` on the lane branch. Before the removal of the
    checkout, remove each such untracked file, so that `git status --porcelain` shows none of
    them. The build of the lane folds the chosen variant into the real code. It writes the variant
    again under the rules of production code.
