## The design review

The review refines the chosen look on the rendered screen and keeps its direction
("refinement preserves; redesign replaces" of `impeccable`). It follows the overlay rule of
`<plugin>/references/procedures/design/design.md`, "The lane points":

1. Run the skill commands `critique`, then `audit` by `<impeccable>/reference/audit.md`
   (`<impeccable>/reference/audit.native.md` on mobile), each by its reference (`<plugin>/references/procedures/design/design.md`, "The check"). The launch of the skill is the item "The check" of `<plugin>/references/procedures/design/<host>.md`. On the web:
   - Both assessments of `critique` use the background browser. Assessment B runs after
     Assessment A has returned, in place of the parallel spawn of the "Sub-agent gate" of
     `<impeccable>/reference/critique.md`. Each assessment closes its own tab before it returns,
     and its tab list counts the tabs of the review session and of its assessments as the
     session's.
   - The brief of each assessment names the background browser, in place of the browser choice of
     `<impeccable>/reference/critique.md`. The brief cites `<plugin>/references/procedures/browser/browser.md` whole, with `<plugin>/references/procedures/browser/<host>.md` of the bound host by its resolved path. The brief also names the row of Assessment A and Assessment B in "The acts", as "The role of a server" of that file says.
   - The brief of Assessment A names no call: A reads the page as the product serves it.
   - The brief of Assessment B also cites `<plugin>/references/procedures/design/page-csp.md`, with `<plugin>/references/procedures/design/<host>.md` of the bound host by its resolved path. B follows it: B opens a new tab of the
     background browser and runs the call before its navigation. On another origin, or on a page
     that asks for a sign-in, B closes the tab, runs no preflight and no injection, and returns
     the URL of the tab. B removes the `.playwright-mcp/` files that its tool results
     name, and its result says that no overlay stays visible.
   - When B returns a URL or a tool problem, print the one line of `<plugin>/references/procedures/design/design.md`, "Missing" with that cause.
   - An assessment with no background browser, or with one that is busy, fails, or is not the
     session's, opens no page. It returns its result from the source, with that outcome and its
     cause. The review session prints the one line of `<plugin>/references/procedures/design/design.md`, "Missing" for that outcome; the line of a
     missing background browser comes once.
   - After Assessment A returns a background browser that is busy, fails, or is not the session's, Assessment B makes no call to that server. In that case, Assessment B does only its parts that need no Playwright browser. In that case, the review prints no line for B. In that case, the line of A is the one line of `<plugin>/references/procedures/design/design.md`, "Missing" for that problem.
2. Fix the findings with only the refine commands that they name, each a skill command run by its
   reference, and on a change that renders data of the product (a list, a name, a number, text that a
   person writes) also `harden` in the first round, though `critique` and `audit` do not name it. The
   commands are `polish`, `harden`, `clarify`, `adapt`, `layout`, `typeset`, `optimize`, and
   `onboard`. The commands `bolder`, `quieter`, `distill`, `colorize`, `animate`, `delight`, and
   `overdrive` change the direction: the review never runs them.
3. On the web, run the CLI verb `detect` of `impeccable` with `--json` and `--viewport <W>x<H>`
   on the URL. Run it once at each size of the platform row, and fix its findings.

The review covers the rendered screen in the context of the brief, at each size of the row. On a
whole-app change, it covers the keys of the inventory in the `## Prototype` record of the spec. On
the world path, it covers the first screen and the rest state of each other top-level screen of
the kind, because the change reaches every screen. A child of a whole-app epic reviews the keys of
its own screens.

Run at most two rounds. The task report keeps each finding that needs a new look, each unfixed
finding, and the degraded mark of a `critique` that could not start its own subagents. The review
commits no file that it wrote under `.impeccable/`, for example the report of `critique`. Before
the task ends, remove each such untracked file, so that `git status --porcelain` shows none of
them. Only an ignore of "The detect scenario" and the kept build path of
`<plugin>/references/procedures/ui/visual-world.md`, "The visual world", commit `.impeccable/config.json`.

## Without `impeccable`

When "Missing" of `<plugin>/references/procedures/design/design.md` gives the design review its quality-bar line, run this section. It replaces the three steps of "The design review". The paragraphs after those steps still apply: the screens, the two rounds, the task report, and the clean `git status --porcelain`. The review is no hold.

1. Print the line of `<plugin>/references/procedures/design/design.md`, "Missing", for `the design review`.
2. Render each screen that "The design review" covers, at each size of the platform row (`<plugin>/references/procedures/ui/platform-rows.md`, "The platform rows").
   - On the web, render in the background browser (`<plugin>/references/procedures/browser/browser.md`). On mobile, render in the simulator or emulator of the row.
   - Make each capture as `<plugin>/references/procedures/ui/captures.md` makes one. Run no tools check of that file, use no folder of it, and post nothing. Put the capture outside the lane or in an ignored folder.
   - Use only the session's own browser (`<plugin>/references/procedures/browser/browser.md`, "The session's own browser").
   - With no browser or simulator, render nothing. Print the line `design: the design review reads no page; <cause>.` of `<plugin>/references/procedures/design/design.md`, "Missing". Then check the code only.
3. Run "The check" of `<plugin>/references/procedures/ui/quality-bar.md` on each render, or on the changed code when step 2 rendered nothing.
4. Fix each finding that keeps the direction of the chosen look. Fix it by hand, at the point that the finding names. Run no refine command and no `detect`. Render again after a fix.
5. Fix no finding that needs a new look. The review refines and never redesigns. Put each such finding and each unfixed finding in the task report.

## The detect scenario

On the web only. On the running page, run the CLI verb `detect` of `impeccable` with `--json`
and `--viewport <W>x<H>` on the URL. Run it once for each size of the platform row:

- Exit 0: evidence of no primary findings, not proof of quality.
- Exit 2: FAIL. Its fix fixes the finding, or records an ignore with its reason:
  `<impeccable>/scripts/impeccable ignores add-value <rule> <value> --reason <text>`, and commits
  the `.impeccable/config.json` that this writes.
- Exit 1: a target was not scanned, so the scenario has no PASS.

An advisory finding never changes the exit code, so it never fails the scenario.
