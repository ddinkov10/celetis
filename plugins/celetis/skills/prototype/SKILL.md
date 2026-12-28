---
name: prototype
description: Build a throwaway prototype to answer a design question. Use when the user wants to sanity-check whether a state model or logic feels right, or explore what a UI should look like.
---

**Celetis entry.** Do this on each invocation, including a same-session handoff, before any step or response, including commentary or an announcement. When both blocks `Celetis entry: celetis:<name>` and `Celetis contract: celetis:<name>` came with this invocation, they are the entry. Apply them, and make no entry read. Without both blocks, do the rest of this line. Bind `<plugin>` to the absolute prefix before `/skills/<name>/SKILL.md` in the path of this loaded file. Bind `<host>` to the running host: `claude`, `codex`, or `opencode`. Then read `<plugin>/references/procedures/entry.md` and `<plugin>/references/procedures/entry/<host>.md`, each whole, in one read, and follow them before any product-path scan.

# Prototype

A prototype is **throwaway code that answers a question**. The question decides the shape.

## Pick a branch

Identify which question is being answered, using the user's prompt, the surrounding code, or by asking if the user is around:

- **"Does this logic / state model feel right?"** → [LOGIC.md](LOGIC.md). Build a single shareable HTML file: a copy of the shell of the plugin, with an XState machine for each flow, its scenarios, and a diagram of the whole machine, that pushes the state machine through cases that are hard to reason about on paper, and that a non-developer can drive. `specify` builds this demo with no request for each logic decision ([LOGIC.md](LOGIC.md#the-logic-decision)).
- **"What should this look like?"** → `<plugin>/references/procedures/ui/ui.md`. A look decision.

The two branches produce very different artifacts, so getting this wrong wastes the whole prototype. If the question is genuinely ambiguous and the user isn't reachable, default to whichever branch better matches the surrounding code (a backend module → logic; a page or component → UI) and state the assumption at the top of the prototype. With `- unattended: yes` in the header of the session, `<plugin>/references/procedures/stop/unattended.md` replaces this question.

## Rules that apply to both

1. **Throwaway from day one, and clearly marked as such.** Locate the prototype code close to where it will actually be used (next to the module or page it's prototyping for) so context is obvious, but name it so a casual reader can see it's a prototype, not production.
2. **Trivial to run.** A UI prototype starts from one command in the project's own scripts: `pnpm <name>`, `python <path>`, `bun <path>`, etc. A logic demo is a single HTML file the user double-clicks. Either way, no thinking required to start it.
3. **No persistence by default.** State lives in memory. Persistence is the thing the prototype is _checking_, not something it should depend on. If the question explicitly involves a database, hit a scratch DB or a local file with a clear "PROTOTYPE, wipe me" name.
4. **Skip the polish of the code.** No tests, no error handling beyond what makes the prototype _runnable_, no abstractions. The point is to learn something fast. On the UI branch, the look of each new variant meets the craft bar of `<plugin>/references/procedures/ui/ui.md`, "The procedure" (step 3).
5. **Surface the state.** On the logic branch, after every action, print or render the full relevant state so the user can see what changed. On the UI branch, the picker is the feedback (`<plugin>/references/procedures/ui/ui.md`, "The procedure", step 4).
6. **Capture it when done.** Fold the validated decision into the real code. Keep the prototype itself as a **primary source**: its code goes on the branch `prototype/<n>-<slug>` on `origin`, out of the trunk. The branch stays there while the issue is open, then a landing archives it (`<plugin>/docs/issue-tracker.md`, "Branches, PRs, merge"). A run with no issue keeps it on the local branch `prototype/<slug>`. A logic prototype keeps its verdict and the question it settled on the issue. The trunk keeps only the validated decision.
