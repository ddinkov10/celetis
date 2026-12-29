# The design skill

How a session uses the design skill `impeccable` at each lane point of a UI change.

## Contents

- **The check:** the skill, `<impeccable>`, the commands and the reference files, the context,
  the product files, and the two browsers of `generate`, in their order.
- **The product files:** `init` and `document` at the check of a look decision, and the hand-over
  line, in `<plugin>/references/procedures/design/product-files.md`.
- **The hook check:** the check of the design hook of `impeccable`, in
  `<plugin>/references/procedures/design/hook.md`.
- **Missing:** the hand-built path and its line with no `impeccable`, each stop with its setup
  action, and the one lines of the other lane points.
- **The lane points:** the command and the result of each lane point, and the research that
  `shape` and `generate` get.
- **The craft floor:** the source, the read, the content, the brief of a sub-agent, and the rendered check of
  each sketch and variant.
- **Can the session ask:** the stop of a session that cannot ask.
- **The pick:** `generate` and the direction round of a visual world, and the terminal question or the stop of `generate`, in `<plugin>/references/procedures/design/pick.md`.
- **The page CSP:** the tab with the CSP bypass, the sign-in, and the window browser, in `<plugin>/references/procedures/design/page-csp.md`.
- **The build of UI code:** the build tasks of web and mobile, and the finish review, in `<plugin>/references/procedures/design/build.md`.
- **The extract task:** `extract` after the build tasks, its diff test, and its parity scenario,
  in `<plugin>/references/procedures/design/extract.md`.
- **The motion pass:** `animate` on the motion of the change before the design review, in `<plugin>/references/procedures/design/motion-pass.md`.
- **The design review:** the refine pass on the rendered screen after the build, and the Verify scenario `detect` on the web, in `<plugin>/references/procedures/design/review.md`.
- **The design document after the build:** `document` after each UI change, its answers, its commit,
  and the hand-written path, in `<plugin>/references/procedures/design/document.md`.
- **The part of each host:** the check, the question tool, the stop, and the Playwright tools, in `<plugin>/references/procedures/design/<host>.md`: `claude.md`, `codex.md`, and `opencode.md`.

## The check

Run the check once in a session, before its first lane point. The `impeccable` path takes a new or
replaced visual world of web or mobile. It also takes the whole web app, a whole web screen, and a
smaller web change. On that path, run these checks in this order, before any page, prototype
checkout, or `shape` question:

1. the skill;
2. the commands and the reference files of the lane point;
3. `PRODUCT.md`;
4. "Can the session ask";
5. `DESIGN.md`, outside the world path;
6. on the `generate` path, the browsers.

At each lane point, `impeccable` is missing when item 1 or item 2 fails. The first failure decides the act of "Missing".

The hand-built path (`<plugin>/references/procedures/ui/look-decision.md`, "The two paths") runs no check of this section, only "Can the session ask". The same holds on the web, when the maintainer asks for that path. On a hand-built path that "Missing" did not give, `impeccable` can load at the row "A hand-built variant" of "The lane points". Then the path also runs the item "The hook check" of this section once, after the load. With no `impeccable`, it runs no hook check and prints no hook line.

- **The skill.** Invoke `impeccable` as the item "The check" of `<plugin>/references/procedures/design/<host>.md` says, and bind `<impeccable>` to the folder
  of its loaded `SKILL.md`. The skill is missing
  when the skill list of the session does not hold it, or when its launch fails: keep the exact
  error.
- **The hook check.** In a look decision, after "The skill" passes, run the check of
  `<plugin>/references/procedures/design/hook.md` once. A failed hook check is no stop, and no
  failure of the order above.
- **The commands.** A lane point uses three
  kinds of command, and a missing one is missing for that lane point:
  - A skill command (`shape`, `critique`, `audit`, `animate`, the refine commands, `generate`,
    `init`, `extract`, `document`) runs by its reference. It is
    missing when the `Commands` table of the loaded `SKILL.md` does not list it.
  - A CLI verb (`context`, `concept-seed`, `serve-question`, `live-generate`, `live-poll`,
    `live-server`, `detect`, `shot`, `ignores`, `hooks`) runs as Setup step 1 of the loaded `SKILL.md` says. A verb is missing only when the CLI answers `Unknown command`.
  - A reference file is missing when `<impeccable>/reference/` does not hold it. This applies to a file that a file of this folder cites as `<impeccable>/reference/<file>` for a lane point.
    The files of a lane point are the files that its part file cites by path.
