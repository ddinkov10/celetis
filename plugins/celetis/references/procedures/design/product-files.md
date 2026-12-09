# The product files of the check

On the `impeccable` path of a look decision, items 3 and 5 of
`<plugin>/references/procedures/design/design.md`, "The check", run this file. It follows the
overlay rule of that file, "The lane points". No other lane point runs it.

## No PRODUCT.md

Item 3 runs this section when `context` prints `NO_PRODUCT_MD`, or when `git status --porcelain` shows `PRODUCT.md` untracked.

1. Run "Can the session ask" of `<plugin>/references/procedures/design/design.md`. A session that cannot ask stops with the `init` setup action of "Missing".
2. Run `init` by `<impeccable>/reference/init.md`, from the root of the product in the lane worktree, with the maintainer.
3. Step 5: ask the question of the build path as the reference says. Skip its configuration of live mode: `<plugin>/references/procedures/design/page-csp.md` owns it.
4. Step 6: commit `PRODUCT.md`, and `.impeccable/config.json` when `init` wrote it, in one commit on the lane branch. The message references `#<n>`. Commit no other file that `init` wrote.
5. Go on with item 4. Run no second `context`, as Step 6 says.

When `init` ends and the root has no `PRODUCT.md`, stop with the `init` setup action of "Missing". The maintainer stopped the interview, or the "Completion gate" fails.

An untracked `PRODUCT.md` comes from an interrupted earlier run. Commit it as in step 4, and run no `init`.

## No DESIGN.md

Item 5 runs this section outside the world path (`<plugin>/references/procedures/ui/visual-world.md`). It runs when the root of the product has no `DESIGN.md`, or when `git status --porcelain` shows `DESIGN.md` untracked. On the world path, item 5 runs no `document`: the design document task writes the new world after the build. It records only the line.

1. Run `document` by `<impeccable>/reference/document.md`, in scan mode, from the root of the product, with the maintainer. Item 3 is complete, so Step 3 can read the brand commitments of `PRODUCT.md`.
2. "Two paths": when the scan finds no tokens, no component files, and no rendered site, offer no seed mode. Then write no `DESIGN.md`.
3. Commit `DESIGN.md` and `.impeccable/design.json` in one commit on the lane branch. The message references `#<n>`.

When the maintainer stops `document` and the root has no `DESIGN.md`, the look decision goes on.

An untracked `DESIGN.md` comes from an interrupted earlier run. Commit it with its `.impeccable/design.json` as in step 3, and run no `document`.

## The line

When item 3 or item 5 found a missing file, the check prints one line:

`Product files: PRODUCT.md <present | init, <commit> | committed, <commit>>; DESIGN.md <present | document, <commit> | committed, <commit> | not written: <the world path | no design assets | stopped by the maintainer>>`

`<commit>` is the short SHA of the commit of that file. The slot `committed` means that the check committed an untracked file and ran no `init` and no `document`. The hand-over of step 7 of `<plugin>/references/procedures/ui/ui.md` holds that line.
