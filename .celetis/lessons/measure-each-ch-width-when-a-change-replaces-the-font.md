---
{
  "schema": 1,
  "name": "measure-each-ch-width-when-a-change-replaces-the-font",
  "description": "In #577 the message field of Coordinator became 82 px wider when its container changed from Geist Mono to Geist, because its padding uses the unit ch",
  "tags": [
    "ui",
    "regression"
  ],
  "date": "2026-12-28",
  "status": "active",
  "source": "The verify session of #577 on Claude Code, 2026-12-28",
  "incidents": [
    {
      "id": "ae3a22ef-af10-4ce9-88eb-7fe3361619f4",
      "date": "2026-12-28",
      "action": "Commit 0bb5bb51 removed the class font-mono from the container of the message field of Coordinator and kept its padding px-[max(14px,calc((100%-104ch)/2-14px))].",
      "expected": "The plan of #577 says that Coordinator keeps its look except for the font, so the field keeps its width.",
      "observed": "At 1440x900 the field is 890 px wide on the lane and 808 px wide at the merge base 84d5b20e. The design document of the lane then recorded 104ch of Geist, and no task or review named the wider field.",
      "source": {
        "kind": "tool-output",
        "excerpt": "getBoundingClientRect of #coordinator-form at 1440x900: base 808 (font-family Geist Mono, 12.5px), lane 890 (font-family Geist, 12.5px)",
        "reference": "Runtime verification comment of ddinkov10/celetis#577"
      },
      "inference": "Inferred: the unit ch is the width of the 0 of the font of the element, and the 0 of Geist is wider than the 0 of Geist Mono at the same size. The task searched for font classes and not for sizes that depend on the font.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "2130a15c"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "046a183b-eecd-45a5-9062-afcbf727fe1b",
      "requestDigest": "83a4b641165d06f29832407fd71e8ab0950700439bacf009f5a987372dabdba9",
      "date": "2026-12-28",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #577; claude child opus/high\n\nEdit (reviewer rules: no rule rejects, merges, replaces, or skips it; the Fix section needed the check that now exists). The evidence is observed: the field was 808 px wide at the merge base and 890 px on the lane, and the diff of 0bb5bb51 removes font-mono from the container and keeps 104ch. The body now names the fix (94ch) and the test that holds the width of this one element; the rule and the incident stay unchanged. Observation of this review: the same commit removed font-mono also from the text box with max-w-[80ch] in engine/board/page/board/panel.tsx. By DESIGN.md the details sheet is at most 452 px wide, less than 80ch of each font, so that limit has no effect on the box at 1440x900. This is a reading of the source, not a measurement. Not a merge into measure-a-new-size-rule-at-the-phone-width: that rule covers a phone rule that changes the box of a new size rule, and this rule covers a size that follows the font; the lesson links it. No live or historical lesson holds the incident. The rule gives applicability, action, and check, and its sizes are those of the plan, so it orders no phone check while AGENTS.md defers them. It widens no permission, weakens no check, and adds no network or credential act.",
      "related": [
        "measure-each-ch-width-when-a-change-replaces-the-font"
      ],
      "followUp": {
        "state": "verified",
        "detail": "Check: the test \"a press sends one request\" of tests/browser/coordinator.test.ts holds the width of #coordinator-form at 808 px, with a tolerance of 2 px. It covers only this element. Part that stays text: each other element with a size in a font unit, because only the spec decides if a new width is wanted.",
        "evidence": "The report of the task verify-1 of #577 records the assertion with the 104ch build: \"Expected: <= 2, Received: 81.90625 (width 890)\". With 94ch, the full browser run on 45bef3c2 had 195 passed. This review read the retained output and did not run the test again."
      }
    }
  ]
}
---
# Measure each width in ch when a change replaces the font

## What happened

#577 changed the text of the board from Geist Mono to Geist. The container of the message field of Coordinator kept `104ch` in its padding, and the field became 890 px wide in place of 808 px. The parity scenario of the step `verify` found it. The fix set `94ch`, and the field has its earlier width again.

## Root cause

Inference: the unit `ch` takes the width of the `0` of the font of the element, and the `0` of Geist is wider than the `0` of Geist Mono. The task searched for the font classes and not for sizes that depend on the font.

## Fix

One element has a check: the test "a press sends one request" of `tests/browser/coordinator.test.ts` holds the width of the message field at 808 px, with a tolerance of 2 px. For each other element, the prevention is a text rule. It stays text, because a wider or narrower box can be the wanted result, and only the spec decides that.

## Rule

Applies when a change replaces the font family, the size, or the weight of an element, and that element or a child has a size in `ch`, `ex`, `cap`, `ic`, or `lh`. Action: search the changed files for these units, and measure the box of each such element before and after the change at each size of the plan. When the spec orders no new width, change the number so that the box keeps its size, and write the same number in the design document. Check: the task report lists each such element with its width before and after, or says that the search found none.

## Related lessons

[[measure-a-new-size-rule-at-the-phone-width]]
