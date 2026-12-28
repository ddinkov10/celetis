---
{
  "schema": 1,
  "name": "keep-the-focus-of-a-list-that-a-polled-redraw-rebuilds",
  "description": "A polled redraw of the board dropped the focus of a control in a rebuilt list, closed a disclosure that the read moved to another place and dropped its focus, and then took the focus from another control",
  "tags": [
    "ui",
    "regression",
    "refix",
    "recurring"
  ],
  "date": "2026-12-27",
  "status": "active",
  "source": "The implement session of #577 on Claude Code, re-reviews of Task 9, 2026-12-27\n\nThe implement session of #332 on Claude Code, task review of Task 5, 2026-11-18",
  "incidents": [
    {
      "id": "ee08aef3-abb0-4dc1-aa8a-e50b422b6a9e",
      "date": "2026-12-27",
      "action": "The fix 7a727708 rendered the terminal disclosure of the details sheet in two places, chosen by the state of the card.",
      "expected": "The block stays open and the focus stays on its button when a read of the same card changes its state.",
      "observed": "After a read that changed works to dialog, or dialog to turn, the block was closed and the focus was on BODY.",
      "source": {
        "kind": "tool-output",
        "excerpt": "observed aria-expanded=\"false\", no pre, focus on BODY, at both sizes. At bde14b40 (one place) this held.",
        "reference": "commit 7a727708, engine/board/page/board/panel.tsx, #577"
      },
      "inference": "Inferred: the ruling asked for a second place and its tests covered no read that moves the card between the places. Alternative: the implementer read the lesson as limited to lists.",
      "diagnosis": [
        "not-followed"
      ],
      "revision": "7a727708",
      "lesson": {
        "name": "keep-the-focus-of-a-list-that-a-polled-redraw-rebuilds",
        "revision": "8d286a769603b78fcdcf9452aa621a9c62ed751c",
        "digest": "5a6ab83ba68483879a8bb64f9ab337756e928bb76cb7a33c8f3ec158e3fb2da0"
      }
    },
    {
      "id": "ab1d6422-aeaa-4b0a-a57b-f8426092e90b",
      "date": "2026-12-27",
      "action": "The next fix 9b593ba1 gave the focus to the arriving button with no condition on the present focus.",
      "expected": "The focus stays on the control where the person put it after the first button left the page.",
      "observed": "The person moved the focus to Copy the folder. The next read gave the lines again, and the focus jumped to Hide the last terminal lines.",
      "source": {
        "kind": "tool-output",
        "excerpt": "panel.tsx:125-133: the arriving Terminal calls focus() with no condition. The focus jumps to Hide the last terminal lines.",
        "reference": "commit 9b593ba1, engine/board/page/board/panel.tsx, #577"
      },
      "inference": "Inferred: the ruling of the coordinator gave an example of the restore with no condition on document.activeElement, and the implementer copied it.",
      "diagnosis": [
        "not-followed"
      ],
      "revision": "9b593ba1",
      "lesson": {
        "name": "keep-the-focus-of-a-list-that-a-polled-redraw-rebuilds",
        "revision": "8d286a769603b78fcdcf9452aa621a9c62ed751c",
        "digest": "5a6ab83ba68483879a8bb64f9ab337756e928bb76cb7a33c8f3ec158e3fb2da0"
      }
    },
    {
      "id": "e5970c24-1682-4346-bead-a4b703278ccf",
      "date": "2026-11-18",
      "action": "Task 5 of #332 drew #home-needs-list and #home-agents-list in drawHome (engine/board/page/home.ts) with replaceChildren on each redraw of the polled board read; the page already keeps the focus of #columns and the human pills across a redraw with markFocus (engine/board/page/board.ts).",
      "expected": "A focused control of a list that a polled redraw rebuilds keeps the focus on the same row (by its key) after the redraw, as the existing lists of the page do.",
      "observed": "The fix probe home-focus.ts: Tab to the Open of row 2 (and to Agents now rows), append one sample so only `trends` changes, wait for the redraw: on a32375c 3 of 13 checks failed with the focus on body; on 494a718 0 failed, each case with a seen redraw.",
      "source": {
        "kind": "tool-output",
        "excerpt": "RED on a32375c: 13 checks, 3 failed (Open of row 2, Agents now row 2, Agents now row 1: focus went to body). GREEN on 494a718: 13 checks, 0 failed, redraw seen in each case.",
        "reference": "https://github.com/ddinkov10/celetis/issues/332"
      },
      "inference": "Inferred: the brief carried the lesson read-the-focused-element-before-hiding-it, whose Applies-when names page code that hides an element and then moves the focus; a rebuild that moves no focus fell outside it. Alternative: the implementer did not compare the new lists with the redraw pattern of the page.",
      "diagnosis": [
        "wrong-or-incomplete-rule"
      ],
      "revision": "a32375c",
      "brief": "Task 5 of the plan of #332: drawHome draws #home-needs-list and #home-agents-list; lesson rules include read-the-focused-element-before-hiding-it.",
      "lesson": {
        "name": "read-the-focused-element-before-hiding-it",
        "revision": "ba0de65",
        "digest": "eded6e783a2bd69505db82cc0aab27b44799605ec3ae0e25ab5baee5ded1b798"
      }
    }
  ],
  "recurrences": 2,
  "reviews": [
    {
      "id": "4b35c9de-b21d-4698-8ce3-d19b5b0ecc2e",
      "requestDigest": "00e40c1659ad7ad1f8f4cf2793e108c56705c0aa2b9e9beaadd7599d34e092b1",
      "date": "2026-11-19",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #332; claude child opus/high\n\nApprove (reviewer rules: no rule rejects, merges, replaces, or skips it). The proposal has observed tool-output evidence: the probe home-focus.ts failed 3 of 13 checks with the focus on body on a32375c and passed 13 of 13 on 494a718, with a seen redraw in each case. The cause is labeled as inferred, with an alternative. The rule states applicability (page code that rebuilds a list or region of focusable controls on each redraw of a polled read or another repeated update), action, and check; it widens no permission and weakens no check, and its browser probe agrees with the Chromium check of AGENTS.md. The examined lesson read-the-focused-element-before-hiding-it applies when page code hides or removes an element and then moves the focus; this rule applies to a rebuild that moves no focus, and asks to restore the focus by the row key. The two rules are compatible and different, so no merge or supersede: both stay active. No live or historical lesson holds its incident.",
      "related": [
        "keep-the-focus-of-a-list-that-a-polled-redraw-rebuilds"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The proposal proposes no structural check: the redraw paths of a page differ, so the rule stays text."
      }
    },
    {
      "id": "44c74276-bbf0-4b4c-b7c4-fd1d1c60e27f",
      "requestDigest": "04e3cc811ac0f3ed02fbd843c4edaaf06b948b9d1f57fead26a82ebac0428f39",
      "date": "2026-12-28",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #551; claude child opus/high\n\nMerge (reviewer rule: merge a proposal into an active lesson that states the same rule, and keep every incident). The proposal asks for this merge, and both of its incidents name keep-the-focus-of-a-list-that-a-polled-redraw-rebuilds as the examined lesson that was not followed. Both rules keep the state of a control for the person across a polled redraw. The evidence is tool output of #577; this review read the unconditional focus call in the commit 9b593ba1, its repair in 1ce337b3, and the condition of useKeptFocus in engine/board/page/board/parts.tsx. The survivor widens its title, applicability, action, and check to a control that a read moves between two places, and it adds the condition that a restore acts only when the focus is on body. That condition agrees with the older rule, whose case is a focus that the rebuild dropped. The survivor keeps every incident and review and labels each cause as inferred. The rule widens no permission, weakens no check, and adds no network or credential act.",
      "related": [
        "keep-the-open-state-and-the-focus-of-a-disclosure-above-its-places",
        "keep-the-focus-of-a-list-that-a-polled-redraw-rebuilds"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "No check in code is known that rejects the mistake: the two places of a control and the state that selects them differ by page, and the page has legitimate direct focus() calls, so a ban on focus() in an effect would refuse correct code. The browser tests of the rule are the check of each such control."
      }
    }
  ]
}
---
# Keep the focus and the open state of a control that a polled redraw rebuilds or moves

