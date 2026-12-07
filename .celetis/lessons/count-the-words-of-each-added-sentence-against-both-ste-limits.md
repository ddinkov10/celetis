---
{
  "schema": 1,
  "name": "count-the-words-of-each-added-sentence-against-both-ste-limits",
  "description": "A build with an ASD-STE100 constraint split sentences over 25 words in its final fix wave, and Verify still found thirteen added sentences over the limits, nine of them instructions over 20 words",
  "tags": [
    "process",
    "refix"
  ],
  "date": "2026-12-01",
  "status": "active",
  "source": "The verify session of #436 on Claude Code, V2 clause audit, 2026-12-01",
  "incidents": [
    {
      "id": "aabb276e-363b-4d6d-842c-492b21b5cb34",
      "date": "2026-12-01",
      "action": "The final-review fix wave of implement for #436 split the sentences over 25 words of the added principle text (f199abd) and parked one 27-word sentence as Minor; the build record says \"split sentences over 25 words\".",
      "expected": "Each added sentence of a change with an ASD-STE100 constraint meets both limits before the build mark: at most 20 words for an instruction and 25 for a description, one instruction for each sentence, active voice, no conditional.",
      "observed": "On 2f1b21c the Verify agent counted thirteen added sentences over the limits, for example 34, 33, 31, 29, 28, and 27 words, and nine instructions between 21 and 25 words, plus conditional and passive forms.",
      "source": {
        "kind": "tool-output",
        "excerpt": "reuse-before-you-build.md \"Before you write the functionality, look for it in this order: ...\" 34 words; experience-first.md \"The user is each person who consumes the work: ...\" 33 words; bug/SKILL.md step 5 \"Propose the cheap, always-on signal that would have shown ...\" 31 words; type-system-discipline.md Check 24 words (instruction, passive).",
        "reference": "issue #436, the runtime verification comment of the verify session"
      },
      "inference": "Inferred: the fix wave applied only the 25-word limit of a description to every sentence, and measured by reading, not by a count of each added sentence. Alternative: the reviewer treated sentences close to the spec wording as settled. Not excluded.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "2f1b21c575f5a3505310033356b3ac872fdd1a45"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "ebfa7526-2345-4bf9-9318-dabd5820f673",
      "requestDigest": "0945ea5ed930ff287b588166453d544d374727ffd9a1726b496ecef2b845db50",
      "date": "2026-12-01",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #436; claude child opus/high\n\nApprove (reviewer rules): the proposal has observed tool-output evidence (the Verify count on 2f1b21c of thirteen added sentences over the limits, with the excerpt); its rule states applicability, action, and check; it widens no permission, weakens no check or gate, and adds no network or credential act; it agrees with PRODUCT.md (plain, short sentences in the style of ASD-STE100) and with the principle encode-lessons-in-structure of the plugin celetis, because the Fix keeps the rule as text with its judgment reason and leaves the script as a proposed follow-up; no live or historical lesson holds its incident or states its rule. The body keeps the inferred cause apart from the observed facts.",
      "related": [
        "count-the-words-of-each-added-sentence-against-both-ste-limits"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "A script of the verify gate that lists each added sentence over an ASD-STE100 limit, as the Fix section proposes. This structural work needs separate authorization; this review changes lesson data only."
      }
    },
    {
      "id": "86cf68da-3a5e-493f-b677-575eb5f54236",
      "requestDigest": "155a100e944ae449873a7b109f4e51b31126998eebce1a1cb8b9d3f8e2c0aea9",
      "date": "2026-12-07",
      "decision": "edit",
      "source": "human review of #460 Task 8, prepared by the implement child of the lane; the maintainer approves each snapshot before apply\n\nThe 25-word limit of a description is checked by checkSentences of scripts/verify.ts (#460). The rule keeps only the 20-word limit of an instruction.",
      "related": [
        "count-the-words-of-each-added-sentence-against-both-ste-limits"
      ],
      "followUp": {
        "state": "verified",
        "detail": "Edited: the gate check named in the reason enforces the part that the rule drops.",
        "evidence": "checkSentences probe of #460 Task 1: 'all 39 cases pass' (sentences.ts, 26 vs 25 words and the other limit cases). The 25-word limit is enforced by the gate."
      }
    }
  ]
}
---
# Count the words of each added sentence against both STE limits

## What happened

In #436 the final-review fix wave of implement split the sentences over 25 words of the added principle text and parked one 27-word sentence. Verify then counted thirteen added sentences over the limits on 2f1b21c, for example 34, 33, 31, and 29 words, and nine instructions between 21 and 25 words. A Verify fix task rewrote them.

## Root cause

Inferred: the fix wave used the 25-word limit of a description for each sentence and judged length by reading. The 20-word limit of an instruction was not applied. Alternative, not excluded: sentences close to the spec wording were treated as settled.

## Fix

The 25-word limit of a description is checked by `checkSentences` of `scripts/verify.ts` (#460). The 20-word limit of an instruction stays text, because the class of a sentence (instruction or description) needs judgment.

## Rule

Applies when a change has an ASD-STE100 constraint and a task or a review fix writes or splits sentences. Action: list each added instruction with its word count, and rewrite each instruction over 20 words before the commit. Check: the report of the task holds the list, and no added instruction is over 20 words.
