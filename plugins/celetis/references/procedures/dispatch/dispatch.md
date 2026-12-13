# The child dispatch

How a step starts a child agent with the model and the effort that the engine resolves, and how
the task loop of a build takes each dispatch from the engine.

## Contents

- **One child:** the score, the pair, the CAP line, the identity, and the brief of each child.
- **The task loop:** the acts of `dispatch`, a ready dispatch, the check of each call, the retry,
  the exits, and the task gate, in `<plugin>/references/procedures/dispatch/task-loop.md`.
- **The part of each host:** the spawn, the resume, the identity, and the hook or the report
  shapes, in `<plugin>/references/procedures/dispatch/<host>.md`: `claude.md`, `codex.md`, and `opencode.md`. Both parts above
  use them.

## One child

Each child that a step starts, in the task loop or outside it:

1. **The score.** Outside the task loop, score the child with
   `celetis --agent <host> capscore J V B N S X --json`, with the digits, the bias, and the attempt
   that the skill names. For new scores, apply `<plugin>/references/procedures/capability-score.md`, "The rubric — six
   dimensions, each 0–2". Add `--reviewer` for a
   review. Its `line` is the CAP line, and `dispatch.model` and `dispatch.effort` are the pair.
   The task loop takes the line and the pair from `dispatch` in place of a score (`<plugin>/references/procedures/dispatch/task-loop.md`). A `capscore` line is never the line of a task-loop child. Dispatch only on
   `status: "ready"`. A `stop` status dispatches no child: hand off the failure trail.
   For a plan task, the engine reads the CAP line of the local plan. Outside the task loop, an
   existing plan CAP line is a historical record. Reuse its six digits and its written bias (`+bN`; an absent token means `--bias 0`), with the attempt
   count of the current task. Do not rescore the task because the host or the rubric changed. Do
   not replace a written bias with a current default or an environment override.
2. **The pair.** Inspect the active tool schema before each call. Apply the model and the effort
   of the pair through the host's actual spawn controls (`<plugin>/references/procedures/dispatch/<host>.md`). Omit the
   model when it is null. A CAP line alone does not set them. Keep the parent model and effort.
   When the spawn tool cannot apply the pair, stop with a setup error.
3. **The scorecard.** Apply `<plugin>/references/procedures/capability-score.md`, "Scorecard format — MANDATORY", to
   new scores and reused published inputs. The emitted CAP line goes first in the child prompt,
   unchanged, immediately followed by its evidence reason. This includes reviews and repairs.
4. **The identity.** Record the CAP line, the applied arguments, and the child identity that the
   host returns. A repair or a scoped re-review keeps the same child, unless `dispatch` returns
   `replace` or the skill names a fresh child. Outside the task loop, resolve the required pair
   again with `capscore` and the attempt count, including any gate-failure escalation. Resume a
   kept child with the host's follow-up tool, which keeps the recorded pair. An unchanged pair
   resumes the same child. In the task loop, only a returned `replace` starts a fresh child in
   place of it. Outside the task loop, do not start a fresh child only to change the effort.
   When the tool cannot apply the required pair to that identity, stop for setup with both pairs,
   the identity, the tool limitation, and the failure trail.
5. **The brief.** The engine writes the brief of a plan task in the task loop, and the rules of its child are
   in `<plugin>/references/procedures/build-briefs.md`. For each other child, the session writes the brief.
   Give it the exact checkout, the relevant project instructions, its task, and its constraints. Give it also the
   required skills, the custom text, the gate, and the return contract. The return contract also requires: before its report, the child stops each
   background process that it started, and the report names each process that still runs, with
   its command and the reason. A process that a later task or a reviewer needs is not kept
   running: the child keeps its start script and names it in the report, and a later task starts
   the process only through that script.
   For a correction, two failed fixes of the same problem, or a pre-stop incident, give the child
   the exact resolved path of `<plugin>/references/procedures/lesson-capture.md` and require its read.
   The child returns the stable incident ID, action, expected/observed behavior, evidence and
   source, uncertain cause, and candidate suggestion. It writes no lesson. The coordinator
   applies that procedure once with the same ID and evidence, including a replayed report.

A missing identity or an uncertain result stops the work that depends on the child. A setup stop
needs the reported host setup before that work goes on: do not do that work in the main session.
A call outside the task loop needs no execution report and gets no record.
