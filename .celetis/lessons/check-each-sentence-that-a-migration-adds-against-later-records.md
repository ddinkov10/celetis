---
{
  "schema": 1,
  "name": "check-each-sentence-that-a-migration-adds-against-later-records",
  "description": "Record migration tasks added sentences to a record that a later record had replaced or contradicts: a toolPins sentence (ADR-0119) and an absolute landing rule (ADR-0124); Verify readers found three more moved clauses that a later record replaced",
  "tags": [
    "process",
    "regression",
    "recurring"
  ],
  "date": "2026-12-02",
  "status": "active",
  "source": "The implement session of #439 on Claude Code (subagent flow), task reviews of Tasks 2-7, 2026-12-02",
  "incidents": [
    {
      "id": "6ec7c0d7-6916-42b2-84fd-33ae5b1a4ece",
      "date": "2026-12-02",
      "action": "Task 3 of #439 settled an audit item of ADR-0022 by adding \"The pins are data in scripts/install-tools.ts, and toolPins gives them to the gate and to the installer (ADR-0029).\" Task 4 added to ADR-0072 the Decision bullet \"The daemon runs each landing in its own process, with the lock ref land-<n> (ADR-0078).\"",
      "expected": "Each sentence that a migration adds to a record agrees with each later record: no sentence that a later record replaced comes back, and a restated rule keeps the exceptions of later records.",
      "observed": "Task 3 review: ADR-0119 Supersedes replaced exactly the toolPins sentence; git grep toolPins in scripts and engine finds nothing; the same commit removed that sentence from 0029 as \"held by ADR-0119\". Task 4 review: ADR-0124 makes land run the landing in its own process when no daemon runs, so the absolute bullet contradicts it.",
      "source": {
        "kind": "tool-output",
        "excerpt": "Task 3 review: \"the fix for audit item 2 put a sentence back into 0022 that ADR-0119 replaced, and the same commit removes that sentence from 0029.\" Task 4 review: \"it added a landing rule in 0072:67 that ADR-0124 contradicts.\"",
        "reference": "https://github.com/ddinkov10/celetis/issues/439"
      },
      "inference": "Likely cause: the migration step compares removals with later records, but an addition (to settle an audit item, or to move text from a removed Supersedes section) got no comparison with the records after it. Alternative: the long range exhausted the context, and the check was skipped.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "6080b89"
    },
    {
      "id": "b1f3e0a2-6c4d-4f1e-9a57-3d2e8c0f4a11",
      "date": "2026-12-02",
      "action": "Tasks 2-5 of #439 moved the base Supersedes text of later records into the older records (ADR-0044 from ADR-0060, ADR-0033 from ADR-0129, ADR-0060 from ADR-0164) without a check of the records after the source record.",
      "expected": "A clause moved into an older record states the current decision: it agrees with each record that replaced the source clause later.",
      "observed": "The Verify V3 readers of #439 found ADR-0044:52 \"`shape` gives the list of states\" (ADR-0159 replaced it: \"A brief replaces the list of states\"), ADR-0033:153-154 \"a step at the fourth position of a lane needs a stage name in `laneStageNames`\" (ADR-0173 and ADR-0129 now: \"Implement holds each step from the third position\"), and ADR-0060:71-73 keeping `document` in its \"never runs\" list beside the ADR-0164 exception.",
      "source": {
        "kind": "tool-output",
        "excerpt": "V3 reader 0020-0049 F2: \"The build copied a replacement that a later record replaced in its turn.\" V3 reader 0139-0176 F2: \"The moved text is a clause that ADR-0159 had already replaced.\"",
        "reference": "https://github.com/ddinkov10/celetis/issues/439"
      },
      "inference": "Likely cause: the same as the first incident; a moved clause got no comparison with the records after its source. The task and final reviews did not catch these three. Alternative: the moved text was copied verbatim from the base Supersedes without reading the later chain.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "958439a"
    }
  ],
  "recurrences": 1,
  "reviews": [
    {
      "id": "2aac56b0-b975-4c56-919b-7890530d6946",
      "requestDigest": "d523666a2b50571be048519cd8a1cb09eedb74f653a4d6b99d9bf0a21bba4755",
      "date": "2026-12-03",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #439; claude child opus/high\n\nApprove (reviewer rules): the proposal has observed tool-output evidence in two incidents (the Task 3 and Task 4 reviews of #439, and the Verify V3 readers of #439 that found three moved clauses that a later record had replaced); its rule states applicability, action, and check; it widens no permission, skips no check, and adds no network or credential act; it agrees with the migrate procedure and \"Write\" act 4 of record-architecture-decisions. The active lesson search-every-record-for-the-clause-that-a-new-record-replaces covers the clauses that a new record replaces, not a sentence that a migration adds to an older record, so it states a different rule; no live or historical lesson holds these incidents. The body labels its causes as inference.",
      "related": [
        "check-each-sentence-that-a-migration-adds-against-later-records"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text, as its Fix section says. This review changes lesson data only."
      }
    }
  ]
}
---
# Check each sentence that a migration adds against later records

## What happened

In #439, Task 3 added a toolPins sentence to ADR-0022 that ADR-0119 had replaced (the same commit removed it from ADR-0029 as held by ADR-0119). Task 4 added an absolute landing rule to ADR-0072 that ADR-0124 contradicts. Both reviews found the defect; each fix round settled it. In the Verify phase of #439, fresh readers found three more moved clauses that a later record had replaced (ADR-0044:52 against ADR-0159, ADR-0033:153-154 against ADR-0129 and ADR-0173, ADR-0060:71-73 against ADR-0164); the task reviews and the final review had passed them.

## Root cause

Inferred: migrate.md step 2 compares each removed sentence with later records, but text added to a record (an audit fix, text moved out of a removed Supersedes section, a restated rule) got no such comparison. Uncertain: the size of the range may have made the agent skip the check.

## Fix

Proposed, not enforced: treat each added sentence of a record as a claim of the current decision, and search the later records (and their base Supersedes sections) for its literals before the commit. The rule stays text, because agreement of two decisions is a judgment with no executable oracle.

## Rule

Applies when a task adds or rewrites a sentence of a decision record that states a rule, a path, a value, or a behavior, also to settle an audit or review item. Action: before the commit, search every later record and its base Supersedes text for each literal of the added sentence, and keep the exceptions of each later record that limits it; never bring back a sentence that a later record replaced. Check: the task report names, for each added rule sentence, the records searched and the later record that limits it, or none.

## Related lessons

[[search-every-record-for-the-clause-that-a-new-record-replaces]]
