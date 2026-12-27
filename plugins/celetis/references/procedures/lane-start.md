# The lane start

The start of a lane. The lanes `bug`, `chore`, `feature`, `hotfix`, and `quick` apply "The Iron Law" and "Before
step 1" after the Celetis entry and before their step 1. They apply "Start the issue" at the end of their classification
step, with their own name as `<lane>`. The input of the lane is free
text or `#<n>`.

## The Iron Law

```
NO STEP SKIPPED. NO STEP REORDERED.
```

Each step is the next one's precondition. Perceived simplicity waives nothing: a small change runs
the same lane. If you have not completed step N, you cannot start step N+1.

## Before step 1

Run `celetis --agent <host> setup status` once, in the checkout of the entry. It is the first act
of the lane: it comes before each read of the issue, each issue write, each label change, and
each branch or worktree. Each new lane invocation runs it again, also after a classification that
hands the request to another lane. An entry stop (a denied read, an invalid `.celetis.yaml`)
comes first; after an entry stop, this check does not run.

- **Exit 0:** the project is wired. Go on to step 1. The report can hold lines that start with
  `setup: suggestion:` or `setup: deprecated:`. Show those lines to the person once. Show the line
  that starts with `Run /celetis:setup` too, when the report has it. A `setup: deprecated:` line alone
  has no such line. Then go on in the same turn. Ask no question, and post no comment and no
  label for them, also in a step session.
- **Exit 6 in a sandbox:** a blocked observation, for example a tracker read with no network.
  Run the same command again once, with the same cwd, by the approval procedure for a sandbox
  block of the host (`<plugin>/references/procedures/entry/<host>.md`). Use the exit of that
  run.
- **Each other exit:** show the person each line that the command printed. Its report ends with
  the setup action, the line that starts with `Run /celetis:setup` or `Enter the main checkout`;
  a later warning line, for example of the event record, does not replace that action. The report
  is the last act of the lane: it runs no setup, writes no issue, comment, or label, and makes no
  branch or worktree. In a step session too, it posts no stop comment and changes no readiness
  label.

## Start the issue

A request with no issue takes "Free text".

### Free text

Fill the template of `<plugin>/references/procedures/intent.md` into a file, then apply
`<plugin>/references/procedures/new-issue.md`. Go on with the new key or the picked key as for a
given `#<n>`: "An epic", then "Any other issue".

### An epic

Given `#<n>` whose issue carries `epic`: stop. An epic has no branch, and each child runs its
own lane.

### Any other issue

Apply `<plugin>/references/procedures/domain-label.md`. Then run
`celetis --agent <host> issue <n> route <lane>`.
