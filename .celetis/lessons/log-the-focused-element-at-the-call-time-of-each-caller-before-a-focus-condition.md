---
{
  "schema": 1,
  "name": "log-the-focused-element-at-the-call-time-of-each-caller-before-a-focus-condition",
  "description": "Three fixes of one focus finding of #543 failed: two tested the focus inside a shared function too early, and the third was probed with one kind of act only",
  "tags": [
    "ui",
    "refix"
  ],
  "date": "2026-12-24",
  "status": "active",
  "source": "Agent capture in the Verify phase of #543, task verify-1 (commit cae00c73)",
  "incidents": [
    {
      "id": "6f3c2a9e-4b1d-4e77-9a53-8c0d5e21b7f4",
      "date": "2026-12-24",
      "action": "Two fixes in launch() of engine/board/page/board/actions.ts opened the closed fold from a test of the focused element inside launch().",
      "expected": "After an act from Search on a card in a closed fold, the fold opens and the card has the focus.",
      "observed": "The first fix passed in Pipeline and failed in Agents. The second fix failed in both views.",
      "source": {
        "kind": "tool-output",
        "excerpt": "AE INPUT <input data-popup-open=\"\" data-pressed=\"\" ...: the palette input still has the focus when launch() starts.",
        "reference": "Report of task verify-1 of #543, \"Lesson incident\""
      },
      "inference": "Inferred: the dialog of Search gives the focus back after the act starts, so a test in the shared function reads the input of the dialog. Uncertain: the first fix can also have failed because the card moved to another column during the act.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "8f7c85228be49482bf1b404d1f2ce0eaee10d0c0"
    },
    {
      "id": "b7c1d0e2-58a4-4f3b-9c6e-1a2f7d9e4c35",
      "date": "2026-12-24",
      "action": "The third fix put only the reveal of the card into the shared wrapper of Search, and its probe ran one kind of act (launch). The report claimed each card act of Search.",
      "expected": "Each act of Search on a card in a closed fold ends with the focus on the card.",
      "observed": "The acts go, shell, continue, and fresh opened the fold and left the focus on body.",
      "source": {
        "kind": "tool-output",
        "excerpt": "{\"label\":\"go-waiting-pipeline\",\"posts\":[\"go\"],\"focus\":\"BODY ...\",\"folds\":[true]}",
        "reference": "Task review 1 of verify-1 of #543, incident FFCFEBC3-540B-475C-AA7C-273DB18B0005 for the same event"
      },
      "inference": "Inferred: only launch had a line that focuses the card, and the probe covered only that path. The brief named one act in its repro, and that can have narrowed the probe.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "cae00c73"
    }
  ],
  "recurrences": 1,
  "reviews": [
    {
      "id": "2fdee83d-0d22-4ed1-afe9-06e43d34b11c",
      "requestDigest": "f5ff0cc828f0ee46bb8d530ffce405161a92672ef877783f52fec53eb33dd947",
      "date": "2026-12-24",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #544; claude child opus/high\n\nReviewer rule \"Approve\": no rule rejects, merges, replaces, or skips the proposal. The evidence is observed tool output, and the commits cae00c73 and 6dc9373a of the lane of #543 agree with it. The rule states applicability, action, and check, and widens no permission. No live or historical lesson holds an incident of it. The nearest lesson, measure-the-close-order-when-a-library-dialog-replaces-a-native-one, has another trigger (a replaced element or a new exit animation), so it is no merge target.",
      "related": [
        "log-the-focused-element-at-the-call-time-of-each-caller-before-a-focus-condition"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The correct place of a focus decision depends on the callers of the function, so the rule stays text and no structural check is proposed."
      }
    }
  ]
}
---
# Log the focused element at the call time of each caller before a focus condition

## What happened

A Verify scenario of #543 found that an act from Search on a card in a closed fold left the focus on `body`. Two fixes put a test of `document.activeElement` into the shared function `launch()`. The first fix passed in Pipeline and failed in Agents. The second fix failed in both views. A log at the start of `launch()` then showed that the input of Search still had the focus. A third fix put the reveal of the card into the wrapper of Search. Its probe ran one act that uses `launch()`. The task review ran an act that sends a direct request, and the focus stayed on `body`.

## Root cause

Inferred: both fixes shared the premise that `launch()` can decide from the focused element. The act starts before the dialog of Search gives the focus back, so the function reads an element that is about to leave. The card can also have changed its column during the act. The evidence does not separate these two causes for the first fix. The third fix failed because only one path had a line that focuses the card, and the probe covered only that path.

## Fix

The working fix put the reveal and the focus of the card into the wrapper of Search, the caller that has the case. It reads the focus in the next frame, after the dialog closes. No structural check is proposed: the correct place of a focus decision depends on the callers, so the rule stays text.

## Detection signature

A focus fix in a shared function passes from one view or one caller and fails from another.

## Rule

Applies when a fix puts a condition on the focused element into a function that more than one caller runs, and one caller closes a dialog, a popover, or a menu. Action: before the first fix, log `document.activeElement` at the start of the function and after each await for each caller. Put the decision into the caller when the values differ. Check: a browser probe runs one act of each kind that passes through the function (a start, a direct request, a link, an act that opens a dialog), from each caller and in each view, from `body` and from another focused element, and asserts the focused element after the close.

## Related lessons

- [[measure-the-close-order-when-a-library-dialog-replaces-a-native-one]]
- [[read-the-focused-element-before-hiding-it]]
