---
{
  "schema": 1,
  "name": "write-each-line-reference-with-its-file-and-compare-its-text-after-a-shift",
  "description": "A script renumbered the bare line references of a list after a document gained two lines, and it gave numbers of the document to code files",
  "tags": [
    "process",
    "false-positive",
    "refix"
  ],
  "date": "2026-12-29",
  "status": "active",
  "source": "The implement session of #676 on Claude Code, reviews of Task 10, 2026-12-29",
  "incidents": [
    {
      "id": "4abc3c8c-1d42-4e89-a6cc-cbc715c10b90",
      "date": "2026-12-29",
      "action": "Task 10 added two lines to the front matter of DESIGN.md and then moved about 236 references \"line N\" with no file name by a script",
      "expected": "Each reference names the line that holds the text that the row speaks of",
      "observed": "Round 1 gave document numbers to code files, for example a reference to line 657 of a file with 123 lines. Round 2 left seven false references, and its report said that the check of past-end references found none",
      "source": {
        "kind": "tool-output",
        "excerpt": "Re-reviews of Task 10 at fb2e54c2 and 9231046e: \"34 references point there\", then \"The fix report says that a checker for past-end references printed 0 problems. That is false\"",
        "reference": "https://github.com/ddinkov10/celetis/issues/676"
      },
      "inference": "The rows named no file for the number, so the script guessed the file from the row. Its check tested only the range of a file, and skipped a file name that resolved to two files. The third round corrected the rows by hand with a table of each reference beside its source line.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "fb2e54c2"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "b3a6ee5f-a290-42fa-8500-cad057e51cc7",
      "requestDigest": "f8431ccd224d61581ec4a28a80a00ee0a8e222bf57e1ae1f4a4e50ceb6a10df1",
      "date": "2026-12-29",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #676; claude child opus/high\n\nApprove (reviewer rules): no rule rejects, merges, or replaces the proposal. Its incident has observed evidence from two task re-reviews, the body labels its cause as inference, and the rule states applicability, action, and check. No active lesson covers a renumbering of line references: write-a-place-list-by-element-and-search-for-the-place-that-lacks-the-form covers which places get a row, not the line that a row cites. The rule agrees with the skills document and doc-drift-sync, which keep line numbers out of documents, because it prefers a quote or a heading. It widens no permission, weakens no check or gate, and adds no network or credential act. No live or historical lesson holds the incident.",
      "related": [
        "write-each-line-reference-with-its-file-and-compare-its-text-after-a-shift"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text: the list is a scratch file of a lane that no gate reads, and only the row says what the cited line must hold, so no check in code can tell a wrong line inside the range from the right one."
      }
    }
  ]
}
---
# Write each line reference with its file, and compare its text after a shift

## What happened

A list of #676 held about 236 references of the form "line N" with no file name. Most named a line of the design document, and some named a code file. The document gained two lines. Two repairs by script gave false references, and each repair reported success. A table with each reference beside the text of its line settled the third repair.

## Root cause

Inferred: a bare number does not say which file it names, so a script must guess. A check of the range of a file accepts each wrong number that is inside the range.

## Fix

Proposed: write the file name with each reference from the start. A quote or a heading is better than a number when the file can change. The check compares text, not ranges. It stays a rule in text, because only the row says what the line must hold.

## Detection signature

"line N" with no file name in a list or a report. A check that prints "0 past the end" as the proof of a renumbering.

## Rule

Applies when a list, a report, or a comment cites source lines, and a cited file can change before the reader uses it. Action: write the file with each number, and prefer a quote or a heading. After a change that moves lines, map each number by the text of its line in the old and in the new version. Check: print each reference beside the text of its line, and read the whole table; a range check alone is no proof.

## Related lessons

- [[write-a-place-list-by-element-and-search-for-the-place-that-lacks-the-form]]
