---
{
  "schema": 1,
  "name": "check-removed-terms-in-owned-document-sections",
  "description": "Documentation passes kept removed claims: removed host, queue schema, and selection terms in the named files, a removed privacy claim outside the path list of the plan, citations that quote or paraphrase clauses that a record migration removed, a record citation that described a path that a later edit of the cited record changed, and a sentence that stated the old condition of a changed function in other words",
  "tags": [
    "process",
    "regression",
    "false-negative",
    "recurring"
  ],
  "date": "2026-11-05",
  "status": "active",
  "source": "The implement session of #653 on Claude Code, Task 1 and its review, 2026-12-28\n\nFinal whole-branch review of the build of #449, 2026-12-06\n\nThe implement session of #439 on Claude Code (subagent flow), task reviews of Tasks 2-7, 2026-12-02\n\nThe implement session of #40 on Claude Code 2.1.330, final whole-branch review.\n\nTask 5 recovery of ddinkov10/celetis#236",
  "incidents": [
    {
      "id": "0ba28776-7214-4327-80df-96877207056c",
      "date": "2026-12-28",
      "action": "The implementer of Task 1 changed readStepEnd so that a failed read of the daemon keeps the record. It then searched the documents only for the removed helper names, the old file path, and the texts \"no longer runs\" and \"has no quota wait\".",
      "expected": "The search covers each statement of the old condition in the current documents, also a statement that uses none of the removed names, and corrects it in the same commit.",
      "observed": "engine/board/README.md:464 still said \"The record counts only for a live daemon\". The task review found it (Important). The repair d1c8bf79 found the same claim in two more places: engine/board/README.md:446 and engine/README.md:358.",
      "source": {
        "kind": "tool-output",
        "excerpt": "Task 1 review: \"engine/board/README.md:464 says 'The record counts only for a live daemon'. This is now false. [...] The report's two greps did not cover this claim.\"",
        "reference": "https://github.com/ddinkov10/celetis/issues/653 (commits 594f5d2f and d1c8bf79)"
      },
      "inference": "Inferred, not proven: the search terms came from the removed identifiers and the changed messages, not from the condition that the changed function applies. The plan step that named two sections of the board README can also have narrowed the search.",
      "diagnosis": [
        "not-followed"
      ],
      "revision": "594f5d2f",
      "brief": "The sheet of Task 1 carried the rule of check-removed-terms-in-owned-document-sections, which says to search all tracked text files for the removed statement.",
      "lesson": {
        "name": "check-removed-terms-in-owned-document-sections",
        "revision": "72b8b8039beccec72a5448eb11d6523ca8fd7e91",
        "digest": "07faed5cd96ec76015805b5ab11be914ce17757c9a960842ea74f06599213a2b"
      }
    },
    {
      "id": "199d3f6b-026f-4d11-849a-b574fff903e5",
      "date": "2026-12-06",
      "action": "Task 3 of #449 changed the path `plugins/celetis/docs/procedures/task-lessons.md` in an ADR-0094 consequence to the current path.",
      "expected": "Before the change of a clause of a record, search the citations that quote or describe that clause, and keep each one true.",
      "observed": "The final reviewer reported that ADR-0095 lines 28-29 say that ADR-0094 \"Consequences\" \"names one module by its old path\"; after the edit, ADR-0094 named no old path, so ADR-0095 became false.",
      "source": {
        "kind": "tool-output",
        "excerpt": "Final reviewer (opus, 2026-12-06): \"`docs/adr/0095-the-shared-agent-text-lives-in-references.md:28-29` says that ADR-0094 \\\"Consequences\\\" \\\"names one module by its old path\\\". This build changed that path in ADR-0094 to `references/procedures`.\"",
        "reference": "https://github.com/ddinkov10/celetis/issues/449 (lane feat/449-intent-the-lessons-of-a-lane, fix commit 3c34b0a)"
      },
      "inference": "The rule set of Task 3 did not carry this lesson, and the Refresh scan at the start of Task 3 did not add it, so the citation search was not run for a path edit in a record. Alternative: the path edit came from an audit item late in the task, after the scan.",
      "diagnosis": [
        "not-retrieved"
      ],
      "revision": "7932bf0",
      "brief": "The rule set of Task 3 of the plan of #449 did not carry check-removed-terms-in-owned-document-sections; Task 2 carried it.",
      "lesson": {
        "name": "check-removed-terms-in-owned-document-sections",
        "revision": "33f4611",
        "digest": "f59935f930d68f9cc2d1c068e99c1b4f58a883571b4352dce6531e1cf4c484ca"
      }
    },
    {
      "id": "42c699cc-8758-4a02-8807-1bea468135db",
      "date": "2026-12-02",
      "action": "Task 6 of #439 updated the citations after the record migration with the search of the plan step: git grep by ADR-NNNN, the file name, and the base title of each changed record.",
      "expected": "Each citation that quotes, names a section of, or says \"stays true\" or \"holds\" of a clause that the migration removed points to the record that now holds the clause, or goes.",
      "observed": "The task review found four such citations unchanged (0118:15-16 the \"Versions and updates\" section of ADR-0012; 0123 the ADR-0025 sentence \"Plugin users install no package dependency and run no build\" \"stays true\"; 0151 ADR-0075 \"the daemon takes over no run from that record\" \"holds\"; 0170 ADR-0024 capscore clause \"stays true\"). A systematic quote check in the fix round found six more (0092, 0101, 0115, 0122, 0129, 0154). In Task 2 the review also found two in-range citations of removed alternatives (0008:228, 0013:29).",
      "source": {
        "kind": "tool-output",
        "excerpt": "Task 6 review: \"The commit missed four record-to-record citations that quote a clause the migration removed. They are in 0118, 0123, 0151, and 0170.\" Fix round: \"It found six more misses of the same kind: 0092, 0101, 0115, 0122, 0129, and 0154.\"",
        "reference": "https://github.com/ddinkov10/celetis/issues/439"
      },
      "inference": "Likely cause: the plan step and SKILL.md \"Citations\" name a search by number, file name, and title, which finds a citation of a record but not a citation of one clause inside a record that stays. The brief carried check-removed-terms-in-owned-document-sections, which asks for a search of the removed statement; the task followed the narrower plan command. Alternative: the volume (about 450 removed clauses) made a per-clause search look impractical.",
      "diagnosis": [
        "not-followed"
      ],
      "revision": "0ea3268",
      "brief": "Task 6 brief, Step 1: git grep -n -I -F -e ADR-NNNN -e <file name> -e <title>",
      "lesson": {
        "name": "check-removed-terms-in-owned-document-sections",
        "revision": "96fe051",
        "digest": "df5bc94ba36fc70441cc102c92f8268132ed6e06eb70ae349cbda81eef36fcc3"
      }
    },
    {
      "id": "c7a9d4e8-2b5f-4a03-8e61-5f0b9d2c7e34",
      "date": "2026-12-02",
      "action": "Task 6 of #439 and its quote-check fix round left citations whose sentence relies on a removed clause without quoting it.",
      "expected": "Each citation that relies on a clause that the migration removed points to the record that holds the decision now, or goes.",
      "observed": "The Verify V4 reader of #439 found twelve such citations, for example docs/explanation/overview.md:19-21 \"ADR-0036 keeps GitHub as the state store and excludes ... a local state store\" (ADR-0036 lost that clause; ADR-0126 holds the local tracker), 0080:13-14 \"the step end sends the exit input with hc\" (ADR-0058), and 0020:11 \"with no version and no release step\" (ADR-0012; ADR-0118 holds releases).",
      "source": {
        "kind": "tool-output",
        "excerpt": "V4 reader: \"Scenario V4 found 12 citations that still lean on a removed clause ... A filter marked each citation whose 3-word phrases left the cited record.\"",
        "reference": "https://github.com/ddinkov10/celetis/issues/439"
      },
      "inference": "Likely cause: the quote check matches quoted spans and section names, so a paraphrase of a removed clause passes. A phrase-loss filter (3-word phrases of the citing sentence that left the cited record) found them. Uncertain: the filter can also miss a citation with no shared words.",
      "diagnosis": [
        "wrong-or-incomplete-rule"
      ],
      "revision": "958439a"
    },
    {
      "id": "817e8572-86d9-40e5-86bc-241eb912b334",
      "date": "2026-11-23",
      "action": "The session checked that no document says the repository is private with the git grep path list of the plan.",
      "expected": "The documents no longer say that the repository is private, as the root cause of #40 requires.",
      "observed": "PRODUCT.md:108 still said that the repository is private. The path list of the plan did not hold PRODUCT.md.",
      "source": {
        "kind": "tool-output",
        "excerpt": "PRODUCT.md:108:The repository is private. gh repo view: {\"visibility\":\"PUBLIC\"}",
        "reference": "https://github.com/ddinkov10/celetis/issues/40"
      },
      "inference": "Inferred: the session took the search scope from the plan and did not derive it from the claim. The plan may also have been incomplete at its writing.",
      "diagnosis": [
        "not-followed"
      ],
      "revision": "20f69824b086c2ee36fdbb1c513b19a044cece08",
      "brief": "Task 3 of the plan of #40 carried the rule check-removed-terms-in-owned-document-sections.",
      "lesson": {
        "name": "check-removed-terms-in-owned-document-sections",
        "revision": "15d7692eae3c428ac53abab4a8e38289fb9a5455",
        "digest": "b87bea310efee3eba8478d29b1f25240891cae0befd0f77fe07e77ba43e66d70"
      }
    },
    {
      "id": "f74ebfd0-6e46-4144-af29-cddf936a0945",
      "date": "2026-11-05",
      "action": "The prior Task 5 report stated that board documentation had been updated, but current board references still described removed YAML host, schema 2, and a fixed queue host.",
      "expected": "Current selection, priority, and Retry documentation must match the approved #236 spec while historical records stay intact.",
      "observed": "At 4d51551, engine/board/README.md said The view carries the schema-2 record and The host stays fixed while nonempty; docs/celetis-flow.md said YAML gives host and gates at each read. QueueRecord instead has schema 3 and AgentChoice, and readAgentState reads local order and usage.",
      "source": {
        "kind": "tool-output",
        "excerpt": "80c35f5 removes 'host and gates at each read', replaces 'schema-2 record' with 'schema-3 record', and replaces 'The host stays fixed while nonempty' with 'The agent choice stays fixed while nonempty. A default choice uses the current order at each new step.'",
        "reference": "ddinkov10/celetis#236; commit 80c35f5fbe4c2bbfd646affc6ec7a6e50a92d159; task-5-report.md Codex recovery"
      },
      "inference": "Incomplete document coverage is observed; why the prior pass missed these sentences is unknown. The prior report already named these owned files, so file selection alone did not ensure section coverage.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "4d51551e42d7729327630c5c8511e68a4027f374"
    }
  ],
  "recurrences": 5,
  "reviews": [
    {
      "id": "7ff30b6e-8ae0-41bf-ba47-de5eab06b45b",
      "requestDigest": "ec0474c79038a0d001b13fdd63fa6cf5b0bb756fc0b17b7622627c0b4f8da373",
      "date": "2026-11-05",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #44; claude child opus/high\n\nEdit under the reviewer rules: the retained correction commit and the observed stale sentences establish the incident, and no active or historical lesson states this rule. The edit states the rule as applicability, action, and check, with a check that a reviewer can observe. The rule agrees with the documentation assessment of the plugin and the doc-drift-sync skill: it keeps historical records intact and adds no test, store, or document. Incident evidence and the unknown cause stay unchanged.",
      "related": [
        "check-removed-terms-in-owned-document-sections"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text inside the existing documentation assessment; no structural follow-up is required by this decision."
      }
    },
    {
      "id": "ac51c235-7af2-42eb-96e3-02f1c7d09055",
      "requestDigest": "e4a51e110c337d1450f7ef7f809f066e77da767e95f4c3c90221aa80f83fdb1b",
      "date": "2026-11-24",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #347; claude child opus/high\n\nMerge (reviewer rules: merge a proposal into an active lesson that states the same rule, and keep every incident). The proposal has observed tool output (`PRODUCT.md:108:The repository is private.` while `gh repo view` reported PUBLIC). Its incident names check-removed-terms-in-owned-document-sections as the lesson that the brief of the task carried, with the diagnosis not-followed: the active rule already told the session to search the owned current documents for a removed claim. The merge keeps both incidents and the prior review, and widens the survivor so that it names a removed statement of fact and a search over all tracked text files with no include list from a plan. The survivor keeps its name, because other lessons link to it. It widens no permission, weakens no check, and adds no network or credential act. Both causes stay labeled as inference.",
      "related": [
        "search-a-removed-claim-across-the-tracked-documents",
        "check-removed-terms-in-owned-document-sections"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text inside the documentation assessment; this review changes lesson data only."
      }
    },
    {
      "id": "13d9cd71-0d20-4e29-9008-bc44304101c9",
      "requestDigest": "380e997c5664f73e9575d7262957d5dacee462f91f0b300a6d1dcf8ab13f8eb1",
      "date": "2026-12-03",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #439; claude child opus/high\n\nMerge (reviewer rules): the proposal states the same rule as the active lesson check-removed-terms-in-owned-document-sections, a search of all tracked text for a removed statement with no narrower scope taken from the plan. Its first incident records that the brief of Task 6 of #439 carried that lesson and the task followed the narrower plan search (diagnosis not-followed); its second incident shows that the rule did not name paraphrases of a removed clause (diagnosis wrong-or-incomplete-rule). The survivor keeps every incident of both inputs and extends the rule with the quoted words, the section name, the distinctive phrases of a removed clause, and a quote check of each citation against HEAD. The rule agrees with \"Citations\" of record-architecture-decisions, which counts a citation of a removed clause as a citation; it widens no permission and skips no check. The evidence is observed tool output; no live or historical lesson holds these incidents. The gate check stays a proposed follow-up.",
      "related": [
        "search-each-citation-by-the-quoted-clause-after-a-record-loses-text",
        "check-removed-terms-in-owned-document-sections"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "A check in the gate for records that compares the quoted spans and section names of each citation with the cited record at HEAD. It needs separate authorization; this review changes lesson data only.",
        "owner": "the maintainer of the plugin"
      }
    },
    {
      "id": "dafb2513-a140-4113-987c-4ba4d6832921",
      "requestDigest": "19e47c4d537465f45367f87727ce7af27cb85f512abc78cf35e2f62e95ebb1ca",
      "date": "2026-12-06",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #443; claude child opus/high\n\nMerge (reviewer rules: merge a proposal into an active lesson that states the same rule, and keep every incident). The proposal has the same name and rule as the active lesson check-removed-terms-in-owned-document-sections, and adds one observed incident from the final review of #449 (ADR-0095 described a path of ADR-0094 that Task 3 changed); its diagnosis is not-retrieved, because the brief of Task 3 did not carry the lesson. No live or historical lesson holds this incident. The survivor keeps every incident and prior review, adds the #449 facts with the cause labeled as inference, and extends the rule from a citation that quotes a changed document to one that quotes or describes it, as the expected behavior of the incident states. It widens no permission, weakens no check, adds no network or credential act, and agrees with \"Citations\" of record-architecture-decisions.",
      "related": [
        "check-removed-terms-in-owned-document-sections"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text inside the documentation assessment; this review changes lesson data only. The proposed gate check of the earlier merge review stays proposed there."
      }
    },
    {
      "id": "8ebd916d-4edf-4544-b641-b48ca9e8db94",
      "requestDigest": "585111ffbc11581a06d0ede3d0c3b63b18595798d33c432e9c07d63a206d1fc8",
      "date": "2026-12-28",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #653; claude child opus/high\n\nMerge (reviewer rules: merge a proposal into an active lesson that states the same rule, and keep every incident). The incident names check-removed-terms-in-owned-document-sections as the lesson that the brief of Task 1 carried, with the diagnosis not-followed. The proposal itself asks for this merge. This review confirmed the evidence in the lane: at 594f5d2f, engine/board/README.md:464 says \"The record counts only for a live daemon\", and d1c8bf79 corrects that sentence, the row \"checks step\" at line 446, and a sentence of engine/README.md. No live or historical lesson holds the incident. The survivor keeps every incident, source, and prior review. Its rule now names a changed condition of a function as a removed statement, with the words of the old condition as search terms. The cause stays labeled as inference. The rule widens no permission, weakens no check, and adds no network or credential act.",
      "related": [
        "search-the-claim-of-a-changed-condition-not-only-its-removed-names",
        "check-removed-terms-in-owned-document-sections"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text: the incident of #653 is a sentence of prose that states the old condition of a function in other words, and a check in code cannot tell which sentence states the condition of a function. The gate check for the quoted citations of records, proposed in the review 13d9cd71-0d20-4e29-9008-bc44304101c9, would not reject this mistake, and this review does not change that proposal."
      }
    }
  ]
}
---
# Check removed terms and claims in all current documents

