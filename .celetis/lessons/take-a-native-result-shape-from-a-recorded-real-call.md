---
{
  "schema": 1,
  "name": "take-a-native-result-shape-from-a-recorded-real-call",
  "description": "The spec, the engine rule, and the module example of the OpenCode subagent result came from embedded source; the real result is text, and the engine accepted any child",
  "tags": [
    "api",
    "false-negative",
    "process"
  ],
  "date": "2026-11-29",
  "status": "active",
  "source": "The implement session of #316 on Claude Code, Verify V1 with opencode 2.4.2, 2026-11-29",
  "incidents": [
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
  "recurrences": 0,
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
    }
  ]
}
---
# Take a native result shape from a recorded real call

## What happened

The design of #316 read the output of the OpenCode `subagent` tool from the embedded source of opencode 2.4.2 as `{sessionID, status, output}`. The engine bound the child identity to that object, and the dispatch module showed it as the report example. In Verify V1, the result that the session saw was a text line with `(sessionID: ses_…)`. The session copied the example object into its report, and a probe showed that the engine accepted a text that names another session and an object with no session ID.

## Root cause

Inference: the structured fields live in the tool metadata, which the model does not see, and a source read cannot tell the model-visible output from the metadata. The identity check had no case for a result that names no child, so an unobserved shape failed open.

## Fix

Proposed prevention: write the report example and the engine identity rule only from a saved real call, and give the check a refusal for a result with no identity. Fix task verify-1 of #316 did both for OpenCode. This stays a text rule, because which output is model-visible needs a real host run.

## Rule

Applies when agent text or an engine check states the shape of a native tool result that the session must report, before a real call of that tool has been recorded. Action: run one real call, save the model-visible result verbatim, and derive the example and the identity rule from it; make the check refuse a result that names no identity or another identity. Check: the saved real result passes the report check unchanged, and a report whose result names no identity or another identity is refused.
