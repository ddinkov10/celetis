# One mismatched dispatch gets one recorded repair

## Date

2026-12-01

## Related

- [Issue #421](https://github.com/ddinkov10/celetis/issues/421): the spec (the body of the issue). In this record, "Design" and
  "Approaches" name parts of it. The maintainer accepted the flow of the spec, and the partial reversal of ADR-0041 for one
  recorded repair, in the specify session of 2026-12-01.
- [Issue #314, comment](https://github.com/ddinkov10/celetis/issues/314#issuecomment-7284891061): the acceptance lab of
  2026-11-30 whose implement session ended after one mismatched report.
- [ADR-0063](0063-a-step-stops-only-for-an-act-outside-the-session.md): its "Related" line says that the dispatch stops and
  their mismatch guard stay. The guard stays for each case except the first mismatch of a task and role. Its decision 3, "A hold",
  stays: the allow of the maintainer is an act outside the session, and the start of the step session is the act of the next run.
- [ADR-0055](0055-assistance-can-complete-verified-holds.md) and
  [ADR-0128](0128-the-coordinator-session-starts-assist-runs-for-held-issues.md): assist asks for each missing human decision
  and clears a hold after the allow. Both stay. The allow of a fresh session is one such decision.
- [ADR-0146](0146-codex-support-stays-as-it-is-until-the-maintainer-resumes-it.md): the engine code is shared by all hosts, so the
  repair also applies to a Codex session. No Codex part of the text changed, and no Codex check ran.

## Supersedes

Only these clauses change. The records keep their historical text and evidence.

- [ADR-0041](0041-the-engine-owns-the-attempts-and-checks-each-dispatch.md), "Decision", "Execution is agent-reported", the
  sentence "A disagreement stops for setup.": a first mismatch of a task and role is a refusal (exit 3) with one repair act. A
  mismatch of a repair stops for setup (exit 6), as before. The same paragraph says "Only a matching explicit tool failure that
  establishes `noWorkerStarted: true` permits a retry. The fresh dispatch preserves the failed evidence, action, attempt, round,
  and resume identity.": a first mismatch also permits one fresh dispatch, the repair. The repair keeps the attempt, the round,
  and the level of the mismatched dispatch, and its action is `replace` or `spawn`, never `resume`. The retry of a known failure
  keeps its rule. "A mismatch or unsupported-operation report stops dependent work.": an unsupported report stops as before. A
  repairable mismatch refuses each act except `next` for the same issue, task, and role. In "Alternatives considered", "Accept
  warnings or substitute workers after mismatches: this loses identity and evidence. Stop instead.": a first mismatch gets one
  substitute child through the repair, and the evidence stays. A warning is still no way on. The same alternative in the section
  "Historical hook-based decision and evidence" stays as history.
- [ADR-0049](0049-the-engine-binds-dispatch-report-identity.md), "Alternatives considered", "Retry or correct an identity mismatch
  after submission: this changes rejected evidence and weakens the meaning of setup stops.": a retry after a mismatch is now the
  recorded repair, a new dispatch. A correction of the evidence is still rejected, because the mismatch evidence stays unchanged,
  and the repeated mismatch still stops setup. In "Consequences", "Native mismatches still save their evidence and stop dependent
  work.": the evidence is saved as before, and the stop of dependent work holds for a mismatch of a repair, and for a first
  mismatch until its repair is issued.
- [ADR-0053](0053-dispatch-replaces-a-child-when-its-pair-changes.md), "Decision", "Pending, mismatched, incomplete, and
  unsupported executions still stop dependent work.": the mismatched part holds only for a mismatch of a repair. A first mismatch
  leaves the one act `next` for its task and role. The sentence "A retry retains its issued action and resume identity" stays
  true for the retry of a known failure. A repair of a mismatch issues `replace` or `spawn` with no child to resume.

## Context

In the #314 acceptance lab, an implement session reported a reviewer resume with no `sessionID` in `call.arguments`. The engine
saved `execution: mismatch` for that dispatch. Each later act of the session exited 6, and a corrected report exited 3
(`already has execution evidence`). The session stopped with `## Stopped` and the act "start a fresh implement step session".
That act cannot start while `ready-for-human` is on, because the resolver starts no step while the label is on. The assist
session kept the hold until that act was done, and cleared it only after the person asked it to. One wrong report ended the task
loop of the session with no repair path.

The engine checks only the report. It cannot see the native call (ADR-0041). It cannot tell a wrong report from a wrong call,
so the repair needs a fresh child, never a resume of the child of the mismatched dispatch. The only retry that the engine had was
for an accepted `failed` report with `noWorkerStarted: true`. That retry voids the failed dispatch and issues the same action
again.

The record stays schema 3 with no new field. The attempt counter, the fix-round counter, and their limits do not change.

## Decision

1. **A mismatched dispatch and a mismatch repair.** A mismatched dispatch has `execution.result === 'mismatch'` and
   `voided === false`. A mismatch repair is a dispatch whose earlier dispatches of the same task and role reach, through voided
   dispatches only, a voided dispatch with a `mismatch` execution (`mismatchRepair` of
   `engine/lib/capability/dispatch-record.ts`). A repairable mismatch is a mismatched dispatch that is not a mismatch repair
   (`repairable`). A known-failure retry of a repair is still the same repair, so it cannot reset the limit of one repair.
2. **The report.** `reportExecution` saves the evidence first and unchanged. For a repairable mismatch it returns `refused`
   (exit 3) with `dispatch <id>: <reason>; run dispatch next <issue> <task> <role> to repair it with a fresh child`. A mismatch of
   a repair, `incomplete`, `unsupported`, and a missing report keep `setup` (exit 6). A second report of a dispatch keeps
   `already has execution evidence`.
3. **The guard.** While a repairable mismatch is pending, `guard` refuses each act of the session record except `next` for the
   same issue, task, and role, with exit 3 and the same repair line. The search for a pending dispatch skips voided dispatches,
   so a repaired mismatch blocks nothing.
4. **The repair dispatch.** `next` for that issue, task, and role voids the mismatched dispatch and keeps its execution. It
   issues a repair with the attempt, round, and level of the mismatched dispatch. Its action is `replace` when the role has a
   recorded child, else `spawn`, and its `child` is null. It never resumes. The counters do not change. It reuses the voided
   retry path of a known failure (`issueDispatch`). A worker that the mismatched report names stays recorded, so the repair
   cannot reuse it.
5. **The record checks.** `recordValue` and `validateHistory`, and the refine of `voided` in the schema, accept a voided
   dispatch with a `failed` or `mismatch` execution. A repair is valid only directly after its mismatched dispatch, as the latest
   dispatch of the task.
6. **The task loop text.** `plugins/celetis/references/procedures/dispatch.md` makes the repair a duty of the session. On exit 3
   with the repair line, the session keeps the evidence. It waits for the worker of the mismatched call to end, or stops it with
   the stop control of the host, and sends it no more work. It then runs the `next` that the line names and sends the returned
   `spawn` or `replace` once, with the mismatch reason in the brief. Exit 6 after a repair, `incomplete`, `unsupported`, and a
   missing report stay setup stops.
7. **The act of a fresh-session hold.** `plugins/celetis/references/procedures/stop.md` says that the start of a step session is
   never an act of a hold, because no run starts while the hold is on. When the way on includes a fresh session of the same
   step, the `## Stopped` file names the act "Allow a fresh `<step>` session: clear this hold, and the next run starts it." After
   a mismatch of a repair, the allow is the only act. After a limit of the engine (exit 8), the file also says that a fresh
   session starts the dispatch record again at attempt 1. After a setup stop that needs a fix outside the session, the file names
   the fix first and the allow after it.
8. **The assist text.** `plugins/celetis/references/procedures/assisted-completion.md` treats the allow as the missing human
   decision. Assist asks for it and names the fact of the hold. The answer or order of the maintainer to clear the hold is the
   allow. Assist then runs `issue <n> assisted <file>`, and its report says that the next run starts the fresh session.
   `plugins/celetis/docs/capability.md` states the repair, the new exit 3, and the voided `mismatch`.

## Constitution

Read: `CONSTITUTION.md`, amended 2026-11-12.

- Serves goal 2, Autonomous steps: one wrong report no longer ends the session, and the hold of a fresh session needs only the
  allow of the maintainer, the act outside the session.
- Serves goal 1, Intent to release: an issue whose report went wrong once moves on to its landing in the same session.
- Hard limits and non-goals: none touched.

## Alternatives considered

- **A. One recorded repair through `dispatch next` (picked).** It matches the re-run attempt of GitHub Actions and the
  replacement Pod of a Kubernetes Job: a new unit of work, the failed one kept, and a limit. It reuses the voided-retry path that
  `next` already has.
- **B. A corrected report replaces the mismatch.** Rejected: a session could send reports until one passes, so a saved report
  proves nothing.
- **C. A new act `dispatch repair <id>`.** Rejected: a new command form, contract entry, and skill text for what `next` already
  does for a failed retry.
- **D. The daemon starts a fresh session after an engine refusal, with no hold.** Rejected: a fresh session starts a new dispatch
  record at attempt 1, so automatic restarts would remove the attempt limit of the engine with no person in the loop.
- **E. A resolver rule that recognizes a fresh-session stop and clears the hold itself.** Rejected: it needs a new marker in the
  comment and a new resolver state for what the allow of the maintainer already settles through assist. As with the deployment
  review of GitHub Actions, the approval is the human act, and the normal run then starts the work.

## Consequences

- One wrong execution report no longer ends the task loop of the session. The mismatch evidence stays saved and unchanged, and the
  mismatched dispatch can never satisfy a gate, a reviewer, or a close.
- A hold whose only way on is a fresh step session clears with the allow of the maintainer through assist, and no second order is
  needed.
- **R1.** The engine cannot tell a wrong report from a wrong call. The real call of the mismatched dispatch can have started a
  worker. The repair text makes the session wait for that worker or stop it, and the engine cannot check this. A stray worker that
  still writes to the checkout can race the repair child.
- **R2.** A task can see more than one repair over its rounds, one for each mismatched dispatch. Each repair is recorded, and the
  attempt and round limits still stop the task. A mismatch of a repair stops the session.
- **R3.** An engine of an earlier revision rejects a record that holds a voided `mismatch`. A session runs one engine revision
  and its record is private to it, so no migration is planned.
- A repair of an `incomplete` or an `unsupported` execution, and of a dispatch with no report, stays out. Native enforcement of
  the reports stays with #151.
