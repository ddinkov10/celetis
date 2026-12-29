## The whole app

The whole-app path is the look decision of a change that revises the shell of a web app, or the
arrangement of its screens as a whole: the navigation, the regions, and the layout of each
screen. The visual world of `DESIGN.md` (the color, the type, and the components) stays. A change
of the visual world takes the column of `<plugin>/references/procedures/ui/visual-world.md`. A change inside one screen
takes the column of a whole screen or of a smaller change. The session takes the path from the
issue and the code, and shows it in step 1. `<plugin>/references/procedures/ui/ui.md`, "The procedure" applies, with the changes of this
section.

## Contents

- **The inventory:** the screens, the states, and the keys.
- **The diagnosis:** the captures, the assessment, the scan, the findings, the post, and the hand-over.
- **The skeleton:** the shell variants and the picker.
- **With `impeccable` missing:** the hand-built form of the diagnosis and the skeleton.
- **The record, the rollout, and a child of a whole-app epic.**

**The inventory.** In step 1, the inventory takes the place of the brief. Take it from
the code and `AGENTS.md`, and ask the maintainer no question about it.

- A **screen** is each route or top-level view of the app.
- A **structural state** of a screen is its rest state, and each state that changes the
  arrangement of the screen: an open panel, a drawer, a dialog, a menu, or a second pane.
- Each screen gets a kebab-case key. Each structural state gets the key `<screen>-<state>`, for
  example `list-rest` or `list-open-drawer`.
- The sizes are the sizes of the web row of `<plugin>/references/procedures/ui/platform-rows.md`, "The platform rows".

Step 1 shows the inventory, with the number of its screens, its states, and its captures, in
place of the brief.

**The diagnosis.** It comes after step 1 and before step 2. It changes no file of the product: a
fixture stays in the prototype checkout (`<plugin>/references/procedures/ui/platform-rows.md`, "Where the variants live"). From the `layout` command of
`impeccable`, it runs only `<impeccable>/reference/layout.md`, "Two isolated assessments", and
not its spatial thesis or its "Apply". It follows
`<plugin>/references/procedures/design/design.md`, "The lane points". The fixes come from the skeleton and the build.

1. **The captures.** Make one capture of each structural state of the inventory at each size, of
   the product as it runs today, by `<plugin>/references/procedures/ui/captures.md`. The live data and the fixtures follow `<plugin>/references/procedures/ui/platform-rows.md`, "Where the variants live".
2. **The layout assessment.** For each screen, answer each question of part 1 of "Two isolated
   assessments" with rendered or source evidence. Answer one more question for the app as a
   whole: do the shared regions (the navigation, the header, the panels) keep one place and one
   behavior on each screen and at each size?
3. **The mechanical scan.** After the assessment, run the scan of part 2 of "Two isolated
   assessments" (the CLI verb `detect` of `impeccable`). It takes these changes of Celetis:
   - Scan the URL of each screen once at each size, with `--viewport <W>x<H>`.
   - A screen with no URL of its own gets no URL scan. Scan the source files of its view once,
     and name the screen in the post.
   - A scan of `impeccable` that exits 1 did not scan its target. Name that screen and size in the
     post.
4. **The findings.** Write one line for each finding:
   `- <grade> · <key> · <size> · <question or rule> · <evidence>`. The grade is `breaks` (a task
   or a size does not work), `drifts` (two screens solve one need differently), or `minor`.
5. **The post.** Write the body to a file. Its first line is the diagnosis line of "The post" of
   `<plugin>/references/procedures/ui/captures.md`. The body holds the commit of the app that the captures show, the inventory with
   its keys, and the findings. Post the captures as attachments, as "The post" of `<plugin>/references/procedures/ui/captures.md` says. Keep the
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
- Step 3 runs `generate` with the action `layout` on the shell, and its pick, by
  `<plugin>/references/procedures/design/pick.md`, "The pick". The shell is the element that holds the
  navigation and the regions. The prompt also holds the findings of the diagnosis as constraints,
  next to the lines of `### Required behavior`. Each variant keeps the color, the type, and the
  components of `DESIGN.md`. The accepted variant is the one new variant, `1`. Build it on the
  real app: on each screen, in each structural state of the inventory. The build follows
  `<plugin>/references/procedures/design/design.md`, "The craft floor". The skeleton has no variant `0`, because the captures of the diagnosis already
  show today.
