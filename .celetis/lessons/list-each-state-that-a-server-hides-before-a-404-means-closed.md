---
{
  "schema": 1,
  "name": "list-each-state-that-a-server-hides-before-a-404-means-closed",
  "description": "The Plane adapter left out a blocker whose read answered 404 as closed, but Plane also hides triage items, drafts, and items of an archived project",
  "tags": [
    "api",
    "false-negative"
  ],
  "date": "2026-12-13",
  "status": "active",
  "source": "The implement session of #12 on Claude Code, Task 5, review 1, 2026-12-13",
  "incidents": [
    {
      "id": "c0a4e1d2-5b7f-4e36-9a18-12f5e518a600",
      "date": "2026-12-13",
      "action": "Commit b263d54 left out each blocker whose item read answered HTTP 404.",
      "expected": "A blocker that cannot be read is reported, because it can be open.",
      "observed": "With one closed and one hidden blocker, the row of the board said: blockers closed: #1.",
      "source": {
        "kind": "tool-output",
        "excerpt": "IssueManager of apps/api/plane/db/models/issue.py at v1.5.1 excludes the state group triage, archived_at, project__archived_at, and is_draft; the lab row said blockers closed: #1",
        "reference": "https://github.com/makeplane/plane/blob/v1.5.1/apps/api/plane/db/models/issue.py"
      },
      "inference": "The implementer inferred closed from a 404 and did not read the filter of the server. Uncertain: the report of the child is the only source of this cause.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "b263d544aa3c7cee9429e8020daa4e5952f18b03"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "8e09c0bb-e9b7-434f-847c-bb179b521f8b",
      "requestDigest": "818a52c1787ce0cfb1c4211668371034fa86eea0fe54a3a737157f99192c2977",
      "date": "2026-12-14",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #12; claude child opus/high\n\nEdit, then approve (reviewer rules: approve a proposal that no rule rejects, merges, replaces, or skips; edit it first when its text needs a correction). The proposal has observed tool-output evidence. The reviewer confirmed in the lane that b263d54 drops a blocker on a 404 with the comment \"Plane archives only closed items\", and that 5e518a6 sends the 404 to the caller and adds the test of a hidden blocker. The reviewer did not read the Plane source again; the excerpt of the incident is the evidence of its filter. No live or historical lesson states this rule: a-failed-process-read-is-not-an-exit covers a failed read, and here the read answers with a definite not found; list-each-remover-before-a-state-read-proves-a-past-event covers the proof of a past event. One correction: the old check refused each drop, also a drop that the action permits, so the check now names a record in a state that does not permit the drop. Two related lessons are added. The incident, its inference, and its uncertainty stay unchanged. The rule widens no permission, weakens no check, and adds no network or credential act.",
      "related": [
        "list-each-state-that-a-server-hides-before-a-404-means-closed"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "No structural follow-up is part of this decision."
      }
    }
  ]
}
---
# List each state that a server hides before a 404 means closed or gone

## What happened

Task 5 of #12 read the blockers of a Plane item. The relation list gave the ID of a blocker, and the read of that item answered HTTP 404. The commit b263d54 left such a blocker out, with the comment that Plane archives only closed items. The board then said that all blockers are closed.

## Root cause

Inference of the implementer: one known cause of the 404, the archive, stood for each cause. The filter of the server also hides triage items, drafts, and each item of an archived project, and those items can be open.

## Fix

Proven for this case: 5e518a6 lets the error go to the caller, a test refuses the silent drop, and the board says that the blockers are not read. The general rule stays text, because the list of the hidden states comes from a read of each server.

## Rule

Applies when: code drops a record, or gives it a final state, because a read of it answered not found while another read still names it. Action: list each state that the server hides from that read, in its source or documents, and drop the record only when each of them permits the drop. Else report the record as not readable. Check: the list names each hidden state and whether it permits the drop, and a test has a named record that the server hides in a state that does not permit the drop. The result of that test does not say that the record is closed or absent.

## Related lessons

[[a-failed-process-read-is-not-an-exit]]
[[return-the-safe-result-for-a-known-proof-blind-spot]]
