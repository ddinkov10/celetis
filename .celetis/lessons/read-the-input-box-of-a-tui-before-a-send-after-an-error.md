---
{
  "schema": 1,
  "name": "read-the-input-box-of-a-tui-before-a-send-after-an-error",
  "description": "After a provider error, OpenCode put the failed prompt back in its input box, so hc send appended to it, and an extra Enter sent a second copy",
  "tags": [
    "test",
    "ui",
    "platform-quirk"
  ],
  "date": "2026-11-29",
  "status": "active",
  "source": "The implement session of #317 on Claude Code, Verify V3 case C1 child, 2026-11-29",
  "incidents": [
    {
      "id": "6a03f39c-b94f-431f-a3d8-31b3e86bfd70",
      "date": "2026-11-29",
      "action": "After the free-limit error, the child sent Continue. with hc send t1d and then pressed Enter with hc keys t1d enter, without a read of the input box first.",
      "expected": "One new user message Continue.",
      "observed": "OpenCode had put the failed prompt back in the input box; hc send appended Continue. to it and submitted it, and the Enter submitted a second copy. The export shows two user messages that end ...and end the turn.Continue., each with provider.free-limit.",
      "source": {
        "kind": "tool-output",
        "excerpt": "hc send: {\"started\":true,\"status\":\"idle\",\"turn\":1}; hc keys enter: {\"status\":\"idle\",\"turn\":2}; export messages 4 to 9 end \"...and end the turn.Continue.\""
      },
      "inference": "Two facts were not checked before the act: hc send submits the text, and OpenCode 2.4.2 puts a failed prompt back in the input box. The child did not read read-keyboard-actions-before-driving-a-check before the act.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "09ab900",
      "lesson": {
        "name": "read-keyboard-actions-before-driving-a-check",
        "revision": "09ab900",
        "digest": "a297004cbcf5cc6f21d19d2ae908673a2545e5775123c1efec12c4e959a97b66"
      }
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "31845465-a6b7-4ae2-a545-686ebd04212f",
      "requestDigest": "c33f2e4afb341b7c79a3cfac8940eafd68370d34af30fc3efde844f1179d2cc6",
      "date": "2026-11-29",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #317; claude child opus/high\n\nApprove (reviewer rules): the proposal has observed tool-output evidence (the hc send and hc keys answers, and an export with two user messages that end with the sent text); its rule states applicability, action, and check, and keeps the inferred causes apart from the observed facts. It widens no permission, weakens no check, and adds no network or credential act. It agrees with the engine, which sends /exit with hc send alone and no extra Enter (exitKeys of engine/lib/host/claude/adapter.ts and engine/lib/host/opencode/adapter.ts). No live or historical lesson holds its incident. read-keyboard-actions-before-driving-a-check covers the choice of a key in a browser check, and read-a-host-screen-for-an-update-prompt-before-each-key covers update prompts; neither states this rule, so it is no merge.",
      "related": [
        "read-the-input-box-of-a-tui-before-a-send-after-an-error"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text: how a TUI restores its input after an error is different for each host and version, and no check of the project drives a host TUI. This review changes lesson data only."
      }
    }
  ]
}
---
# Read the input box of a TUI before a send after an error

## What happened

In a Verify check of #317, an OpenCode 2.4.2 turn failed with `provider.free-limit`. The check sent `Continue.` with `hc send`, then an Enter with `hc keys`. OpenCode had put the failed prompt back in its input box, so the send appended to that text and submitted it, and the Enter submitted a second copy.

## Root cause

Observed: the export holds two user messages that end `…and end the turn.Continue.`. Inferred: `hc send` submits its text, and OpenCode restores a failed prompt into the input box. Neither fact was checked first.

## Fix

Proposed: read the screen before each send after an error, and send no extra Enter after `hc send`. This stays text: each TUI restores input in its own way.

## Rule

Applies when a check sends text to a host TUI through hc after an error, a cancel, or a refused turn. Action: read the screen first; when the input box holds text, clear it, or submit it as it is with one key; send new text with `hc send` alone, with no extra Enter. Check: the export or the transcript shows exactly one new user message for each send.

## Related lessons

[[read-keyboard-actions-before-driving-a-check]]
[[read-a-host-screen-for-an-update-prompt-before-each-key]]
