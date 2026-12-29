---
{
  "schema": 1,
  "name": "search-every-record-for-the-clause-that-a-new-record-replaces",
  "description": "A change left a false decision clause in a record that its search did not reach: the search took its words from the plan alone, stopped at a clause that another record had replaced in part, used one wording of the fact, or left out the count and the siblings of an added member (ADR-0100 in #407, ADR-0109 in #672)",
  "tags": [
    "process",
    "recurring",
    "false-negative"
  ],
  "date": "2026-12-29",
  "status": "active",
  "source": "The implement session of #672 on Claude Code, review of Task 8, 2026-12-29\n\nThe implement session of #407 on Claude Code, Task 3 (the decision record), 2026-11-29\n\nThe implement session of #385 on Claude Code, final whole-branch review, 2026-11-23\n\nThe implement session of #353 on Claude Code, final whole-branch review, 2026-11-20\n\nThe implement session of #339 on Claude Code, final whole-branch review, 2026-11-18\n\nFinal review of ddinkov10/celetis#283 (commit dce0477)",
  "incidents": [
    {
      "id": "b7c1e0a4-3d52-4f8e-9a61-672008010001",
      "date": "2026-12-29",
      "action": "The documents task of #672 (commit 8aea4041) listed only the hits of the words unattended, sauron, and ADR-0213, and did not edit ADR-0109.",
      "expected": "Each record clause that lists the run inputs is true after the change adds run accept.",
      "observed": "ADR-0109 said that each run input other than auto mode, except assist, removes the set-aside number. run accept removes none.",
      "source": {
        "kind": "tool-output",
        "excerpt": "Review of Task 8: \"task-8-report.md lists none beyond the grep for unattended|sauron|ADR-0213.\"",
        "reference": "#672, Task 8, review of round 0"
      },
      "inference": "Probable cause: step 1 of the plan task named one search pattern, and the pattern held only the removed words, not the siblings of the added member. Alternative: the implementer judged the lesson rule as covered by the pattern of the plan.",
      "diagnosis": [
        "not-followed"
      ],
      "revision": "8aea4041",
      "brief": "The sheet of Task 8 names the lesson, and its rule says: \"when the diff adds a row, a site, a list item, or a case to a set, list the set and its sibling items\".",
      "lesson": {
        "name": "search-every-record-for-the-clause-that-a-new-record-replaces",
        "revision": "8aea4041",
        "digest": "9f86ea2dd566db59cfacf9ca9a02f746294de9f979902c44daf4f7be8c881963"
      }
    },
    {
      "id": "INC-407-T3-01",
      "date": "2026-11-29",
      "action": "The plan of #407, Task 3 step 2, listed the literals to search in docs/adr/ (animate, motion, the last task, never redesigns, changes the direction, does not run, the design review is) and stated that no record clause is replaced (\"Neither is replaced\").",
      "expected": "The search of the records covers each count and each enumeration that the diff makes false, also when the diff only adds a row, a site, or a list item and removes no line.",
      "observed": "Task 1 added the row of the motion pass to the background rows of plugins/celetis/references/procedures/browser.md, \"The acts\". ADR-0100, lines 92-96, says \"Five rows use the background browser: ... The sixth row, the pick and its sign-in, uses the window browser.\" After the change, six rows use the background browser. The Task 3 implementer found it and ADR-0162 supersedes that sentence in part; the task reviewer confirmed it.",
      "source": {
        "kind": "tool-output",
        "excerpt": "ADR-0100: \"Five rows use the background browser: a Verify scenario, the captures and the check of step 5 of ui.md, rung 3 of the component research, the two assessments of the design review, and the CSP-bypass call of 'The check'. The sixth row, the pick and its sign-in, uses the window browser.\" Task 3 report: \"the plan's search list had no count or row wording ('rows', 'background browser'), and it stopped at the decision names.\"",
        "reference": "https://github.com/ddinkov10/celetis/issues/407"
      },
      "inference": "Inferred: the active rule search-every-record-for-the-clause-that-a-new-record-replaces derives the literals from each removed or changed line of the diff; an added table row removes no line, so the rule gives no literal for a count that the row changes. Alternative: the plan session did not apply the rule to the diff of Task 1 at all (the plan was written before the diff existed).",
      "diagnosis": [
        "wrong-or-incomplete-rule"
      ],
      "revision": "cfab6c7",
      "brief": "Plan of #407, Task 3, Step 2: \"Expected from the read of this plan session: ADR-0060 ... and ADR-0111 ... Neither is replaced.\"",
      "lesson": {
        "name": "search-every-record-for-the-clause-that-a-new-record-replaces",
        "revision": "9c6314c67472763ec019427e70430fd386dd509f",
        "digest": "eec8136aa5328747682b74edfdf82f0300f8c21a5366263b9c4b8bff8e5d74ae"
      }
    },
    {
      "id": "ae9c7a08-73be-4a28-a423-7a966ffbc69e",
      "date": "2026-11-23",
      "action": "Commit 25a81b8 wrote the Supersedes section of ADR-0135 from searches for test.yml, CI runs, Pages → Source, and is private.",
      "expected": "The active rule requires that no decision clause which the change makes false stays unnamed by the new record.",
      "observed": "The final review found ADR-0012:332 \"It lives in the private repository\" and ADR-0029:239 \"The workflow runs on the push to `main`\", which the searches did not match and the record did not name.",
      "source": {
        "kind": "tool-output",
        "excerpt": "ADR-0135 misses two clauses that this change makes false: 0012:332 and 0029:238",
        "reference": "https://github.com/ddinkov10/celetis/issues/385"
      },
      "inference": "Inferred: the search followed the literal words of the removed lines, and the same fact can have other wording in older records. The session can also have stopped its search early; the evidence does not separate these causes.",
      "diagnosis": [
        "wrong-or-incomplete-rule"
      ],
      "revision": "25a81b8",
      "brief": "The Task 2 brief of the #385 plan carried this rule with its digest.",
      "lesson": {
        "name": "search-every-record-for-the-clause-that-a-new-record-replaces",
        "revision": "15d7692",
        "digest": "736772ceba747df6603a47e72464800d17ae9839297335ca1095e87bb5dfc794"
      }
    },
    {
      "id": "2fb3e8fd-8807-43c9-b525-b155c93cddad",
      "date": "2026-11-20",
      "action": "Task 3 of #353 wrote ADR-0119. A search of docs/adr for \"pins in one file\" matched ADR-0022 line 140, and the session left ADR-0022 out of Supersedes because ADR-0029 already has a Supersedes item for that paragraph.",
      "expected": "Supersedes names each decision clause that the change replaces. ADR-0022 \"The pins in one file\" says \"A missing tool fails the gate with one line that names its package. A version that differs from its pin prints a warning and does not fail.\" The change removes that warning for biome, tsc, and @types/bun (a removed code line of scripts/verify.ts) and makes the gate refuse.",
      "observed": "The final reviewer reported it as Important: ADR-0029 supersedes only the tools.txt and CI sentences of that item (0029 lines 81-84), and docs/adr/index.md did not list 0119 for 0022 until fix commit a83072a.",
      "source": {
        "kind": "tool-output",
        "excerpt": "ADR-0022, \"The pins in one file\", keeps a decision clause that the change makes false. No record supersedes it. ... ADR-0029 supersedes only the tools.txt and \"CI installs\" sentences of that item (0029:81-84).",
        "reference": "https://github.com/ddinkov10/celetis/issues/353"
      },
      "inference": "Inferred: the session took an earlier Supersedes item on the same paragraph as coverage of the whole paragraph, and did not compare the sentences. Also the rule derives literals from removed lines of agent text and documents, and the replaced behavior here was a removed code line (the pin warning of scripts/verify.ts). Alternative: the session read the rule and did not apply it to the match it found. The evidence does not separate the causes.",
      "diagnosis": [
        "not-followed",
        "wrong-or-incomplete-rule"
      ],
      "revision": "39e35e6",
      "brief": "Task 3 Lesson rules of the plan of #353 carried search-every-record-for-the-clause-that-a-new-record-replaces; plan Task 3 Step 1 named ADR-0022 line 181 as context that stays out",
      "lesson": {
        "name": "search-every-record-for-the-clause-that-a-new-record-replaces",
        "revision": "39e35e6",
        "digest": "b9be1be6335c4643cd1b91d8c23886fdd5cfd9ec6e0552b0e2c3d9cbc7dfb786"
      }
    },
    {
      "id": "1f075d3b-3cee-48e9-8ed3-1ab742981005",
      "date": "2026-11-18",
      "action": "Searched docs/adr only for the three literals that plan step 3 named, and wrote the Supersedes section of ADR-0111 with ADR-0040 only",
      "expected": "Supersedes names every earlier decision clause that the change replaces, including the ADR-0060 clause \"The design review is the last task of the plan of a web or mobile UI change.\"",
      "observed": "The final reviewer quoted docs/adr/0060 line 102 in Decision; the index row of 0060 did not list 0111 until fix commit 21518d2",
      "source": {
        "kind": "tool-output",
        "excerpt": "[Important] ADR-0111's Supersedes omits a decision clause of ADR-0060 that it replaces. docs/adr/0060 line 102: \"The design review is the last task of the plan of a web or mobile UI change.\"",
        "reference": "https://github.com/ddinkov10/celetis/issues/339"
      },
      "inference": "The literal list came from the plan, not from the diff; alternative: the active rule does not name the source of the literal list",
      "diagnosis": [
        "not-followed"
      ],
      "revision": "edbf50c",
      "brief": "Task 2 Lesson rules carried search-every-record-for-the-clause-that-a-new-record-replaces; step 3 searched three literals: inline — one task, one task, micro-plan",
      "lesson": {
        "name": "search-every-record-for-the-clause-that-a-new-record-replaces",
        "revision": "21518d2",
        "digest": "ffb9ae691e80c286095b8694c08547d716244418f4b06e90ede317f261dc4765"
      }
    },
    {
      "id": "0800d9ec-26c3-49ae-b1e1-2f42344a0dd0",
      "date": "2026-11-10",
      "action": "Task 4 of #283 wrote ADR-0091, whose Supersedes section named the clauses of ADR-0042 and ADR-0085 that the plan listed (\"at least ADR-0085\"; read ADR-0042 and ADR-0089), and no other record.",
      "expected": "The Supersedes section names each record that the new decision replaces in part, as spec design 5 and AGENTS.md \"Decision records\" require, also a record that the plan did not name.",
      "observed": "The final review found that ADR-0083, Decision, says a library starts each daemon process \"only through the program entry `<root>/celetis` and that form\", while the code runs join(root, 'engine', 'celetis'); a grep of docs/adr/*.md for `<root>/celetis` finds only 0042 and 0083.",
      "source": {
        "kind": "tool-output",
        "excerpt": "ADR-0083, Decision (docs/adr/0083-a-library-starts-a-celetis-process-through-the-program-entry.md:65), says a library starts each daemon process \"only through the program entry `<root>/celetis` and that form\". ... A grep of docs/adr/*.md for `<root>/celetis` finds only 0042 (already listed) and 0083.",
        "reference": "https://github.com/ddinkov10/celetis/issues/283"
      },
      "inference": "Inferred: the record author read only the records that the plan named, and did not search the record store for the literal of each replaced clause (the old path, the old name). Alternative: the plan's \"at least\" list read as a complete list. Uncertain which cause dominated.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "dce0477"
    }
  ],
  "recurrences": 5,
  "reviews": [
    {
      "id": "3f0c6a2e-8b14-4d7a-9e51-6c2d7b9a1f03",
      "requestDigest": "20a601c1de8743c3fa74f7282f115e8c64ee0086918f44217960cc01ceca7042",
      "date": "2026-11-10",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #283; claude child opus/high\n\nApprove under the reviewer rules: the incident is observed. In the lane, ADR-0083 line 65 (Decision) says \"only through the program entry `<root>/celetis` and that form\", engine/lib/daemon-start.ts gives `<root>/engine/celetis`, and the Supersedes section of ADR-0091 named only ADR-0085 and ADR-0042 until 9e30a81 added ADR-0083. Correction of the evidence: at dce0477, a search of docs/adr/*.md for the literal `<root>/celetis` matches only ADR-0083 (lines 52 and 65), not ADR-0042; ADR-0042 states the entry as \"The root file `celetis`\", another literal. The incident text stays unchanged, and the correction does not change the decision. The cause stays labeled as inference with an alternative. The rule states applicability, action, and check; it adds a search, widens no permission, weakens no check, and agrees with AGENTS.md \"Decision records\" and step 3 of \"Write\" of the skill record-architecture-decisions. No live or historical lesson states the rule or holds its incident: list-the-sites-before-a-document-claims-every-site covers a sentence that claims every site, not the search of the record store for each replaced clause, so the two stay related.",
      "related": [
        "search-every-record-for-the-clause-that-a-new-record-replaces"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text, as its Fix says: the classification of each match needs a reading."
      }
    },
    {
      "id": "fba09d47-8372-4706-9a40-dd27c5b0060a",
      "requestDigest": "bf2e3742644bcdb525c4cff560471d180f10e262d177dd520e3c9e9061921e19",
      "date": "2026-11-18",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #339; claude child opus/high\n\nMerge under the reviewer rules: the proposal states the same rule as the active lesson search-every-record-for-the-clause-that-a-new-record-replaces, which its incident names as the examined lesson, and adds a new incident, so the survivor keeps both incidents. The incident is observed in the lane: at edbf50c the Supersedes section of ADR-0111 named only ADR-0040; docs/adr/0060 Decision, bullet \"The review refines and never redesigns\", says \"The design review is the last task of the plan of a web or mobile UI change.\"; the diff of plugins/celetis/skills/plan/SKILL.md puts the security-review task after the design review; commit 21518d2 added ADR-0060 to the Supersedes section and to the index row of ADR-0060. The proposal refines the action of the active rule, and does not contradict it: the literals come from the removed or changed lines of the diff, not from the plan or brief alone. The survivor rule takes that refinement, so no two incompatible rules stay active. The cause stays inference: the incident's diagnosis not-followed and its alternative, an incomplete rule, are both kept in the Root cause. The rule adds a search, widens no permission, weakens no check, and agrees with AGENTS.md \"Decision records\" and step 3 of \"Write\" of the skill record-architecture-decisions. The tag recurring is added because the rule now has two incidents.",
      "related": [
        "derive-replaced-literals-from-the-diff-not-only-the-plan",
        "search-every-record-for-the-clause-that-a-new-record-replaces"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "A possible structural check, named in the Fix of the proposal: for a new record, print the records whose decision text holds a sentence that the diff of the same branch removed from an agent file. Not authorized or checked here."
      }
    },
    {
      "id": "2c01f489-f19b-4a8e-a396-507f4d8403a9",
      "requestDigest": "97616156b074ce138a08f2ad7e1a5ac97e4596dba1443b43571b23ceee487919",
      "date": "2026-11-20",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #353; claude child opus/high\n\nMerge under the reviewer rules: the proposal names the active lesson search-every-record-for-the-clause-that-a-new-record-replaces as its examined lesson and refines the same rule, the Supersedes search of the record store, so the survivor keeps all three incidents. The incident is observed in the lane: docs/adr/0022 lines 140-145, \"The pins in one file\", hold \"A missing tool fails the gate with one line that names its package. A version that differs from its pin prints a warning and does not fail.\"; the Supersedes item of ADR-0029 on that paragraph names only the tests/lib/tools.txt sentence and \"CI installs each package from that file.\"; commit e8829dc removes the pin warning of scripts/verify.ts for each pin except actionlint; commit a83072a adds ADR-0022 to the Supersedes section of ADR-0119 and ADR-0119 to the index row of ADR-0022. The refinement does not contradict the active rule: it adds code lines that carry a recorded behavior as a source of literals, and a sentence comparison for a clause that another record supersedes in part. So one rule stays active. The cause stays inference with its alternative; the diagnosis not-followed and wrong-or-incomplete-rule of the incident stays unchanged. The rule adds a reading, widens no permission, weakens no check, and agrees with AGENTS.md \"Decision records\" and step 3 of \"Write\" of the skill record-architecture-decisions.",
      "related": [
        "read-the-sentences-that-an-earlier-supersede-covers",
        "search-every-record-for-the-clause-that-a-new-record-replaces"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "No new structural follow-up: which sentence of a clause states a decision needs a reading. The proposed follow-up of review fba09d47-8372-4706-9a40-dd27c5b0060a stays as it is."
      }
    },
    {
      "id": "441d15d0-0a4c-4ef3-a83b-21a72f976578",
      "requestDigest": "7e08630a7667477e3fddc931d710976b4777eb86448ac9f20dcaf2304f7c7ded",
      "date": "2026-11-23",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #385; claude child opus/high\n\nMerge: the active lesson search-every-record-for-the-clause-that-a-new-record-replaces states the same rule, and the incident names it as examined and incomplete. The survivor keeps the incident and adds the search of each other wording of the replaced fact.",
      "related": [
        "search-each-wording-of-a-fact-that-a-record-replaces",
        "search-every-record-for-the-clause-that-a-new-record-replaces"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text, because which wordings state one fact is a judgment."
      }
    },
    {
      "id": "24e5cc40-98b6-4184-af93-f2fab04437f0",
      "requestDigest": "62417cd2830f9ca1ca7a98242c48cd3c7bd487f6663e7f597815cec2c2e3ad99",
      "date": "2026-11-29",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #407; claude child opus/high\n\nMerge (reviewer rules): the proposal states the same rule as the active lesson search-every-record-for-the-clause-that-a-new-record-replaces (search every record for each decision clause that the change makes false, and name it in `## Supersedes`), and its incident shows a gap of that rule: an added row removes no line, so the literals from removed or changed lines miss a count. The survivor keeps every incident and every prior review, and its rule now adds the count, `row`, `the only`, and the sibling names of a set that the diff adds a member to. This review read docs/adr/0100 lines 92-96 (\"Five rows use the background browser ... The sixth row, the pick and its sign-in, uses the window browser.\") and docs/adr/0162 `## Supersedes`, which names that sentence, as the incident says. The cause stays labeled as inference with its alternative. The rule widens no permission, weakens no check or gate, and adds no network or credential act, and it agrees with the plugin skill record-architecture-decisions and AGENTS.md, \"Decision records\". No live or historical lesson holds its incident.",
      "related": [
        "search-each-record-for-a-count-that-an-added-row-changes",
        "search-every-record-for-the-clause-that-a-new-record-replaces"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text: a count or an enumeration in prose has no fixed form, and which clause states a decision needs a reading. This review changes lesson data only."
      }
    },
    {
      "id": "dae28692-0a77-4c85-946b-84a3dbc2cd25",
      "requestDigest": "bccaec95bec963acda3d03d1bd216a3e8a226f258a0f55a9051171c7cc291e06",
      "date": "2026-12-29",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #676; claude child opus/high\n\nMerge (reviewer rules): the proposal is a recurrence of the active lesson search-every-record-for-the-clause-that-a-new-record-replaces, which its incident names as not followed, and its own Fix asks for this merge. The survivor adds the part of the plan: the documents task holds the removed literals and the siblings of each added member. It also corrects the rule: it ordered the section `## Supersedes`, which the skill record-architecture-decisions no longer has and which no file of docs/adr/ holds since #439. The skill, \"Write\", act 4, edits a false clause of another record in place, and the rule now says so. The survivor keeps every incident and every prior review. This review read ADR-0109, whose clause now names an acceptance as no such input. The causes stay labeled as inference with their alternatives. The rule widens no permission, weakens no check or gate, and adds no network or credential act. No live or historical lesson holds the incident.",
      "related": [
        "search-the-records-for-the-siblings-of-a-new-run-input",
        "search-every-record-for-the-clause-that-a-new-record-replaces"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text: a count, an enumeration, or a sibling name in prose has no fixed form, and which clause states a decision needs a reading. This review changes lesson data only."
      }
    }
  ]
}
---
# Search every record for the clause that a new record replaces

