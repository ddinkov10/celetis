# The browser

The two browsers of a session, the read that gives a Playwright MCP server its role, the browser of
each act, and the rules of the session's own browser. `plan` and `verify` cite it at a browser
scenario of the Verify phase, the step text cites it for a sign-in, and the UI procedure, the
component research, and the design procedure cite it where they open a page.

## Contents

- **The two browsers:** the background browser, the window browser, and the tools that are
  neither.
- **The role of a server:** the read before the first call, and the role from the arguments.
- **The acts:** the browser of each act, its outcome when that browser is missing, and the setup
  actions.
- **A page behind a sign-in:** the outcome of each act of the background browser.
- **The session's own browser:** the tab list, the busy message, the attach flags, and the idle
  close.
- **The output files:** where a call writes its files, and their removal before the step ends.
- **The part of each host:** the read, the tool names, and a failed call. It also holds the browsers that no act uses. It is in `<plugin>/references/procedures/browser/<host>.md`: `claude.md`, `codex.md`, and `opencode.md`.

## The two browsers

Each browser is a browser of the session's own ("The session's own browser").

- **The background browser** shows no window on the screen of the maintainer. It does each agent
  check: each act of "The acts" but the `generate` pick and its sign-in. Its named form is a
  Playwright MCP server with `--isolated` and `--headless`. Three other tools count when they show no window. One is a script with a headless browser, for a capture of `<plugin>/references/procedures/ui/captures.md`. The second is a remote browser tool of the host, which runs its browser on another machine, for rung 4 of `<plugin>/references/procedures/component-research/component-research.md`, "The ladder". The third is the headless browser of the e2e runner of the product, only for a Verify scenario that is an e2e test. `<plugin>/references/procedures/e2e.md`, "The PASS", gives the run of that scenario. The read of "The role of a server" does not apply to the third tool. The CSP-bypass call of `<plugin>/references/procedures/design/page-csp.md` and the design review of `<plugin>/references/procedures/design/review.md` need the named form. They need it because they use `browser_run_code_unsafe` and the other tools of the Playwright MCP server.
- **The window browser** is a Playwright MCP server with `--isolated` and no `--headless`. It shows
  a window. It does only the `generate` pick of `<plugin>/references/procedures/design/pick.md`, "The pick", and the sign-in for that pick ("A page behind a sign-in").
  The page of each tab takes the size and the pixel ratio of its window. So the session sets no
  viewport, screen, or device scale on a tab of this browser. It calls no `browser_resize`, and no
  `setViewportSize` or `Emulation.setDeviceMetricsOverride` in `browser_run_code_unsafe`. A sized
  check runs in the background browser. Before the first navigation of each tab, maximize the window
  of that tab with `browser_run_code_unsafe` and this call:

  `async (page) => { const cdp = await page.context().newCDPSession(page); const { windowId } = await cdp.send('Browser.getWindowForTarget'); await cdp.send('Browser.setWindowBounds', { windowId, bounds: { windowState: 'maximized' } }); }`

  A failed or refused maximize call is no stop. The act goes on in the window at its size.

A tool that shows a window does no agent check: a Playwright MCP server with no `--headless`, and
the browser pane of the host. A server with `--extension`, `--cdp-endpoint`, or
`--shared-browser-context` is neither browser.

## The role of a server

Before an agent's first call to a Playwright MCP server, read the configuration of each configured server that runs `@playwright/mcp` or its program `playwright-mcp`. The server name does not matter. The agent reads the configuration as `<plugin>/references/procedures/browser/<host>.md` says.
The read starts no browser. The role of each server comes from its arguments:

- A server whose mode the arguments do not show has no role, and the agent does not use it: for
  example a mode in the environment of the server (`PLAYWRIGHT_MCP_HEADLESS`) or in a `--config`
  file.
- A server with no `--headless` and with `--viewport-size` or `--device` in the arguments has no
  role: its pages do not follow the window.
- For each other server, `--headless` in the arguments makes the background browser, and no
  `--headless` makes the window browser.

When two servers have the same role, use one of them. Each actor reads the roles itself: a session,
and each child agent that makes browser calls. A brief that gives a browser act to a child cites
this file whole. It also cites `<plugin>/references/procedures/browser/<host>.md` of the bound host by its resolved path. It names the row of the act in "The acts". The child makes no stop and no issue
act: it returns the outcome of its row, the cause, and the setup action or the page to the session
that gave it the act, and that session makes the stop or the report of the row.

The names `playwright` and `playwright-window` of `<plugin>/README.md`, "Requirements", are a
recommendation; the role comes only from the arguments. So a host with only an old `playwright`
entry with no `--headless` has a window browser and no background browser.

## The acts

A browser is missing when the read finds no server of its role. A busy or failed server gives the
same outcome.