## What happened

In #332, Task 5 added the Home lists of the board. `drawHome` rebuilt each list with `replaceChildren` at every redraw of the polled board read. The page already keeps the focus of its columns and pills across a redraw (`markFocus` of `engine/board/page/board.ts`). The controller found the gap by code reading after a clean task review; a probe then showed the focus on `body` after a redraw that changed only `trends` (3 of 13 checks failed on a32375c, 0 on the fix 494a718).

In Task 9 of #577 on 2026-12-27, the details sheet of the board got a disclosure with the last terminal lines. A review fix (7a727708) rendered it in two places, one for a waiting card and one for each other card. A read that changed the state of the card then closed the block and dropped the focus to `body` (tool output). The next fix (9b593ba1) kept both, but it focused the arriving button with no condition, so a read took the focus from another control (tool output). Both incidents name this lesson as not followed.

## Root cause

Inferred: the lesson in the brief covers code that hides an element and then moves the focus. A rebuild that moves no focus was outside its Applies-when, and no probe drove a redraw while a list control held the focus.

For #577, inferred: the move of a component between two places in React is an unmount and a mount, and no test read a card that changes its place. Inferred: the ruling for the second fix showed a restore with no condition on the present focus, and the implementer copied it. Uncertain: whether the implementer read this lesson as limited to lists; its title and its applicability named only a rebuilt list or region.

## Fix

The fix of #332 reads the focused row (list, key, index) before the rebuild and restores the focus to the same row, else a neighbour. Proposed structural follow-up, not authorized here: none; the redraw paths of a page differ, so the rule stays text.

The later fix 1ce337b3 of #577 holds the open state in the parent of both places (`Details` of `engine/board/page/board/panel.tsx`) and restores the focus through the shared hook `useKeptFocus` (`engine/board/page/board/parts.tsx`), which acts only when the focus is on `body`. This part also stays text, because the places of a control differ by page.

## Rule

Applies when page code rebuilds a list or a region that holds focusable controls on each redraw of a polled read or another repeated update, or renders one stateful or focusable control in more than one place, chosen by a value of such a read. Action for a rebuild: before the rebuild, read `document.activeElement`, and record the row key and the control; after the rebuild, focus the same control of the same row, else a neighbour; follow the existing focus-keeping pattern of the page when one exists. Action for a control with more than one place: hold its open state in the parent that lives as long as the record, and restore the focus through the focus hook of the page. In each case, restore the focus only when the redraw dropped it, that is, when `document.activeElement` is `body`; never take it from a control where the person put it. Check: a browser probe reaches the control by Tab, changes only one field of the polled read, observes the redraw (for example with a MutationObserver), and asserts the focused control after it; the same probe fails on the code before the fix. For a control with more than one place, a browser test opens the control by the keyboard, lets a read move it to the other place, and asserts the open state and the focus. A second test moves the focus to another control before that read, and asserts that the focus stays there.

## Related lessons

[[read-the-focused-element-before-hiding-it]]
