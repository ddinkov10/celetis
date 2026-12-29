---
{
  "schema": 1,
  "name": "test-the-focus-return-of-each-new-opener",
  "description": "A row of Home became a button that opens the details, but it kept a data-key that the close code does not look for, so the focus went to the page and not to the row",
  "tags": [
    "ui",
    "test"
  ],
  "date": "2026-12-29",
  "status": "active",
  "source": "The implement session of #676 on Claude Code, review of Task 1, 2026-12-29",
  "incidents": [
    {
      "id": "05c377cc-5c64-47ba-a40a-264fbee3a812",
      "date": "2026-12-29",
      "action": "Commit eabc0c9d made the row of a waiting run on Home a button that opens the details, and kept the data-key of the row at the id of the waiter",
      "expected": "DESIGN.md: the focus returns to the opener when the details close",
      "observed": "After Enter and Escape on the new button, the focus was on MAIN. The running row beside it got its focus back",
      "source": {
        "kind": "tool-output",
        "excerpt": "Probe at eabc0c9d, Chromium 1440x900: ZZQ BUTTON k-911 (running row), ZZQ MAIN none (waiting row)",
        "reference": "#676, Task 1 review"
      },
      "inference": "Inferred: nobody read how closeDetails finds the opener before the row became an opener. The test asserted only that a button exists",
      "diagnosis": [
        "unknown"
      ],
      "revision": "eabc0c9d"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "e1d1fe1d-a5b5-43ac-b5d6-0dd5a7d8acf6",
      "requestDigest": "356db165f50fd93accc9996425aca925a0904523f2ed93afa2e893e5328c5b0b",
      "date": "2026-12-29",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #679; claude child opus/high\n\nEdit, then approve (reviewer rules: approve a proposal that no other rule rejects, merges, replaces, or skips; edit it first when its text needs a correction). The evidence is an observed probe. This review read eabc0c9d, 5d176225, and closeDetails in engine/board/page/board/state.ts: for a return to Home, closeDetails looks for a button inside the element whose data-key is the key of the card, and the row kept the id of the waiter. Test 676-1 at eabc0c9d asserts only a count of 1 for the button. This review did not run the probe again, and the count of 245 browser tests rests on the proposal. Correction: the rule asked for the focus on the opener in each case, but closeDetails sends the focus of an opener of the kind link to a stop of the area or the stage. The rule now accepts the other target that the project gives. Not a merge: measure-the-close-order-when-a-library-dialog-replaces-a-native-one covers a replaced dialog and an exit animation, and log-the-focused-element-at-the-call-time-of-each-caller-before-a-focus-condition covers a condition in a shared function. No live or historical lesson holds the incident. The rule widens no permission, weakens no check, and adds no network or credential act.",
      "related": [
        "test-the-focus-return-of-each-new-opener"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "A browser test in tests/browser/home.test.ts, with a board that holds a running row, a waiting row with a card, and a row of each other list of Home. It presses each button that opens the details with the keyboard, presses Escape, and asserts that the same button has the focus. With the data-key of eabc0c9d, the focus is on MAIN and the test fails. Test 676-1 of the lane of #676 covers only the waiting row. The openers outside Home stay text.",
        "incidents": [
          "05c377cc-5c64-47ba-a40a-264fbee3a812"
        ]
      }
    }
  ]
}
---
# Test the focus return of each new opener

## What happened

In #676, a row of the Agents panel of Home became a button that opens the details of its issue. `closeDetails` finds the opener by the `data-key` of the card, and the row kept the id of the waiter as its `data-key`. After Escape, the focus went to `MAIN`. The gate and 245 browser tests passed. The task review found the fault with a probe.

## Root cause

Inferred: the change copied the look and the press of the row beside it, and not the key that the close code reads. The new test asserted only that the button exists.

## Fix

Repaired in 5d176225, a commit of the lane of #676: the row has the key of its card, and the test presses the button, closes the details, and reads the focus. Proposed prevention: a browser test that opens the details from each opener of each area and asserts the focus return. No such check exists for all openers. Test 676-1 covers only the row of a waiting run.

## Rule

Applies when a change gives an element a press that opens a layer (a sheet, a dialog, a menu), or changes the key or the place of such an element. Action: read how the close code finds the opener, and give the element what that code looks for. Write a test that opens the layer from the element with the keyboard, closes it with Escape, and asserts that the element has the focus. When the project gives this opener another focus target (for example a link in the details, or an element that goes away), assert that target. Check: the test fails when the key of the element is another value.

## Related lessons

- [[measure-the-close-order-when-a-library-dialog-replaces-a-native-one]]
- [[assert-the-value-that-a-check-name-claims]]