## What happened

The #236 Task 5 report claimed that board documentation matched the new ordered agent selection. The named files still described the removed YAML host, queue schema 2, and a fixed queue host. The recovery corrected these claims in commit 80c35f5. The implementation already used queue schema 3, AgentChoice, and local order and usage records.

Task 3 of #40 removed the claim that the repository is private. Its check ran `git grep` with the path list of the plan, and the brief of the task carried this lesson. The final review found the same claim at `PRODUCT.md:108`, a file that the list did not hold, while `gh repo view` reported `PUBLIC`.

In #439, the migration of `docs/adr/` removed about 450 replaced clauses from records that stay. Task 6 updated the citations with the search of its plan step, by record number, file name, and title, and its brief carried this lesson. The task review found four records that still quoted or named a removed clause (0118, 0123, 0151, 0170). A quote check in the fix round found six more (0092, 0101, 0115, 0122, 0129, 0154), and the Task 2 review found two in its range (0008:228, 0013:29). In the Verify phase, a fresh reader found twelve more citations that paraphrase a removed clause with no quote, for example `docs/explanation/overview.md:19-21` on ADR-0036 and the local state store. A filter of the 3-word phrases of each citing sentence that left the cited record found them.

In #449, Task 3 changed an old module path in the Consequences of ADR-0094 to the current path. ADR-0095 said that those Consequences name one module by its old path, so that sentence became false; the final review found it, and fix commit 3c34b0a corrected it. The brief of Task 3 did not carry this lesson; the brief of Task 2 did.

