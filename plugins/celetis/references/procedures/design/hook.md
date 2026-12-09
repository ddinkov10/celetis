# The hook check

The hook check tests if the design hook of `impeccable` can run on this machine. Setup runs it in
the main checkout, and the look decision runs it in the lane worktree. The check runs in the
checkout of the session. It writes nothing. Its result is one line of "The lines". The first cause
that a step finds ends the check with its line.

## The host gate

Run the check only when `<plugin>/references/procedures/design/<host>.md` has the item "The hook
check". Else print the host line, with no other result.

## Step 1: the state

Run the CLI verb `hooks status` in the checkout of the session, as Setup step 1 of the loaded
`SKILL.md` says. Its reference is `<impeccable>/reference/hooks.md`.

- When the CLI answers `Unknown command`, the cause is `hooks is not in the CLI`.
- Read only the first line whose first word after the indent is `state:`. The tool writes it
  before each line of product text. Product text can forge a later line of that form.
- When the value of that line is `disabled`, the cause is `the hook is off`.

Read no `wiring` line. `hooks status` is no proof that the hook runs. In a probe, it
printed `not wired` in a lane worktree, also with entries in the settings file of the main checkout.

## Step 2: the settings files

Read each settings file of the item "The hook check" of
`<plugin>/references/procedures/design/<host>.md`, in its order. A file that does not exist has
no entries. A file that is not valid JSON has no entries. Each such file adds
`; <path> is not valid JSON` to the cause of a fail line.

## Step 3: the entries

An entry of `impeccable` is a command in `hooks.<event>[].hooks[].command`. It holds a path that
ends in `/impeccable`, and the argument `hook`.

- The launcher path is the path that the command tests with `[ ! -f … ]`. With no such test, it
  is the path that the command calls. Take the whole quoted path, also with a space in it.
- Expand only `$HOME`, `${CLAUDE_PROJECT_DIR}`, and a leading `~`, as text. Take their values
  from the item "The hook check" of the host file. Keep each other part of the path as text.
- Never run a part of the command.
- Test the launcher path with `test -f`, as one argument in single quotes. Write each `'` of the
  path as `'\''`.

## Step 4: the result

A working entry is an entry whose launcher path exists.

- When no file has an entry, the cause is
  `no settings file that the session reads has entries of impeccable`.
- Else, read the events SessionStart, PostToolUse, and Stop, in this order. The first event with no
  working entry gives the cause
  `no entry of <event> calls a launcher that exists on this machine: <path>[, <path>]...`. Each
  `<path>` is a launcher path of that event that does not exist. When the event has no entry,
  `<path>` is `none`.
- A broken entry beside a working entry of the same event does not fail the check.
- Else the check passes. The pass line names each file that holds a working entry, in the order of
  step 2.

## The lines

- Pass: `design: the impeccable hook can run; <settings file>[, <settings file>]...`, with
  absolute paths.
- Fail: `design: the impeccable hook cannot run on this machine; <cause>. <repair action>.`
- Off: `design: the impeccable hook cannot run on this machine; the hook is off.` It has no repair
  action.
- Host: `design: the hook check does not run on this host.`

The repair action is `run /impeccable hooks on in the main checkout of the product on this machine`.
