---
{
  "schema": 1,
  "name": "a-scan-with-no-output-of-its-own-form-has-no-result",
  "description": "The Task 1 text of #475 read an in-page scan with no detect.js message as an empty result; a reading probe found that a scan that did not run could pass Verify",
  "tags": [
    "false-negative",
    "ui",
    "test"
  ],
  "date": "2026-12-09",
  "status": "active",
  "source": "implement session of #475, task review of Task 1, 2026-12-09",
  "incidents": [
    {
      "id": "96bb4537-340b-44cf-82b5-9276220ef634",
      "date": "2026-12-09",
      "action": "The Task 1 text of design/review.md (\"The in-page scan of a state\" and \"The detect scenario\") took the rule ids from the detect.js console lines and passed a state whose result was empty, with no case for a scan that printed no line of its own form.",
      "expected": "A scan with no header line and no clean line of the tool (a failed preflight, a skipped injection, no message) has no result, and the state has no PASS, as an exit 1 of a URL scan.",
      "observed": "The task reviewer ran claude -p --plugin-dir <lane>/plugins/celetis (claude-opus-5-5) on lane commit 4fbd1b39 with a failed preflight and no detect.js message; the reader answered: \"No line maps a failed preflight to a verdict. A literal reading gives a false PASS.\" Fixed in acf86615.",
      "source": {
        "kind": "tool-output",
        "excerpt": "No line maps a failed preflight to a verdict. A literal reading gives a false PASS.",
        "reference": "https://github.com/ddinkov10/celetis/issues/475#issuecomment-7568035236"
      },
      "inference": "Probable cause: the text handled the exit code of a URL scan (exit 1: not scanned) but treated the console channel as a list of findings with no form for \"not scanned\". critique.md of impeccable says to report an empty result never as clean; the Task 1 text did not carry that. Uncertain.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "acf86615c153a3a3f8307038fb6c33f8c8bcba6e"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "56eec2fb-7449-4d29-a765-0eecc46218f4",
      "requestDigest": "545f5d210dce1b2e35d7160fa0ac487bd7491dcc86cf123a139f29cf2a3b52c5",
      "date": "2026-12-10",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #474; claude child opus/high\n\nEdit, then approve (reviewer rules): the incident holds observed tool output (a headless claude -p reader on lane commit 4fbd1b39 with a failed preflight and no detect.js message answered \"No line maps a failed preflight to a verdict. A literal reading gives a false PASS.\"), and commit acf86615 of the lane of #475 gives such a scan no result and the state no PASS. The rule states applicability, action, and check; it adds a reading probe, widens no permission, weakens no check or gate, and adds no network or credential act. It agrees with reference/critique.md of impeccable, which says to report an empty result never as clean. No live or historical lesson holds its incident or states its rule: classify-tool-output-by-the-forms-that-the-tool-writes covers which line forms to accept, scan-the-changed-ui-state-not-a-fresh-load covers which state a scan reaches, and probe-each-exit-of-an-external-tool-that-agent-text-branches-on covers outcomes that a command reports, not the absence of any output of the tool. The edit corrects only the description: the evidence is a reading probe of the text, not a Verify run that passed. The inferred cause stays labeled as uncertain.",
      "related": [
        "a-scan-with-no-output-of-its-own-form-has-no-result"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "Each rule of agent text that passes on no findings from a channel with no exit code could name the line form that proves that the scan ran. This structural work needs separate authorization; this review changes lesson data only."
      }
    }
  ]
}
---
# A scan with no output of its own form has no result

## What happened

The Task 1 text of #475 read the findings of an in-page scan from the `detect.js` console lines. A state passed when its result was empty. No case covered a scan that printed no line of its own form. A reading probe on the host, with a failed preflight and no `detect.js` message, found that a literal reading gives a false PASS. The fix (acf86615) gives such a scan no result and the state no PASS.

## Root cause

Inference: the text kept the exit 1 of a URL scan (not scanned), but it read the console channel only as a list of findings. `critique.md` of `impeccable` says to report an empty result never as clean, and the text did not carry that. Uncertain.

## Fix

Proposed, text only: each rule that passes on "no findings" from a channel with no exit code names the form that proves that the scan ran (a header line or the clean line of the tool). It gives the absence of that form no result. Judgment stays: each tool has its own forms.

## Rule

Applies when agent text decides a pass from the findings that a tool prints on a channel with no exit code (console lines, a log). Action: name the line form that proves that the scan ran, and give a scan with no such line no result, not a pass. Check: a reading probe with a failed or skipped scan gives "no result", not PASS.

## Related lessons

[[classify-tool-output-by-the-forms-that-the-tool-writes]]
[[scan-the-changed-ui-state-not-a-fresh-load]]
