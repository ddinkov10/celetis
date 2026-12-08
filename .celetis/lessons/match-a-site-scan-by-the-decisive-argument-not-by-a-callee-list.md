---
{
  "schema": 1,
  "name": "match-a-site-scan-by-the-decisive-argument-not-by-a-callee-list",
  "description": "A scan that listed git spawns by a callee-name list missed an injected executor, and the migration dropped the flag of that site",
  "tags": [
    "regression",
    "false-negative"
  ],
  "date": "2026-12-07",
  "status": "active",
  "source": "The implement session of #460 on Claude Code, task review of Task 6, 2026-12-07",
  "incidents": [
    {
      "id": "2caf7a34-67df-4271-8a6b-52364f6b8dac",
      "date": "2026-12-07",
      "action": "Task 6 of #460 listed the remaining direct git spawns with the plan scan, which matched only the callees run, runProcess, spawn, spawnSync, execFile, and execFileSync, and reported that only engine/lib/process/git.ts was left.",
      "expected": "The site list that a claim of every site rests on matches the decisive property (the program argument git) with any callee, and each hit is then judged.",
      "observed": "The task reviewer found readDiff of engine/lib/board-read/board-read.ts calling an injected exec('git', ...) whose --no-optional-locks the change had dropped. A wide scan printed engine/lib/board-read/board-read.ts:755:exec, plus two zod literals. The fix 0d7b007 moved it to runGit.",
      "source": {
        "kind": "tool-output",
        "excerpt": "perl ... /([\\w.$]+)\\(\\s*\\[?\\s*[\"']git[\"']\\s*,/g -> engine/lib/board-read/board-read.ts:755:exec, engine/lib/plugin/metadata.ts:60:oneOf, engine/lib/update/updater.ts:112:z.enum",
        "reference": "https://github.com/ddinkov10/celetis/issues/460"
      },
      "inference": "Inferred: the scan was written for the callee names of the plan, and the injected executor has another name. The brief carried list-the-sites-before-a-document-claims-every-site, whose check names a grep but not the property that the grep must match.",
      "diagnosis": [
        "wrong-or-incomplete-rule"
      ],
      "revision": "eac861f5b5a241df9a4a09906fd124b57b1b9576",
      "lesson": {
        "name": "list-the-sites-before-a-document-claims-every-site",
        "revision": "1e19dbd",
        "digest": "751900f6bd510add2789f3581374d4866b458e920ce0981915bcd5b52325a3d2"
      }
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "84adc197-19e0-414b-9717-9d6e9c81385f",
      "requestDigest": "5e8bd3c32bb9033b790fe9e1fe23488fa91a1241b362cec72cad8c330dbe8761",
      "date": "2026-12-08",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #463; claude child opus/high\n\nApprove (reviewer rules): the proposal has observed tool-output evidence (a scan of any callee with the first argument 'git' found engine/lib/board-read/board-read.ts:755 exec, which the six-callee scan of Task 6 of #460 missed, plus two zod literals). The lane holds the fix 0d7b007 and checkGitSpawns of scripts/verify.ts. The rule states applicability, action, and check, keeps the inferred cause labeled, widens no permission, weakens no check or gate, adds no network or credential act, and contradicts no instruction, skill, or principle. No live or historical lesson holds its incident. list-the-sites-before-a-document-claims-every-site requires a list of the sites before a claim of every site, but states no rule on the property that the scan matches; the two rules are compatible, so the proposal stays a separate lesson that links it. count-an-executed-command-by-its-command-word-not-by-text-in-its-arguments covers the count of commands that a session ran, not a scan of call sites.",
      "related": [
        "match-a-site-scan-by-the-decisive-argument-not-by-a-callee-list"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "checkGitSpawns of scripts/verify.ts already refuses the listed callees; an injected executor stays a stated limit, because a wide match also hits zod literals and needs judgment, so the rule stays text."
      }
    }
  ]
}
---
# Match a site scan by the decisive argument, not by a callee list

## What happened

Task 6 of #460 used a scan that matched six callee names to list the direct git spawns, and it reported none left outside the git module. The task review found `readDiff` of `engine/lib/board-read/board-read.ts`, which called an injected `exec('git', ...)`. The change had dropped the `--no-optional-locks` of that call. A scan of any callee with the first argument `git` found it, plus two zod literals.

## Root cause

Inferred: the scan matched the names of the plan, and the injected executor had another name. The carried lesson names a grep in its check, but not the property that the grep must match.

## Fix

Commit 0d7b007 moved the site. `checkGitSpawns` of `scripts/verify.ts` refuses the listed callees; an injected executor stays a stated limit, because a wide match also hits zod literals and needs judgment.

## Rule

Applies when a scan lists the sites that a migration or a claim of every site covers. Action: match the decisive property, for example the program argument, with any callee, then judge each hit. Check: the report shows the wide scan and a reason for each hit that it excludes.

## Related lessons

[[list-the-sites-before-a-document-claims-every-site]]