In #653, Task 1 changed `readStepEnd`: a failed read of the daemon now keeps the step-end record. The brief of the task carried this lesson. The implementer searched the documents for the two removed helper names, the old file path, and two message texts. The sentence "The record counts only for a live daemon" of `engine/board/README.md` stayed, and it was false. The task review found it. The repair, commit d1c8bf79, found the same claim in two more places: the row `checks step` of `engine/board/README.md` and a sentence of `engine/README.md`.

## Root cause

The evidence establishes incomplete coverage of the owned sections. Why the #236 pass missed the sentences is unknown. A list of edited files did not establish that all affected claims in those files were corrected.

Inference for #40: the session took the search scope from the plan and did not derive it from the claim. An incomplete plan is an alternative cause. Both incidents show that a given list of files does not bound the documents that hold a removed claim.

Inference for #439: a search by the identity of a record finds each citation of the record, but a citation of one clause of a record that stays looks valid by its number. The plan step narrowed the search that this rule asks for, and the task followed the plan step. A quote check matches quoted spans and section names, so a paraphrase of a removed clause passes it. Uncertain: the size of the clause list can also have pushed the task to the narrow search, and the phrase filter can miss a citation that shares no words with the removed clause.

Inference for #449: the rule set of Task 3 did not carry this lesson, so no citation search ran for the path edit. Alternative: the edit came from a late audit item, after the scan of the lessons at the start of the task.

