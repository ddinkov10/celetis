---
{
  "schema": 1,
  "name": "trace-each-control-keyboard-path-before-a-ruling-reassigns-its-keys",
  "description": "A controller ruling gave the toolbar arrow keys to step movement, and the fix left Play and the step buttons of the transport with no keyboard path",
  "tags": [
    "ui",
    "process",
    "regression"
  ],
  "date": "2026-12-01",
  "status": "active",
  "source": "The implement session of #428 on Claude Code, Task 5 fix round 1 and its re-review, 2026-12-01",
  "incidents": [
    {
      "id": "ee15739a-06d5-4a12-99c8-5e40daed7e44",
      "date": "2026-12-01",
      "action": "The controller ruled that ArrowRight and ArrowLeft on the toolbar of engine/demo/page.ts step the run and focus the new step button; the fix a1d822b followed it.",
      "expected": "Each toolbar function (Step back, Play or Pause, Step forward, each step) keeps a keyboard path after the change.",
      "observed": "Re-review at a1d822b: tabidx back/play/fwd = -1; the only toolbar Tab stop is a step button; ArrowRight/Left/Up/Down and Space on it left 5/11 and Play not started.",
      "source": {
        "kind": "tool-output",
        "excerpt": "tabidx: [[\"back\",-1],[\"play\",-1],[\"fwd\",-1]]; Space on that stop gave 5/11, and Play stayed \"Play\".",
        "reference": "issue #428, Task 5 re-review, .superpowers/428/review-5/signin-fix1.html"
      },
      "inference": "Inferred: the ruling did not trace the roving tab stop and the Space handler. Alternative: P6 and P9 conflict for the toolbar.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "a1d822b"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "93cf10a1-7550-4e6c-8c19-5225115f05db",
      "requestDigest": "c213f18826aa240351a1a6cd840324d58bdef6482e5ae0c9fcc3c3be0bd686bf",
      "date": "2026-12-01",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #428; claude child opus/high\n\nApprove (reviewer rules): the proposal has observed tool-output evidence of the Task 5 re-review of #428 at a1d822b (the transport buttons had tabindex -1, the only toolbar Tab stop was a step button, and Space there did not start Play). Its rule states applicability, action, and a behavioral check; it widens no permission, weakens no check, and adds no network or credential act. It agrees with the keyboard bar of the ui procedure of the plugin celetis (each action with keys) and with plan-condition-must-not-narrow-a-spec-rule. No live or historical lesson holds its incident or states its rule: read-keyboard-actions-before-driving-a-check governs the key choice of a check driver, keep-each-effect-of-a-removed-helper-call governs the effects of a removed call, and plan-condition-must-not-narrow-a-spec-rule governs a change of a spec rule, not the key path of each function of a composite widget. The cause stays labelled as inferred, with its alternative.",
      "related": [
        "trace-each-control-keyboard-path-before-a-ruling-reassigns-its-keys"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text: the keyboard model differs by widget. The #428 repair 41f650e gives Play a key on a toolbar step button."
      }
    }
  ]
}
---
# Trace each control's keyboard path before a ruling reassigns its keys

## What happened

In #428, Task 5, a review found that an arrow key on the toolbar of the logic demo shell selected a step and wrapped from "Step forward" to step 0. The controller ruled that ArrowRight and ArrowLeft step the run and focus the new step button. The fix followed the ruling, and the re-review found that a keyboard user could no longer reach Play, Step back, or Step forward: the roving tab stop of the toolbar is a step button, the transport buttons have tabindex -1, and the page-wide Space handler ignores a key press on a button.

## Root cause

Inferred: the ruling moved the arrow keys from focus movement to step movement and did not trace the other ways that the keyboard reached the transport buttons (the roving tab stop and the Space handler). Alternative: the plan cases P6 and P9 conflict for the toolbar, and any single ruling needed a check of each key.

## Fix

The next repair keeps every toolbar function on a key. Proposed structural follow-up, not authorized here: none; the rule stays text because the keyboard model differs by widget.

## Rule

Applies when a ruling or a fix changes which keys a composite widget (a toolbar, a tab list, a grid) uses. Action: before the change, list each function of the widget and the key path that reaches it now (Tab stop, arrow movement, Space, Enter, Home, End), and keep a key path for each function after the change. Check: a keyboard-only probe reaches and activates each function of the widget after the change.

## Related lessons

[[read-keyboard-actions-before-driving-a-check]]
