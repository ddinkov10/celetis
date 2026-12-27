---
{
  "schema": 1,
  "name": "read-the-diff-of-each-edit-before-the-commit-and-the-report",
  "description": "Document edits went wrong while the gate passed: an exact-string edit deleted a heading, edits that a refused shell call never ran were reported or committed as done, and a repair report called a line wrap and a padding done that did not hold in the file",
  "tags": [
    "process",
    "git",
    "regression",
    "false-positive",
    "refix"
  ],
  "date": "2026-12-26",
  "status": "active",
  "source": "The build of #546, task 10, review 2\n\nTask 1 review of ddinkov10/celetis#262 (commit e832b37), reported by the implementer child and confirmed by the coordinator\n\nTask 4 of ddinkov10/celetis#265 (the board reference), task review and fix round 1, found by the task reviewer child and confirmed by the coordinator",
  "incidents": [
    {
      "id": "d07ae15c-343a-4201-ac1c-84beafc826c9",
      "date": "2026-12-26",
      "action": "The implementer reported the line wrapping and the tile padding as done.",
      "expected": "Each item that a repair report calls done holds in the committed file.",
      "observed": "The review measured 14 added lines over 110 characters, and the padding claim differs from throughput.tsx lines 69 and 76.",
      "source": {
        "kind": "tool-output",
        "excerpt": "Line wrapping: NOT ADDRESSED, although the report says \"wrapping done\".",
        "reference": "issue #546, task 10, review 2"
      },
      "inference": "Inferred: no check ran after the last edit.",
      "diagnosis": [
        "unknown"
      ]
    },
    {
      "id": "262-t1-agents-heading-removed-01",
      "date": "2026-11-09",
      "action": "Task 1 of #262 added one paragraph at the end of the section \"Verify gate\" of AGENTS.md with an exact-string Edit whose old_string ended with the next heading line `## General text` and whose new_string did not keep that line. The implementer checked the result with git status only and committed e832b37.",
      "expected": "The brief of Task 1, Step 11: add one paragraph to AGENTS.md, \"Verify gate\". Each other line of AGENTS.md stays.",
      "observed": "The heading `## General text` was gone and a double blank line remained; the verify gate printed verify: PASS on e832b37, and only the task review found the deletion.",
      "source": {
        "kind": "tool-output",
        "excerpt": "git show 81c126e:AGENTS.md | grep -n '^## ' -> 77:## General text; grep -n '^## ' AGENTS.md at e832b37 -> 45:## Verify gate, 103:## Where agent text lives (no General text). Review hunk @@ -67,21 +67,28 @@ removes the line. Fix d15d630 restored it at line 85.",
        "reference": "https://github.com/ddinkov10/celetis/issues/262"
      },
      "inference": "Inferred: the old_string spanned the neighbouring heading as an anchor, and the new_string did not carry it over; no diff of the document was read before the commit. Uncertain: whether a review of `git diff` would have been done with another tool. The gate checks no heading list of AGENTS.md, so no structural check caught it.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "e832b37"
    },
    {
      "id": "029908d5-7f97-4b92-b7ae-ca3b7bf5dc40",
      "date": "2026-11-09",
      "action": "The Task 4 implementer of #265 wrote in its report (shorten commit 1ef7e18) that the takeover text that the board README keeps at engine/board/README.md:75-78 is one sentence with no link or code.",
      "expected": "A task report describes the committed text as the diff and the file show it.",
      "observed": "The task reviewer found at 1ef7e18 a sentence with two links to engine/README.md and a full restatement of the start order and of the takeover refusal of engine/README.md, \"The start\"; the coordinator confirmed lines 75-78.",
      "source": {
        "kind": "tool-output",
        "excerpt": "engine/board/README.md:75-78 at 1ef7e18: 'The daemon validates the main `.celetis.yaml` at its start, takes its lock `daemon`, and then opens the board, before it takes over its runs ([The master daemon](../README.md#the-master-daemon), \"The start\"). Until the takeover ends, the board serves the page and its reads, and the daemon refuses each request of the board ([The master daemon](../README.md#the-master-daemon), \"The start\").'",
        "reference": "https://github.com/ddinkov10/celetis/issues/265"
      },
      "inference": "Inferred: the implementer described its intended text, not the text that it committed. Uncertain: whether it read the file after the edit. Alternative: it read an older version of the section.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "1ef7e18"
    },
    {
      "id": "c41ba953-b8c4-4a81-9a69-402ba39b5e48",
      "date": "2026-11-09",
      "action": "In fix round 1 of Task 4 of #265, the same implementer committed b7e90bb and reported findings K3 (two Limits bullets with one fact) and K4 (a bullet that repeats engine/README.md:592) as fixed: it wrote that it removed one sentence and that it cut the other bullet to its board-only part with a pointer.",
      "expected": "A fix report claims only the edits that the fix commit holds; each finding marked fixed has a hunk in the fix diff.",
      "observed": "git diff 1ef7e18..b7e90bb had no hunk in the Limits section of engine/board/README.md; at b7e90bb, line 1217 still ends 'reservation lives in the daemon process, and a stop of the daemon ends it.', line 1248 still holds 'Run/Resume ownership and warnings live only in the daemon process', and line 1251 still holds 'no daemon steers the sessions'. The scoped re-review returned K3 and K4 NOT ADDRESSED.",
      "source": {
        "kind": "tool-output",
        "excerpt": "git diff 1ef7e18..b7e90bb --stat: engine/board/README.md | 45 ++--- (21 insertions, 24 deletions), no Limits hunk; grep -n at b7e90bb: 1217:  reservation lives in the daemon process, and a stop of the daemon ends it. / 1248:- Run/Resume ownership and warnings live only in the daemon process. / 1251:- Between the stop of the old daemon and the takeover of its successor, no daemon steers the",
        "reference": "https://github.com/ddinkov10/celetis/issues/265"
      },
      "inference": "Inferred: the implementer wrote the fix report from its plan of the edits and did not compare it with the diff of its commit. Uncertain: whether the two edits failed silently (for example an exact-string replace that matched nothing) or were never made. The verify gate passed, because no check reads these sentences.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "b7e90bb"
    },
    {
      "id": "INC-265-T6-1",
      "date": "2026-11-09",
      "action": "The Task 6 implementer of #265 built the new intro of plugins/celetis/docs/workflow.md in a scratch file; the command that appended the kept paragraph \"In this document, these names are files of the repository `celetis`\" was refused by the worktree guard, and the implementer committed the shortening without that paragraph.",
      "expected": "The brief of Task 6, Step 5: keep the paragraph that names the files of the repository `celetis`.",
      "observed": "The first shorten commit removed the paragraph (hunk `@@ -40,9 +39,0 @@` of `git diff a4aa0e6..HEAD`); the verify gate and every probe passed. The implementer found the hunk when it read the diff before its report, restored the paragraph from a4aa0e6 by a script, and amended the commit (final eec5885).",
      "source": {
        "kind": "tool-output",
        "excerpt": "Child report INC-265-T6-1: 'A command that appended the path-convention paragraph ... was refused by the worktree guard, and the intro file lacked the paragraph.' / 'the hunk @@ -40,9 +39,0 @@ of git diff a4aa0e6..HEAD ... I found it by reading the diff hunks before I wrote this report.'",
        "reference": "https://github.com/ddinkov10/celetis/issues/265"
      },
      "inference": "Reported by the child, with the same cause as incident c41ba953 (the child of Task 4 later reported that its edit shared one Bash call with `git add` and that the guard refused the whole call): a refused step of a command chain is read as done. Here the diff read before the report caught it, which supports the rule; the gate and the probes did not.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "eec5885"
    }
  ],
  "recurrences": 4,
  "reviews": [
    {
      "id": "0c4f9ebd-d31f-466e-8edf-9b60dfa1247d",
      "requestDigest": "173d1fd1c7d9d3411e866b953a8bd55b3880f872c95f2e2b72b17194a2c87b7c",
      "date": "2026-11-09",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #265; claude child opus/high\n\nMerge under the reviewer rule for proposals that state the same rule. Both pending proposals of this batch state one rule: read the diff of each edited document before the commit or the report and reconcile it with the intended change. Proposal 332f677c names proposal 089527f6 as related, and its incident INC-265-T6-1 is a removed kept paragraph, which is the detection signature of 089527f6. The survivor keeps all four incidents and both source strings; its rule is the union of both actions and checks. The inferred causes stay labeled as inference, apart from the observed diffs. The structural hunk check stays a proposed follow-up.",
      "related": [
        "read-the-diff-of-each-document-edit-before-the-commit",
        "check-each-claimed-edit-against-the-diff-before-the-report",
        "read-the-diff-of-each-edit-before-the-commit-and-the-report"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "Structural follow-up from proposal 332f677c, which needs separate authorization: before the scoped re-review, the coordinator checks that each finding marked fixed names a file and line inside a hunk of the fix diff, and refuses the report when one does not."
      }
    },
    {
      "id": "4c5e0bca-eb41-4b23-a737-77b18b8032cb",
      "requestDigest": "0f072ff17063f57666e311226fd5627d1ec0c0fcd25556de21e2cab23bef320a",
      "date": "2026-12-26",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #615; claude child opus/high\n\nMerge (reviewer rule: merge a proposal into an active lesson that states the same rule, and keep every incident). Both rules check each finding against the committed text before a report calls it done, and incident c41ba953 of the active lesson is the same mistake. This review read task-10-findings-2.md of #546 and the commits f2b8aa49 and d5862a46. A count of the added lines of f2b8aa49 over 110 characters gives 14, and throughput.tsx lines 69 and 76 have other paddings than the document. The survivor keeps its name, takes the incident, and keeps every prior incident and review. Its rule gains the one part that it did not state: a check of each item after the last edit, with its result in the report. The cause stays an inference. The decision widens no permission, weakens no check, and adds no network or credential act.",
      "related": [
        "read-the-file-again-before-a-finding-is-reported-as-done",
        "read-the-diff-of-each-edit-before-the-commit-and-the-report"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "Before the scoped re-review, the coordinator checks that each finding marked fixed names a file and line inside a hunk of the fix diff, and refuses the report when one does not. This check does not reject the incident of #546, because a hunk does not show that the whole item holds; that part stays text. The structural work needs separate authorization; this review changes lesson data only.",
        "owner": "the maintainer of the plugin celetis"
      }
    },
    {
      "id": "4f90108c-cc2e-4f03-94b6-7b9df22e04e2",
      "requestDigest": "828fb980450c81110f5a66d561bd857ee9c3c1203736aa761bc37f60bd8cb777",
      "date": "2026-12-28",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #646; claude child opus/high\n\nRecord of the check issue #646 (\"The record of a check issue\"). The claim of the lane is true: the check rejects the recorded mistake of incident c41ba953, a finding reported as fixed with no hunk in the fix diff. Correction of the Fix section only: it now says which part is enforced and which parts stay text. The Rule section stays as it is, because the spec of #646 excludes a change of the rule. The incidents and the prior reviews are unchanged. The decision widens no permission, weakens no check, and adds no network or credential act.",
      "related": [
        "read-the-diff-of-each-edit-before-the-commit-and-the-report"
      ],
      "followUp": {
        "state": "verified",
        "detail": "Check: lineFaults in engine/lib/handoff/findings.ts. requireFindingLines in engine/lib/handoff/handoff.ts calls it, and gate of engine/dispatch.ts calls that before the gate command. In a fix round, dispatch gate <n> <N> of a plan task exits 3 when a finding of the findings file has no valid line in the report, or when its line names a place that is in no hunk of the fix diff. Parts that stay text: whether a hunk that covers the place fixes the finding or makes the whole item hold (#546, d07ae15c), also when only its context lines cover the place; whether a reason after \"no hunk, because\" is true; which removed line is intended (#262, and #265 Task 6), because no finding existed and code cannot tell; a wrong description of committed text (#265 Task 4, 029908d5); a fix round after next --base, whose range starts at the base commit of the task, so a hunk of the first build can cover the place, and which has no line check when the task state was lost, because the new state names no findings file; the inline flow; and the tasks final, verify-<k>, and land-<k>.",
        "reference": "#646",
        "evidence": "The curation child ran both checks at 7f561b79. (1) bun test ./engine/lib/handoff/findings.test.ts: 17 pass, 0 fail; the case \"refuses findings that the fix diff has no hunk for, as in c41ba953\" holds the recorded mistake. (2) lineFaults on the inputs of that case, a reconstruction of c41ba953 because the commits 1ef7e18 and b7e90bb are not in the repository: \"K3 names engine/board/README.md:1217, which is in no hunk of the fix diff\" and \"K4 names engine/board/README.md:1248, which is in no hunk of the fix diff\"; with hunks at both places: []; with a report in prose and no finding line: \"K3 has no line\" and \"K4 has no line\". Not run by the child: the integration test \"a fix round needs a line for each finding\" of tests/integration/agent-calls.test.ts, which the lane reports as passed at 7f561b79 (exit 3 of the real gate, no gate command run)."
      }
    }
  ]
}
---
# Read the diff of each edit before the commit and before the report

