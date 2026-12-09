---
{
  "schema": 1,
  "name": "count-the-words-of-each-added-sentence-against-both-ste-limits",
  "description": "Added instructions over 20 words passed the build: Verify of #436 found nine between 21 and 25 words, and a task report of #471 stated 20 words for a 24-word instruction",
  "tags": [
    "process",
    "refix",
    "recurring"
  ],
  "date": "2026-12-01",
  "status": "active",
  "source": "implement session of #471, Task 3 review (2026-12-09)\n\nThe verify session of #436 on Claude Code, V2 clause audit, 2026-12-01",
  "incidents": [
    {
      "id": "9e0fc479-5b41-4cd5-98f8-1dc927f8c150",
      "date": "2026-12-09",
      "action": "The Task 3 implementer of #471 added the instruction \"Build 3 shell variants by default, 4 at most, and 2 at least, by the rules of the hand-built path in step 3 of `ui.md`.\" to ui/whole-app.md and reported it as 20 words.",
      "expected": "Each added instruction has at most 20 words, counted before the report (lesson count-the-words-of-each-added-sentence-against-both-ste-limits).",
      "observed": "The task reviewer counted 24 words (25 with the path); the fix report of the same implementer confirmed 24 and split it into 13 and 12 words.",
      "source": {
        "kind": "tool-output",
        "excerpt": "Task 3 review, Important 1: \"has 24 words (25 with the path). The limit is 20 for an instruction, and the report lists it as 20.\" Implementer fix report: \"My first report counted the split sentence as 20 words, but it had 24.\"",
        "reference": "issue #471, lane feat/471-intent-without-impeccable-the, commits d222050b and 1a91f967"
      },
      "inference": "The implementer likely estimated the count instead of counting it; the gate checks only the 25-word description limit, so a 21-25 word instruction passes it. Uncertain: the transcript of the count is not retained.",
      "diagnosis": [
        "not-followed"
      ],
      "revision": "d222050b722a926fbb233849de0126b3c603da1c",
      "brief": "The Task 3 brief carried the lesson path and its rule in rules-task-3.json (lesson-store rule at 26a3b262).",
      "lesson": {
        "name": "count-the-words-of-each-added-sentence-against-both-ste-limits",
        "revision": "26a3b262f7cacfe2795a905f451589f22e65058e",
        "digest": "a557daf0ea211069f1788fa37f8b54494ce7bd01c4101b7e8ced40151233d326"
      }
    },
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
  "recurrences": 1,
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
    },
    {
      "id": "0bc0d457-1aed-46cb-aefd-1d93e95df574",
      "requestDigest": "39e8d13b814af073118ed48271d95f24503c79b7c0b8f6115cb764e2517cd208",
      "date": "2026-12-09",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #472; claude child opus/high\n\nMerge (reviewer rules): the proposal states the rule of the active lesson count-the-words-of-each-added-sentence-against-both-ste-limits (list each added instruction with its word count, none over 20 words), and adds only the method of the count (a tool, not by eye). Its evidence is observed tool output (the Task 3 review of #471 counted 24 words for a sentence that the report listed as 20, and the fix report confirmed 24); no live or historical lesson holds its incident. The survivor keeps the name of the active lesson, the union of the incidents and the prior reviews, and adds the tool count to the action and the check. It widens no permission, weakens no check or gate, and agrees with PRODUCT.md (short sentences in the style of ASD-STE100). The body keeps the inferred causes apart from the observed facts.",
      "related": [
        "count-each-added-instruction-with-a-tool-before-the-report",
        "count-the-words-of-each-added-sentence-against-both-ste-limits"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "A gate check of the 20-word limit of an instruction, with a case that refuses the recorded 24-word sentence of #471, as the proposal names. This structural work needs separate authorization; this review changes lesson data only."
      }
    }
  ]
}
---
# Count the words of each added sentence against both STE limits, with a tool

## What happened

In #436 the final-review fix wave of implement split the sentences over 25 words of the added principle text and parked one 27-word sentence. Verify then counted thirteen added sentences over the limits on 2f1b21c, for example 34, 33, 31, and 29 words, and nine instructions between 21 and 25 words. A Verify fix task rewrote them.

In the build of #471, Task 3 added a 24-word instruction to `ui/whole-app.md`, and its report listed it as 20 words. The task reviewer counted 24. The verify gate passed, because it checks only the 25-word limit.

## Root cause

Inferred: in #436, the fix wave used the 25-word limit of a description for each sentence and judged length by reading. The 20-word limit of an instruction was not applied. Alternative, not excluded: sentences close to the spec wording were treated as settled. In #471, inferred: the count was an estimate, not a tool count, although the rule of this lesson was in the brief. Uncertain: the transcript of the count is not retained.

## Fix

The 25-word limit of a description is checked by `checkSentences` of `scripts/verify.ts` (#460). The 20-word limit of an instruction stays text, because the class of a sentence (instruction or description) needs judgment. Proposed: count each added instruction with a tool (for example `wc -w` on the sentence) and report that count.

## Rule

Applies when a change has an ASD-STE100 constraint and a task or a review fix writes or splits sentences. Action: list each added instruction with its word count from a tool, not by eye, and rewrite each instruction over 20 words before the commit. Check: the report of the task holds the list, each count equals a tool count of the sentence in the diff, and no added instruction is over 20 words.
