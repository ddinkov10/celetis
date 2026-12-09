---
{
  "schema": 1,
  "name": "take-a-native-result-shape-from-a-recorded-real-call",
  "description": "A native result shape taken from one source missed the others: an OpenCode subagent result read from embedded source (#316), and a queued SendMessage resume on Claude Code that the dispatch hook did not read (#469)",
  "tags": [
    "api",
    "false-negative",
    "process",
    "platform-quirk"
  ],
  "date": "2026-11-29",
  "status": "active",
  "source": "implement #469, Task 4 repair round 1 (Claude Code 2.1.340)\n\nThe implement session of #316 on Claude Code, Verify V1 with opencode 2.4.2, 2026-11-29",
  "incidents": [
    {
      "id": "d086cd2d-d542-4ca6-ac88-787c7886e8bd",
      "date": "2026-12-09",
      "action": "The coordinator resumed the Task 4 implementer of #469 with SendMessage to its agent ID, after the child had ended its turn with its first report, as dispatch/claude.md says.",
      "expected": "The dispatch hook records the resume as started for the recorded child, and the next dispatch act (gate) accepts it.",
      "observed": "SendMessage returned a queued result. The child ran the repair and committed d32b9258, but `dispatch gate 469 4 pass` exited 6 with an incomplete identity.",
      "source": {
        "kind": "tool-output",
        "excerpt": "SendMessage: {success:true, message:\"Teammate \\\"t4-impl\\\" is already running; queued your message for its next turn.\", pin:{id:\"at4-impl-92efd58cefb1728f\", name:\"at4-impl-92efd58cefb1728f\"}}. dispatch gate: exit 6 \"dispatch: setup: dispatch 3a903c31-7771-4489-9031-c0a4e71f0177: the native result has no usable worker identity; dependent work must stop\"; trail execution \"incomplete\".",
        "reference": "issue #469, ## Stopped comment of 2026-12-09"
      },
      "inference": "Inferred, not certain: Claude Code keeps a finished Agent child as an in-process teammate, so SendMessage to it queues and returns the identity under pin.id, a shape that the hook does not read. Alternatives: the hook reads only a delivered-result shape; or a timing race made the idle teammate look running.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "d32b9258"
    },
    {
      "id": "20566f29-ab09-4805-9a74-ebfbf00e5c35",
      "date": "2026-11-29",
      "action": "The spec and plan took the subagent tool output {sessionID, status, output} from the embedded source of opencode 2.4.2; Task 3 bound the OpenCode identity to that object shape and Task 4 put it in the dispatch.md report example.",
      "expected": "A report check binds outcome.child to the session ID of the result that the session can actually see, and refuses a result that names no or another session.",
      "observed": "In a real session the model-visible subagent output was the text \"The subagent is working in the background (sessionID: ses_…). …\"; the session copied the example object into call.result; the lane engine accepted a text that names ses_A with outcome.child ses_B, and later an object with no sessionID.",
      "source": {
        "kind": "tool-output",
        "excerpt": "dispatch report → {\"status\":\"reported\",…,\"result\":\"started\"} for a text result naming another session (probe on 66f8bd6^^, 2026-11-29)",
        "reference": "https://github.com/ddinkov10/celetis/issues/316"
      },
      "inference": "The structured fields are in the tool metadata, which the model does not see; the source read could not tell model-visible output from metadata. Uncertain whether other OpenCode tools differ the same way.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "66f8bd64ea64206a38dee28d7103c98fc001ea9f"
    }
  ],
  "recurrences": 1,
  "reviews": [
    {
      "id": "636f374a-4e06-4fe0-bce8-c74ba34ea0bc",
      "requestDigest": "f66037d0deb32ebacdfe47fbb5fdcbc698a8e5d8b8d93a1270d1852009dc0a61",
      "date": "2026-11-29",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #318; claude child opus/high\n\nApprove (reviewer rules): the proposal has observed tool-output evidence (a probe on 66f8bd6^^ in which dispatch report accepted a text result that names another session); its rule states applicability, action, and check; it widens no permission, skips no check, and adds no network or credential act. No live or historical lesson holds its incident or states a rule that derives a native result shape from a recorded real call; probe-real-tool-semantics-behind-fakes covers target inputs of a faked tool, and read-the-base-source-before-a-brief-states-the-old-behavior covers base behavior of the project code. The body labels the metadata cause as an inference.",
      "related": [
        "take-a-native-result-shape-from-a-recorded-real-call"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "No structural follow-up beyond the one that the lesson body names as proposed; this review changes lesson data only."
      }
    },
    {
      "id": "a3c4dae0-4317-45e0-8b14-8e0dade7538a",
      "requestDigest": "6b0171e584bcb7bb744aae69063bb7cebcaa6770020b01241621cb16d8a4bfe7",
      "date": "2026-12-09",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #477; claude child opus/high\n\nMerge (reviewer rules): the proposal states the same rule as the active lesson take-a-native-result-shape-from-a-recorded-real-call: derive the identity rule of a native tool result from recorded real calls, and refuse a result with no identity. Its incident (a queued SendMessage resume with pin.id, then exit 6 of dispatch gate 469 4 pass with no usable worker identity) is observed tool output, and no live or historical lesson holds it. The survivor keeps both incidents and the prior review, and extends the rule from one real call to one real call for each result shape that the tool returns in that use. The two rules are compatible. The merge adds the observed fact of the fix of #477 (089065e4 adds the read of pin.id from the queued form), keeps the inferred cause and its alternative apart, and claims no lab run that this review did not make. The rule widens no permission, weakens no check or gate, adds no network or credential act, and its check runs in a lab, as AGENTS.md requires.",
      "related": [
        "accept-each-result-shape-of-a-resume-of-a-task-loop-child",
        "take-a-native-result-shape-from-a-recorded-real-call"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The fix of #477 (089065e4) reads the queued form of a resume on Claude Code. This review proposes no other structural work and changes lesson data only."
      }
    }
  ]
}
---
# Take a native result shape from a recorded real call

