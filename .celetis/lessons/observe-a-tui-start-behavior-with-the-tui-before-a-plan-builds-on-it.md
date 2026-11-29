---
{
  "schema": 1,
  "name": "observe-a-tui-start-behavior-with-the-tui-before-a-plan-builds-on-it",
  "description": "Two plans of #319 built the OpenCode step start on a TUI behavior taken from a source read or from another client, and the TUI start did otherwise at runtime",
  "tags": [
    "process",
    "platform-quirk",
    "recurring"
  ],
  "date": "2026-11-29",
  "status": "active",
  "source": "The implement session of #319 on Claude Code, Task 1 gate probe, 2026-11-29",
  "incidents": [
    {
      "id": "7260908022",
      "date": "2026-11-29",
      "action": "The plan of comment 7260192787 stated as an External fact, from a read of editor.rs and startup.rs of opencode v2.4.2, that `--prompt` goes to the routed session and is submitted there at startup, and built the start path on it.",
      "expected": "The TUI start `opencode --standalone --auto -s <id> --prompt <text>` of a session that the engine created submits the prompt and runs the first turn.",
      "observed": "The prompt stayed in the input box: no turn in 312 s and 315 s, export with 0 messages; one Enter key started the turn.",
      "source": {
        "kind": "tool-output",
        "excerpt": "In run 1 (no key), the same state held for 312 s (low) and 315 s (max) with no turn. After one `hc keys Enter` (`pressKeys`), each session ran one turn",
        "reference": "https://github.com/ddinkov10/celetis/issues/319#issuecomment-7260908022"
      },
      "inference": "Inferred: the plan session read the source of the submit path (submit_startup has several readiness conditions) and took the routed submit as a fact with no TUI run. Uncertain: which readiness condition stays false. The Task 1 gate caught it as designed, so the cost was one maintainer question.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "8044599"
    },
    {
      "id": "7258593701",
      "date": "2026-11-29",
      "action": "The plan of comment 7258490458 built the effort on an agent entry of OPENCODE_CONFIG_CONTENT, from a design probe that used `opencode run`, not the TUI start.",
      "expected": "The TUI start honors the agent model and variant of the injected configuration.",
      "observed": "The TUI chose its own model opencode/deepseek-v4.1-flash-free with variant default and agent build.",
      "source": {
        "kind": "tool-output",
        "excerpt": "Result: STOP. The TUI start did not honor the agent entry in OPENCODE_CONFIG_CONTENT.",
        "reference": "https://github.com/ddinkov10/celetis/issues/319#issuecomment-7258593701"
      },
      "inference": "Inferred: the spec probe P1 used another client (`opencode run`) of the same server and its result was carried to the TUI. The spec named this as not observed.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "d0cf717"
    }
  ],
  "recurrences": 1,
  "reviews": [
    {
      "id": "cb2284c0-1561-49f3-868b-4334fc48ddbd",
      "requestDigest": "1c0950596e6d74d652867b43d3bf3ad80e1bb53dd8d27eff2918a28f11d326ec",
      "date": "2026-11-29",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #318; claude child opus/high\n\nApprove (reviewer rules): the proposal has two observed tool-output incidents of #319 (comments 7260908022 and 7258593701: the TUI start did not submit --prompt for a pre-created session, and did not honor the injected agent model); its rule states applicability, action, and check; it widens no permission, skips no check, and adds no network or credential act. No live or historical lesson holds either incident; read-the-input-box-of-a-tui-before-a-send-after-an-error covers a send after an error, and read-the-base-source-before-a-brief-states-the-old-behavior covers base project code, so neither states this rule. The body labels the unknown readiness condition as uncertain.",
      "related": [
        "observe-a-tui-start-behavior-with-the-tui-before-a-plan-builds-on-it"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "No structural follow-up beyond the one that the lesson body names as proposed; this review changes lesson data only."
      }
    }
  ]
}
---
# Observe a TUI start behavior with the TUI before a plan builds on it

## What happened

Two plans of #319 built the OpenCode step start on a behavior of the TUI start that no TUI run had shown. The first took it from `opencode run`, another client of the same server (comment 7258593701): the TUI ignored the injected agent model. The second took it from a source read of the TUI submit path (comment 7260908022): the TUI did not submit `--prompt` for a session that existed before it attached, and the turn started only after one Enter key. In both cases the first gate task of the plan caught the difference, and the build stopped for a maintainer decision.

## Root cause

Inference: a source read of a path with readiness conditions, or a run of another client, was taken as the behavior of the TUI start. Uncertain: which readiness condition of opencode 2.4.2 stays false for a pre-created session.

## Fix

Proposed prevention, not enforced: the plan session observes each TUI start behavior that the start path needs, with the TUI start itself in a lab, before it states the behavior as a fact; else it labels the behavior unverified and makes the first gate task observe it with an explicit expected observation and no manual key. The rule stays text: whether a behavior is a start behavior of a TUI is a judgment.

## Rule

Applies when a spec or a plan builds a start path of a host on a behavior of its TUI (a flag, a submit, a selection of the model or the agent). Action: observe that behavior with the TUI start itself, in a lab, before the text states it as a fact; a source read or a run of another client of the same server is only a lead, labeled unverified; the gate task names the behavior as an expected observation, and a probe that needs a manual key, a click, or another act to get the expected result reports that act as a failure of the expectation. Check: each TUI start behavior that the start path needs cites a TUI run, or is labeled unverified and listed in the expected observations of the gate task.

## Related lessons

[[probe-real-tool-semantics-behind-fakes]]
[[read-the-base-source-before-a-brief-states-the-old-behavior]]
