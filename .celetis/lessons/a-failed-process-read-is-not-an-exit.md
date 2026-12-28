---
{
  "schema": 1,
  "name": "a-failed-process-read-is-not-an-exit",
  "description": "A failed liveness read was treated as a definite end in a process poll, in a planned terminal wait, and in a new helper that returned undefined for both results",
  "tags": [
    "process",
    "recurring",
    "false-positive",
    "platform",
    "regression"
  ],
  "date": "2026-11-02",
  "status": "active",
  "source": "The implement session of #609 on Claude Code, final review of 7dbe5086..27e273a2, 2026-12-26\n\nThe implement session of #252 on Claude Code, task review of Task 2 (the coordinator session), 2026-11-10\n\nFinal review of ddinkov10/celetis#232",
  "incidents": [
    {
      "id": "a94c2e17-5b80-4f3d-8e61-0d7c5a2b91f8",
      "date": "2026-12-26",
      "action": "The plan of #609 gave the new helper barrierRow the return type ProcessRow | undefined, and the session built it with processRunsScript, which is false for gone and for unknown.",
      "expected": "A failed read of a process is unknown, never gone (Global Constraints of the plan of #609).",
      "observed": "With a failed `ps -o command=`, barrierRow gave undefined for a live v4 barrier, and endOwnedAttempt returned quiescent while the barrier still ran.",
      "source": {
        "kind": "tool-output",
        "excerpt": "process-zone.test.ts, case \"a failed read of the command ends no attempt of a live v4 barrier\", before the fix: Expected kind \"unverified\", reason \"the session process could not be read\"; Received kind \"quiescent\", signalled []. The final reviewer saw the same result with a probe at 27e273a2, and \"unverified\" at the base.",
        "reference": "issue ddinkov10/celetis#609, commits 27e273a2 and ba32197f"
      },
      "inference": "Inference: the lesson rule was in the plan and in the task context, but the plan and the session applied it to the state reads and to the migration owner, not to the new helper that wraps a boolean read. The tests of the plan had no failed read. It is uncertain whether a type with three results in the plan alone would have prevented it.",
      "diagnosis": [
        "not-followed"
      ],
      "revision": "27e273a2",
      "brief": "Plan of #609, Task 1, step 5: \"it also needs processRunsScript(pid, daemonScript), else it returns undefined\"; Lesson rules of Task 1: a-failed-process-read-is-not-an-exit",
      "lesson": {
        "name": "a-failed-process-read-is-not-an-exit",
        "revision": "7dbe5086",
        "digest": "c00b1d2766b1d73a583be3efaddfe633cde4075672b36d32c90320dcda958db1"
      }
    },
    {
      "id": "eec23713-4ba1-4690-9f20-9817447cc52b",
      "date": "2026-11-10",
      "action": "The plan of #252 (Task 2, open step 5) told the start wait of the coordinator tab to read `terminalLive` each second and to treat a dead terminal as the refusal L6, which closes the tab. The same plan carried the lesson a-failed-process-read-is-not-an-exit in that task and the Global Constraint \"A failed read is unknown\". The implementer built the wait as the brief said and reported the conflict as a concern.",
      "expected": "A failed read of hc is unknown: the wait goes on until a definite end (L6) or its 60-second limit (L7). The spec of #252, \"Constraints and traps\": \"a failed read of the coordinator process or of a terminal is unknown. It is not 'gone' and not 'idle'.\"",
      "observed": "`terminalLive` returns false for a failed `hc get`, for a finished terminal, and for a removed terminal alike, so one failed read ends a good open with code 6, closes the tab, and prints a wrong cause.",
      "source": {
        "kind": "tool-output",
        "excerpt": "Reviewer probe live.ts on b04b548, rerun by the implement session: `live true`, `failed false`, `finished false`, `notFound false`. engine/lib/coordinator.ts:130: `if (!(await terminalLive(terminal, exec))) throw new HostError(`coordinator: the tab ${tab} ended before its start barrier reported; …`",
        "reference": "https://github.com/ddinkov10/celetis/issues/252"
      },
      "inference": "Inferred cause: the plan copied the start wait of `startSession` of engine/lib/run-engine.ts, which has the same boolean read from before the lesson, and the lesson check of the plan covered the process reads (the 3-state `processState`) but not the terminal read. Alternative: the plan session judged the start wait harmless because no record exists yet; the plan does not say so.",
      "diagnosis": [
        "not-followed"
      ],
      "revision": "b04b548",
      "brief": "Task 2 of the plan of #252 (issue comment 6776961592): \"Read the `pid` file of the folder each 250 ms through `barrierOf`, and `terminalLive` each second. A dead terminal is L6\", with the lesson rule in the same task: \"separate 'gone' from 'could not read', and decide the end only on a definite observation\".",
      "lesson": {
        "name": "a-failed-process-read-is-not-an-exit",
        "revision": "b04b548",
        "digest": "61940f2f6253e8ae5b312918172859caa85909081fa3e13f5bbf6a6df50fb8da"
      }
    },
    {
      "id": "ba72b606-605d-42ba-90bc-085e299a1de3",
      "date": "2026-11-02",
      "action": "Task 3 of #232 replaced the child exit event of the session with a poll each 500 ms of processRuns(pid) && processStart(pid) === start. Both spawn ps; run() never rejects, so a failed spawn gives code 1, an empty field, and the result 'gone'. locks.ts release used the same check once per ref.",
      "expected": "The spec of #232: the exit of the barrier (its PID and process start) is the one sign that the session ended. A failed observation is not an exit; the runner neither stops nor starts the next step while the session works, and the issue lock stays while the session lives.",
      "observed": "With one failed 'ps -o stat=' read, the runner exited 1 after 2.7 s while the host ran 6 s more, left the tab open, and kept its own lock row; on a step the code would stop the watcher and either stop with 'status unknown' or start the next step while the old session ran.",
      "source": {
        "kind": "tool-output",
        "excerpt": "f1.ts on ca47313: 'CONTROL runner exit 0 after 8.3 s' / 'PSFAIL runner exit 1 after 2.7 s' / 'PSFAIL host lines at runner exit: [\"start ...\"] (host still running: true)' / 'PSFAIL failed ps reads: \"fail -p 78843 -o stat=\"'.",
        "reference": "ddinkov10/celetis#232, final review of 94b60b8..ca47313"
      },
      "inference": "Inferred: the old design took the end from an OS event that cannot fail this way; the new poll reused a two-state helper (runs / not runs) whose 'not runs' also covers 'could not read'. About 14,000 ps spawns in a one-hour session make a rare spawn failure likely. Uncertain how often ps spawns fail on the maintainer's machine.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "ca47313"
    }
  ],
  "recurrences": 2,
  "reviews": [
    {
      "id": "32746199-1897-40a3-b085-129dc2b4b0a4",
      "requestDigest": "ad75865d3ebfbdbf1ddab54f0c2a92b11a45c2c849fc36ef15b6bd9dd5ab0656",
      "date": "2026-11-05",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #245; codex child host default/high\n\nEdit under the reviewer rules: the retained failed-read probe shows a false exit while the host remained live, and the rule states applicability, action, and a behavioral check. Remove the unsupported general claim that a false gone result was rare and cheap for lock callers. Preserve the original incident and its uncertainty. Clarify that the probe checks live state and a definite end, without requiring equal timing. The rule agrees with the domain-model, precise-type, and behavioral-check principles; structural work stays proposed.",
      "related": [
        "a-failed-process-read-is-not-an-exit"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "Consider a separate type change that requires callers to distinguish runs, gone, and unknown. This review does not authorize that change."
      }
    },
    {
      "id": "9b8bdb22-91c4-4ec8-ae2d-e72a0738eb6d",
      "requestDigest": "af58ae8d57f11e4fc5ecf9c399eb2d59b017be3fce489391de453a337cd8f0b3",
      "date": "2026-11-10",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #287; codex child host default/high\n\nMerge under the reviewer rule for a proposal that states the same rule as an active lesson. Both incidents show a failed external liveness read combined with a definite end. Preserve every incident, original source, and prior review; extend the survivor to apply before a plan chooses the read and retain the failed-read probe check. The retained probe is observed evidence; the claimed copying cause remains inference with its alternative. The rule agrees with model-the-domain, type-system-discipline, test-behavior-not-implementation, the plan task-lesson requirements, and AGENTS.md. It widens no permission, weakens no gate, and requires no network or credential act. Structural work stays proposed.",
      "related": [
        "decide-an-end-only-from-a-read-that-has-an-unknown-result",
        "a-failed-process-read-is-not-an-exit"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "Move any remaining end decision from a boolean liveness read to a separate unknown result and remove obsolete boolean helpers. This structural work needs separate authorization; this review changes lesson data only."
      }
    },
    {
      "id": "2d0f3282-a0f5-4dbf-87f0-f99f4860edcd",
      "requestDigest": "daad9843655fc4aedc365db5612cff736f9fd72b468e8a783c03dbd18d6ca03f",
      "date": "2026-12-26",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #609; claude child opus/high\n\nMerge under the reviewer rule for a proposal that states the same rule as an active lesson. The proposal and the active lesson both require a read that separates gone from unknown before a caller decides an end. The incident names this active lesson with the diagnosis not-followed. The survivor keeps every incident, source, and prior review. Its rule now names a helper that wraps the read, the return type, and a failed read of each command, which are the parts that the proposal adds. The diff of ba32197f and its integration case support the observed facts; the cause stays labeled as inference. The rule agrees with model-the-domain, type-system-discipline, and test-behavior-not-implementation. It widens no permission and weakens no check.",
      "related": [
        "keep-unknown-apart-from-gone-in-a-helper-that-wraps-a-process-read",
        "a-failed-process-read-is-not-an-exit"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "Search the engine for other helpers that turn a process or terminal read into a boolean, null, or undefined, and give each one a separate unknown result where a caller decides an end. This work needs separate authorization; this review changes lesson data only."
      }
    },
    {
      "id": "1901349c-a490-498b-9842-1c7ba7d52ee1",
      "requestDigest": "f2b1c6dbeabd096103a1fc543711d847bf60b41dc0e75fa2ea6862979a480722",
      "date": "2026-12-28",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #653; claude child opus/high\n\nRecord of the check issue #653 (\"The record of a check issue\"). The claim of the lane is true: the check refuses the helper of each recorded incident, and it gives no refusal on the lane. The record names two more gaps than the claim: a void or number function that polls a read itself, and a raw read through a program other than ps or hc. Correction of the Fix section only: it now says which part is enforced and which parts stay text, because its earlier statement that no check can tell which boolean or undefined hides a failed read is no longer true. The Rule section stays unchanged, as the non-goal of the approved spec requires. The incidents and the prior reviews are unchanged. The decision widens no permission, weakens no check, and adds no network or credential act.",
      "related": [
        "a-failed-process-read-is-not-an-exit"
      ],
      "followUp": {
        "state": "verified",
        "detail": "Check: checkProcessReads in scripts/verify.ts, which the verify gate calls; scripts/README.md holds its entry with its limits. It refuses a function of engine/ that reads a process or a terminal, declares a boolean, null, or undefined result, and names no 'gone', 'ended', or 'unknown' in its body. A null or undefined result counts only when the body calls a read with an 'unknown' result. Parts that stay text: to list the results of a read before a plan names it, and to choose the correct act of each caller. The check also passes these forms: a function with no declared return type; a body that names a definite result and still joins a failed read with an end; a comparison such as !== 'ended'; a nullable result of a raw read; a function that polls a read itself and declares void or number; a raw read through a program other than ps or hc; a caller of a refused boolean helper, because the helper itself gets the refusal; and a plan and agent text, which the check does not read.",
        "reference": "#653",
        "evidence": "The curation child ran these checks on Windows at a5197a57. (1) bun test ./tests/integration/process-reads.test.ts: 5 pass, 0 fail; the case \"the recorded mistakes are refused\" holds the helpers of #232 (processRuns), #252 (terminalLive), and #609 (barrierRow, and the boolean helper under it). (2) checkProcessReads over the engine files of the trunk history that still held the helpers: at 23dcca7f^, \"engine/lib/process-identity.ts:14: processRuns reads a process or a terminal and returns boolean, so a failed read looks like an end.\" (#232); at ffeaf83d^, \"engine/lib/terminal.ts:132: terminalLive reads a process or a terminal and returns boolean\" (#252); at 54660038^, \"engine/lib/process/identity.ts:192: processRunsScript reads a process or a terminal and returns boolean\" (#609). (3) The tree of a5197a57 gives no line. The same tree with processRunsScript put back in memory gives \"engine/lib/process/identity.ts:216: processRunsScript reads a process or a terminal and returns boolean, so a failed read looks like an end.\" (4) Probes in that tree: a Promise<void> function that polls processState or ps, and a Promise<number> function that reads processState, pass. Not run by the child: the whole verify gate. The commits of the three incidents are not in the repository, so barrierRow of #609 is a reconstruction from this lesson."
      }
    }
  ]
}
---
# Treat a failed process read as unknown, not as an exit

