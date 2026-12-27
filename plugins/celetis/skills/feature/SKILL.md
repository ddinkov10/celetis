---
name: feature
description: Type-axis lane for a feature — new behavior that does not exist yet. Use when the human runs /celetis:feature, or when a request asks for capability the app lacks — as opposed to fixing existing behavior (/celetis:bug), a prod fire (/celetis:hotfix), or a zero-behavior-change edit (/celetis:chore).
---

**Celetis entry.** Do this on each invocation, including a same-session handoff, before any step or response, including commentary or an announcement. When both blocks `Celetis entry: celetis:<name>` and `Celetis contract: celetis:<name>` came with this invocation, they are the entry. Apply them, and make no entry read. Without both blocks, do the rest of this line. Bind `<plugin>` to the absolute prefix before `/skills/<name>/SKILL.md` in the path of this loaded file. Bind `<host>` to the running host: `claude`, `codex`, or `opencode`. Then read `<plugin>/references/procedures/entry.md` and `<plugin>/references/procedures/entry/<host>.md`, each whole, in one read, and follow them before any product-path scan.

# /celetis:feature — feature lane

Type-axis entry command for **new behavior**. Type declared at entry; if undeclared, the signal is
capability the project does not have yet (fixing existing behavior is `/celetis:bug`).

Hands off to the feature chain:
**`specify` → (clean context) → `plan` → `implement` → (clean context) → `verify`.**

## The Iron Law

Apply `<plugin>/references/procedures/lane-start.md`, "The Iron Law".

The chain continues past step 3 — no plan without the spec, no code without the plan. A
one-screen feature runs the same lane.

**Before step 1.** Check the wiring per `<plugin>/references/procedures/lane-start.md`, "Before step 1".

1. **Confirm classification.** New behavior → continue. Fixing existing behavior → `/celetis:bug` (or
   `/celetis:hotfix` if prod is on fire). Zero behavior change → `/celetis:chore`. Then, in this order:
   - Start the issue per `<plugin>/references/procedures/lane-start.md`, "Start the issue", with
     `feature` as `<lane>`.
   - **Scope check (new behavior only):** run the scope check of
     `<plugin>/references/procedures/epic.md`.
   - An epic ends there: the epic definition (`celetis --agent <host> issue <n> epic <file>`, run by
     `<plugin>/references/procedures/epic.md`) moves the line, so the sub-issues and the report come
     in its turn (`<plugin>/references/procedures/stop/act-that-moves-the-line.md`). One
     feature → continue to step 2.
2. **Worktree.** Enter the issue's worktree per `<plugin>/references/procedures/worktree/worktree.md`.
3. **Invoke `celetis:specify #<n>`** and follow it — it drives the rest of the chain.