- **The context.** Run the CLI verb `context` once, from the root of the product, as Setup step 1
  of the loaded `SKILL.md` says. A run that fails is a failed launch. Its line `NO_PRODUCT_MD` means that the product
  has no `PRODUCT.md`.
- **The product files.** On the `impeccable` path of a look decision, items 3 and 5 run `<plugin>/references/procedures/design/product-files.md`. `init` and `document` are commands of that lane point.
- **The browser.** On the `generate` path, read the role of each server as
  `<plugin>/references/procedures/browser/browser.md`, "The role of a server", says. A browser of either
  role that the read does not find is the first failure, before any call. The call of `<plugin>/references/procedures/design/page-csp.md` runs once on a new blank tab of the background browser with no error. The result of the call
  decides, not the tool list. Close that tab after the call. The window browser gets no call here. The read of its role is its check, and its first call comes at the pick (`<plugin>/references/procedures/design/pick.md`, "The pick").

The maintainer owns the installation of `impeccable`. The lane only checks for it. The lane never installs or updates it, and never makes it a dependency of the plugin `celetis`. The lane never runs its `doctor`. The lane runs `init` only by `<plugin>/references/procedures/design/product-files.md`. It runs `extract` only at rung 1 of the component research and by `<plugin>/references/procedures/design/extract.md`. The lane runs `document` only by `<plugin>/references/procedures/design/product-files.md` and `<plugin>/references/procedures/design/document.md`.

## Missing

In a look decision, a failure of "The skill" or "The commands" is no stop. The look decision takes the hand-built path (`<plugin>/references/procedures/ui/look-decision.md`, "The two paths"). Step 1 of `<plugin>/references/procedures/ui/ui.md` shows this line, and the hand-over of its step 7 holds it:

`design: impeccable is not available (<cause>); the look decision takes the hand-built path with the quality bar of the plugin. To use impeccable: <setup action>.`

`<cause>` and `<setup action>` are one of these pairs:

- `the skill is not in the list`, or `its launch failed: <the exact error>`: `install or repair the impeccable skill from its own source`.
- `the installed version has no <command or file>`: `update impeccable`.

Each other failed check of a look decision is a stop (`<plugin>/references/procedures/stop/stop.md`, "The two modes"). The stop comes before any page, prototype checkout, or `shape` question. Its message names the exact cause and one setup action, which ends with "then
start the step again":

- The check stops by `<plugin>/references/procedures/design/product-files.md` with no `PRODUCT.md`, or `concept-seed` says `NO_PRODUCT_MD`: run `/impeccable init` once for
  the product.
- The read finds no background browser, or the call fails on it: add a Playwright MCP server with
  `--isolated` and `--headless`.
- No window browser, or a failed call on it at the pick: add a Playwright MCP server with
  `--isolated`, without `--headless`, `--viewport-size`, or `--device`.
- Either browser is busy, or is not the session's. Then the message names the cause and the page or the busy message of `<plugin>/references/procedures/browser/browser.md`, "The session's own browser", in place of a setup action.
- The host refused the `browser_run_code_unsafe` call: approve the call in the review of the host,
  or add a permission rule of the host for it. The plugin recommends no allow rule: the tool is
  "RCE-equivalent".
- The session cannot ask: run the look decision of the issue in a session that can ask.

The build tasks, the extract task, the motion pass, the design review, the finish review, and the `detect` scenario run with no `PRODUCT.md`. When the
skill, a command, or a reference file of one is missing, print one line, and go on. The design of the build and the design review print this line:

`design: impeccable is not available; <step> checks the quality bar of the plugin.`

`<step>` is `the design of the build` or `the design review`. The other steps print this line:

`design: impeccable is not available; <step> does not run.`

`<step>` is `the extract pass`, `the finish review`, `the motion pass`, `the capture of the other screens`, or `the detect scenario`. The step has no PASS, and it is no hold.

A missing `shot` gives only the step `the capture of the other screens`. The design review goes on with its other parts.

When the background browser of Assessment B is busy, fails, or is not the session's, the host
refuses its call, or the page is off loopback or asks for a sign-in, print this one line, and the
review goes on with its CLI scans:

`design: the page CSP blocks the in-page scan; <cause>.`

The design document after the build prints no `design: impeccable is not available` line. When the skill or `document` is missing at build time, it takes the hand-written path of its section of `<plugin>/references/procedures/design/document.md`.

When the background browser of Assessment A is busy, fails, or is not the session's, or the page of
A asks for a sign-in, print this one line:

`design: Assessment A reads no page; <cause>.`

