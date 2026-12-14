# The extract task

## The extract pass

The extract task runs this section after the build tasks, on web and mobile. It follows the overlay
rule of `<plugin>/references/procedures/design/design.md`, "The lane points":

1. **What runs.** Run `extract` by `<impeccable>/reference/extract.md`, from the root of the
   product.
2. **The check.** Invoke `impeccable` as the item "The check" of
   `<plugin>/references/procedures/design/<host>.md` says. Run `context` once, as Setup step 1 of
   the loaded `SKILL.md` says. A missing skill, `extract`, or cited reference file, or a failed
   `context` run, gives the line of `<plugin>/references/procedures/design/design.md`, "Missing"
   with `the extract pass`. Then complete the task with no change and no commit. A `NO_PRODUCT_MD`
   line is no failure. Run no `init` and no `doctor`. The report names each `CONTEXT_STALE`
   directive.
3. **The condition.** Run "The diff test" below. When the lane diff adds or changes no token and no
   UI component, make no change and no commit.
4. **Step 1.** When the product has no shared place for components or tokens, ask no question.
   Complete the task with no change: the task cannot ask.
5. **Step 2.** The target is each token and component that the lane diff adds or changes. It is
   also each pattern of the same intent across the whole product. "only extract things used 3+
   times with the same intent" holds. When the spec names the component that stays, merge into that
   component. A component research can give that name.
6. **Step 6.** Write no `DESIGN.md`: the design document task writes it.
7. **The craft floor.** Items 2 and 3 of `<plugin>/references/procedures/design/design.md`, "The craft floor", apply.
   Read `<impeccable>/reference/craft-floor.md` immediately before the first UI edit, as Setup
   step 3 of the loaded `SKILL.md` says.
8. **No question.** Ask the maintainer no question. When the reference asks in another step,
   complete the task with no change. The report names the question.
9. **The commit.** Make one commit on the lane branch. Its message references `#<n>`. Commit no
   file under `.impeccable/`. Before the task ends, remove each untracked file that the task wrote
   there.
10. **The report.** The first line of the task report is:

    `Extract: <ran | no change: <the reason> | the Missing line>; diff read: <each file | none>; decision: <each token or component that the diff adds or changes | none>; merged: <each shared token or component | none>; uses changed: <each file | none>; other screens: <each screen beyond the change whose code changed | none>`

## The diff test

The extract task and the design document task
(`<plugin>/references/procedures/design/document.md`) run this test. Read the lane diff against
the merge base of the lane branch and the lane base. Read only the source files of the product:
`DESIGN.md`, `PRODUCT.md`, and the files under `.impeccable/` do not count. A token is a value of
the token or theme source. A component is a UI component of the product. The report names each file
that you read and your decision.

## The parity scenario

A plan with the extract task, on web and mobile, has this Verify scenario. It captures each screen
that `other screens` of the `Extract:` line names, on the lane and at the merge base. It captures
each screen at each size of the platform row
(`<plugin>/references/procedures/ui/platform-rows.md`, "The platform rows"). It captures by
`<plugin>/references/procedures/ui/captures.md`, "Captures". The oracle is the judgment of the
Verify agent: a visible change of layout, color, type, spacing, or content is FAIL. With
`other screens: none`, the scenario passes with no capture. The scenario needs no hold.
