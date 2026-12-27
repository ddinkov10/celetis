# The build of UI code

How a build task uses `impeccable`, and the finish review after the design review. The skills `implement` and `plan` cite it.

## Contents

- "The build tasks"
- "The finish review"

## The build tasks

1. **What runs.** Setup steps 1 and 3 of the loaded `SKILL.md` of `impeccable`:
   - Launch it by the item "The check" of `<plugin>/references/procedures/design/<host>.md`.
   - Run `context` once in the session of the task. Set `--target` on the changed source, as Setup step 1 says.
   - Read `<impeccable>/reference/craft-floor.md` immediately before the first UI edit.
   - Read no `<plugin>/references/procedures/ui/quality-bar.md`.
2. **The Celetis changes.**
   - Setup step 2 does not run. The spec, the `## Prototype` record, and the plan take its place (ADR-0060 of the plugin `celetis`).
   - The build asks no design question. Put each open design point in the report.
   - The build keeps the direction of the pick: "refinement preserves; redesign replaces" of `impeccable`.
   - Items 2 and 3 of `<plugin>/references/procedures/design/design.md`, "The craft floor", apply. Items 4 and 5 do not, because the finish review does the rendered check.
   - `NO_PRODUCT_MD` is no failure. Run no `init` and no `doctor`. Put each `CONTEXT_STALE` directive in the report.
   - The Missing line of item 5 replaces "Launcher unavailable" of the loaded `SKILL.md`.
3. **The scope.** A build task is each task except the extract, motion-pass, design-review, finish-review, and design document tasks.
   - A UI file of a web or mobile screen renders a screen of those kinds.
   - It is markup, a component, a style sheet, or a token or theme source.
   - Each child that edits such a file runs `context` and reads the craft floor itself. A repair child that edits such a file does the same.
4. **The report.** Add this line to the task report:
   `Design of the build: context: <ran | the Missing line>; craft floor: <read before the first UI edit | the quality bar, read before the first UI edit | not read>; directives: <each CONTEXT_STALE directive | none>; open points: <each | none>`
5. **When it is missing.** When the skill or `craft-floor.md` is missing, or `context` fails, print the line of `<plugin>/references/procedures/design/design.md`, "Missing". Use the step `the design of the build`.
   - After the line, read `<plugin>/references/procedures/ui/quality-bar.md` immediately before the first UI edit. Read it at no earlier step. Read no `craft-floor.md`.
   - Apply "The product first" and the lists of that file to the code.
   - The task reviewer checks the report line and checks the diff against that file. It names each finding.

## The finish review

The finish-review task runs after the design-review task, on web and mobile. It follows the overlay rule of `<plugin>/references/procedures/design/design.md`, "The lane points".

1. **What runs.** `<impeccable>/reference/new-work.md`, "7. Inspect and finish", from the captures to the act on the disposition word. The fallback is `<impeccable>/reference/degraded/finish-reviewer.md`.
2. **The check.** Launch `impeccable` by the item "The check" of `<plugin>/references/procedures/design/<host>.md`. Run `context` once, from the root of the product.
   - The task needs the skill, `new-work.md`, `degraded/finish-reviewer.md`, and `craft-floor.md`.
   - When one is missing, or `context` fails, print the line of `<plugin>/references/procedures/design/design.md`, "Missing". Use the step `the finish review`.
   - Then complete the task with no change and no commit.
   - `NO_PRODUCT_MD` is no failure. Run no `init` and no `doctor`.
3. **The page.** Start the product the way its `AGENTS.md` says.
   - With a `## Prototype` record, review the screen of the change in the context of the brief of that record.
   - On the world path and on a whole-app change, review the screens that the design review covers.
   - Without a record, review the screen as the change leaves it.
4. **The captures.** They replace `first-viewport` of section 7, which needs the selectors that only a build of new work has.
   - On the web, run the CLI verb `shot` as Setup step 1 of the loaded `SKILL.md` says. Run it from the root of the product.
   - Take the sizes from the platform row of the product (`<plugin>/references/procedures/ui/platform-rows.md`, "The platform rows").
   - Give `shot` the URL of the page, `--viewport` with each size as `<W>x<H>` and a comma between two sizes, and `--out .impeccable/review`. The default web row gives `--viewport 1440x900,375x812`.
   - Rename `1440x900.png` to `desktop.png` and `375x812.png` to `mobile.png`. A file of another size keeps its name.
   - With more than one screen, write each screen to `.impeccable/review/<screen>/` first.
   - Then move its files to `.impeccable/review/` with the prefix `<screen>-`, for example `<screen>-desktop.png`.
   - On mobile, take the simulator or emulator captures of the platform row (`<plugin>/references/procedures/ui/platform-rows.md`).
   - Validate each capture as section 7 says.
   - Name each capture path as required in the packet.
