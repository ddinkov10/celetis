---
{
  "schema": 1,
  "name": "run-each-browser-test-that-a-trunk-merge-brings-onto-a-changed-screen",
  "description": "A trunk merge during the build of #577 brought a browser test that asserted the old card, and no task ran it, so the step verify failed on it",
  "tags": [
    "process",
    "test",
    "e2e",
    "git"
  ],
  "date": "2026-12-28",
  "status": "active",
  "source": "The verify session of #577 on Claude Code, 2026-12-28",
  "incidents": [
    {
      "id": "2ed14c63-5556-49db-aeb5-e3eb5cb48bd3",
      "date": "2026-12-28",
      "action": "The build of #577 changed the card of the Agents board (ff02415a) and later merged origin/main (d7daf99d), which brought tests/browser/quick.test.ts of #513. The merge had no conflict. No task of the build ran that file.",
      "expected": "A browser test that a trunk merge brings in and that opens a screen that the lane changed runs in the lane after the merge, and the lane adapts it or its page in the build.",
      "observed": "The full browser run of the step verify at 2130a15c had 194 passed and 1 failed: quick.test.ts asserted the bolt icon and the text \"Next: quick\" on the card, which the spec of #577 removes from the card.",
      "source": {
        "kind": "tool-output",
        "excerpt": "198:  ✘  195 [desktop] › tests/browser/quick.test.ts:20:1 › a quick card shows the bolt and its manual step (15.3s)\n199-\n200-\n201:  1) [desktop] › tests/browser/quick.test.ts:20:1 › a quick card shows the bolt and its manual step \n202-\n203-    Error: expect(locator).toBeVisible() failed\n204-\n205-    Locator: getByRole('article', { name: 'show a card on the board', exact: true }).locator('path[d=\"M8.75 2 3 9.1h4.6L7.25 14 13 6.9H8.4Z\"]')\n206-    Expected: visible\n207-    Timeout: 15000ms\n208-    Error: element(s) not found\n209-\n210-    Call log:\n211-      - Expect \"toBeVisible\" getByRole('article', { name: 'show a card on the board', exact: true }).locator('path[d=\"M8.75 2 3 9.1h4.6L7.25 14 13 6.9H8.4Z\"]') with timeout 15000ms\n212-      - waiting for getByRole('article', { name: 'show a card on the board', exact: true }).locator('path[d=\"M8.75 2 3 9.1h4.6L7.25 14 13 6.9H8.4Z\"]')\n213-\n",
        "reference": "Runtime verification comment of ddinkov10/celetis#577"
      },
      "inference": "Inferred: the project rule for a build task runs the browser files that the plan names and the files that open a changed screen, and the plan is older than the merged file. A merge with no conflict makes no fix task, so no brief named the new file. Alternative: a session can also have seen the file and judged it out of scope; the build reports name no such judgment.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "2130a15c"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "1a4e9f76-fb27-476c-bee6-27f7fb961dd5",
      "requestDigest": "c3850f5669c9d603e9f4a4a91b838457b4703ee5e33ed1b42fab7670f521c0df",
      "date": "2026-12-28",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #577; claude child opus/high\n\nEdit (reviewer rules: no rule rejects, merges, replaces, or skips it after a correction of its facts and of the scope of its rule). The evidence is observed: the first full browser run of the step verify had 194 passed and 1 failed, on tests/browser/quick.test.ts, and the runtime verification comment on #577 records it. Correction by this review, first claimed by the session that wrote the proposal and then checked here: the proposal and its incident say that the merge d7daf99d had no conflict. That is false. `git merge-tree --write-tree d7daf99d^1 d7daf99d^2` lists conflicts in engine/board/README.md, engine/board/board.js, engine/board/page/board/actions.ts, engine/board/page/board/card.tsx, engine/board/page/inbox/issues.tsx, and tests/browser/cards.test.ts. Only tests/browser/quick.test.ts itself came in with no conflict. The body now says this; the incident stays unchanged. The body also adds that 20960baf changed the card after the merge, and that the brief of land-1 named only bring-back.test.ts while the merge 303697e4 changed quick.test.ts again. The rule is narrower than the proposal: it covers a task that resolves a conflict in the source of the changed screen or later changes that screen. The proposal ordered runs also after a merge that no such task follows. AGENTS.md, \"Verify gate\", gives browser runs to a task for the screens that the task changes and orders no run in each other case, and the full run of the step verify covers that merge. Not a merge into search-the-lane-text-for-each-fact-that-a-trunk-merge-changes: that rule covers sentences and decision records, and this rule covers browser test files; the lesson links it. No live or historical lesson holds the incident. The rule gives applicability, action, and check. It widens no permission, weakens no check, and adds no network or credential act.",
      "related": [
        "run-each-browser-test-that-a-trunk-merge-brings-onto-a-changed-screen"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "A check in `dispatch gate`, beside requireDecisionLines of engine/lib/handoff/handoff.ts: it refuses the report of a task when a merge since the last passed gate of the lane adds or changes a file of tests/browser/ and the report has no line for that file. It takes the files from Git, not from the report. Part that stays text: whether a test file opens a screen that the lane changed, because no map from a test file to its screen exists."
      }
    }
  ]
}
---
# Run each browser test that a trunk merge brings onto a changed screen

## What happened

The build of #577 changed the card of the Agents board. Later in the build, the trunk merge d7daf99d had conflicts in six files, among them `engine/board/page/board/card.tsx` and `tests/browser/cards.test.ts`. The same merge added `tests/browser/quick.test.ts` with no conflict in that file. The new test asserted the old card.

A later commit of the build (20960baf) changed the card again, and the build did not run the new test. A second trunk merge, of the fix task `land-1`, changed the test file again. The brief of that task named one other browser test file. The full browser run of the step `verify` then failed on the new test, and the fix needed a new task with its own gate and review.

## Root cause

Inference: the list of browser files of each task comes from the plan or the brief, and the plan is older than the merged file. A file that a merge adds with no conflict is not in the list of conflicts, so no brief named it. Uncertain: a session can have seen the file and left it out. The build folder of `implement` was gone at the review, so its reports could not settle this.

## Fix

Proposed prevention, a text rule. A check in code can cover a part: it can require a line in the task report for each browser test file that a merge brings in. Which screen a test opens stays a judgment, because no map from a test file to its screen exists.

## Detection signature

A browser test that no lane commit touched fails in the step `verify` on an element that the spec of the lane removes.

## Rule

Applies when a lane that changed a screen merged the trunk before its full browser run, and a task resolves a conflict in the source of that screen or later changes that screen. Action: list the browser test files that the merge adds or changes, also those with no conflict (`git diff --name-only <merge>^1 <merge> -- <the browser test folder>`). Add each file that opens that screen to the files that the task runs, also when the plan or the brief does not name it. Adapt a test that asserts what the spec of the lane removed, and keep its subject. With no such task, this rule orders no extra run: the full browser run of the step `verify` covers the merge. Check: the task report names each such file with its result, or says that the merge brought none.

## Related lessons

[[search-the-lane-text-for-each-fact-that-a-trunk-merge-changes]]