When no motion of the thesis gets a capture (`<plugin>/references/procedures/design/motion-pass.md`, step 4), print this one line:

`design: the motion pass reads no page; <cause>.`

The pass then checks the "Verify" list of `animate` on the code.

When the finish review makes no valid capture (`<plugin>/references/procedures/design/build.md`, "The finish review"), print this one line:

`design: the finish review reads no page; <cause>.`

When the design review with no `impeccable` renders no page, print this one line:

`design: the design review reads no page; <cause>.`

In these three lines, `<cause>` is the cause. When the cause has a page, `<cause>` is the cause, `: `, and the URL
of that page. The step has no PASS, and it is no hold.

After a problem of the browser, the review goes on with the parts that need no Playwright browser. The same holds for the parts of Assessment B that need no Playwright browser (`<plugin>/references/procedures/design/review.md`, "The design review"). After a sign-in, the review goes on, and
Assessment B runs as its brief says.

In the lines of the page CSP and of Assessment A, `<cause>` is the cause that the assessment returns. When it also returns the URL of a
page or a busy message, `<cause>` is the cause, `: `, and that URL or message.

When the design review has no background browser, print this one line, and the review goes on with
the parts that need no Playwright browser, also `detect`, which runs its own browser:

`design: the background browser is missing; the assessments of critique open no page.`

## The lane points

The overlay rule: each lane point that uses `impeccable` has three parts:

1. What runs: the command or the CLI verb by its name, and its reference file as
   `<impeccable>/reference/<file>`. Add a section name when only one section applies.
2. The Celetis changes: each item names the part of the reference that it changes, and its Celetis
   source. An item restates no other part of the reference.
3. When it is missing: "Missing", or the act of the file that its row cites.

Read the reference before the command runs. Produce each output that the reference requires. A step
of the reference that no change names runs as the reference says. Each row names its command. The
row, or the file that it cites, holds the changes.

| Lane point | Command | Result |
| --- | --- | --- |
| The product files at the check of a look decision (`specify`, `bug`) | `init` (`<impeccable>/reference/init.md`) and `document`, scan mode (`<impeccable>/reference/document.md`), by `<plugin>/references/procedures/design/product-files.md` | `PRODUCT.md`, and outside the world path `DESIGN.md` and `.impeccable/design.json`, on the lane branch |
| Rung 1 of the component research (`specify`, `bug`) | `extract` (`<impeccable>/reference/extract.md`): only Steps 1 and 2 (`<plugin>/references/procedures/component-research/component-research.md`, "The ladder") | The `### In the product` list of `## Prior art` |
| The brief of a look decision (`specify`, `bug`) | `shape` (`<impeccable>/reference/shape.md`): only "Phase 1: Discovery interview" without the states question, and "Phase 3: Write the brief". No "Phase 2: Resolve the design direction" (its direction or concept choice) | The brief of `<plugin>/references/procedures/ui/look-decision.md`, "The look decision". The "States and ranges" part of the `shape` brief is no list that the prototype renders |
| A hand-built variant (`<plugin>/references/procedures/ui/ui.md`, step 3) | On a hand-built path that "Missing" did not give, when the skill list holds `impeccable`, invoke it as the item "The check" of `<plugin>/references/procedures/design/<host>.md` says. Bind `<impeccable>` to the folder of the loaded `SKILL.md` of `impeccable`. Then follow "The craft floor" | The bar of each variant |
| A new or replaced visual world, web or mobile (`specify`, `<plugin>/references/procedures/ui/visual-world.md`) | The direction round: `concept-seed --scope direction` and the decision page (`<plugin>/references/procedures/design/pick.md`, "The pick"). Each sketch and the build of `1` follow "The craft floor". A comp-led lock builds `1` by `<impeccable>/reference/new-work-comp.md`, as "The pick" says | The locked card is the pick |
| A whole screen, web | `generate` with the action `layout` on the real region of the screen, in the prototype checkout (`<plugin>/references/procedures/design/pick.md`, "The pick"). Each variant and the build of `1` follow "The craft floor" | The accepted variant is the pick |
| The diagnosis of the whole app, web (`specify`) | The two assessments of `layout`: the layout assessment, then `detect --json --scope layout` | The diagnosis comment of `<plugin>/references/procedures/ui/whole-app.md`. No "Apply" of `layout` |
| The skeleton of the whole app, web | `generate` with the action `layout` on the shell, in the prototype checkout (`<plugin>/references/procedures/design/pick.md`, "The pick"). Each variant and the build of `1` follow "The craft floor" | The accepted variant is the pick. A child of a whole-app epic takes the accepted shell of its parent |
| A smaller web change | `generate` on the element, in the prototype checkout. Each variant and the build of `1` follow "The craft floor" | The accepted variant is the pick |
| The build tasks, web and mobile | Setup steps 1 and 3 (`<plugin>/references/procedures/design/build.md`, "The build tasks") | UI code of the build, on the lane branch |
| The extract task after the build tasks, web and mobile | `extract` (`<impeccable>/reference/extract.md`), by `<plugin>/references/procedures/design/extract.md` | Shared tokens and components, and each use, on the lane branch |
| The motion pass after the build tasks, web and mobile | `animate`, and on the web its captures and its motion reviewer (`<plugin>/references/procedures/design/motion-pass.md`) | Motion on the elements of the change, on the lane branch |
| The design review after the build, web and mobile | `critique`, `audit`, the refine commands, and on the web `detect`, `shot`, `ignores`, and `hooks` (`<plugin>/references/procedures/design/review.md`, "The design review") | Fixes on the lane branch |
| The finish review after the design review, web and mobile | `<impeccable>/reference/new-work.md`, "7. Inspect and finish" (`<plugin>/references/procedures/design/build.md`, "The finish review") | Fixes on the lane branch, and the last disposition word in the task report |
| The design document after the build, each UI change | `document`, scan mode, on web and mobile; by hand on desktop and terminal (`<plugin>/references/procedures/design/document.md`) | `DESIGN.md`, and after a full run `.impeccable/design.json`, on the lane branch |
| The `detect` scenario of Verify | `detect` (`<plugin>/references/procedures/design/review.md`, "The detect scenario") | Evidence, web only: the exit code of each URL scan, and the result of each in-page scan |