## What happened

Five incidents in three builds. In Task 1 of #262, a task added one paragraph at the end of the section "Verify gate" of `AGENTS.md`. The exact-string edit used the next heading line, `## General text`, as the end of its old text, and the new text did not keep that line. The implementer checked only `git status`, and committed. The task review found that the heading was gone and that a double blank line remained. The fix restored the heading.

In Task 4 of #265, the implementer described a kept sentence of `engine/board/README.md` as "one sentence with no link or code", but the committed text had two links and a full restatement. In fix round 1, the same implementer reported two findings as fixed, but the fix commit had no hunk for them: the three bullets were unchanged. It later reported the cause: the edit shared one shell call with `git add`, the worktree guard refused the whole call, and it committed and reported from its plan. In Task 6 of the same build, another implementer's append of a kept paragraph was refused by the same guard; the first shorten commit dropped the paragraph, and the implementer found the hunk only because it read the diff before its report.

In Task 10 of #546, the second attempt changed only `DESIGN.md` (f2b8aa49). Its report called the line wrapping and the tile padding done. The review measured 14 added lines over 110 characters. The document gave the tile a padding of 20px, and `throughput.tsx` has other paddings at lines 69 and 76. d5862a46 repaired both items.

The verify gate passed in the four incidents of #262 and #265. The task reviews found three of them, and the diff read found the Task 6 incident. The task review found the incident of #546.

