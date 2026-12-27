## The platform rows

The platform row of a kind gives the live use, the switch of the variant, the sizes of the check,
and the form of the capture. A step number in this file is a step of `<plugin>/references/procedures/ui/ui.md`, "The procedure".

| Kind | Live use | Variant switch | Sizes | Capture |
| --- | --- | --- | --- | --- |
| Web | The browser pane of the host, else the default browser | `?v=<key>` and the picker of `<plugin>/skills/prototype/PICKER.md` | 1440×900 and 375×812 | A PNG screenshot from the background browser (`<plugin>/references/procedures/browser/browser.md`, "The two browsers") |
| Mobile | A simulator or an emulator | The launch argument `--prototype-variant <key>` and the overlay of `<plugin>/skills/prototype/PICKER.md`, "Mobile and desktop" | A small phone near 375×667 points or 360×640 dp, and a large phone near 430×932 points or 412×915 dp | A screenshot of the simulator or the emulator |
| Desktop | The app window | The launch argument `--prototype-variant <key>` and the overlay of `<plugin>/skills/prototype/PICKER.md`, "Mobile and desktop" | The smallest window that the app allows (800×600 when it sets no minimum), and 1920×1080 | A window screenshot |
| Terminal | A terminal pane | The forms of `<plugin>/skills/prototype/PICKER.md`, "The terminal" | 80×24 and 160×48 (columns×rows) | A VHS tape: `Screenshot` writes a PNG of still output, and `Output` writes a GIF of moving output |

- A variant key is `0` or `1` to `N`, by `<plugin>/skills/prototype/PICKER.md`, "Celetis rules". `0` is
  **Today**: the screen as the trunk has it. It exists only where "Where the variants live" says.
  `1` to `N` are the new variants. A missing, unknown, or out-of-range value of the switch opens
  on `1`, also the value `0` when the prototype has no `0`.
- The `AGENTS.md` of the product names its kind and each difference from the default row. Examples
  are a tablet size that it adds and a default size that it leaves out. When the page itself uses
  a key of the picker, `AGENTS.md` names the replacement key.
- When `AGENTS.md` names no kind, take the kind from the code, and show it in step 1.
- A product with two kinds, for example a web app and a mobile app, uses the row of the screen that
  the change touches.
- A mobile size is the simulator or emulator device that is closest to it.
- **One booted device at a time.** Take the captures of one size, and shut that device down before you
  boot the next one. Before the step ends, shut down each simulator or emulator that this session
  booted, and no other. Keep a device that the person uses live, or that another session holds.
- A VHS tape sets the terminal size with `Set Columns` and `Set Rows`. These two do not combine
  with `Set Width` or `Set Height`.
- The desktop row has no checked source. The first product of the desktop kind checks it and names
  each difference in its `AGENTS.md`.

## The UI command

On the web, each act of a look decision that serves the product starts the UI command of the
product, and no other server. Step 1 of `<plugin>/references/procedures/ui/ui.md` stops the look decision when
`AGENTS.md` names neither a UI command nor page files.

- **The line.** On the web, the `AGENTS.md` of the product names its UI command. That command
  serves the UI and rebuilds it on a change of the source. The line also names the URL that the
  command serves, or the output line that prints the URL. A product whose UI is static HTML files
  names its page files in place of a command.
- **A product line.** The line is free text of `AGENTS.md`, not a key of `.celetis.yaml`. Read the
  command and the URL from its words.
- **The forms.** When the command differs between platforms, `AGENTS.md` names each form. Run the
  form of the platform of the machine that runs the step.
- **The start.** Start the UI command in the background, in the checkout that the act names. Start
  it before the first act that needs the product. Start your own instance there. Take its URL from
  its output line, or from the fixed URL of the line. Wait until that URL answers. Then use only the
  URL of your own instance. Start one instance for each checkout in a
  session, and reuse it for each later act in that checkout. Use no server that another checkout
  started: it serves other source.
- **A busy URL.** When the line names a fixed URL, check it before the start. When it already
  answers, another server holds it. Then stop the look decision by
  `<plugin>/references/procedures/stop/stop.md`, "The two modes". The setup action is: stop the
  server at that URL, then start the step again. When your instance ends before its URL answers,
  stop the same way, and quote its last output line.
- **The stop.** Stop the instance at step 10, "The cleanup", and before each stop of the look
  decision.
- **Page files.** A static product starts nothing. An act opens the page file that holds the screen
  of the brief, in the checkout that the act names.

## Where the variants live

The variants live in the prototype checkout: the branch `prototype/<n>-<slug>`, never the lane
branch (`<plugin>/docs/issue-tracker.md`, "Branches, PRs, merge"). The prototype uses live data
where the product can give it, as its `AGENTS.md` says. When real use cannot reach the context of
the brief, a fixture of the prototype makes it. The prototype has no `?state=` parameter, also not
a hidden one.

From the lane worktree, `git worktree add -b prototype/<n>-<slug>
<main>/.claude/worktrees/prototype-<n>-<slug>` checks out the prototype (`<main>` is the main
checkout). When `<plugin>/references/procedures/worktree/<host>.md` has a rule for a second checkout, follow it there. Install there what the UI command of the product needs ("The UI command"). A capture script is committed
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

The captures go in `.celetis/scratch/captures/` of the prototype checkout. Git ignores that
folder, so no branch holds a capture.