Inference for #653: the search terms came from the removed identifiers and the changed messages, not from the old condition of the function. The plan step named two sections of the board README, and that can have narrowed the search. The evidence does not tell these causes apart.

## Fix

The applied corrections change only current claims against the approved spec and current source. Proposed prevention: search all tracked text files for the removed field names, schema names, old selection terms, or the removed statement, with no include list from a plan or a report; exclude only historical records by name; compare each match with the new contract. No new test or document store is proposed. This remains a contextual check because an identical term can be correct in historical records or in a different role, and a reader decides whether a match is the same claim.

For a clause that a change removes from a document that stays, the search also covers the quoted words of the clause, its section name, and its distinctive phrases, and each citation that quotes the document or says that its clause "stays", "holds", or "still" applies is compared with the cited document at HEAD. In #439, a script that compared the quoted spans and section names of each citation with the cited record at HEAD found all ten quote misses of the fix round. Such a check in the gate for records is a proposed follow-up that needs separate authorization; the rule stays text until then.

For a changed condition of a function, no name or field goes away, so a search for removed names finds nothing. The old condition is the removed statement: write it as a sentence and search for its nouns and verbs. This part stays text, because a check in code cannot tell which sentence of a document states the condition of a function.

## Rule

Applies when a change removes a field, changes a state schema or a selection contract, removes a statement of fact that current documents describe, changes the condition under which a function accepts, returns, keeps, or drops something, or removes or rewrites a clause, a section, or an alternative of a document that stays (a decision record, a module, a spec) that other text can quote or name, also when a plan or a report names the paths or the search to use. Action: search all tracked text files for the old field, schema, and selection terms or the removed statement, and for a removed clause also for its quoted words, its section name, and its distinctive phrases, with no include list and no narrower search taken from the plan; for a changed condition, write the old condition as a sentence and search also for its nouns and verbs (for example "live daemon", "counts only", "accept only"), not only for the removed names; exclude only historical records by name; read each match and compare it with the approved behavior and the implementation. For each citation that quotes or describes the changed document or says that its clause "stays", "holds", or "still" applies, confirm that the quoted text or section is in the cited document at HEAD; point a miss to the document that now holds the clause, or remove it. Keep valid historical text intact. Check: the search command names no include list, the report names the search commands, the terms of each old condition, and the count of citations checked, each remaining match is a valid historical or different-role use, a quote check of the citations against HEAD finds no quoted span or section name that the cited document lacks, and the task report names each unresolved claim apart from the completed corrections.

## Related lessons

[[list-the-sites-before-a-document-claims-every-site]]
[[search-membership-claims-when-a-boundary-moves]]
[[search-every-record-for-the-clause-that-a-new-record-replaces]]
