---
{
  "schema": 1,
  "name": "delete-only-the-subfolders-that-a-step-wrote",
  "description": "A cleanup of the untracked captures of a design step deleted the whole .impeccable folder with two tracked files",
  "tags": [
    "git",
    "process",
    "data-loss"
  ],
  "date": "2026-12-26",
  "status": "active",
  "source": "The build of #546, task 7: the report of the implementer and its review.",
  "incidents": [
    {
      "id": "10d653a7-3e0e-4c46-b34e-785fa49966bc",
      "date": "2026-12-26",
      "action": "The implementer ran rm -rf .impeccable to remove the captures of the motion pass.",
      "expected": "The cleanup removes only the untracked files that the pass wrote.",
      "observed": "The command also removed the tracked files .impeccable/config.json and .impeccable/design.json, and the ignored file hook.cache.json. The implementer restored the two tracked files from HEAD.",
      "source": {
        "kind": "tool-output",
        "excerpt": "My rm -rf .impeccable also removed two tracked files, .impeccable/config.json and .impeccable/design.json. I restored both from HEAD, and git status is clean.",
        "reference": "issue #546, task 7, report of the implementer"
      },
      "inference": "Inferred: the implementer took the folder as its own output. The report does not state the cause.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "4b8ded48"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "ff1ae26b-8daf-4ae3-a2ef-3f6eea77eddb",
      "requestDigest": "d9e9b26dbea73c1836f58c9b734c7af8fb99956b1540df4c177625628b5ce39b",
      "date": "2026-12-26",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #609; claude child opus/high\n\nEdit under the reviewer rule for a proposal that no other rule rejects, merges, or replaces and whose text needs a correction. The report of the implementer is observed evidence of a deletion of two tracked files, and the cause stays labeled as inference. No live lesson states this rule: prove-fragment-content-before-retry-cleanup covers a retry of the engine, not the cleanup of a step. The edit replaces the claim that the cache file stayed gone, which the excerpt does not show. It moves the read before the first write and adds --untracked-files=all, because the plain form hides older files in an untracked subfolder. The rule agrees with the design procedures, which remove each untracked file that the step wrote. It widens no permission and weakens no check. Addendum: the local intent file .celetis/scratch/intents/2026-11-07-ui-prototype-gaps-intent.md, line 19, names an equal earlier event in #250. The proposal holds no such incident, so this review adds none.",
      "related": [
        "delete-only-the-subfolders-that-a-step-wrote"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "Consider one line in the cleanup rule of the design procedures (motion pass, extract, document, build) that names the list from before the first write. This work needs separate authorization; this review changes lesson data only."
      }
    }
  ]
}
---
# Delete only the subfolders that a step wrote

## What happened

In #546, the motion pass wrote captures under `.impeccable/review/motion/`. Its cleanup ran `rm -rf .impeccable`. The folder also held two tracked files and an ignored cache file. The implementer restored the tracked files from `HEAD`. The retained excerpt names no restore of the cache file.

## Root cause

Inference: the implementer took the whole folder as its own output. The report does not state the cause.

## Fix

Proposed, not enforced: name the files and the subfolders that the step wrote in the cleanup command. The rule stays text, because only the step knows which files it wrote.

`git status --porcelain` shows a deleted tracked file as a ` D` line. It does not show the loss of an ignored or untracked file, so the check needs a list from before the first write. Plain `git status --porcelain --ignored` shows an untracked subfolder as one line and hides the older files in it. With `--untracked-files=all`, it shows each file. The curation of #609 observed both forms in a scratch repository.

## Rule

Applies when a step removes the files that it wrote into a folder of the checkout. Action: before the first write, save the output of `git ls-files <folder>` and `git status --porcelain --ignored --untracked-files=all <folder>`. At the cleanup, delete each written file by its own path, or a subfolder that has no path in the saved lists. Never delete the parent folder. Check: after the cleanup, the same two commands show no new ` D` line and each path of the saved lists.