## What happened

In #232 the runner stopped taking the session end from the child `exit` event and polled the barrier identity with `processRuns && processStart === start` each 500 ms. A failed `ps` spawn resolves with code 1, so the helper said "gone". A probe that failed one `ps -o stat=` read made the runner exit 1 after 2.7 s while the host still ran, and leave its tab open. The final review caught it before the Verify phase.

In #252, a plan told a new terminal start wait to use the boolean `terminalLive` read for its end decision. A reviewer probe returned `false` for a failed read, a finished terminal, and a removed terminal. The task already carried this lesson and the constraint that a failed read is unknown. The implementer followed the planned call and reported the conflict.

In #609, the plan gave the new helper `barrierRow` the return type `ProcessRow | undefined`. For a start text of a v4 release, the helper used the boolean `processRunsScript`. It returned `undefined` for an ended barrier and for a failed `ps -o command=`. `endOwnedAttempt` reads no row as an ended barrier, so it reported `quiescent` for a live session. The final review found the fault with a probe. Commit ba32197f gave the helper the results `gone` and `unknown`.

## Root cause

Inference: a two-state liveness helper (runs / not runs) was reused for a decision that needs three states (runs / gone / unknown). The retained probe establishes one false exit after a failed read. It does not establish the frequency or cost of failures in other callers.

