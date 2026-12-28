## Contents

- **The tools check:** the check of `gh` and of the capture tool, before the build.
- **The hide:** the hide of the picker or the overlay on the web.
- **The file:** the folder, the label, and the name and the alt text of each capture.
- **Look before the post:** the read of each capture for a secret.
- **The post:** the first line of the comment, and the `--attach` command.
- **The build beside the pick:** the Verify scenario that renders the pick again beside the build.

## Captures

A capture is a screenshot or a terminal recording of one variant at one size. The captures of
step 8 of `<plugin>/references/procedures/ui/ui.md`, "The procedure" use this section. A step number below is a step of that file. The view GIFs of `<plugin>/skills/prototype/PICKER.md`, "The terminal",
are no capture, and they are not posted on the issue. For still terminal output, the capture of a
key is the output under the header of that key. The capture repro of a visual bug in `bug`, and
the after-fix capture of a Verify scenario of `plan`, use it too: one capture of what fails, at one
size, with no variants. The diagnosis of `<plugin>/references/procedures/ui/whole-app.md` uses it too: one capture of each key of its
inventory at each size, with no variants. The build beside the pick uses it too ("The build beside the pick" below).

**The tools check.** Run it before the build, and before the first capture of a repro. Get the
`tracker` of the project from the reader CLI
(`<plugin>/references/procedures/reader-cli.md`). The two `gh` lines hold only for the
tracker `github`. With the tracker `local` or `plane`, the check is only the capture tool. The engine stores a capture as a blob, or uploads it to the Plane server. The check runs no `gh` and does not stop for a missing `gh`.
`<plugin>/references/procedures/ui/<host>.md`, "Captures in a cloud session", says whether the two
`gh` lines hold in a cloud session of the host.

- With the tracker `github`: `gh --version` prints 2.99.0 or later. The `--attach` flag came in 2.99.0.
- With the tracker `github`: `gh repo view --json url --jq .url` prints a URL that starts with
  `https://github.com/`. GitHub Enterprise Server does not support `--attach`.
- With each tracker, the capture tool of the row (`<plugin>/references/procedures/ui/platform-rows.md`, "The platform rows") is there. On the web it is the background browser (`<plugin>/references/procedures/browser/browser.md`, "The two browsers" and "The role of a server"). Otherwise it is the simulator or the emulator, the app, or VHS.

A failed check stops the step before the build. The stop names the update of `gh` or the setup of
the tool. There is no fallback: the captures go only on the issue. In a step session, hand the
stop to the issue by `<plugin>/references/procedures/stop/step-session.md`.

**The hide.** On the web, a capture hides the picker or the overlay of step 4 through the `style`
property of its element, for example `element.style.display = 'none'`, with no added style sheet:
the CSP of the page blocks an added style sheet, not the `style` property. The capture tab is a new
tab with no call of `<plugin>/references/procedures/design/page-csp.md`.

**The file.** Put each capture in `.celetis/scratch/captures/` of the checkout that took it. A capture
of a Playwright MCP server follows `<plugin>/references/procedures/browser/browser.md`, "The output files".
A label is a short kebab-case name of what the capture shows, for example `long-title`.

- A capture of a variant is `<variant>-<size>.png`, or `.gif` for moving terminal output, for
  example `1-1440x900.png`. Its alt text is `<key> <name>, <size>`, for example
  `1 Quiet, 1440×900`. A capture of variant `0` is `0-<size>.png`, with the alt text
  `0 Today, <size>`.
- A capture of the skeleton of `<plugin>/references/procedures/ui/whole-app.md` is `1-<key>-<size>.png`, with the key of the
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
each capture with example data. A capture on the issue of a public repository is public. In a
cloud session, a capture can be a file on the branch `celetis/captures`. In a public repository,
that file is public, and it stays on the branch.

**The post.** Write the body to a file. Its first line is one of these plain lines:

- `Captures: <the question>` for the captures of step 8, with `part <i> of <k>` at the end when
  the captures need more than one comment;
- `Capture repro: <label>, <size>` for the repro of a visual bug;
- `After-fix capture: <label>, <size>` for the capture of a Verify scenario;
- `Diagnosis: the layout of the whole app` for the diagnosis of `<plugin>/references/procedures/ui/whole-app.md`, with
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
   commit is missing from the local repository, run `git fetch origin <branch>` first. When `origin` does
   not have that branch, take the commit by `<plugin>/references/procedures/prototype-archive.md`.
   When the archive does not hold it, the scenario has no PASS, and the report says why. Then run
   `git worktree add --detach <scratch>/pick <commit>`, with a scratch folder outside the lane
   worktree. Install there what the UI command of the product needs
   (`<plugin>/references/procedures/ui/platform-rows.md`, "The UI command").
2. Start the pick in `<scratch>/pick` as the row (`<plugin>/references/procedures/ui/platform-rows.md`, "The platform rows") says. On the web, start it by "The UI command" of that file.
   Open it on the key of the pick, and hide the picker ("The hide").
   Make the capture of the pick at each size of the captures of the pick.
3. Start the build in the lane worktree, on the web by
   `<plugin>/references/procedures/ui/platform-rows.md`, "The UI command". Capture it in the context of the brief at each size of the captures of the
   pick. On the world path, the context is "The first screen" of `<plugin>/references/procedures/ui/visual-world.md`. When real use cannot reach that context, change no tracked file of the lane worktree: run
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
6. After the post, stop each instance of the UI command that the scenario started. Then remove each detached worktree with `git worktree remove <scratch>/pick`, and
   `git worktree remove <scratch>/build` when it exists.
