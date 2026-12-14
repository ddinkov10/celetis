# A runtime result runs again only when a change touches its inputs

## Date

2026-12-14

## Related

- [Issue #403](https://github.com/ddinkov10/celetis/issues/403): the intent (the issue body). In this record, "The red repro" and "Intended behavior" name parts of its [`## Root cause` report](https://github.com/ddinkov10/celetis/issues/403#issuecomment-7260273934).
- [ADR-0036](0036-the-engine-enforces-the-lifecycle-and-the-landing.md): `land` refuses a branch that does not hold the lane base head and runs the suite on the tip that lands. This record changes neither rule.
- [ADR-0051](0051-explicit-host-usage-limits-can-permit-landing.md): the usage-limit exception. Its text stays as it is, and it reads the renewed evidence that this record defines.

## Context

A lane runs its Verify scenarios before the landing. The landing refuses with exit 4 when another issue landed first, and the session merges the trunk and renews the runtime evidence. With several issues in parallel, each landing of another issue sent the others through a full renewal. The renewal of #372 took 51 minutes, and the trunk moved again during it.

"Evidence lifetime" of the runtime verification procedure decided the renewal by the instance: a source edit, a restart, or a target switch needed new results, and only results whose inputs and instances did not change stayed. A merge of the trunk is a source edit, and a lab daemon or a board starts again from the merged head, so each scenario on a long-lived target ran again. No scenario named its inputs, so no rule told a session whether the merged diff touched it.

## Constraints and evidence

- The red repro: three agents (`claude-sonnet-5-5`, no tools) got the text of "Confirming a target" and "Evidence lifetime" and one case, a merge whose diff lists only a page component that the triage step does not use. They gave three answers from the same facts, and two of three ran the daemon scenario again by the instance sentence.
- Real lanes show the same: [#372](https://github.com/ddinkov10/celetis/issues/372#issuecomment-7258995291) ran V2 to V13 again after two trunk merges, [#396](https://github.com/ddinkov10/celetis/issues/396#issuecomment-7204504398) ran V1 again with a report that the merged commits change no file of its call path, and [#317](https://github.com/ddinkov10/celetis/issues/317#issuecomment-7258320832) kept its CLI scenarios and ran its lab scenarios again.
- Prior art: Nx `affected` selects a task only when a change touches one of its declared inputs. Turborepo hashes the inputs of a task, and with no declared inputs the input is each tracked file of the package. Bazel reruns a test only when the test or its dependencies change.
- `git diff --name-only <commit> <commit> -- <path>...` lists the files that differ between two commits under the named paths (https://git-scm.com/docs/git-diff).

## Decision

1. **Each runtime scenario names its inputs.** "Planning" of `plugins/celetis/references/procedures/runtime-verification.md` makes a scenario name the paths of the project that its behavior and its oracle read, and each input outside the repository (a host and its version, a device, a deployed service). A scenario that names no inputs has every tracked file as its input.
2. **A change decides the renewal by one command per scenario.** "Evidence lifetime" makes the session run `git diff --name-only <commit of the result> HEAD -- <input paths>` in a clean lane checkout after each change of the lane after a result, and on re-entry. An empty output with no changed outside input keeps the result for HEAD, with its target record as it was, and the renewal report names the scenario, the command, and the empty output. Any output, a changed outside input, a result on dirty source, or uncommitted changes in the lane runs the scenario again with a new record by "Confirming a target".
3. **An instance alone changes no input.** A restart, a reload, or a new lab needs a new record only for a scenario that runs again.
4. **The maintainer chose this rule.** In the session of the root cause report, the maintainer picked the declared-inputs option of its `## Root cause` report over a session judgment of the call path.
5. **Nothing else changes.** `land` still refuses a branch that lacks the lane base head. The verify gate still runs after each merge. The suite still runs on the tip that lands.

## Constitution

Read: `CONSTITUTION.md`, amended 2026-11-12.

- Serves: 1 Intent to release: parallel changes reach the trunk without a full renewal after each landing.
- Serves: 2 Autonomous steps: the step session decides the renewal by one command per scenario, not by a judgment of its own.
- Tension: 3 Verified landing: a kept scenario result comes from an earlier commit. It stays bound to the tip by the empty diff over its declared inputs, and `land` still runs the full suite on the tip that lands, so intent to release (goal 1) wins.
- Hard limits and non-goals: none touched.

## Alternatives considered

- **The session judges the call path from the diff, with no declared inputs.** It needs no new part in a plan. Rejected: the red repro shows that the same facts give different answers.
- **Each scenario runs again after each change (the text before this record).** It is the safest rule and the slowest. Rejected: it makes one landing cost a full renewal for each landing of a parallel issue.
- **A merge queue.** It tests each change with the latest base. Rejected: `land` already tests the tip with the lane base head, and the runtime scenarios are agent checks outside the suite.

## Consequences

- A lane that lands after another issue runs again only the scenarios whose inputs the merge touched. So a parallel issue lands sooner and stays in sync with the lane base head.
- A kept result comes from an earlier commit (the tension of goal 3 above).
- A list of inputs that is too narrow keeps a stale result. The maintainer accepts this risk, and "Reconsider when" names it. A scenario with no inputs line runs again, as before.
- Each plan written before this record names no inputs, so its scenarios run again after each change.
- The skills `create-verification`, `maintain-verification`, and `accept-epic` name no inputs, so their scenarios run again as before.
- No Codex work was done and no Codex check ran (ADR-0146).

## Reconsider when

- A session keeps a stale result because an inputs line missed a path, more than once.
- The project has a build graph that names the inputs of a scenario itself.
