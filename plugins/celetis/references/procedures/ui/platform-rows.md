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
