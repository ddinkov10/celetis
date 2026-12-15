---
{
  "schema": 1,
  "name": "route-a-fixture-past-a-trust-anchor-with-a-program-not-with-git-config",
  "description": "A Verify fixture redirected the release source with insteadOf in the global Git config, and the engine reads remote Git with no config source",
  "tags": [
    "git",
    "config",
    "test",
    "release"
  ],
  "date": "2026-12-15",
  "status": "active",
  "source": "The verify session of #530 on Claude Code, the Verify fixture of the plan, 2026-12-15",
  "incidents": [
    {
      "id": "01baf44b-8c75-4de4-a635-ae1c25cfac76",
      "date": "2026-12-15",
      "action": "The #530 plan fixture redirected https://github.com/ddinkov10/celetis.git to a fixture source with url.<file URL>.insteadOf in the global Git config; the first repair rewrote every git call through a PATH wrapper.",
      "expected": "The engine reads the fixture tags v4.1.0 and v4.2.0, and the real-release scenario and the fixture setup still reach GitHub.",
      "observed": "bun x celetis@4.1.0 install exited 3: update: configured ref refs/tags/v4.1.0 is missing or ambiguous; after the unconditional wrapper, bun x celetis@1.0.0 install exited 6 and the fixture fetch from GitHub exited 128.",
      "source": {
        "kind": "tool-output",
        "excerpt": "update: configured ref refs/tags/v4.1.0 is missing or ambiguous; choose one native Git ref"
      },
      "inference": "Observed in engine/lib/process/git.ts: outsideVariables sets GIT_CONFIG_GLOBAL and GIT_CONFIG_SYSTEM to the null device. Inferred: the plan reused the #487 fixture, whose tags also existed on GitHub, so the gap was hidden. Alternative: the plan meant the rewrite only for the claude marketplace.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "dfdecd4532e9e86f5e077c3616305b41ef3ad2d7"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "d9cfac5d-419a-43b9-8c85-c11bfc34dcc0",
      "requestDigest": "0d6c4512e3f6fc3153dc5e22b1f70df729d0a796860e1d2623e8d67dbf756bb2",
      "date": "2026-12-15",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #530; claude child opus/high\n\nApprove (reviewer rules): the proposal has observed tool-output evidence (bun x celetis@4.1.0 install exited 3 with \"configured ref refs/tags/v4.1.0 is missing or ambiguous\", then exit 6 and exit 128 after the unconditional wrapper); engine/lib/process/git.ts in the lane confirms that outsideVariables sets GIT_CONFIG_GLOBAL and GIT_CONFIG_SYSTEM to the null device. Its rule states applicability, action, and check; it widens no permission, skips no check, and adds no network or credential act; it agrees with the lessons give-a-read-of-a-trust-anchor-no-config-source-of-its-tool (it keeps that read free of config sources and redirects only the fixture), let-a-fake-pass-through-the-calls-of-its-harness, and fetch-only-the-named-tag-when-a-fixture-models-unreleased-versions, and with the lab rules of AGENTS.md. No live or historical lesson holds its incident or states its rule: the related lessons cover the config-free read of the code, the harness calls of a fake, and tag auto-follow, not the redirect of a fixed source past a config-free read. The body labels the copied-fixture cause as inferred, with an alternative.",
      "related": [
        "route-a-fixture-past-a-trust-anchor-with-a-program-not-with-git-config"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "Which URLs a fixture redirects is a judgment of each plan, so no structural check covers the rule; it stays text, as its Fix says."
      }
    }
  ]
}
---
# Route a fixture past a trust anchor with a program on PATH, not with Git config

## What happened

The Verify phase of the #530 plan (2026-12-15) reused the fixture of #487. It served a bare `source.git` with `url.<file URL>.insteadOf https://github.com/ddinkov10/celetis.git` in the global Git config, and modeled the unreleased versions v4.1.0 and v4.2.0 as tags of that source only. In the Verify run on dfdecd45, `bun x celetis@4.1.0 install` of a fixture machine exited 3 with `update: configured ref refs/tags/v4.1.0 is missing or ambiguous; choose one native Git ref` (tool output). The engine runs each remote Git read with `GIT_CONFIG_GLOBAL` and `GIT_CONFIG_SYSTEM` at the null device (`outsideVariables` in `engine/lib/process/git.ts`), so the rewrite never reached it, and the read went to the real GitHub. The #487 fixture had passed because its tags also existed on GitHub. The first repair put a `git` wrapper first on the lab `PATH` that adds `-c url.<file URL>.insteadOf=<GitHub URL>`. It rewrote each call, so the real-release scenario V1 failed (`bun x celetis@1.0.0 install: exit 6`) and the fixture's own fetch from GitHub failed (`git ... fetch ... https://github.com/ddinkov10/celetis.git ... exit 128`). The second repair gated the wrapper on a flag file that the fixture sets after its GitHub reads; then 81 checks passed.

## Root cause

Observed: the engine gives a remote read no config source, by design (the lesson give-a-read-of-a-trust-anchor-no-config-source-of-its-tool). Inferred: the plan author copied a fixture that passed for another reason (real tags upstream) and did not check which config sources the code under test reads. Inferred for the second failure: the wrapper served both the code under test and the harness, and the harness needs the real source.

## Fix

Proposed prevention, text only: a fixture that must redirect a trust-anchor URL puts a program on the PATH of the code under test (a `git` that adds `-c`), and switches it off for each read of the harness that needs the real source. A first probe of the fixture reads an object that exists only in the fixture source, so a read that reaches the real source fails. A structural check would need to know which URLs a fixture redirects, a judgment of each plan, so the rule stays text.

## Detection signature

`configured ref refs/tags/v<X.Y.Z> is missing or ambiguous` for a tag that only the fixture source holds.

## Rule

Applies when a plan or a fixture redirects a fixed source URL (a release source, a registry) of the code under test to a fixture. Action: check which config sources the code reads for that URL; redirect through a program or an argument that it keeps, and let the harness reach the real source. Check: a probe reads a ref that only the fixture holds and passes, and a read of the harness that needs the real source passes too.

## Related lessons

- [[give-a-read-of-a-trust-anchor-no-config-source-of-its-tool]]
- [[let-a-fake-pass-through-the-calls-of-its-harness]]
- [[fetch-only-the-named-tag-when-a-fixture-models-unreleased-versions]]