## What happened

In #283, ADR-0091 replaced the root entry `<root>/celetis` with `engine/celetis`. Its `## Supersedes` section named ADR-0042 and ADR-0085, the records that the plan named. The final review found that ADR-0083, Decision, also states the entry `<root>/celetis`, and the index did not show 0091 against it.

In #339 (2026-11-18), Task 2 wrote ADR-0111. Plan step 3 named three literals to search in `docs/adr/`: `inline — one task`, `one task`, and `micro-plan`. The session searched only these three, and `## Supersedes` named only ADR-0040 (commit edbf50c). The same change also edited the design-review paragraph of `plugins/celetis/skills/plan/SKILL.md`: the security-review task now comes after the design review. The final whole-branch review found that ADR-0060, "Decision", says "The design review is the last task of the plan of a web or mobile UI change.", and that ADR-0111 did not supersede it. Fix commit 21518d2 added the clause, and the index then listed ADR-0111 in the row of ADR-0060.

In #353 (2026-11-20), Task 3 wrote ADR-0119, which moves the gate tools into `engine/bun.lock`. A search of `docs/adr/` for "pins in one file" matched ADR-0022 line 140. ADR-0029 already has a Supersedes item for "The pins in one file", and the session left ADR-0022 out of `## Supersedes` (commit 39e35e6). That item of ADR-0029 names only the `tests/lib/tools.txt` and "CI installs" sentences. The final whole-branch review found that the sentences "A missing tool fails the gate with one line that names its package. A version that differs from its pin prints a warning and does not fail." stayed active, and the change makes them false: commit e8829dc removed the pin warning of `scripts/verify.ts` for Biome, TypeScript, and the Bun types, and only `actionlint` keeps a warning. Fix commit a83072a added ADR-0022 to `## Supersedes`, and the index then listed ADR-0119 in the row of ADR-0022.

