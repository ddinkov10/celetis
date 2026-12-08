---
{
  "schema": 1,
  "name": "attach-the-listeners-of-a-child-process-in-the-turn-of-its-spawn",
  "description": "An async git spawn helper returned the child after an await, so the caller attached its error listener too late and a spawn failure was not caught",
  "tags": [
    "regression",
    "test"
  ],
  "date": "2026-12-07",
  "status": "active",
  "source": "The implement session of #460 on Claude Code, task review of Task 5, 2026-12-07",
  "incidents": [
    {
      "id": "9aab3a2e-6b78-401e-9c30-9ad34391870f",
      "date": "2026-12-07",
      "action": "Task 5 of #460 changed setup.live of engine/setup.ts to await spawnGit, an async helper of engine/lib/process/git.ts that awaits the environment and then calls spawn, and attached the error and close listeners after that await.",
      "expected": "A spawn failure (a missing program, a bad cwd) reaches the error listener, prints its message, and maps to exits.blocked, as the base live() did with listeners attached in the spawn turn.",
      "observed": "The task reviewer probe (async spawn of /nonexistent-git, then listeners) printed no caught line; the controller rerun hung until it was killed. The synchronous control printed caught ENOENT and code -2. The fix e1f38cf made spawnGit attach both listeners in the spawn turn and return the exit code.",
      "source": {
        "kind": "tool-output",
        "excerpt": "e.ts: async function sp(){return spawn('/nonexistent-git',[],...)}; const c=await sp(); c.once('error',...) -> no 'caught' line, [killed]; f.ts (sync) -> caught ENOENT ... code -2",
        "reference": "https://github.com/ddinkov10/celetis/issues/460"
      },
      "inference": "Inferred: the spawn error event fires before the continuation of the awaiting caller runs. The fixer could not reproduce the hang for a bad cwd on the old shape, so the timing can differ by failure kind and runtime. Not excluded: the hang of the probe came from the probe, not from live().",
      "diagnosis": [
        "unknown"
      ],
      "revision": "332b54be9f4608b496a8d605ffc5791ff81e6d56"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "d6dd9281-9036-4c3f-a1f9-6cae623cf113",
      "requestDigest": "7e4a4e11161663733b6c8daf6fec00654a99dfdf353f2d4f8bcc19c799e33dfd",
      "date": "2026-12-08",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #463; claude child opus/high\n\nApprove (reviewer rules): the proposal has observed tool-output evidence (a reviewer probe that awaited an async spawn of a missing program and then attached its listeners printed no caught line, while the synchronous control caught ENOENT with code -2). The lane holds the fix e1f38cf, and engine/lib/process/git.ts now attaches the error and close listeners in the spawn turn. The rule states applicability, action, and check; the timing cause stays labeled as inferred, with the unreproduced bad-cwd case. It widens no permission, weakens no check or gate, adds no network or credential act, and contradicts no instruction, skill, or principle. No live or historical lesson holds its incident or states its rule: end-a-piped-child-at-its-exit covers the end event of a piped child, not the time at which its listeners attach.",
      "related": [
        "attach-the-listeners-of-a-child-process-in-the-turn-of-its-spawn"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text: no gate check can see which await separates a spawn from its listeners. The fix e1f38cf already moved the listeners of spawnGit into the spawn turn."
      }
    }
  ]
}
---
# Attach the listeners of a child process in the turn of its spawn

## What happened

Task 5 of #460 moved `setup.live` to `await spawnGit(...)`. The helper awaited the environment, called `spawn`, and returned the child through a promise. `live` attached its `error` and `close` listeners after that await. A reviewer probe of the same shape with a missing program printed no caught error, and a rerun hung until it was killed. A synchronous control caught `ENOENT` with code -2. Commit e1f38cf made `spawnGit` attach both listeners in the spawn turn and return the exit code.

## Root cause

Inferred: the `error` event of a failed spawn can fire before the awaiting caller resumes. The fixer did not reproduce the hang for a bad cwd, so the timing can depend on the failure kind.

## Fix

The git module now owns the listeners of its spawn (e1f38cf). The rule stays text: a gate check cannot see which await separates a spawn from its listeners.

## Rule

Applies when a change wraps a child-process spawn in an async function, or puts an await between a spawn and its listeners. Action: attach the `error` and the `close` listeners in the same synchronous turn as the spawn, inside the wrapper, and return a promise of the result. Check: a probe with a missing program prints the error and returns a nonzero code with no hang.
