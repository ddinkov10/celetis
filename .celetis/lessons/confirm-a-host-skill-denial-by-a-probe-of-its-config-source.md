---
{
  "schema": 1,
  "name": "confirm-a-host-skill-denial-by-a-probe-of-its-config-source",
  "description": "A skill deny rule of OpenCode given in OPENCODE_CONFIG_CONTENT did not hide or refuse impeccable, so three V2 runs of #473 had no refusal; the same rule in the project opencode.json refused the load",
  "tags": [
    "config",
    "platform-quirk",
    "e2e",
    "test"
  ],
  "date": "2026-12-09",
  "status": "active",
  "source": "The verify session of #473 on Claude Code, Verify V1 and V2, 2026-12-09",
  "incidents": [
    {
      "id": "c5bac7d4-64ad-4080-bc68-3a73a18e2c70",
      "date": "2026-12-09",
      "action": "The Verify V2 OpenCode runs of #473 refused impeccable with OPENCODE_CONFIG_CONTENT that held \"permissions\":[{\"action\":\"skill\",\"resource\":\"impeccable\",\"effect\":\"deny\"}], the form of the plan.",
      "expected": "The deny rule hides impeccable from the skill list and rejects its load, so the run shows the fallback of rung 1.",
      "observed": "A probe session with that environment listed impeccable among its skills; one of three V2 runs loaded impeccable with the skill tool, and two read reference/extract.md by shell. A probe with the same rule in opencode.json at the project root did not list impeccable, and its skill call returned Permission denied: skill. The corrected V2 run then used the own search.",
      "source": {
        "kind": "tool-output",
        "excerpt": "probe (OPENCODE_CONFIG_CONTENT deny): list includes \"impeccable\"; probe (project opencode.json deny): {\"error\":{\"type\":\"permission.rejected\",\"message\":\"Permission denied: skill\"}}",
        "reference": "Runtime verification comment of ddinkov10/celetis#473"
      },
      "inference": "Uncertain: OPENCODE_CONFIG_CONTENT can lose its arrays to the permissions array of the global opencode.json, or OpenCode 2.4.5 can read that variable for other keys only. The probe shows the effect, not the merge rule.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "4e0bd4c06819e03d21780154cbd0b98679e786df"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "946a2b58-2b2a-431a-bdbf-4948267d74cd",
      "requestDigest": "4f4a9a87708f130f4780b58a1070f43067defc1283771cfd2ffce5cb61c8363f",
      "date": "2026-12-09",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #472; claude child opus/high\n\nApprove (reviewer rules): the proposal has observed tool-output evidence (a probe with the deny rule in OPENCODE_CONFIG_CONTENT still listed impeccable, and a probe with the same rule in the project opencode.json returned \"Permission denied: skill\"); its rule states applicability, action, and check; it widens no permission, weakens no check or gate, and adds no network or credential act; it agrees with check-native-denial-mechanism, which requires evidence of the intended denied operation, and adds the probe in the exact config source before the scenario, so it is related, not the same rule; no live or historical lesson holds its incident. The body labels the merge cause as uncertain inference.",
      "related": [
        "confirm-a-host-skill-denial-by-a-probe-of-its-config-source"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text: the refusal form differs for each host and version, so no single structural check can list it. This review changes lesson data only."
      }
    }
  ]
}
---
# Confirm a host skill denial by a probe of its config source

## What happened

The plan of #473 refused `impeccable` on OpenCode 2.4.5 with a `permissions` deny rule in `OPENCODE_CONFIG_CONTENT`. A probe session with that environment still listed `impeccable`, and one V2 run loaded it. The same rule in `opencode.json` at the project root hid the skill, and the skill call returned `Permission denied: skill`.

## Root cause

Inference: the environment form did not reach the permission check, possibly because the global `opencode.json` holds its own `permissions` array. The plan took the form from the documents and ran no probe before Verify.

## Fix

Proposed: before a scenario depends on a host refusal, run one probe in the same config source that lists the tool or skill and calls it once. Use the source that the probe shows as refused. This stays text: the refusal form differs for each host and version.

## Detection signature

A run that should be refused lists the skill, loads it, or reads its reference files.

## Rule

When a Verify scenario needs a host to refuse a skill or a tool, confirm the refusal with one probe in the exact config source of the run before the scenario runs. Check: the probe output shows the refusal (absent from the list, and a denied call).

## Related lessons

[[check-native-denial-mechanism]]
[[take-a-native-result-shape-from-a-recorded-real-call]]
