---
{
  "schema": 1,
  "name": "compare-the-subject-and-the-verb-of-each-part-after-a-sentence-split",
  "description": "A sentence split for the 25-word limit changed the meaning of ADR-0128 (#504): a passing check seemed to print the line and the code",
  "tags": [
    "process"
  ],
  "date": "2027-01-01",
  "status": "active",
  "source": "The implement session of #504 on Claude Code, Task 4, first fix round and its re-review, 2027-01-01",
  "incidents": [
    {
      "id": "9f7f3249-53c9-4c48-9c05-b6ca9a404053",
      "date": "2027-01-01",
      "action": "The fix of review finding 1.2 divided a sentence of ADR-0128 to meet the 25-word limit.",
      "expected": "The parts state what the old sentence states: each failed check ends the start, with the line and the code of its cause.",
      "observed": "The new part said \"Each such check prints the line and the code of its cause.\", which also covers a check that passes. The re-review found it, and commit b2a54bcc corrected it.",
      "source": {
        "kind": "tool-output",
        "excerpt": "Re-review: \"reads as each check, including one that passes. The old text tied the line and code to a failed check.\"",
        "reference": "https://github.com/ddinkov10/celetis/issues/504"
      },
      "inference": "The split for the word limit changed the subject and the verb. Not certain: the writer may not have compared the parts with the old sentence.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "2aeb92a5"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "b068c7a0-d6fe-4a62-bdcc-454902a612fd",
      "requestDigest": "0922b3d612496a5f779ec4d949a1bc231a14f32f74254bcda857c291e511d571",
      "date": "2027-01-01",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #504; claude child opus/high\n\nApprove (reviewer rules: an evidenced incident, and a distinct rule with applicability, action, and check; no rule rejects, merges, or replaces it). The facts hold in the history of docs/adr/0128-the-coordinator-session-starts-assist-runs-for-held-issues.md: 2aeb92a5 moved the line and the code of the cause from the sentence on each failed check to a new sentence with the subject \"Each such check\", and b2a54bcc corrected it. The cause is labeled as inference. No live or historical lesson holds the incident. Three active lessons are near and compatible: ask-the-act-of-a-deleted-sentence-and-of-its-neighbours covers a deleted or shortened sentence of agent text with reading cases, read-the-next-sentence-after-an-inserted-sentence covers the reference of the sentence after an insertion, and count-the-words-of-each-added-sentence-against-both-ste-limits covers the word count. This rule covers the meaning of the parts of a split sentence. It widens no permission, weakens no check or gate, and adds no network or credential act.",
      "related": [
        "compare-the-subject-and-the-verb-of-each-part-after-a-sentence-split"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text: no check in code can tell whether the parts of a split sentence keep the meaning of the old sentence. checkSentences of scripts/verify.ts counts only the words."
      }
    }
  ]
}
---
# Compare the subject and the verb of each part after a sentence split

## What happened

Issue #504, implement session, Task 4. The verify gate refuses a changed sentence of more than 25 words, so the task divided long sentences of ADR-0104 and ADR-0128. One split moved "with the line and the code of its cause" from the failed check to a new sentence: "Each such check prints the line and the code of its cause." A check that passes also fits that sentence. The re-review found it, and commit b2a54bcc corrected it.

## Root cause

Inference: the split for the word limit changed the subject and the verb of the sentence. Not certain: the writer may not have compared the parts with the old sentence.

## Fix

Proposed: the writer compares the parts with the old sentence, and the reviewer gets both forms. The rule stays text, because a check in code cannot judge the meaning of a split.

## Rule

Applies when a task or a review fix divides a sentence of a record or a document to meet a word limit. Action: compare the subject, the verb, and each qualifier of every new part with the old sentence, and correct each part that gives the act to another subject. Check: the report of the task holds the old sentence and the new parts of each split, and each part states only what the old sentence states.

## Related lessons

- [[read-the-next-sentence-after-an-inserted-sentence]]
- [[count-the-words-of-each-added-sentence-against-both-ste-limits]]
