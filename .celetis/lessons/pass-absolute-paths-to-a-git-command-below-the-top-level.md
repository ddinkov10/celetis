---
{
  "schema": 1,
  "name": "pass-absolute-paths-to-a-git-command-below-the-top-level",
  "description": "git hash-object --stdin-paths got paths relative to a subfolder project root and resolved them from the Git top level",
  "tags": [
    "git",
    "regression"
  ],
  "date": "2026-12-16",
  "status": "active",
  "source": "The verify session of #533 on Claude Code, scenario V2 in a light lab, 2026-12-16",
  "incidents": [
    {
      "id": "188c2af6-ea7a-47ee-a68c-ef3da526cf30",
      "date": "2026-12-16",
      "action": "engine/lib/lesson/revision.ts diskBlobs ran git hash-object --no-filters --stdin-paths with cwd at the project root (android/) and gave it paths relative to that root.",
      "expected": "lesson-store index 1 in <lane>/android exits 0 and its header names the revision of HEAD (plan V2 of #533).",
      "observed": "lesson-store index 1 exited 6 in a lane of a subfolder project.",
      "source": {
        "kind": "tool-output",
        "excerpt": "[exit 6] lesson-store: git hash-object failed (exit 128)\nfatal: could not open '.celetis/lessons/a-failed-create-is-ambiguous-unless-the-server-refused-it.md' for reading: No such file or directory",
        "reference": "issue #533, Runtime verification comment; fix commit 288eb811"
      },
      "inference": "Inferred: Git resolves --stdin-paths paths from the top level of the work tree, not from the cwd, so a path relative to a subfolder root names a missing file. The unit tests and the task reviews ran no subfolder project. Alternative: other Git options with path input can resolve differently; each needs its own check.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "8566f818016851a2dd2fa993cb3224ef445f47b1"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "f647e582-443a-4928-860f-70d501ddebd4",
      "requestDigest": "03e72e7eb036f0273b486aa08c21f3bd4786ea78b1a5368e37220d80e470e1ab",
      "date": "2026-12-16",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #533; claude child opus/high\n\nApprove under the reviewer rules. The incident is observed tool output of scenario V2 of #533 (lesson-store index 1 in a lane of a subfolder project exited 6 with fatal: could not open .celetis/lessons/<name>.md for reading), and fix commit 288eb811 joins each path of diskBlobs to the project root before git hash-object --no-filters --stdin-paths. The rule states applicability, action, and check; it widens no permission, weakens no check or gate, adds no network or credential act, and contradicts no instruction, skill, or principle. The body labels as inferred that Git resolves the paths of --stdin-paths from the top level of the work tree. No live or historical lesson holds its incident or states its rule: resolve-observed-paths-against-producer-cwd covers a check that reads a relative path of another process, not the path input of a Git command, and the proposal links it as related.",
      "related": [
        "pass-absolute-paths-to-a-git-command-below-the-top-level"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "A probe or a test of each Git call with path input that runs with a cwd below the top level of the work tree. This structural work needs separate authorization; this review changes lesson data only."
      }
    }
  ]
}
---
# Pass absolute paths to a Git command whose cwd can be below the top level

## What happened

In the build of #533 a product project could live in a subfolder of the repository. The lesson store ran `git hash-object --no-filters --stdin-paths` with its cwd at the project root and gave it paths relative to that root. In a lane of a subfolder project, `lesson-store index 1` exited 6 with `fatal: could not open '.celetis/lessons/<name>.md' for reading`. The fix (288eb811) joins each path to the root before the call. Unit tests and task reviews had passed, and the Verify scenario V2 found it.

## Root cause

Inferred: Git resolves the paths of `--stdin-paths` from the top level of the work tree, not from the cwd. While the project root was the Git top level, the two were equal, so no test showed the difference.

## Fix

Absolute paths in `diskBlobs`. Proposed prevention: a probe or a test of each Git call with path input that runs with a cwd below the top level. This stays text: which Git options resolve paths from the cwd differs by command and option, and needs judgment.

## Detection signature

`fatal: could not open '<relative path>' for reading: No such file or directory` from a Git command started in a subfolder.

## Rule

When code gives file paths to a Git command and the cwd of that command can be a folder below the Git top level, give absolute paths, or confirm from the Git documentation that the option resolves paths from the cwd. Check it with a run whose cwd is a subfolder of the work tree.

## Related lessons

[[resolve-observed-paths-against-producer-cwd]]
