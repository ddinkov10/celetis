---
{
  "schema": 1,
  "name": "separate-the-fixture-project-from-the-test-home",
  "description": "A probe named a fixture project home, which is also the private HOME of the lab, so a user skill appeared to be a project skill",
  "tags": [
    "test",
    "config"
  ],
  "date": "2026-12-13",
  "status": "active",
  "source": "#495 Task 2 fixture check",
  "incidents": [
    {
      "id": "495-t2-probe-home",
      "date": "2026-12-12",
      "action": "Named the project home under the fixture, which also served as the private HOME.",
      "expected": "No project skill.",
      "observed": "The project provider appeared. The first correction changed cwd but missed git init.",
      "source": {
        "kind": "tool-output",
        "excerpt": "Installed or repaired hook manifests for: .agents. The first repair gave herdr-lab: refused: --cwd and exit 2.",
        "reference": "#495 Task 2 probe2.bad-fixture.ts and .log, probe2.init.log"
      },
      "inference": "The likely cause is the path collision.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "4ec4139b1dfc9cda32ff19027549ffbd648c8722"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "98b4f5bc-ccda-44e2-be3e-4e4f96b2804d",
      "requestDigest": "343f6035184acea00c9d14da73ccada3c5644c12af81bd50b2a644cc28d390d3",
      "date": "2026-12-13",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #510; claude child opus/high\n\nEdit first, then approve (reviewer rules). The evidence is observed and the retained probe files confirm it: probe2.bad-fixture.ts builds the project of the case home as <fixture>/home, which scripts/README.md gives as the private HOME of the lab; its log shows the project provider; and probe2.init.log shows the refusal of the lab with exit 2 after the first correction left the old name in git init. The correction gives the rule its applicability, action, and check, and records that the collision is observed in the probe source while the reason for the name stays labeled as inference. No live or historical lesson states the rule: give-a-probe-a-private-home-before-a-case-unsets-a-home-variable protects the real home from a fallback and does not cover a project that is the private home. The rule widens no permission, weakens no check, adds no network or credential act, and needs no Codex work or check, so it agrees with ADR-0146 of this repository. Incident evidence stays unchanged.",
      "related": [
        "separate-the-fixture-project-from-the-test-home"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "scripts/herdr-lab.ts could refuse a --cwd that is the private HOME of the lab, or a fixture probe could share one assertion of the two real paths. It needs separate authorization. This review changes lesson data only."
      }
    }
  ]
}
---
# Separate the fixture project from the test home

## What happened

The Task 2 probe of #495 made one fixture project for each case and named its folder after the case. The lab uses `<fixture>/home` as the private `HOME`. The case `home`, which tests a skill in the user scope only, thus used the private `HOME` as its project. The check expected no project skill, and the tool found the user skill as a project skill: "Installed or repaired hook manifests for: .agents." The first correction changed the project path of the commands to `<fixture>/project-<case>` and left the old relative name in `git init`. The folder did not exist, and the lab refused the next command: `herdr-lab: refused: --cwd <folder>: not under <fixture> or <root>`, exit 2. The second correction passed the same absolute path to `git init` and to each command.

## Root cause

Observed in the probe: the project path of the case `home` and the private `HOME` are the same folder. Inferred: the author took the case name as a free folder name and did not compare it with the folders that the lab makes. The first correction changed one of two places that built the path.

## Fix

Proposed prevention: keep one absolute project path for each case in one variable, use it for the initialization and for each command, and assert before the setup that its real path and the real path of `HOME` differ and that neither holds the other. No permanent guard exists.

## Detection signature

A case for the user scope reports a project provider, or a write under the project also appears under `HOME`. A folder refusal of the lab directly after a rename of a fixture path.

## Rule

Applies when a probe or a fixture tells user settings from project settings, or a user skill from a project skill. Action: give the project and the private `HOME` separate real paths, neither inside the other, and build the project path once for `git init`, the setup, and each command. Check: before the first case, an assertion compares the two real paths, and a control reads the provider in each scope and finds it only in the scope that the case sets.

## Related lessons

[[give-a-probe-a-private-home-before-a-case-unsets-a-home-variable]]