In #385 (2026-11-23), commit 25a81b8 wrote ADR-0135, which replaces the facts that the repository is private and that a workflow runs the gate on each push. The session searched the records for `test.yml`, `CI runs`, `Pages → Source`, and `is private`. The final whole-branch review found two more decision clauses that the change made false: ADR-0012 line 332, "It lives in the private repository", and ADR-0029 line 239, "The workflow runs on the push to `main`". Fix commit dce764c named both in `## Supersedes`.

In #407 (2026-11-29), the plan named the literals that Task 3 searches in `docs/adr/`, all of them names of the decision, and stated that the new record replaces no clause. Task 1 added a row to the background rows of `browser.md`, "The acts". ADR-0100 states "Five rows use the background browser" and names the sixth row as the window row. That count became false. The Task 3 implementer found it, ADR-0162 supersedes the sentence in part, and the task reviewer confirmed the count.

In #672 (2026-12-29), the change removed the unattended mode and added the form `run accept`. The documents task (commit 8aea4041) searched the records only for `unattended`, `sauron`, and `ADR-0213`. ADR-0109 said that each run input other than auto mode, except assist, removes the set-aside number, and `run accept` removes none. The task review found the false clause, and the repair corrected ADR-0109.

## Root cause

Inferred for #283: the record was written from the list of the plan, with no search of the record store for the literal of each replaced clause. The plan said "at least ADR-0085", which can read as a complete list. The evidence does not show which cause dominated.