| Act | Browser | When that browser is missing |
| --- | --- | --- |
| A Verify scenario in a browser, inline, in a step session, or in a child, also a browser check that the `AGENTS.md` of the product asks for | Background | The scenario cannot run and has no PASS. The act is the stop of `<plugin>/references/procedures/stop/verify-scenario.md` in a step session, and the report of the interactive session otherwise, with the setup action. A scenario that is an e2e test runs in the browser of its e2e runner, so a missing server does not block it |
| The check of step 5 of `<plugin>/references/procedures/ui/ui.md`, "The procedure", and a capture of `<plugin>/references/procedures/ui/captures.md`. A capture here is one of the captures of step 8, the capture repro, the after-fix capture, and the build beside the pick | Background | The tools check of `<plugin>/references/procedures/ui/captures.md` fails and stops the step with the setup action |
| Rung 4 of `<plugin>/references/procedures/component-research/component-research.md`, "The ladder" | Background | The next source of the rung, then a limit sentence |
| Assessment A and Assessment B of `<plugin>/references/procedures/design/review.md`, "The design review", and the capture there of a top-level view with no URL of its own | Background | The one line of `<plugin>/references/procedures/design/design.md`, "Missing", and the review goes on with the parts that need no Playwright browser |
| The CSP-bypass call of `<plugin>/references/procedures/design/design.md`, "The check", on the `generate` path | Background | The stop of `<plugin>/references/procedures/design/design.md`, "Missing" |
| The `generate` pick, and its sign-in | Window | At the check: the stop of `<plugin>/references/procedures/design/design.md`, "Missing". At the pick: the stop of `generate` in `<plugin>/references/procedures/design/pick.md`, "The fallback of the pick" |

The capture row applies at the tools check of `<plugin>/references/procedures/ui/captures.md`.
At the after-fix capture and at the build beside the pick, each a Verify scenario, a missing background browser gives the Verify row.

No row falls back to the other browser, also when its own browser is missing. Only the URL scans of
the `detect` scenario run their own headless browser of `impeccable`, and are not in the table. The
element counts and the in-page scans of that scenario take the Verify row.

The setup action of a missing background browser is: add a Playwright MCP server with `--isolated`
and `--headless`. The setup action of a missing window browser is: add a Playwright MCP server with
`--isolated`, and with no `--headless`, no `--viewport-size`, and no `--device`.

## A page behind a sign-in

An act of the background browser never asks the maintainer to sign in and never enters a
credential. On a page that asks for a sign-in, it closes the tab and takes the outcome of its row of
"The acts" for a missing browser, with the cause "the page asks for a sign-in":

- The stop of a Verify scenario names the page and the cause in place of a setup action. A Verify
  scenario that needs the maintainer's own signed-in account is a check by hand, as the sort rule
  of `plan` says ("the person's own signed-in account" goes to "After the landing").
- A check or a capture of the prototype (steps 5 and 8 of `<plugin>/references/procedures/ui/ui.md`, "The procedure") stops with the cause and the setup action. The setup action is to give the prototype example data or a route that needs no sign-in. The cookies of a sign-in in the window browser do not reach the
  background browser.
- Assessment A closes its tab and returns its result from the source, with the cause and the URL of
  the tab.
- Assessment B closes its tab and returns the URL, as `<plugin>/references/procedures/design/review.md`,
  "The design review", says.
- Rung 4 gives the next source and a limit sentence.

The only sign-in of the maintainer is the one of the pick, in the window browser, as
`<plugin>/references/procedures/design/page-csp.md` says. With `- unattended: yes` in the header of the session,
`<plugin>/references/procedures/stop/unattended.md`, "What still blocks", item 2, replaces this sign-in.

## The session's own browser

Use, drive, close, or reset only a browser that the session opened. Before the first page of an
act, list the tabs of the browser, for example with `browser_tabs` of the Playwright MCP server. A
browser that shows a page that the session did not open, or that another browser holds, is not the
session's: make no further call to that tool, and take the outcome of the row of the act. That
outcome names the cause "the browser is not the session's", with the page or the busy message, in
place of a setup action. The person's own signed-in browser is never the session's.

On a profile that another browser holds, the Playwright MCP server answers `Browser is already in
use for <profile>, use --isolated to run multiple instances of the same browser`. With
`--isolated`, it keeps its profile in memory. With `--extension` or `--cdp-endpoint`, it connects
to a running browser, and with `--shared-browser-context`, it shares its pages with other clients.
Neither is the session's.

The background browser closes after one hour with no completed call, and loses its tabs. The next
call starts a new browser. So an act that waits more than one hour between two calls lists the tabs
again and opens its page again.

## The output files

A Playwright MCP server resolves its files against its workspace root: the folder where the host
started. For a step session, that root is the main checkout, also after the session enters the lane
worktree. A call with a `filename` resolves a relative name against that root. A call with no
`filename` writes an automatically named file, for example a snapshot, a console log, or a
screenshot. Its tool result names the file. In a session that the engine started, the environment
names an output folder of the session outside every working tree. The server writes the file there.
In a session that a person started directly with the host, the server writes the file to
`.playwright-mcp/` of the workspace root.

- Give each `filename` an absolute path in `.celetis/scratch/captures/` of the checkout that does the work. That checkout is the lane worktree, or the prototype checkout of `<plugin>/references/procedures/ui/platform-rows.md`, "Where the variants live". Never give a bare relative
  name.
- Remove each untracked file that a call wrote to `.playwright-mcp/` of the workspace root before
  the step ends. Leave each file in the output folder of the session. Then `ls` of that
  `.playwright-mcp/` and `git status --porcelain` of the checkout that does the work show none of
  the files of the calls. A host can refuse a Git command of the lane session in the main checkout.

The rules of this file hold for each server: the background browser and the window browser. The rules also hold for each actor that makes browser calls. A child applies them too. Its brief cites this file whole, with its host file ("The role of a server").
