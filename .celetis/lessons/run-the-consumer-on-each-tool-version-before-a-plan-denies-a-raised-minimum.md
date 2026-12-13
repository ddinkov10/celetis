---
{
  "schema": 1,
  "name": "run-the-consumer-on-each-tool-version-before-a-plan-denies-a-raised-minimum",
  "description": "The plan of #483 said that #497 raised no minimum version of Superpowers, because both versions hold the same files; the engine refuses each plan task with the older one",
  "tags": [
    "process",
    "config",
    "false-negative"
  ],
  "date": "2026-12-13",
  "status": "active",
  "source": "Build session of #483, Task 2 (agent observation in a lab)",
  "incidents": [
    {
      "id": "bfa9c2a8-80ef-4c32-9682-d105d91846be",
      "date": "2026-12-13",
      "action": "The plan session of #483 compared the file lists of Superpowers 7.0.2 and 7.1.0 and recorded \"So #497 raised no minimum version through these files\".",
      "expected": "An external fact about a supported tool version comes from a run of the consumer with that version.",
      "observed": "In a lab, dispatch next of a plan task exits 3 with Superpowers 7.0.0, 7.0.1, and 7.0.2, and exits 0 with 7.1.0. The upgrade guide would have lacked that break.",
      "source": {
        "kind": "tool-output",
        "excerpt": "7.0.2: exit 3, \"the brief has no heading of Task 1 after its line of dashes\"; 7.1.0: ready, exit 0",
        "reference": "https://github.com/ddinkov10/celetis/issues/483"
      },
      "inference": "The probe checked that the script task-brief exists, not what it prints. The older script writes no plan header and no line of dashes. Alternative: the author read the older script and missed the output form.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "5439d74b701e4e2e3f0b76a2a7715822020e487d"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "8b1fd0e9-6675-4de6-859b-b177a4ec0e3a",
      "requestDigest": "7949e29b912c774b398bee3f229c48757d5254ed4a6f6ec6ad62b347747f5748",
      "date": "2026-12-13",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #483; claude child opus/high\n\nEdit under the reviewer rules: the proposal has observed tool-output evidence and states applicability, action, and check, and no rule rejects it. The review read the evidence again: the plan comment of #483 holds the external fact from the plugin cache, the build record of #483 corrects it with the lab results, engine/lib/handoff/plan.ts holds the quoted refusal line, and plugins/celetis/docs/upgrade-to-v4.md of the lane has the entry \"Superpowers before 7.1.0\". The edit corrects two parts of the text. The action told a session to run the consumer with an older version with no limit, which can add a download or a change of a real installation; the edit limits the run to a copy that the machine already holds, in temporary test data, and names each other version as an unverified premise, as docs-lookup.md (\"Unsettled facts\") does. The root cause mixed an observed fact with the inference and left out the alternative of the incident; the edit keeps them apart. Not a merge: derive-plan-oracle-values-from-real-producers covers the expected value of a check, probe-real-tool-semantics-behind-fakes covers the target of a faked call, and probe-each-exit-of-an-external-tool-that-agent-text-branches-on covers an outcome that agent text branches on; none covers a statement about the minimum version of a tool. No live or historical lesson holds the incident.",
      "related": [
        "run-the-consumer-on-each-tool-version-before-a-plan-denies-a-raised-minimum"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The proposal states that the rule stays text: the verify gate uses no installed plugin and no network, so no structural check is proposed."
      }
    }
  ]
}
---
# Run the consumer on each tool version before a plan denies a raised minimum

## What happened

The plan of #483 recorded as an external fact that #497 raised no minimum version of Superpowers. Its source was the plugin cache: 7.0.2 and 7.1.0 hold the same scripts and templates. In Task 2 a lab run of `dispatch next` with each version showed a refusal for 7.0.0, 7.0.1, and 7.0.2. Only 7.1.0 gives a ready dispatch.

## Root cause

Observed: the engine reads the plan header above a line of dashes in the brief that the script `task-brief` writes. The script of 7.1.0 writes both, and the older scripts do not.

Inferred, not proven: the plan session checked that the files exist in both versions, not the output that the engine parses. Alternative: the session read the older script and missed the difference of its output.

## Fix

Proposed prevention, not proven enforcement: run the consumer once with each older version that the statement covers, and record its exit. The run stays within the authorization of the task; a version that no local copy gives stays an open risk. No structural check exists: the gate uses no installed plugin and no network, so the rule stays text.

## Rule

Applies when a spec, a plan, or an upgrade document states that a change raises no minimum version of an outside tool, or that an older version still works. Action: run the command of the project that consumes the tool, with each older version that the statement covers and with the current version, and record the exit and the decisive line of each run. The presence of the same files in both versions is no evidence. Use a copy of the version that the machine already holds (for example a plugin cache) in temporary test data, and change no real installation. When a run needs a download, a login, or another act that the task does not already permit, do not make it: name that version as an unverified premise. Check: the external fact names the command, each version, and the result of each version, or names the version as unverified.

## Related lessons

[[probe-real-tool-semantics-behind-fakes]]
[[derive-plan-oracle-values-from-real-producers]]