For #252, the proposed cause is that the plan copied an older boolean wait and checked process reads without checking the terminal read. The evidence does not exclude a deliberate but unstated judgment about the start wait.

For #609, the proposed cause is that the plan carried this rule but applied it only to the reads that it named as liveness reads. The planned return type had no place for `unknown`, and no planned test made a read fail. It is uncertain whether a type with three results in the plan alone would have prevented the fault.

## Fix

Proposed prevention, not enforced: a process identity check returns runs, gone, or unknown; gone only on a definite read (for example `kill(pid, 0)` with `ESRCH`, or a successful `ps` that shows another start). A poll treats unknown as "read again", and a lock release treats it as "keep". A structural follow-up needs separate authorization: a type with the three outcomes, so the compiler forces each caller to handle unknown.

Before a plan names a liveness read, list its results for a failed call, a definite end, and a live target. A boolean read that combines failed and ended results cannot support this decision. The #252 proposal reports a three-state terminal read for the new wait; moving the older `startSession` wait and removing the boolean function remain proposed structural work, with no enforcement claim from this review.

A helper that wraps such a read needs the same separation. Its return type gives `gone` and `unknown` as two results, so each caller must select one. This part of the rule stays text, because a check cannot tell which boolean or `undefined` hides a failed read.

Enforced since #653 for the declared form of a helper: `checkProcessReads` in `scripts/verify.ts`, which the verify gate calls. It reads the `.ts` and `.tsx` files of `engine/` that are no `*.test.ts` file. It refuses a function that reads a process or a terminal, that declares a `boolean`, `null`, or `undefined` result, and that names no `gone`, `ended`, or `unknown` in its body. A `null` or `undefined` result counts only when the body calls a read with an `unknown` result. This replaces the statement above that no check can tell which boolean or `undefined` hides a failed read. These parts stay text: the list of the results of a read before a plan names it; the act of each caller on `unknown`; and each form that the check passes, for example a function with no declared return type, a `void` or `number` function that polls a read itself, a body that names a definite result and still joins a failed read with an end, `!== 'ended'`, and a nullable result of a raw read. The entry of the check in `scripts/README.md` gives more of its limits.

## Detection signature

A wait that ends at once after a transient tool failure; `status unknown` or a next step while the old host still works in its tab.

## Rule

Applies when a plan or code polls or checks an external process, terminal, session, or service to decide that something ended, also when it adds a helper that turns such a read into a boolean, `null`, or `undefined`. Action: before naming the read in a plan or using it in code, list its results for a failed call, a definite end, and a live target; use a read that separates "gone" from "could not read", and decide the end only on a definite observation. In a helper, give the failed read its own result in the return type, and list for each caller what it does with that result. Check: inject one failed read into a permitted probe, for each command that the read or the helper runs. Confirm that each caller that decides an end preserves the live state after that failure and accepts a definite end, as in the control run.

## Related lessons

[[a-moved-check-keeps-the-states-of-its-old-rule]]
