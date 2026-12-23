---
{
  "schema": 1,
  "name": "measure-the-close-order-when-a-library-dialog-replaces-a-native-one",
  "description": "Focus went to the wrong place after a dialog close: two fixes failed after a move from native dialogs to a library, whose close finishes later (#347), and an added exit animation delayed the focus return and the picked act to the unmount (#544)",
  "tags": [
    "ui",
    "regression",
    "refix",
    "false-negative"
  ],
  "date": "2026-12-23",
  "status": "active",
  "source": "The implement session of #544 on Claude Code, Task 9 and its review, 2026-12-23\n\nIssue #347, implement session, final review and fix task verify-1",
  "incidents": [
    {
      "id": "544-task9-exit-delays-focus-return",
      "date": "2026-12-23",
      "action": "Commit 0e5ee115 of Task 9 of #544 added an exit animation to the shared dialog of the board, and left the focus return of two dialogs and the act of a picked search row to callbacks that the library runs after the exit.",
      "expected": "The focus return, the act of a pick, and a key right after the close behave as on 134f9eed, the build before the exit.",
      "observed": "The gate and the first task review passed. A Chromium probe of the coordinator found four regressions: the focus of the Stop and update questions returned after more than 50 ms, the focus went behind an open modal after a fast ?, a second Esc 30 or 60 ms after the first was lost, and the focus ended on body after a search pick. Commit 700882cf fixed them.",
      "source": {
        "kind": "tool-output",
        "excerpt": "Probe: \"The exit of 0e5ee115 causes three regressions: focus returns late for Stop and update, a second Esc is lost, and focus ends on body after a search pick.\" Stop, motion on: 0e5ee115 \"popup button / popup button / popup button / card\", 134f9eed \"popup button / card / card / card\" at 0 / 1 / 50 / 400 ms.",
        "reference": "https://github.com/ddinkov10/celetis/issues/544 (commits 0e5ee115 and 700882cf)"
      },
      "inference": "Read in the source and consistent with the timing: Base UI applies finalFocus and onOpenChangeComplete when the popup unmounts, and an exit delays the unmount. Inferred: the plan gave the rule on the close order to the dialog tasks and not to the motion task, because its trigger names only the replacement of a native element.",
      "diagnosis": [
        "not-retrieved"
      ],
      "revision": "0e5ee115",
      "brief": "Plan of #544, Task 9, lesson rules: only measure-a-media-feature-rule-in-each-real-state-of-the-feature and read-the-craft-floor-before-each-impeccable-sketch.",
      "lesson": {
        "name": "measure-the-close-order-when-a-library-dialog-replaces-a-native-one",
        "revision": "main",
        "digest": "ce43ea5800375ca54acd7f3b16012ccdaa00eecc7a9cb1268a4819fe9661b947"
      }
    },
    {
      "id": "82f5b8cb-07dc-4328-b478-211ed89eb418",
      "date": "2026-11-24",
      "action": "The build moved the palette and the shortcuts dialog from native dialog elements to Base UI. Fix ab59041 returned the focus to a prior container only for a direct Esc. Fix 89e731e returned the focus when the close completed, with no check of a later press.",
      "expected": "The focus after each close path, act, and press equals the old page, where the native close returns the focus before the act and before any later input.",
      "observed": "After ab59041, Go to Control from #tab-agents ended on BODY (old page: work). After 89e731e, Esc and a press on #tab-pipeline 1 ms later ended on tab-agents in 7 of 8 runs (old page: tab-pipeline in 8 of 8). 25ac04c, which returns the focus when open turns false and lets a press through the closing layers, matched the old page.",
      "source": {
        "kind": "tool-output",
        "excerpt": "tip: { escLag1: { tab-agents: 7, tab-pipeline: 1 } }, base: { escLag1: { tab-pipeline: 8 } }",
        "reference": "https://github.com/ddinkov10/celetis/issues/347"
      },
      "inference": "Each fix treated one close path and did not first measure the order of close, focus return, act, and input on the old page. A library close spans frames, so an order that the native element gave for free became a set of separate cases.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "25ac04c"
    }
  ],
  "recurrences": 1,
  "reviews": [
    {
      "id": "5d3184ed-3f08-4e4e-a5b7-25f1d634adf1",
      "requestDigest": "ea4c1f76cb558f071639e5a779366cda979065cdfc945909abb06392ce220375",
      "date": "2026-11-24",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #347; claude child opus/high\n\nEdit (reviewer rules: approve, edit first when the text needs a correction). The incident holds observed tool output: after 89e731e, Esc and a press 1 ms later ended on tab-agents in 7 of 8 runs, where the old page ended on tab-pipeline in 8 of 8, and 25ac04c matched the old page. No live or historical lesson holds its incident or states its rule: read-the-focused-element-before-hiding-it covers the read of the focus before a hide, and find-the-scroll-anchor-before-a-fix-of-a-scroll-that-a-redraw-moves covers a scroll. The rule states applicability, action, and check, and adds no permission, network act, or credential act. The edit adds the exception for a difference that the spec or a maintainer decision accepts, because ADR-0136 of this repository records accepted differences of the same move, so an unconditional \"keep that order\" could contradict a recorded decision. It also names the store of ADR-0029. The incident and the inferred cause stay unchanged.",
      "related": [
        "measure-the-close-order-when-a-library-dialog-replaces-a-native-one"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text with a probe of the lane; this review changes lesson data only."
      }
    },
    {
      "id": "c273f943-6f6b-4639-bb0a-b21491334c7d",
      "requestDigest": "11050844753aea06722206cf8dbefa742aa779f2e7b422e17ff011021e6a2a7f",
      "date": "2026-12-24",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #550; claude child opus/high\n\nMerge (reviewer rule: merge a proposal into an active lesson that states the same rule, and keep every incident). The proposal has observed tool-output evidence: a Chromium probe of #544 found that the exit of 0e5ee115 delayed the focus return and lost a key, compared with 134f9eed. Its rule is the rule of the active lesson, a measured close order against the build before the change, for a second trigger, and its own fix asks for that trigger in the active lesson. This review read the diff of 700882cf, which moves the focus return and the picked act to the close and limits isCovered to an open palette. Addendum: the retained excerpt names three regressions, and the observed text names four; the fourth (the focus behind an open modal after a fast ?) has only the observed text and the isCovered change as evidence, so the merged body gives no count. This review did not read the source of Base UI or run the probe, so the cause at the unmount rests on the proposal. No live or historical lesson holds the incident. The survivor keeps its name, every incident, and its prior review, and its title, trigger, action, and check now name an exit. That the old trigger did not name an exit is an inferred cause of the not-retrieved diagnosis, not a proven one. The decision widens no permission, weakens no check, and adds no network or credential act.",
      "related": [
        "measure-the-close-order-when-an-exit-is-added-to-a-dialog",
        "measure-the-close-order-when-a-library-dialog-replaces-a-native-one"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The merged rule now names an exit of a library popup, which was the follow-up of the proposal. It stays text with a rendered probe of the lane; this review changes lesson data only."
      }
    }
  ]
}
---
# Measure the close order when a library dialog replaces a native one or gets an exit

