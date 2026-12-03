---
{
  "schema": 1,
  "name": "post-the-whole-list-that-a-human-sign-off-accepts",
  "description": "A migration list for the maintainer's yes cut 93 rows to fit one GitHub comment and hid 457 removed clauses",
  "tags": [
    "process"
  ],
  "date": "2026-12-02",
  "status": "active",
  "source": "The implement session of #439 on Claude Code (subagent flow), task reviews of Tasks 2-7, 2026-12-02",
  "incidents": [
    {
      "id": "d8f160ac-fe34-4df7-8102-c0ed2fa33d70",
      "date": "2026-12-02",
      "action": "Task 7 of #439 posted the ADR migration list as one comment; the full ledger was 112k characters, so each edited row showed its first clauses and \"and N more clauses (ledger of <sha>)\".",
      "expected": "The list that the maintainer accepts with one yes shows every removed clause, split over several comments when one comment cannot hold it.",
      "observed": "Task 7 review: 93 rows ended in \"and N more clauses\", which hid 457 removed clauses. The fix posted the main comment and two continuation comments of 60036 and 44437 characters.",
      "source": {
        "kind": "tool-output",
        "excerpt": "Task 7 review: \"The abbreviation hides 457 removed clauses from the maintainer's sign-off. Post the full rows before the maintainer says yes.\"",
        "reference": "https://github.com/ddinkov10/celetis/issues/439#issuecomment-7358574191"
      },
      "inference": "Likely cause: the size limit of one comment was treated as a limit of the list, not of one post. Alternative: the implementer judged the ledger in the commits as enough detail.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "e31d2c0"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "0937158a-9136-40ac-aa8c-514d458aed7f",
      "requestDigest": "c24cfae956bfdc59e76dd92152dcd0722175997bd1ca57f9ae689dbb58780bf6",
      "date": "2026-12-03",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #439; claude child opus/high\n\nApprove (reviewer rules): the proposal has observed tool-output evidence (the Task 7 review of #439 that found 93 rows cut to \"and N more clauses\", which hid 457 removed clauses, with a durable comment reference); its rule states applicability, action, and check; it widens no permission, skips no check, and adds no new kind of network or credential act, because it changes only the form of a post that the task already makes; it agrees with step 7 of the migrate procedure of record-architecture-decisions, which asks for the whole list before the yes; no live or historical lesson holds its incident or states its rule. The body keeps the inferred cause apart from the facts.",
      "related": [
        "post-the-whole-list-that-a-human-sign-off-accepts"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text: what a sign-off list must show is a judgment. This review changes lesson data only."
      }
    }
  ]
}
---
# Post the whole list that a human sign-off accepts

## What happened

In #439 the ADR migration list for the maintainer's yes exceeded the 65536-character limit of one GitHub comment. The first post cut 93 edited rows to their first clauses ("and N more clauses"), which hid 457 removed clauses. The fix posted the list as a main comment and two continuation comments.

## Root cause

Inferred: the limit of one post was treated as a limit of the content. Uncertain: the pointer to the commit ledgers may have looked sufficient.

## Fix

Proposed, not enforced: split a long sign-off list over numbered continuation comments, each under the limit, and keep a generator outside the checkout so the whole list can be posted again after a later commit. The rule stays text: what a sign-off must show is a judgment.

## Rule

Applies when a task posts a list or a report that a human accepts or rejects as a whole, and the text exceeds the size limit of one post. Action: post every item in full, split over numbered continuation posts that the first post names; do not shorten an item to fit. Check: each item of the source (for example each ledger line) appears whole in one of the posts, and each post is under the limit.
