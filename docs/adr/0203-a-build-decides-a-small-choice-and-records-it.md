# A build decides a small choice and records it

## Date

2026-12-20

## Related

- [Issue #509](https://github.com/ddinkov10/celetis/issues/509): the spec (the body of the issue, `Spec: 2026-12-13`).
  In this record, "Approaches", "The design", "Risks", and "Constitution" name parts of it.
- [`decide.md`](../../plugins/celetis/references/procedures/stop/decide.md): the module that holds the rule, the list, the
  record, and the repair limits. This record gives the decision and the reasons. It names the six items in short form, and the file holds their full text.
- [ADR-0063](0063-a-step-stops-only-for-an-act-outside-the-session.md): what is agent work, a live question, and a hold.
  Its sort stays.
- [ADR-0097](0097-a-coordinator-session-steers-the-runs-for-the-maintainer.md) and
  [ADR-0173](0173-verify-and-land-are-a-step-of-their-own.md): both name the live questions of a step. They stay true,
  because a choice that the list holds is still a live question.
- Records with a clause that this record changes. Each clause is edited in place:
  - [ADR-0063](0063-a-step-stops-only-for-an-act-outside-the-session.md), decision 1: each quick answer during the build
    is a live question.
  - [ADR-0040](0040-the-planner-chooses-the-build-flow.md), "The gate": the third failed gate of one task stops the session
    in both flows.
  - [ADR-0008](0008-the-build-step-lands-the-change.md): the stop at the third refusal, and the limit of three refusals.
- [ADR-0213](0213-a-project-can-run-unattended.md): an unattended session uses the six blocks in place of the closed list.

## Context

A build stopped and waited for the maintainer at a choice that had a recommendation, was small, and was easy to undo. This
happened two times in the build of #507 and one time in the build of #487. Celetis text caused each stop. It said that each
act that an answer in words can settle is a live question. It also said that three events ask a question. These are the third failed
gate, the third refusal, and the end of the one fix wave or fix pass of the final review. ADR-0063 made this the rule for the build. The maintainer wrote
on #509: "the goal is to minimize such interuptions that need the user".

## Constraints and evidence

- Superpowers 7.1.0, installed, already decides by default in both build skills. A closed list of four things
  stops a running plan. Each decision is a `Ruling:` line with its reason and its cost if it is wrong.
- GSD Core issue 4095 (the spec, "Prior art"): an auto mode first took the first option of each decision. One project had destructive approvals that a run would
  have passed by itself. So the place of an option in a list never selects it.
- `dispatch` stops a review fix at round 5 and a failed gate at attempt 4 (`engine/lib/capability/dispatch-record.ts`). The
  text allowed less than the engine.
- `verify` can land in auto mode before the maintainer reads a comment. The undo of a wrong decision is then a new change.

## Decision

1. **The session decides a small choice.** In `implement` and `verify`, also for a hotfix and on re-entry, the session takes
   its recommended option. It asks no question, unless an item of a closed list holds. The list has six items:
   - no way back, or an effect outside the worktree;
   - a consent or a guard;
   - a security risk or a failed acceptance check;
   - a different result for a real user;
   - a spending limit;
   - a look pick, or no clear recommendation.

   An item holds only with a named fact. Each choice is
   sorted by itself. The other steps keep their questions. In an unattended session, the six blocks of ADR-0213 replace the list in each step.
2. **The list wins over each recommendation.** The session makes the recommendation. A reviewer or a child cannot make a choice
   safe by the word "recommended".
3. **An unresolved material risk is sorted by the same list,** as if the defect is real. With no item, the review closes, and
   the report lists the risk as "unverified".
4. **A decision is on the issue.** The session writes a `Decision:` line to the ledger before the act. It posts the lines as one
   comment headed `Decisions of the build of #<n>` before the build mark, before each landing, and before each stop. The
   comment says that the agent made the decisions and the maintainer did not approve them. No text
   attributes a decision to the maintainer.
5. **`verify` treats a recorded decision as settled.** The comment of `implement` follows the latest `## Plan` and comes before
   `## Built`. So it is inside the scope of "The reader" of `decide.md`. `verify` reads each such comment after the latest
   `## Plan`. A hotfix has no `## Plan`, so it reads each one. The rows of a criterion with a decided deviation say
   `PASS, with the decision: <the choice>`. A later message of the maintainer that rejects a decision is an instruction: the
   session undoes the option.
6. **The repair limits stay finite.** The final review runs a further wave or pass for each demonstrated Critical or Important
   finding. The engine stops the subagent flow at round 5. The inline flow has at most 5 passes. The third and the fourth
   failed gate of an inline task use the rule. The third and the fourth refusal that the change caused in `verify` use it too.
   The fifth asks. The `chore` lane keeps the third refusal. Exit 8 and exit 6 of `dispatch` stay holds.
7. **The build folder stays until the post.** The session deletes the build folder only when each decision is on the issue.
   A later session posts each decision that the issue does not hold, and posts none twice.

The maintainer picked approach A of the spec on 2026-12-13, with the answer "A". The list, the limits of decision 6, and the
form of the record are calls of the session that the spec holds.

## Constitution

Read: `CONSTITUTION.md`, amended 2026-12-02.

- Serves: 1 Intent to release: a build does not stand still at a choice that the maintainer would accept as recommended.
- Serves: 2 Autonomous steps: a live question is left only for a choice that the list names.
- Tension: 3 Verified landing: a change can land with a small known limit that the maintainer did not see first. Item 3 keeps
  each failed acceptance check a question. The checks of the project still pass on the tip that lands. So goals 1 and 2 win.
- Hard limits and non-goals: none touched.

## Alternatives considered

- **A. Decide by default, with a closed list that still asks (picked).** The pattern of Superpowers. All three cases of the
  issue go on. A session can sort a choice wrongly, and the maintainer sees it only in the record.
- **B. Ask by default, with a closed list that decides.** Safer, but each new type of small question stops the build. Only the
  extra fix round, a small known limit, and a deviation that no real user meets go on.
- **C. The plan names the choices in advance.** The pattern of GSD Core. Nobody foresaw the three cases, so each would still ask.

## Consequences

- **A wrong sort.** The session judges the list, and no engine check confirms it. The named fact, the reading cases, and the
  record on the issue limit this.
- **A late read.** In auto mode, `verify` can land before the maintainer reads a decision. The undo is then a new change. The
  approval of the spec accepts this risk. In an unattended project, the field accepts it (ADR-0213).
- **More repair cost.** A build can use up to five waves where it used one. Waves 4 and 5 use a fresh child at a higher level.
  The engine limit bounds the cost, and only a demonstrated Critical or Important finding starts a wave.
- The coordinator session gets fewer questions (ADR-0097). A live question of a step still holds its run.
- The engine does not change. The comment is an ordinary comment that the resolver does not read.
- The Codex part of the reading cases did not run.

## Reconsider when

- A decision that a session took was wrong, and the maintainer found it only after the landing.
- The record of decisions on the issues shows a pattern of one item of the list that the sessions sort wrongly.
- Superpowers changes its rule for a fix wave or a fix pass.