## What happened

The design of #316 read the output of the OpenCode `subagent` tool from the embedded source of opencode 2.4.2 as `{sessionID, status, output}`. The engine bound the child identity to that object, and the dispatch module showed it as the report example. In Verify V1, the result that the session saw was a text line with `(sessionID: ses_…)`. The session copied the example object into its report, and a probe showed that the engine accepted a text that names another session and an object with no session ID.

In the build of #469 (Claude Code 2.1.340), the coordinator resumed a finished Task 4 implementer with `SendMessage` to its agent ID. The tool returned `Teammate "t4-impl" is already running; queued your message for its next turn.`, with the agent ID under `pin.id`. The child ran the repair and committed it, but `dispatch gate 469 4 pass` exited 6: "the native result has no usable worker identity". Before the fix of #477 (`089065e4`), the Claude Code surface of the dispatch hook read no `pin` field.

## Root cause

Inference: the structured fields live in the tool metadata, which the model does not see, and a source read cannot tell the model-visible output from the metadata. The identity check had no case for a result that names no child, so an unobserved shape failed open.

For #469, inferred and not certain: the host keeps a finished child as an in-process teammate, so a resume can return a queued form instead of a delivered result. Alternative: a timing race made the idle child look running. The identity rule had been derived from one shape of the resume result.

## Fix

Proposed prevention: write the report example and the engine identity rule only from a saved real call, and give the check a refusal for a result with no identity. Fix task verify-1 of #316 did both for OpenCode. The fix of #477 (`089065e4`) makes the Claude Code surface read `pin.id` as the child, only from a successful result whose message is the exact queued form. This review ran no lab resume of an idle teammate, so it claims no observed `started` record. This stays a text rule, because which shapes a tool returns, and which output is model-visible, needs a real host run.

## Rule

Applies when agent text or an engine check states or reads the shape of a native tool result that the session must report or that the engine reads for an identity, before a real call of each shape has been recorded. Action: list each result shape that the tool can return in that use (for example a delivered result and a queued message of a resume), run one real call for each shape, save each result verbatim, and derive the example and the identity rule from them; make the check refuse a result that names no identity or another identity. Check: each saved real result passes the check unchanged, a result that names no identity or another identity is refused, and a lab run of each listed shape records the child (for example a resume of an idle child records `started`).

## Related lessons

[[copy-the-native-model-into-a-dispatch-report]]