## Root cause

Inferred, not observed by the coordinator: in #262, the old text of the edit included a neighbouring line as an anchor, and the new text dropped it; in #265, a refused step of a command chain was read as done, so a report or a commit described the planned text, not the committed text. In each case no diff of the edited file was read before the commit or the report. Uncertain: whether the first #265 incident (the wrong description of a kept sentence) has the same cause, and whether another diff tool would have shown the #262 deletion to its implementer. No gate reads these sentences or the heading list of `AGENTS.md`, so only a review or a diff read compares the result with the intended change.

For #546, inferred: the implementer ran no check of the two items after its last edit. The fix had hunks in the document, so a hunk alone did not show that the whole item held.

## Anti-pattern

```text
old_string: "<last line of the section>\n\n## Next heading"
new_string: "<last line of the section>\n\n<new paragraph>\n"
```

```text
edit-command && git add <file>   # the guard refuses the whole call; the report says "fixed"
```

## Fix

Proposed prevention, as text: make each file edit in a call of its own, and treat a refused call as one that ran nothing. Before the commit of a change that edits a tracked document, read `git diff <base> -- <file>` and account for each removed line. Before a report claims a fix or describes committed text, read `git diff <fix base>..HEAD -- <file>` and name for each finding the hunk that holds its edit. The Task 6 incident of #265 shows that the diff read catches the mistake.

