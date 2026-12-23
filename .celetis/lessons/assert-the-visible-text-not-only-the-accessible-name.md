---
{
  "schema": 1,
  "name": "assert-the-visible-text-not-only-the-accessible-name",
  "description": "A browser test found a card by its accessible name and passed although the card showed no title, because the title attribute of the heading supplied the name",
  "tags": [
    "test",
    "ui",
    "false-negative"
  ],
  "date": "2026-12-24",
  "status": "active",
  "source": "The verify session of #550 on Claude Code, Verify scenario V2 fault 2, 2026-12-24",
  "incidents": [
    {
      "id": "ee9da326-6cbc-4420-ae29-a6b37bca6dd4",
      "date": "2026-12-24",
      "action": "tests/browser/board.test.ts at 99cd3902 checked the card only with getByRole(article, { name }) and toBeVisible, and the plan of #550 expected that this check fails when the title text of the card heading is removed.",
      "expected": "The test fails at both sizes when the card shows no title text.",
      "observed": "With the title text removed from the heading in engine/board/page/board/card.tsx and the page built again, the test gave exit 0 and 2 passed. With the title attribute removed too, both sizes failed at the locator of the article.",
      "source": {
        "kind": "tool-output",
        "excerpt": "2 passed (10.8s)",
        "reference": "https://github.com/ddinkov10/celetis/issues/550"
      },
      "inference": "Inferred: a match by accessible name was taken as proof of the visible text. The probe with the title attribute removed supports this cause.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "99cd3902"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "42b8233a-b082-47b6-974f-54d93035372d",
      "requestDigest": "73cd923b83307b903b6af3563b649fbb251f10269d92735614b410f548d4f75a",
      "date": "2026-12-24",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #550; claude child opus/high\n\nApprove (reviewer rule: approve a proposal that no other rule rejects, merges, replaces, or skips). The evidence is observed tool output: the browser test of #550 at 99cd3902 gave 2 passed on a card with no title text. This review read that test, which had only the locator by name for the title; the heading in card.tsx, which carries title={text}; and the correction 3d6aa47f. The rule states applicability, action, and check, and labels its cause as inferred. No live or historical lesson holds the incident or states this rule: assert-the-value-that-a-check-name-claims covers a stated value of any runtime check and does not say that an accessible name can come from an attribute, and check-visible-surfaces-before-composing-browser-probes covers which surfaces show. The rule agrees with the principle test-behavior-not-implementation: it names a change that must make the check fail. It widens no permission, weakens no check, and adds no network or credential act.",
      "related": [
        "assert-the-visible-text-not-only-the-accessible-name"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The browser test of the board asserts the visible title text since 3d6aa47f. The rule stays text, because only the author of a test knows which text a person must see."
      }
    }
  ]
}
---
# Assert the visible text of an element, not only the accessible name that finds it

## What happened

The browser test of the board found the card with `getByRole('article', { name: 'Intent: ...' })` and asserted that the card is visible. A Verify scenario removed the title text from the heading of the card. The plan expected a failure at the card. The test gave `2 passed` at both sizes, although the card showed no title.

## Root cause

Observed: the heading kept its attribute `title={text}`, and the article takes its name from the heading by `aria-labelledby`. With the attribute removed too, the locator failed. Inferred: the author and the plan took a match by accessible name as proof of the visible text. A `title` attribute, an `aria-label`, or hidden text can supply the same name.

## Fix

The test also asserts the text inside the card: `expect(card.getByText(intent, { exact: true })).toBeVisible()`. The same fault then gave exit 1 at both sizes. The rule stays text, because only the author of a test knows which text a person must see.

## Rule

Applies when a browser test or probe finds an element by its role and accessible name, and the check claims that a person sees that text. Action: assert the text itself as visible inside the element, in addition to the locator by name. Check: in a scratch copy, a fault that removes only the rendered text, and keeps each `title` and `aria-label`, makes the test fail at each size.

## Related lessons

- [[assert-the-value-that-a-check-name-claims]]
- [[check-visible-surfaces-before-composing-browser-probes]]
