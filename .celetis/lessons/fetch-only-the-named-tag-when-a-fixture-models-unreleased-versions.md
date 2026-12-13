---
{
  "schema": 1,
  "name": "fetch-only-the-named-tag-when-a-fixture-models-unreleased-versions",
  "description": "The Verify fixture of #487 fetched one release tag, and git auto-followed other tags into its bare source, so versions that a scenario called unreleased were there and update parts resolved targets that the scenario excluded",
  "tags": [
    "test",
    "e2e",
    "git",
    "false-negative"
  ],
  "date": "2026-12-13",
  "status": "active",
  "source": "The verify session of #487 (ddinkov10/celetis), first lab run of V1 to V9 on Claude Code, lane commit 726d186d06d966aedd0cdd1ec0dfce7900c51626",
  "incidents": [
    {
      "id": "30a45958-f241-4720-aeac-8f897a16a749",
      "date": "2026-12-13",
      "action": "The fixture of the plan of #487 released a version with `git fetch -q <upstream> +refs/tags/v<version>:refs/tags/v<version>` into a bare repository, and the Verify session ran its scenarios without a compare of the tags of that repository with the released versions.",
      "expected": "After `release([...])`, the plugin source holds exactly the tags of the released versions.",
      "observed": "The plugin source also held v1.1.0 and v2.0.0 while only other versions were released. In V3, the claude part got the target refs/tags/v1.1.0 with 1.0.0 and 2.0.0 released, and the command asked a question. In V7, the claude part resolved v2.0.0 although it was not released, and one loose assertion still passed. With `--no-tags` on both fetches of the fixture, all 72 assertions passed.",
      "source": {
        "kind": "tool-output",
        "excerpt": "release([1.0.0, 2.0.0]): claude refs/tags/v1.0.0 -> refs/tags/v1.1.0; release([1.0.0]), --to v2.0.0: \"claude  23d743278f01 -> 253473096c7f ... refs/tags/v1.0.0 -> refs/tags/v2.0.0\"; first run \"63 passed, 9 failed\"; after --no-tags \"72 passed, 0 failed\"",
        "reference": "https://github.com/ddinkov10/celetis/issues/487"
      },
      "inference": "Inferred: git fetch follows each tag that points into the fetched history unless --no-tags is set, also with an explicit tag refspec and with the fetch of main. The plan session ran the fixture on the base, where the target was always the newest release, so the extra tags changed no result there. The other failures of that run came from a missing .celetis.yaml in the project of the board worker.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "726d186d06d966aedd0cdd1ec0dfce7900c51626"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "8783fff9-72d0-4111-a69a-75535dcc40ac",
      "requestDigest": "194c374a9f88e5071fae8b4e990b95f4ed8dfac1af1b5b69c4fd08a70de2be90",
      "date": "2026-12-13",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #487; claude child opus/high\n\nEdit (reviewer rules: approve a proposal that no rule rejects, merges, replaces, or skips, and edit it first when its text needs a correction). The incident is observed tool output of the first Verify lab run of #487, and no live or historical lesson holds it. Correction: the description gave the auto-followed tags as the cause of all nine failed assertions, but the inference of the incident gives a missing .celetis.yaml as the cause of the others; the description no longer names the count, and \"Root cause\" now names both inferred causes, and the incident stays unchanged. Addendum from a scratch probe of this curation on git 2.40.0.windows.1: a fetch of +refs/tags/v2.0.0:refs/tags/v2.0.0 into an empty bare repository also wrote v1.0.0 and v1.1.0, a fetch of +refs/heads/main:refs/heads/main wrote all three tags, and the same tag fetch with --no-tags wrote only v2.0.0. This supports the inferred cause. The rule states applicability, action, and check. It is not a merge: validate-each-store-state-that-a-fixture-merges-before-a-scenario-uses-it covers a consumer read that validates a store, and a source with extra tags is valid; derive-fixture-state-from-real-producers covers the inputs of a derived state; derive-plan-oracle-values-from-real-producers covers the oracle values of a plan and names no tag following of a fetch. The rule adds a check, weakens none, widens no permission, and adds no network or credential act.",
      "related": [
        "fetch-only-the-named-tag-when-a-fixture-models-unreleased-versions"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "A fixture helper that fills a source repository with --no-tags and compares its tags with the intended list after each change. This structural work needs separate authorization; this review changes lesson data only."
      }
    }
  ]
}
---
# Fetch only the named tag when a fixture models unreleased versions

## What happened

The Verify fixture of #487 modeled released versions as tags in a bare repository. It fetched each released tag by its refspec, and git also wrote other tags that point into the fetched history. Versions that a scenario called unreleased were in the source, so the update command got targets that the scenario excluded. One loose assertion passed on that wrong state. The first run had 9 failed assertions.

## Root cause

Inferred: `git fetch` follows tags automatically unless `--no-tags` is set, also with an explicit refspec. The plan session ran the fixture only on the base, whose target did not depend on the extra tags. Also inferred: the extra tags caused only a part of the 9 failures, and a missing `.celetis.yaml` in the project of the board worker caused the others.

## Anti-pattern

```sh
git -C source.git fetch -q <upstream> +refs/tags/v2.0.0:refs/tags/v2.0.0
```

## Fix

Use `--no-tags` on each fetch of the fixture, also on the fetch of a branch. After each state change, compare `git tag --list` with the intended list, and stop on a difference. Proposed, not enforced: the rule stays text, because such a fixture is a scratch file outside the repository.

## Detection signature

A part gets a target version that the fixture did not release, or an unreleased version resolves.

## Rule

Applies when a fixture repository models which tags or releases exist. Action: pass `--no-tags` to each `git fetch` that fills it, and compare the tags with the intended list after each change. Check: the fixture stops with an error when `git tag --list` differs from the intended list, before a scenario result counts.

## Related lessons

[[validate-each-store-state-that-a-fixture-merges-before-a-scenario-uses-it]]
[[derive-fixture-state-from-real-producers]]