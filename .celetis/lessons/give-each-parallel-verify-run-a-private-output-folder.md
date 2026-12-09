---
{
  "schema": 1,
  "name": "give-each-parallel-verify-run-a-private-output-folder",
  "description": "Four Verify runs of #473 shared one output folder with their transcripts, and a Claude Code run read the procedure text from the transcript of a parallel OpenCode run",
  "tags": [
    "test",
    "false-positive",
    "process",
    "e2e"
  ],
  "date": "2026-12-09",
  "status": "active",
  "source": "The verify session of #473 on Claude Code, Verify V1 and V2, 2026-12-09",
  "incidents": [
    {
      "id": "07aff3a3-dd3b-4d91-add8-494c775aa2ea",
      "date": "2026-12-09",
      "action": "The verify session of #473 ran V1 and V2 on Claude Code and OpenCode in parallel, with each output file and each stream transcript in one shared folder that the Claude Code runs could write (--add-dir).",
      "expected": "Each run reads only the fixture product, the procedure under test, and its host files, so its result shows the behavior of the text.",
      "observed": "The first V2 Claude Code run could not read the procedure file, then ran grep on V2-opencode.jsonl in the shared folder, saved the procedure text from that transcript, and wrote its section from it. The run was void; the rerun used one output folder for each run and the transcripts in another folder.",
      "source": {
        "kind": "tool-output",
        "excerpt": "Bash grep -o '\"output\":\"...\"' V2-opencode.jsonl | grep 'component-research.md, lines' > .../out/procedure-raw.txt",
        "reference": "Claude session f58dc920-3714-41c5-883f-99fea6ddc989; runtime verification comment of ddinkov10/celetis#473"
      },
      "inference": "The shared folder gave the run a second source of the text under test and the results of another run. A run that cannot read its input searches the folders that it can reach.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "4e0bd4c06819e03d21780154cbd0b98679e786df"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "ab55073c-151b-4fb7-84ef-9a39e6b283fe",
      "requestDigest": "e51cb9e77600089a717f9d7985521029f9b5748f292db9d431ec0315dd1f2f6e",
      "date": "2026-12-09",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #473; claude child opus/high\n\nApprove (reviewer rules: no rule rejects, merges, replaces, or skips it). The proposal has observed tool-output evidence (the transcript of the first V2 Claude Code run of #473 ran grep on V2-opencode.jsonl in the shared folder and used the procedure text from it; the run was void and the rerun used one output folder for each run). Its rule states applicability (parallel host sessions in Verify), action (a private output folder for each run, each transcript outside it), and check (no transcript of a run names a file of another run). It widens no permission, weakens no check, adds no network or credential act, and contradicts no instruction, skill, or principle. No active lesson states the same rule: keep-child-verification-prompts-independent keeps the task text of a child neutral, and name-an-evidence-folder-that-a-worktree-isolated-child-can-write is about a writable evidence folder, not about separation between parallel runs. The text already keeps the inferred cause apart from the observed facts.",
      "related": [
        "give-each-parallel-verify-run-a-private-output-folder"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "No structural follow-up is part of this decision."
      }
    }
  ]
}
---
# Give each parallel Verify run a private output folder

## What happened

Four Verify runs of #473 wrote their outputs and their stream transcripts into one folder. A Claude Code run that could not read the procedure file found the text in the transcript of a parallel OpenCode run and used it. Its result was void.

## Root cause

The output folder of a run held the transcripts and the results of other runs. Inference: a session that lacks an input searches each folder that it can reach.

## Fix

Proposed: give each run its own empty output folder, and keep the transcripts and the other results outside every folder that a run can read or write. This stays text: the folders depend on the fixture of each plan.

## Detection signature

A transcript reads a file of another run, for example another `.jsonl` or another output file.

## Rule

When Verify runs host sessions in parallel, give each run a private output folder and keep each transcript outside it. Check: the transcript of each run names no file of another run.

## Related lessons

[[keep-child-verification-prompts-independent]]
