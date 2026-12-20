---
{
  "schema": 1,
  "name": "open-each-capture-before-a-claim-about-its-screen",
  "description": "A design review reported no drift between five screens, but its five captures of each size were one image of the screen Throughput; the session found it when it opened the files",
  "tags": [
    "ui",
    "e2e",
    "false-negative"
  ],
  "date": "2026-12-20",
  "status": "active",
  "source": "The implement session of #542 on Claude Code, Task 9 (the design review), 2026-12-20",
  "incidents": [
    {
      "id": "233d1d73-4dbb-4360-9734-a3d960035506",
      "date": "2026-12-20",
      "action": "The child of the design review wrote captures named home, board, coordinator, control, and throughput, and reported \"No drift found\" for the five screens.",
      "expected": "Each capture shows the screen that its name states, and a claim about a screen rests on a capture of that screen.",
      "observed": "The five files of each size have one checksum, and the opened files show the screen Throughput.",
      "source": {
        "kind": "tool-output",
        "excerpt": "shasum of captures/design-review: home-1440, board-1440, coordinator-1440, control-1440, and throughput-1440 are all cd9816038148cd6346737478df553400dd852fc0; the five 375 files are all 4f148888612435010611698e8c3685bd71c61675.",
        "reference": "https://github.com/ddinkov10/celetis/issues/542"
      },
      "inference": "Inference: the capture script wrote each file after its last navigation, or its navigation did not change the area. The cause in the script was not examined.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "6a1f23f3c428a72d10c42e4b462774a4bd194b92"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "d5e556fa-cf47-4563-9666-238e9d8c8524",
      "requestDigest": "eca9564cb0379db9690d1130ddb43addf7c8e8bb15cb823c5c67bb62d30c1315",
      "date": "2026-12-20",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #542; claude child opus/high\n\nEdit (reviewer rule: approve a proposal after a correction of its text, and keep an inferred cause apart from the facts). The evidence is the recorded checksums and the opened files. The capture files no longer exist in the lane, so the reviewer did not repeat the checksums. The description stated a cause that the incident marks as not examined; the edited description gives only the observed facts. `design/review.md`, \"The other screens\", orders the command `shot`, which gives no read in the page before the file; the edited rule takes the opened file as the evidence there. It also lets two states that look the same have one checksum when the report shows the reason from the page. No active lesson states this rule: scan-the-changed-ui-state-not-a-fresh-load covers page scanners, and derive-fixture-state-from-real-producers covers the state of a fixture before a case, not the read of the written files.",
      "related": [
        "open-each-capture-before-a-claim-about-its-screen"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "A capture helper that refuses two names with one checksum needs separate authorization; this review changes lesson data only."
      }
    }
  ]
}
---
# Open each capture before a claim about its screen

## What happened

The design review of #542 took captures of five screens at two sizes and reported no drift between them. The five files of each size were one image: each showed the screen Throughput. The session found it when it opened the files, and the review went back to the child.

## Root cause

Inference: the capture script did not check which screen the page showed, and the review read its own script output in place of the files. The exact cause in the script is uncertain.

## Fix

Proposed prevention (text): check the shown screen in the page before each capture when the tool permits it, compare the checksums, and open each file. A structural follow-up needs separate authorization: a capture helper that refuses two names with one checksum.

## Detection signature

Two capture files of different screens have the same checksum.

## Rule

Applies when a check or a review uses captures of more than one screen or state. Action: before each capture that a browser session makes, assert in the page that the named screen or state shows. A command that loads a URL and writes the file (for example `shot` of `impeccable`) gives no such read, so its opened file is the evidence. After the captures, compare the checksums and open each file before a claim about its screen. Check: the report names for each opened file the screen or the state that it shows, equal to its name. Two files of different states with one checksum are no evidence, unless the report shows from the page that both states look the same.

## Related lessons

[[scan-the-changed-ui-state-not-a-fresh-load]]
[[derive-fixture-state-from-real-producers]]