Proposed structural follow-up, which needs separate authorization: the coordinator checks before the scoped re-review that each finding marked fixed names a file and line inside a hunk of the fix diff, and refuses the report when one does not. The rest stays text: which removed lines are intended, and which hunk fixes which finding, need judgment, and the gate cannot tell an intended deletion of a heading from an unintended one.

After #546, proposed as text: the repair report gives, for each item, the command or the line that shows the item after the last edit. The verify gate does not check the wrap of `DESIGN.md`. The hunk check above does not reject this incident, because a hunk shows an edit and not its result.

Enforced since #646 for one part: in a fix round of a plan task, `dispatch gate` exits 3 before the gate command when a finding has no valid line in the report. It refuses also a line whose place is in no hunk of the fix diff. This check replaces the coordinator check that the paragraphs above propose. These parts stay text: whether the hunk fixes the finding (#546), whether a reason after `no hunk, because` is true, which removed lines are intended (#262, and Task 6 of #265), and whether a description of committed text is right (Task 4 of #265). The inline flow and the tasks `final`, `verify-<k>`, and `land-<k>` also have no such check.

## Detection signature

A document diff with a removed heading or other removed line that the task did not ask for; a double blank line where a heading was; a fix report that marks a finding fixed while `git diff <fix base>..HEAD` has no hunk at the cited lines; a re-review verdict NOT ADDRESSED for a finding that the report called fixed; a refused shell call before a commit.

## Rule

Applies when a task, a repair, or a fix edits a tracked document (Markdown, a skill, a module, an ADR, `AGENTS.md`), in particular with an exact-string replace whose old text includes a line outside the intended change or with a shell command; and when an implementer or a fixer reports a finding as fixed or describes text that it committed. Action: make each file edit in a call of its own, and treat a refused call as one that ran nothing. Before the commit, read `git diff <base> -- <file>` for each edited document, and confirm that each removed line is one that the task removes. Before the report, read the diff of the fix commit for each edited file, write for each finding the file and the line of the hunk that holds its edit, and describe committed text only from the file at the commit. After the last edit, run one check for each item that the report calls done: a command for a measurable item, or a read of the committed line and of its source line. Put the result beside the item. Check: the task report names the diff command for each edited document; the diff shows no removed line that the task did not ask for; each finding marked fixed names a hunk that `git diff <fix base>..HEAD` shows; each item called done has its result, taken from the committed bytes; and each description of committed text matches `git show HEAD:<file>` at the cited lines.