## What happened

On #347, the palette and the shortcuts dialog moved from a native `dialog` to Base UI. The final review found that Esc left the focus on the wrong control. The first fix covered only a direct Esc, so a palette act that changed the area ended on `body`. The second fix returned the focus when the close completed, so a press during the close lost its focus. The third change returned the focus when `open` turned false and let a press through the closing layers. It matched the old page in each measured row.

In the build of #544, Task 9 added an exit animation to the shared dialog of the board. The gate and the first task review passed. The review named the focus return as an open risk. A probe in Chromium compared the build with the one before it and found regressions in the focus return and in the keys during the exit. Commit 700882cf fixed them: the dialog returns the focus at the close, and the picked act runs at the close.

## Root cause

Inferred: the native close returns the focus synchronously, before the act and before the next input. Base UI completes the close over later frames. The two first fixes each repaired one path without a measured order of all paths. Other causes were not excluded.

For #544, read in the source and consistent with the timing: Base UI runs `finalFocus` and `onOpenChangeComplete` when the popup unmounts. With no exit, the unmount follows the close at once. With an exit, it comes 120 to 150 ms later. Inferred: this rule did not reach the task, because its trigger named only the replacement of a native element.

## Fix

Proposed prevention: measure the order on the old page first, and keep that order in the view, except a difference that the spec or a maintainer decision accepts. A tracked check cannot hold this, because the Celetis repository keeps no tests (its ADR-0029), so the rule stays text with a probe of the lane.

After #544, the trigger of the rule also names an exit of a library popup. This is text, not enforced: the timing needs a rendered probe that compares two builds.

## Detection signature

The focus ends on `body`, on the first tabbable child of a container, or on the prior control after a press during the close. A second Esc during an exit has no effect.

## Rule

Applies when a change replaces a native dialog, popover, or other element with built-in focus behavior by a library component, or adds or changes an exit animation of a dialog, a popover, or a menu of a component library. Action: before the first fix, and for an exit before the commit, measure on the old page (for an exit, the build before the change) the order of the close, the focus return, the act, and a key or press in the next frame, and keep that order, except a difference that the spec or a maintainer decision accepts. For an exit, also find each callback that the library runs at the unmount (the focus return, a completion act) and each query that matches a closing popup. Check: a probe runs each close path and act kind, with a key and a press started together at 0 and 1 ms, and for an exit also with a key at two times during the exit (for example 30 and 60 ms), and the final focus and the open dialogs equal the old page in each run, or the run shows a recorded accepted difference.

## Related lessons

[[read-the-focused-element-before-hiding-it]]
[[keep-each-effect-of-a-removed-helper-call]]
