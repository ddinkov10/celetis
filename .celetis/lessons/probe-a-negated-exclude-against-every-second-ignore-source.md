---
{
  "schema": 1,
  "name": "probe-a-negated-exclude-against-every-second-ignore-source",
  "description": "A negated --exclude pattern also overrides other ignore sources, so it does not simulate a line removal",
  "tags": [
    "git",
    "process",
    "false-positive"
  ],
  "date": "2026-12-15",
  "status": "active",
  "source": "implement step of #526",
  "incidents": [
    {
      "id": "8533f025-0050-42c3-a24d-023678dc5e24",
      "date": "2026-12-15",
      "action": "The plan simulated the removal of a .gitignore line with git ls-files --exclude=!<line>",
      "expected": "A file that another ignore rule hides does not count",
      "observed": "setup check exit 3 listed files that a second root line, info/exclude, a global excludes file, or a nested .gitignore hid",
      "source": {
        "kind": "tool-output",
        "excerpt": "== info/exclude ... setup: git shows these untracked files when setup removes its old lines of .gitignore ... [exit 3]"
      },
      "inference": "The plan probe held no second rule for the same folder",
      "diagnosis": [
        "unknown"
      ]
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "7685fcf1-9185-4ed6-842a-2731448fde3d",
      "requestDigest": "7387c533bad903e0f69a27fec4d0d31ddfbc8e51d69d80aaed316866e3971f5d",
      "date": "2026-12-15",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #526; claude child opus/high\n\nEdit, then approve, under the reviewer rules. The proposal has observed tool-output evidence: setup check exited 3 and listed files that a second ignore source still hid; the comment of notIgnoredWithout and ADR-0071 in the lane state the same fact. Its rule states applicability, action, and check. It widens no permission, weakens no check or gate, adds no network or credential act, and contradicts no instruction, skill, or principle. No live or historical lesson holds its incident or states its rule. The edit adds the vocabulary tag git, because the rule is about a Git command, and names the fix commit in Fix, to separate the proven fix of the one setup check from the rule, which stays text.",
      "related": [
        "probe-a-negated-exclude-against-every-second-ignore-source"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The code fix of #526 covers the one check of setup. The rule stays text, because no check can choose the second ignore sources of a new simulation."
      }
    }
  ]
}
---
# Probe a negated exclude against every second ignore source

## What happened

The plan of #526 compared two `git ls-files` listings, the second with `--exclude=!<line>` for each retired line. It recorded an equivalence with the removal of the line, from a probe whose other rules matched files only. A fresh reader and a lab probe showed a false refusal when a second rule hid the folder.

## Root cause

Inference: the probe held no second rule for the same folder. A command-line pattern has the highest precedence, so it overrides each file source.

## Fix

The fix of #526 (`b037e7b5`, `notIgnoredWithout` of `engine/setup.ts`) asks Git again with only the retired lines gone: a temporary mirror of the ignore files and `git check-ignore`. That fix covers this one check of setup. The rule stays text: no check can choose the second sources of a new simulation.

## Rule

Applies when a plan or a check uses a Git exclude flag, for example `--exclude=!<line>`, to simulate the removal of one line of `.gitignore`. Action: probe the simulation with a second rule that hides the same path (a second line, `.git/info/exclude`, the global excludes file, a nested `.gitignore`). A command-line pattern overrides each of these sources. Check: the probe matrix holds one case for each second source, and the simulation gives the same list as the real removal.