- In steps 4, 5, and 8, the prototype has no state switch. The real navigation of the app, or a
  fixture of the prototype, reaches each key of the inventory. The picker has the one item `1`. The
  check and the captures cover each key at each size, and the captures come after the accept. A
  capture of the prototype is `1-<key>-<size>.png`.
- In step 9, the `## Prototype` section also holds the branch and the full commit of the accept
  on `origin`. It also holds each tuning of `generate`, and each key that the prototype covered. Step 10 pushes
  the branch.
- The spec says that the build updates only the layout parts of `DESIGN.md` (the shell, the
  regions, and the breakpoints), to describe the built skeleton. Its visual world stays.

**With `impeccable` missing.** The path is hand-built, by `<plugin>/references/procedures/design/design.md`, "The check". This paragraph takes the place of the bullet of "The skeleton" that starts "Step 3 runs `generate`". It also replaces the sentence "The picker has the one item `1`". In the other bullets, read `1` and "the accepted variant" as the picked variant and its key. The ask for hand-built variants changes nothing. With `- unattended: yes` in the header of the session, `<plugin>/references/procedures/stop/unattended.md`, "The steps", gives this form and the pick. With `- chief: yes`, `<plugin>/references/procedures/stop/chief.md`, "The look decision", gives them. Each does so also when `impeccable` loads.

- **The diagnosis.** Steps 1, 4, 5, and 6 run as written. Step 2 reads no file of `impeccable`. For each screen, it answers the group **Layout** of "Verify" and the group **Structure** of "Refuse" of `<plugin>/references/procedures/ui/quality-bar.md`. It also answers the question of the app as a whole. Step 3 does not run, and the post says so.
- **The skeleton.** Build 3 shell variants by default, 4 at most, and 2 at least. Follow the rules of the hand-built path in step 3 of `<plugin>/references/procedures/ui/ui.md`. The build follows `<plugin>/references/procedures/design/design.md`, "The craft floor". Give each variant a named axis. Build each variant on the real app, on each screen, in each structural state. Take the findings of the diagnosis as constraints. Each variant keeps the color, the type, and the components of `DESIGN.md`. The skeleton has no variant `0`.
- **The picker and the pick.** The picker switches between the variants. The real navigation, or a fixture, reaches each key of the inventory. The pick is the hand-built pick of step 7. The record of step 9 holds no tuning of `generate`.

**The record.** The spec, or the body of the epic parent, holds a `## Diagnosis` section before
`## Prior art`: the link of each diagnosis comment, the inventory with its keys, and the number
of findings of each grade (`<plugin>/docs/issue-tracker.md`, "What lives on the issue").

**The rollout.** After the accept, the look decision does steps 4 to 10. Then run the scope check
of `<plugin>/references/procedures/epic.md`, "A whole-app revision". The removal of the lane of
an epic deletes the local prototype branch (`<plugin>/docs/issue-tracker.md`, "Branches, PRs, merge").
So the children read the accepted shell from `origin`, at the commit of the record of the parent.

**A child of a whole-app epic.** When the body of the parent holds a `## Prototype` record of a whole-app skeleton, the child takes that skeleton as its look. The child does so by `<plugin>/references/procedures/design/pick.md`, "The pick". In that case, the look decision of the
child:

- runs step 1 with the part of the inventory on its own screens, and runs no diagnosis;
- takes the accepted shell of the parent in step 3: the code at the commit of the record of the
  parent, read from `origin`. It deals no round, and builds that shell on its own screens;
- makes the captures of its own screens in step 8;
- writes, in step 9, a `## Prototype` section that links the record of the parent, names its
  screens and the keys of their structural states, and links its own capture comments.