5. **No valid capture.** A non-zero exit of `shot`, a sign-in page, or no simulator or emulator of the row gives a screen no valid capture.
   - When at least one screen has a valid capture, the review goes on with those captures. Put each other screen in `missing captures` of the report.
   - When no screen has a valid capture, print the line `design: the finish review reads no page; <cause>.` of `<plugin>/references/procedures/design/design.md`, "Missing".
   - For a non-zero exit of `shot`, the cause is its error with no size prefix and no `at <url>`.
   - Then add `: ` and the URL of the page, by the `<cause>` rule of "Missing".
   - Then start no reviewer, and complete the task with no change.
6. **No second detector.** Run no `detect` in this task.
   - The last findings of `detect` of the design review are the existing hook findings of the packet.
   - When the detector hook ran, its output is also part of them.
7. **The packet.** Each item of the packet of section 7 comes from a Celetis source:
   - the original request: `Who`, `Problem`, and `Done when` of the spec;
   - the confirmed answers: the verdict and the answers of the pick in the `## Prototype` record;
   - the artifact paths: the UI files of the lane diff;
   - the sizes of the platform row as the full viewport set of the product, and a line that no capture of another size is required;
   - the direction contract: the surface brief of the target (`surface-brief read`), else a line that the change has none;
   - the chosen composition: the captures of the pick from the record, named as the critique reference;
   - on a comp-led build of the record, the approved comp from its capture comment, in the approved-comp slot;
   - the QUALITY BAR card paths, when the world path wrote them;
   - the build line: code-led, and image generation from the `context` output. The lane builds in code and keeps no build state. On a comp-led build of the record, the line adds that the prototype built `1` comp-led, and that its comp round ran there;
   - the craft-floor path, and `PRODUCT.md` when it exists;
   - on mobile, the platform reference and a line that no detector ran.
8. **The reviewer.** Start `impeccable-finish-reviewer` by the item "The finish reviewer" of `<plugin>/references/procedures/design/<host>.md`.
   - It is the one child agent that the task starts, also when a brief forbids sub-agents.
   - On the subagent flow, the child of the task starts it.
   - Run `degraded/finish-reviewer.md` in a fresh pass when the session cannot start a sub-agent, or the host refuses the spawn.
   - Run it also when the agent type is not registered, or the return is still empty after the one respawn.
   - The task report names the substitution and its cause.
9. **The dispositions.** The task is an unattended run of section 7, also in a session with a question tool.
   - After `fix`, send the recaptures for the verdict by the item "The finish reviewer" of `<plugin>/references/procedures/design/<host>.md`.
   - After a `recapture` that names only sizes outside the platform row, answer one time in the same way. Send the packet line about the sizes, and ask for the full review. This answer is no correction round.
   - A second such return ends the review. Write `recapture` as the disposition word.
   - Each fix keeps the pick (ADR-0060 of the plugin `celetis`).
   - A fix or a rebuild that replaces the composition of the pick does not run. It goes into the report as a finding that needs a new look.
   - The same holds for a fix or a rebuild that discards content that the maintainer approved.
   - Ask the maintainer no question.
10. **No documenter.** Start no `impeccable-documenter`. `<plugin>/references/procedures/design/document.md` keeps `DESIGN.md`.
11. **The files.** Commit the fixes on the lane branch, with a message that references `#<n>`.
    - Commit no file under `.impeccable/`. A tracked file under `.impeccable/` stays as it is.
    - Before the task ends, remove each untracked file that the task wrote there. Then `git status --porcelain` shows none of them.
12. **The report.** The first line of the task report is this line:
    `Finish review: <the last disposition word>; open material fixes: <each | none>; needs a new look: <each | none>; substitution: <the cause | none>; missing captures: <each | none>; missing inputs: <the reviewer line | none>`
    - Write the last disposition word verbatim.
    - `missing captures` lists no size outside the platform row.
    - When item 2 or item 5 ends the task, write `none` as the disposition word. Put the printed line after the report line.
    - A word other than `ship` does not fail the task and adds no hold.