Inferred for #339: the task brief carried this rule, and the session took its literal list from the plan step, not from the diff. The plan listed the literals of the decision that its author saw, not of a second rule that the same change edits. Alternative: the rule did not say where the literal list comes from, so a list that a plan gives read as complete. The evidence does not separate the two.

Inferred for #353: the session took the earlier Supersedes item of ADR-0029 on the same paragraph as coverage of every sentence of it, and did not compare the sentences. Also inferred: the rule took its literals only from removed lines of agent text and documents, and the replaced behavior was a removed code line (the pin warning of `scripts/verify.ts`), so no document literal pointed at the warning sentence. Alternative: the session did not apply the rule to a match that it had found. The evidence does not separate the causes.

Inferred for #385: the search took its terms from the wording of the removed lines, and an older record can state the same fact in other words. The session can also have ended its search early. The evidence does not separate the two causes.

Inferred for #407: the rule took its literals from each removed or changed line of the diff. An added row removes no line, so the rule gave no literal for a count or an enumeration that the row makes false. Alternative: the plan was written before the diff existed, and its search list was never revised against the diff. The evidence does not separate the two.

Inferred for #672: step 1 of the plan task named one search pattern, and it held only the removed words, not the siblings of the added form. The sheet of the task named this lesson, but no step of the plan carried its part about siblings. Alternative: the implementer judged that the pattern of the plan covered the rule.