At the `shape` and `generate` lane points, give the models and the `(measured)` lines of the
`## Prior art` section as references, and the lines of its `### Required behavior` list as
constraints. A measured value is never a target, and the pick stays the maintainer's (`<plugin>/references/procedures/design/pick.md`, "The pick").
At `generate` on the shell of the whole app, the findings of the diagnosis are constraints too.

## The craft floor

The craft floor applies at each lane point where the session or a sub-agent writes UI that the
maintainer sees:

- each HTML sketch of the direction round;
- each `generate` round;
- the build of variant `1` after a lock or an accept;
- each hand-built variant.

Such a write is a UI edit, not planning-only work. The source of the floor is
`<impeccable>/reference/craft-floor.md` only when `impeccable` is not missing at that lane point by "The check".
Else the source is `<plugin>/references/procedures/ui/quality-bar.md`. One write never loads both.
On a hand-built path that "Missing" gave, `impeccable` stays missing at each write of that path.

1. **The read.** Read the source immediately before the write.
2. **The content.** Use the real content, icons, fonts, and tokens of the product. Use no glyph
   icon, no placeholder icon, and no made-up content.
3. **The brief of a sub-agent.** The brief of a sub-agent that writes a sketch or a variant cites
   two paths: the source of the write, and
   `<plugin>/references/procedures/design/design.md`, "The craft floor".
4. **The rendered check.** Render each sketch, each hand-built variant, and the build of `1` at
   each size of the platform row. Check it against the "Verify" and "Refuse" lists of the source.
5. **The fix.** Fix each finding at this point:
   - On the direction round, fix it before the terminal question, also after a re-roll. On a
     re-roll, the open page draws each new sketch when it is written.
   - On a hand-built variant and on the build of `1`, fix it in step 5 of
     `<plugin>/references/procedures/ui/ui.md`, before the live opening.

On a `generate` round, the overlay shows each variant as it is written. There, `generate` reads
the craft floor before its edit. The session checks no variant before the accept, and step 5
checks the accepted variant `1`.

A terminal variant meets `<plugin>/skills/prototype/PICKER.md`, "The terminal", in place of either
source. On the hand-built path, a missing `impeccable` of "The check" is no stop. The hand-over of step 7 holds the
line of a look decision of "Missing".

## Can the session ask

The session can ask when the item "Can the session ask" of `<plugin>/references/procedures/design/<host>.md` says so. A session that cannot ask opens no page and takes
no card or variant. It stops with the last setup action of "Missing", by `<plugin>/references/procedures/stop/stop.md`, "The two modes". With `- unattended: yes` in the header, `<plugin>/references/procedures/stop/unattended.md`, "The steps", replaces the last two sentences. With `- chief: yes`, the session can ask, by `<plugin>/references/procedures/stop/chief.md`.
