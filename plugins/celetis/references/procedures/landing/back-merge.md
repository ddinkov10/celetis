# A back-merge that stops

The issue has the mark `also:<branch>`. Step 3 of `<plugin>/references/procedures/landing/landing.md`
puts the change on the default branch. Then `land` merges the default branch into each marked branch.
A stop of that merge prints `land: the change of #<n> is on <default branch>; <text>`. The change is
on the default branch, and the issue stays open. The change did not cause the stop, so step 4 of the
landing does not apply to it.

## The act for each line

Act on the first line that holds a case below.

1. **An exit 4 or exit 5 line of `celetis --agent <host> land <n> '<subject>'` that names a repair worktree.**
   1. Enter that worktree (`<plugin>/references/procedures/worktree/<host>.md`).
   2. Read the other side, and resolve each conflict or fix the failed check. Keep the behavior of both
      sides. Use `<plugin>/references/procedures/worktree/worktree.md`, "A conflict with the lane base",
      steps 2 and 3. Commit the merge there.
   3. Run the verify gate of the project there.
   4. Return to the main checkout, and run `celetis --agent <host> land <n> '<subject>'` again.

   The repair is integration work and no task of the plan.
2. **An exit 4 line of that `land` that says that the marked branch changed.** Run
   `celetis --agent <host> land <n> '<subject>'` again. Make no fix task.
3. **Each other stop, and the repair limit.** Write the output as `## Landing refused` by step 5 of the landing.

   Then run `celetis --agent <host> issue <n> ready-for-human`, and stop.

Count each run of case 1 or case 2 as a refusal. Use the limit of step 5 of the landing.
At that limit, apply case 3.

A run of `land` can end with one line for each stopped branch. Act on the lines of case 1 first, then
on the lines of case 2, then on the other lines.

## A line for the maintainer

A line `celetis land --update <branch>` is an act of the maintainer. Quote it in the last message, and
run nothing for it. Run `land --update` only when the maintainer asks for it.
