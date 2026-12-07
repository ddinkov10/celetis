# Reading checks scale with the change

## Date

2026-12-07

## Related

- [Issue #461](https://github.com/ddinkov10/celetis/issues/461): the spec (the body of the issue). In this record,
  "the rules" are the numbered rules of the principle.
- [`plugins/celetis/references/principles/scale-reading-checks-to-the-change.md`](../../plugins/celetis/references/principles/scale-reading-checks-to-the-change.md):
  the principle of the decision.
- [ADR-0050](0050-standalone-engineering-principles-have-canonical-rules.md): a general principle has one canonical
  file, which the callers cite.
- [ADR-0157](0157-a-runtime-result-runs-again-only-when-a-change-touches-its-inputs.md): a runtime result runs again
  only when a change touches its inputs. The Verify phase reuses a reading case by this rule.

## Context

A reading check is a run of a fresh agent that reads agent text and answers a case: the act that it would take for
a given input. No skill or module asked for reading checks, but about 20 active lessons did. A plan carries each
applicable lesson into each task, and the lessons asked for a run on the base and on the new text, on each host, a
null copy, a base control, a trigger run on the base, and the whole message table again on each rewording. No rule
set a run count, a rerun cap, or a total. The Verify phase then ran host scenarios for much of the same behavior.

#453 (9 files, +161/-21) ran 31 reading subagents of 34 in its build and 13 Verify scenarios. #454 ran most of 54,
and one unstable case of #454 ran about 15 times. The maintainer, who pays for the tokens, asked that the reading
checks of a change scale with its size and risk.

## Constraints and evidence

- The measure is the count of reader runs of a change: the reading cases and the Verify host runs. The token share
  of the reading runs is not measured exactly, so the claim is on run counts only.
- Predictive test selection (Facebook, 2019, <https://arxiv.org/abs/1810.05286>) selects only the tests that a change
  can break, at half the cost, and still reports over 99.9% of faulty changes.
- Bazel runs a test once and a test marked flaky up to three times
  (<https://bazel.build/reference/be/common-definitions>); pytest-rerunfailures caps the reruns of a test and of a
  suite.
- The maintainer chose layer 1 only: one canonical rule now, and no engine runner with a cache.
- The build of #461 ran its own reading cases by the principle: 30 reader runs, against 14 planned. The extra runs
  are renewals after fixes of the text and rule-5 runs of one failed case. A planner that read the new `plan` text
  and the spec of #453 planned 12 to 26 reader runs (the target was 15 or fewer), against 44 in #453 (31 reading
  subagents and 13 Verify scenarios).

## Decision

Reading checks follow one canonical principle, `scale-reading-checks-to-the-change`, by ADR-0050. It selects cases
by the change: one case for each act that the change adds, changes, moves, or removes. A lesson that asks for a
check adds a question to a planned case, and adds a case only when no planned case can hold its input. The expected
act comes from the requirement, or from the base text for a move, a removal, or a rewording that keeps behavior.
Each case runs once on the new text, on each host that the project uses. A failed case gets two more runs, and the
majority decides. Of the reading cases, only a failed majority of a kept act runs a copy of the base text, once on
each host where the majority failed; the red reproduction of a reported defect still runs once on the base. After
two fixes of the text, the case is an open risk. A host run end to end is only for what a reading case cannot show.

The change removes the run demands at their source. It retires the five method lessons and edits the nine writing
lessons, so that each check that they ask for is a question of a case under the principle. `plan` cites the
principle, states the planned run count, and gives a behavior that a reading case checks no Verify scenario of the
same act. `implement` posts one reading-check report on the issue before the build mark. `verify` reads it and
keeps each result by ADR-0157, with the input files of each case as its inputs.

Two parts of the old method are dropped on purpose:

- **The base run of each case before its grade.** The input design of the rules (an input that only the rule
  under test covers) does the work of the base run. Writing the case and its expected act before the edit is the
  test-first step.
- **The null copy and the base control outside the failure path.** A base run is only for a failed majority of a
  kept act, where it separates a failure of the change from an unstable case or an older failure.

Two rulings of the maintainer during the build set the failure path: the base runs on each host where the majority
failed, and a base that also fails the expected act, with the same wrong act or a different one, records the case
with both results and sends no fix of the text.

## Constitution

Read: `CONSTITUTION.md`, amended 2026-12-02.

- Serves: 1 Intent to release: a change spends fewer runs and less time before it lands.
- Serves: 2 Autonomous steps: the number of runs follows the diff and a fixed failure path, not the judgment of a
  session.
- Tension: 3 Verified landing: fewer agent reading runs check a change before it lands. The checks of the project
  still pass on the tip that lands (the gate and the suite are unchanged), so goal 1 wins.
- Hard limits and non-goals: none touched.

## Alternatives considered

- **A cap on top of the lessons as they were.** A total run budget for each change. Rejected: the lessons still ask
  for base runs and reruns, so a session must choose which lesson to break, and incompatible rules stay active
  together.
- **Base and lane runs of each case, with caps.** Rejected: it keeps about twice the runs for a signal that the
  failure path gets on a failure only.
- **A risk tier that the session chooses (small, normal, high).** Rejected: two sessions can pick different tiers
  from the same facts. Selection by changed acts follows the diff.
- **An engine runner with a cache.** Out of this decision by the choice of the maintainer, for a later issue.
- **The method lessons of the old approach.** A base run of each case before its grade, a null copy with the same
  run count, a planned base control before a plan names a failure, a corrected case beside each planned case, and
  the old input kept as its own case. Dropped: each added runs. The guards of the corrected input and of the kept
  original question stay in the rules at no extra run.

## Consequences

- The run count of a change follows its changed acts, and the plan states it before the build.
- The Verify phase reuses the result of a reading case while its input files do not change.
- A no-op sentence (one whose act is the default of the model) passes its case, because no base run shows that the
  base already gives the act. Accepted: the no-op hunt stays a judgment of the author.
- A rare path that no changed act names can break and land; a real run or a later lesson catches it, as predictive
  test selection accepts.
- A case whose input files a session lists too narrowly keeps a stale pass, the risk that ADR-0157 already accepts.
- The retirement and the edits of the lessons went through the approved spec, not a review of each snapshot.
- No Codex work and no Codex check by this decision (ADR-0146).
- The planned run count still varies between planners: the target of 15 or fewer runs for a change of the size of
  #453 failed in the build (12 to 26). The maintainer compares the tokens of the next change of that size by hand.

## Reconsider when

- A change of the size of #453 still spends most of its tokens on reading runs.
- A defect lands that a dropped base run or null copy would have caught, more than once.
- The engine gets a runner for reading checks that enforces a run count and caches results.
- A host gives deterministic answers for one input, so one run is the whole signal.
