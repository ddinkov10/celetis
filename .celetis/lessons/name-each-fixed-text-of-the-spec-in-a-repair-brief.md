---
{
  "schema": 1,
  "name": "name-each-fixed-text-of-the-spec-in-a-repair-brief",
  "description": "A gate repair rewrote two sentences that the spec fixes word for word, and the decision line for the repair did not name them",
  "tags": [
    "process",
    "ui",
    "regression"
  ],
  "date": "2026-12-27",
  "status": "active",
  "source": "The implement session of #577 on Claude Code, gate repair and review of Task 9, 2026-12-27",
  "incidents": [
    {
      "id": "0cfed1f0-e18d-41e4-b393-5a7dc94bc65a",
      "date": "2026-12-27",
      "action": "The gate repair 85e636cd changed the two sentences of the question block of a waiting card, and their test.",
      "expected": "Rule R5.3 of the approved spec fixes both sentences word for word.",
      "observed": "The page and the test held other words. The commit bde14b40 restored both sentences.",
      "source": {
        "kind": "tool-output",
        "excerpt": "85e636cd: \"The question block of a waiting card no longer repeats the state under the title.\" bde14b40: \"keeps the sentences that R5.3 of the spec fixes, word for word.\"",
        "reference": "commits 85e636cd and bde14b40, #577"
      },
      "inference": "Inferred: the decision line of the coordinator asked for no repeated state and did not name the fixed sentences. The repair also changed the test, so the gate passed.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "85e636cd"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "1719221e-2d10-49ed-a32a-3d70f229fb17",
      "requestDigest": "00e436c32bc186ee46badc5355a56602a84f96a2aba6d9ccac6000e5eb2e9d34",
      "date": "2026-12-28",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #551; claude child opus/high\n\nEdit (reviewer rule: correct a proposal whose text the evidence does not support, and keep its incident). The commits 85e636cd and bde14b40 confirm the incident: both change the two sentences in engine/board/page/board/panel.tsx and their expected strings in tests/browser/terminal-lines.test.ts. Correction by this review: the proposal and the inference of its incident say that the changed test let the gate pass. AGENTS.md, \"Verify gate\", says that the gate runs no browser test, so the gate could not show the difference with or without the change of the test. The body now says this; the incident stays unchanged. The description no longer states the missing name as the established cause, because the body calls that cause inferred and uncertain. The rule now covers each check, and a changed expected string needs a named spec rule or maintainer decision, in agreement with the principle test-behavior-not-implementation. Not a merge into plan-condition-must-not-narrow-a-spec-rule: that rule covers a brief that itself changes a spec rule, and this rule covers a brief that does not name a fixed text; the lesson links it. The rule widens no permission, weakens no check, and adds no network or credential act.",
      "related": [
        "name-each-fixed-text-of-the-spec-in-a-repair-brief"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "Only a reader can tell a text that the spec fixes from a free text, so no check in code can reject this mistake."
      }
    }
  ]
}
---
# Name each fixed text of the spec in a repair brief

## What happened

In Task 9 of #577, a gate failed. The coordinator wrote a decision line for the repair, and the implementer changed two sentences of the page that the spec fixes word for word. The implementer changed the expected strings of the browser test too (`tests/browser/terminal-lines.test.ts`). The verify gate runs no browser test, so its pass did not show the difference. The coordinator restored the sentences in one more round.

## Root cause

Inferred: the decision line named the defect, but not the texts that must stay. Alternative: the implementer did not compare the edit with the spec rule in its brief. Uncertain: which of the two decided.

## Fix

The commit `bde14b40` restored the sentences. Proposed, not enforced: the rule below. It stays text, because only a reader can tell a fixed text from a free one.

## Rule

Applies when a coordinator writes a decision line or a repair brief for a file that holds a text that the spec fixes word for word. Action: name each such text with its rule, and say that it stays. Tell the child to change no expected text of a test to make a check pass. Check: the diff of the repair changes no string that the spec quotes, and no expected string of a test, unless the brief orders it and names the spec rule or the maintainer decision for it.

## Related lessons

[[plan-condition-must-not-narrow-a-spec-rule]]
