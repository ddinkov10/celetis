---
{
  "schema": 1,
  "name": "keep-a-scratch-fixture-clone-outside-the-lane-tree",
  "description": "A scratch fixture clone in a git-ignored folder inside the lane made the verify gate fail in Biome",
  "tags": [
    "build",
    "test",
    "process"
  ],
  "date": "2026-12-09",
  "status": "active",
  "source": "The implement session of #468 on Claude Code, Task 5 gate, 2026-12-09",
  "incidents": [
    {
      "id": "7f3c1e2a-5b8d-4c6e-9a1f-2d4b6c8e0a13",
      "date": "2026-12-09",
      "action": "The coordinator's implementer brief for Task 5 said to keep the probe and its output in the plan workspace .superpowers/sdd/468/task-5-probe/, inside the lane tree (git-ignored). The implementer made the step 5 scratch clone of the lane there (task-5-probe/fixture/).",
      "expected": "The scratch clone of a whole-gate fixture lies outside the lane tree, as the plan step said (\"In a scratch clone of the lane\" / \"a scratch Bun script outside the lane\"), so the lane gate reads only the lane.",
      "observed": "The coordinator's gate run on the lane gave verify: FAIL in Biome: the nested biome.jsonc of the clone. After the clone moved to the session scratchpad outside the lane, the same commit gave verify: PASS with no tracked change.",
      "source": {
        "kind": "tool-output",
        "excerpt": ".superpowers/sdd/468/task-5-probe/fixture/biome.jsonc configuration — × Found a nested root configuration, but there's already a root configuration. … FAIL: biome (exit 1) … verify: FAIL",
        "reference": "ddinkov10/celetis#468, Task 5 gate"
      },
      "inference": "Inferred: Biome discovers configuration files under git-ignored folders of the lane, so an ignored folder does not isolate a copy of the repository. Uncertain: whether other jobs of the gate (tsc) also read such a copy. The related lesson give-browser-tool-output-files-a-path-outside-the-lane allows 'outside the lane or in an ignored folder' for output files; a whole clone differs from an output file.",
      "diagnosis": [
        "wrong-or-incomplete-rule"
      ],
      "revision": "a4e3e564a34dce090b76f4dfcddc3294a0f91267",
      "brief": "Task 5 dispatch: 'Keep the probe script and its output in .superpowers/sdd/468/task-5-probe/'",
      "lesson": {
        "name": "give-browser-tool-output-files-a-path-outside-the-lane",
        "revision": "4c6c01818461ed1b0ba0030343cdb02936f6d452",
        "digest": "2f5c287a56093412eb2bb524446a4f63c3f591c2fa9062717f335c844dfb9c74"
      }
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "20bec23b-94c1-4794-a5dc-223b5770dddf",
      "requestDigest": "03a37e134dad67847b6b57186f7f9210e8ef3a86d8b840363cedfb1b70a2faae",
      "date": "2026-12-09",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #468; claude child opus/high\n\nEdit (reviewer rules: approve after an edit). The proposal has observed tool-output evidence (verify: FAIL in Biome on the nested biome.jsonc of the clone, then verify: PASS on the same commit after the clone moved out of the lane). Its rule states applicability, action, and check; it widens no permission, weakens no check or gate, adds no network or credential act, and contradicts no instruction or principle: plugins/celetis/references/procedures/ui/captures.md already puts a scratch worktree outside the lane. No active or historical lesson holds its incident or states the same rule. The edit keeps the observed facts apart from the inferred cause in Root cause (the gate passes Biome a list of tracked files, and biome.jsonc has no vcs section, both observed in the lane), and limits the Rule to copies of the project, so that it does not contradict the active lessons name-an-evidence-folder-that-a-worktree-isolated-child-can-write and give-browser-tool-output-files-a-path-outside-the-lane, which allow evidence and output files in an ignored folder of the lane.",
      "related": [
        "keep-a-scratch-fixture-clone-outside-the-lane-tree"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "A structural follow-up needs separate authorization: the gate refuses a nested repository or a nested biome.jsonc under the lane with a line that names its path."
      }
    }
  ]
}
---
# Keep a scratch fixture clone outside the lane tree

## What happened

Tool output: in the build of #468, the brief of Task 5 put the probe folder in the plan workspace `.superpowers/sdd/468/`, which is a git-ignored folder inside the lane. The implementer made a scratch clone of the lane there for a whole-gate fixture. The next gate run on the lane gave `verify: FAIL`: Biome found the nested `biome.jsonc` of the clone ("Found a nested root configuration"). After the clone moved outside the lane, the same commit passed.

## Root cause

Observed in the lane: the gate passes Biome a list of tracked files (`scripts/verify.ts`), and the root `biome.jsonc` has no `vcs` section. Inferred: Biome looks for nested configuration files in the project tree apart from that list, also in git-ignored folders, and the coordinator treated a git-ignored folder as outside the gate. Uncertain: which other jobs of the gate read such a copy.

## Fix

Proposed prevention, not proven enforcement: a brief puts each scratch clone, fixture repository, or copy of the project outside the lane tree, for example in the session scratch folder. A structural follow-up, which needs separate authorization: the gate refuses a nested repository or a nested `biome.jsonc` under the lane with a line that names its path. The rule stays text until then.

## Detection signature

`Found a nested root configuration, but there's already a root configuration.` under a path in a git-ignored folder of the lane.

## Rule

Applies when a brief or a step makes a scratch clone, a fixture repository, or another copy of the project. Action: put the copy outside the lane tree, in a scratch folder that the host lets the session write, not in a git-ignored folder of the lane. Evidence files, probe scripts, and tool output can stay in an ignored folder of the lane, as the related lessons allow. Check: the path of each copy does not start with the lane path.

## Related lessons

- [[give-browser-tool-output-files-a-path-outside-the-lane]]
- [[name-an-evidence-folder-that-a-worktree-isolated-child-can-write]]
