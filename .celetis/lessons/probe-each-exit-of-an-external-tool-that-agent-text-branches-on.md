---
{
  "schema": 1,
  "name": "probe-each-exit-of-an-external-tool-that-agent-text-branches-on",
  "description": "The motion pass of #441 said that motion-capture writes frames of a sign-in page; a probe showed exit 1 and no frames, so one failed motion had no act",
  "tags": [
    "process",
    "false-negative"
  ],
  "date": "2026-12-03",
  "status": "active",
  "source": "agent: final whole-branch review of #441 (inline implement session), reviewer probe confirmed by the session",
  "incidents": [
    {
      "id": "890b45f4-2a08-4f71-9907-5fcc9970c377",
      "date": "2026-12-03",
      "action": "The plan and the build of #441 wrote \"a motion whose frames show a sign-in page\" as a no-capture case of the motion pass in plugins/celetis/references/procedures/design.md",
      "expected": "Each no-capture case of the text matches the observed outcome of motion-capture, so that a failed capture of one motion has an act",
      "observed": "motion-capture on a sign-in fixture exited 1 with no frames; the text had no case for a non-zero exit of one motion",
      "source": {
        "kind": "tool-output",
        "excerpt": "impeccable 4.13.1: motion-capture file:///<fixture>/signin.html --click #t --region #box --out-dir <dir> -> \"Motion capture: Capture region not found\", exit 1",
        "reference": "https://github.com/ddinkov10/celetis/issues/441"
      },
      "inference": "The premise came from a source read and a passing probe; no failure case was probed. Uncertain whether a carried lesson would have caught it.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "6c4cc61"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "ae391586-74f8-4116-8b33-9d42ddab418d",
      "requestDigest": "f9f9e4fcfdd8fbd763d77b13919ca73f9d8db7a263b8013dbeb1a6f58c9af0ed",
      "date": "2026-12-03",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #441; claude child opus/high\n\nEdit (reviewer rules): the proposal has observed tool-output evidence (motion-capture of impeccable 4.13.1 on a sign-in fixture exited 1 with \"Motion capture: Capture region not found\" and wrote no frame, and the lane fix 4e1e941 adds the act for a non-zero exit). Its rule states applicability, action, and check, keeps the inference labeled, widens no permission, weakens no check or gate, adds no network or credential act, and contradicts no instruction, skill, or principle. No live or historical lesson states the same rule: observe-a-tui-start-behavior-with-the-tui-before-a-plan-builds-on-it covers a TUI start behavior, take-a-native-result-shape-from-a-recorded-real-call a native result shape, state-the-limits-of-a-check-from-a-probe-of-its-configuration the limits of a configured check, and state-the-act-of-each-new-code-of-a-moved-site a moved exit site; none holds its incident. Edit: the rule required a probe of every branch, which some outcomes (for example a server fault) cannot get from a safe probe input; the edited rule labels such a branch unverified with its missing probe, as the TUI start lesson does, so the rule can always be followed.",
      "related": [
        "probe-each-exit-of-an-external-tool-that-agent-text-branches-on"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text: which outcomes of an external tool a branch needs is a judgment of the plan."
      }
    }
  ]
}
---
# Probe each exit of an external tool before agent text branches on it

## What happened

The spec and plan of #441 (2026-12-03) wrote the motion pass of `design.md` with the premise that `motion-capture` of `impeccable` 4.13.1 writes frames of a sign-in page when the page asks for a sign-in. The plan probed only one passing run (exit 0, nine frames). The build copied the premise into "A motion with no capture": "a motion whose frames show a sign-in page". The final whole-branch review probed the verb on a sign-in fixture: it exited 1 with `Motion capture: Capture region not found` and wrote no frame. A wrong selector and a page that does not rest give the same kind of exit 1. So the text gave no act for one motion whose capture failed.

## Root cause

Inferred: the plan took the failure behavior of the tool from a reading of its source and from the passing probe, not from a probe of each failure case that the text branches on. Two fresh-reader audits read the text against the spec and the skill files, not against a run, so they did not catch it. Alternative: the reviewer focus named the case, but as a premise to keep, not as a claim to probe.

## Fix

Proposed: when a plan writes agent text that branches on the outcome of an external tool, the plan probes each branch input (each failure case too) and quotes the exit code and the output line in its external facts. The rule stays text, because which outcomes a branch needs is a judgment of the plan.

## Rule

Applies when agent text names an act for an outcome of an external tool (an exit code, an output line, a written file), also a failure case. Action: before the text is written, run the tool on a probe input for each outcome that the text branches on, and write the branch from the observed exit code and line, quoted. When no safe probe input can produce an outcome, label that branch unverified in the external facts of the plan and name the missing probe. Check: each branch of the text names an outcome that a recorded probe produced, or is labeled unverified with its missing probe, and no branch rests on an unlabeled premise.

## Related lessons

[[state-the-limits-of-a-check-from-a-probe-of-its-configuration]]
[[read-the-base-source-before-a-brief-states-the-old-behavior]]