## Fix

Proposed: the plan gives its documents task two lists, the removed or changed literals and the siblings of each added member, and the task completes both lists from the diff. The incidents before #439 speak of the section `## Supersedes`. Since #439 the store holds only current decisions, so a clause that a change makes false is edited in place, and no such section names it. A structural check is not proposed: which words of a changed line are a decision literal, whether a match is a clause or only evidence, and which sentence of a clause states a decision need a reading.

## Rule

Applies when a change replaces part of a recorded decision (a path, a name, a value, a behavior, or a rule), or adds a member to a set that a record can list or count (a row, a site, a form, a run input, a state, or a cause), and when a plan writes the documents task of such a change. Action: make two lists from the diff of the change (agent text, documents, and code lines that carry a recorded behavior, for example a printed warning or a refusal) and from the plan or brief, not from the plan or brief alone. The first list holds each literal that the change removes or replaces, with each other wording of the same fact, for example both `is private` and `private repository`. The second list holds, for each added member, the names of its siblings, the count of the set (number words and digits), `row`, `the only`, and `except`. A plan names both lists in the task. Search every record file for each item, read each sentence of each matched decision clause, and edit in place each clause that the change makes false. A match in evidence or context stays, with its reason. Check: the report gives both lists and the result of each search, and each sentence of each matched decision clause is true after the change.

## Related lessons

[[list-the-sites-before-a-document-claims-every-site]]
