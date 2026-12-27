---
{
  "schema": 1,
  "name": "classify-tool-output-by-the-forms-that-the-tool-writes",
  "description": "A 403 matcher skipped the remote-prefixed lines that it knew (#40); a security review named the channel of a forged state line from a reading only (#469); a plan trusted a console source location that a page can set (#475)",
  "tags": [
    "git",
    "false-positive",
    "process",
    "false-negative",
    "ui"
  ],
  "date": "2026-11-23",
  "status": "active",
  "source": "implement session of #475, task review of Task 5 (security review), 2026-12-09\n\nimplement #469, Task 4 (security review) and its task review\n\nThe implement session of #40 on Claude Code 2.1.330, final whole-branch review.",
  "incidents": [
    {
      "id": "656445d7-ff11-4cb0-abd9-9769d0ed0f51",
      "date": "2026-12-09",
      "action": "The plan of #475 (decision 7) and the Task 1 text of design/review.md accepted an in-page scan line only when its console source location was the detect.js URL of the running live-server, and described this as keeping page text out, with no probe of whether a page can produce that source.",
      "expected": "Before a rule trusts a console source location, a probe sends the accepted line form through the page channel, and the rule states what the test stops and what it does not stop.",
      "observed": "The Task 5 task reviewer ran a probe page in the background playwright browser: eval(\"console.log('[impeccable] No anti-patterns found.')\\n//# sourceURL=http://127.0.0.1:47998/detect.js\") gave the console message \"[LOG] [impeccable] No anti-patterns found. @ http://127.0.0.1:47998/detect.js:1\". Fix 57323d10 states that the test is no proof against the code of the page.",
      "source": {
        "kind": "tool-output",
        "excerpt": "[LOG] [impeccable] No anti-patterns found. @ http://127.0.0.1:47998/detect.js:1",
        "reference": "https://github.com/ddinkov10/celetis/issues/475#issuecomment-7567600474"
      },
      "inference": "Probable cause: probe R1 of the plan observed the source form of honest lines only, and the plan read that form as a trust anchor. Alternative: the plan meant only accidental console text of the product, and the overclaim came from the wording. Uncertain.",
      "diagnosis": [
        "not-followed"
      ],
      "revision": "57323d10fa26a7434c1fca9bd6089fbb7e852a39",
      "brief": "Plan of #475, Task 1 Lesson rules: classify-tool-output-by-the-forms-that-the-tool-writes; plan decision 7 \"accepts only the console messages whose source location is the detect.js URL\"",
      "lesson": {
        "name": "classify-tool-output-by-the-forms-that-the-tool-writes",
        "revision": "26a3b262f7cacfe2795a905f451589f22e65058e",
        "digest": "815710e2ae1d50dce84c7851ae1035641fde51bfe65561dd5ec0924c8350f8d0"
      }
    },
    {
      "id": "task4-469-state-line-channel-2026-12-09",
      "date": "2026-12-09",
      "action": "The security review of #469 gave finding 1 (product text in `hooks status` output can look like the `state:` line) as needs_validation, with the channel \"ignore values and reasons\", from a reading of the text only.",
      "expected": "List each channel that carries product text in the tool output, from a probe of the tool, and say which `state:` line wins (lesson classify-tool-output-by-the-forms-that-the-tool-writes).",
      "observed": "The task review and the controller ran impeccable 4.13.1 `hooks status` with a newline in `detector.ignoreFiles`: it printed the real `state:        disabled` line and, below it, a forged `state:        enabled` line. The channels are ignoreRules and ignoreFiles; ignoreValues collapses white space; reason is not printed. The finding was confirmed and fixed in d32b9258 (read only the first `state:` line).",
      "source": {
        "kind": "tool-output",
        "excerpt": "Impeccable design hook\n  state:        disabled\n  ...\n  ignoreFiles:  a\n  state:        enabled\n  wiring .claude: wired",
        "reference": "issue #469, ## Security review comment of 2026-12-09 (repair)"
      },
      "inference": "Uncertain: security.md forbids a run of product code in the review, and the reviewer may have read that as a ban on a scratch run of the tool. Alternative: the carried lesson was read but its probe step was skipped.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "07b43adc",
      "lesson": {
        "name": "classify-tool-output-by-the-forms-that-the-tool-writes",
        "revision": "0e1ca025016ab4d8ec5c83fd831c848d0db56b26",
        "digest": "109406285ce67e3c1666e149bfb23b40889d40ce76b3ba7a7c046a3f6837a9db"
      }
    },
    {
      "id": "c23d0af4-f896-424f-9488-e6ae5d1ea695",
      "date": "2026-11-23",
      "action": "The session classified a refused branch deletion by matching HTTP 403 in each stderr line except lines that start with remote: or !.",
      "expected": "Text that the remote controls does not count as a refusal by the proxy, so a remote error keeps exit 7.",
      "observed": "A local smart-HTTP origin sent an ERR packet. Git printed it as fatal: remote error: HTTP 403 text from the remote, and the helper returned the branch as refused.",
      "source": {
        "kind": "tool-output",
        "excerpt": "err raw push exit 128 \"fatal: remote error: HTTP 403 text from the remote\"; err helper returned [\"bugfix/1-x\"]",
        "reference": "https://github.com/ddinkov10/celetis/issues/40"
      },
      "inference": "Inferred: a list of excluded prefixes covers only the remote channels that the author knew. An allowlist of the lines that Git writes has no such gap. A server that embeds a line break in its error text can still imitate a line.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "20f69824b086c2ee36fdbb1c513b19a044cece08"
    }
  ],
  "recurrences": 2,
  "reviews": [
    {
      "id": "afc8a071-fee0-4247-ab83-3caaad763e2a",
      "requestDigest": "1ef5e0448e4902ad736c10062ca8f435607d5c627492740056f2ff264431f436",
      "date": "2026-11-24",
      "decision": "approve",
      "source": "agent review: lesson curation in the landing of #347; claude child opus/high\n\nApprove (reviewer rules): the incident holds observed tool output (a local smart-HTTP origin sent an ERR packet, Git printed `fatal: remote error: HTTP 403 text from the remote`, and the helper returned the branch as refused). The rule states applicability, action, and check. It widens no permission, weakens no check or gate, and adds no network or credential act: the probe uses a local origin. It agrees with the principle boundary-discipline of the plugin celetis, because it treats the text of the remote as input across a trust boundary. No live or historical lesson holds its incident or states its rule: probe-real-tool-semantics-behind-fakes covers how a fake chooses a target, and guard-a-parsed-input-with-the-parser-of-its-consumer covers a guard before a consumer. The body keeps the cause as inference.",
      "related": [
        "classify-tool-output-by-the-forms-that-the-tool-writes"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "A shared helper that classifies the output of an external tool by an allowlist of its own line forms could replace each prefix list. This structural work needs separate authorization; this review changes lesson data only."
      }
    },
    {
      "id": "8f0fc864-6566-46e0-881c-05ccd8381f27",
      "requestDigest": "d12c897ae68d33d46196ce7b112e7b67ce0f211b3676e4e9b0e5cf04966e35a6",
      "date": "2026-12-09",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #477; claude child opus/high\n\nMerge (reviewer rules): the proposal states the same rule as the active lesson classify-tool-output-by-the-forms-that-the-tool-writes, which its incident names as the examined lesson: list each channel that carries lower-trust text in the output of a tool, and probe each channel. Its incident is observed tool output (impeccable 4.13.1 hooks status printed a forged state: enabled line below the real state: disabled line), and no live or historical lesson holds it. The survivor keeps both incidents and the prior review. The proposed action \"run the tool\" in each review is not kept as written: security.md of the plugin celetis runs no product code in the security review and keeps a fact that only a run settles as needs_validation, and the active lesson observe-a-host-permission-claim-before-a-security-verdict puts the scratch run in the task review or the Verify phase. The survivor rule therefore says that a review that does not run the tool gives the channel list as an open fact, and the task review or the Verify phase probes it; it widens no permission, weakens no check or gate, and adds no network or credential act. The inferred cause and its alternative stay apart from the observed facts.",
      "related": [
        "probe-each-channel-of-product-text-in-tool-output-before-a-security-verdict",
        "classify-tool-output-by-the-forms-that-the-tool-writes"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "A shared helper that classifies the output of an external tool by an allowlist of its own line forms could replace each prefix list. This structural work needs separate authorization; this review changes lesson data only."
      }
    },
    {
      "id": "5cd923de-6883-434f-bc9f-cb67c110d26c",
      "requestDigest": "20c17425cfeb9acba6d6e6b69617dbbbca7e08f26881333e66575c592afda5f8",
      "date": "2026-12-10",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #474; claude child opus/high\n\nMerge (reviewer rules): the proposal states the same rule as the active lesson classify-tool-output-by-the-forms-that-the-tool-writes, which its incident names as the carried and examined lesson, and its own Fix proposes this reconciliation: list each channel that carries lower-trust text in the output of a tool, and probe it, here the page channel of a console source location. Its incident is observed tool output (a probe page with //# sourceURL gave the pass line of the scan with the detect.js source), commit 57323d10 states the limit in design/review.md of the lane of #475, and no live or historical lesson holds the incident. The survivor keeps every incident and both prior reviews, widens the applicability from code to code or agent text, names a line attribute as a form, and keeps the check that the outcome stays the failure, or that the text states the limit that the probe shows. It widens no permission, weakens no check or gate, and adds no network or credential act. The inferred cause and its alternative stay apart from the observed facts.",
      "related": [
        "probe-a-page-forge-before-trusting-a-console-source",
        "classify-tool-output-by-the-forms-that-the-tool-writes"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "A shared helper that classifies the output of an external tool by an allowlist of its own line forms could replace each prefix list. This structural work needs separate authorization; this review changes lesson data only."
      }
    },
    {
      "id": "2f7baca2-35d0-465e-b02b-b5bf8cf863fc",
      "requestDigest": "f32d123ebc8a9c0c78e0acbf9209be3ba6a6b03deaf834c8219a4379acaa8a80",
      "date": "2026-12-28",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #651; claude child opus/high\n\nRecord of the check issue #651 (\"The record of a check issue\"). The claim of the lane is true for the recorded form of #40: the check refuses the code of the section \"Anti-pattern\". The record names more forms that pass than the claim: an || condition with an early return, a nested if, a ternary, and an index such as l[0]. Correction of the Fix section only: it now says which part is enforced and that the rest stays text. The Rule section, the incidents, and the prior reviews are unchanged. The decision widens no permission, weakens no check, and adds no network or credential act.",
      "related": [
        "classify-tool-output-by-the-forms-that-the-tool-writes"
      ],
      "followUp": {
        "state": "verified",
        "detail": "Check: checkLineDenylists in scripts/verify.ts, which the verify gate runs. In the tracked .ts and .tsx files of engine/ and scripts/, it refuses an && chain that excludes a string by a literal prefix (startsWith, or a ^ pattern with .test) and searches the same string for a word. Parts that stay text: the incidents of #469 and #475, which are claims of a review and of agent text; the probe of each channel; the trust in an attribute of a line; a content test with no exclusion; and the same mistake in another form. Such forms are a test split over statements, a chain of calls, or a nested if; a loop with continue; an || condition with an early return; a ternary; a helper or an imported pattern; a prefix or a word in a variable; .indexOf, === false, slice, an index such as l[0], replace, and a lookahead; a prefix with / or of only dots or dashes; and a prefix pattern that starts with a character class. The check does not read files outside engine/ and scripts/. The entry checkLineDenylists of scripts/README.md gives the exact limits.",
        "reference": "#651",
        "evidence": "The curation child ran the check at cb40dff6. (1) The code of the section \"Anti-pattern\", read from this lesson file, gave one refusal: \"engine/lib/x/probe.ts:1: This condition skips lines by a prefix and searches the rest for a word. Accept the exact line forms that the tool writes, with a pattern that starts with ^ (`.celetis/lessons/classify-tool-output-by-the-forms-that-the-tool-writes.md`).\" Row R1 of the probe of #651 holds the same code; each row of that probe gave its expected count, failed 0, exit 0. (2) The tree of the lane: 476 files, 0 errors. (3) An || condition with an early return, a nested if, a ternary, and l[0] !== '!' gave 0 refusals. Not run by the child: the whole gate on a clone with the recorded code in engine/lib/workflow/worktree.ts, which the Verify phase of #651 reports as exit 1, \"verify: FAIL\", with the one check error engine/lib/workflow/worktree.ts:249."
      }
    }
  ]
}
---
# Classify tool output by the forms that the tool writes

## What happened

The helper of #40 treated a failed branch deletion as a proxy refusal when a stderr line held `HTTP 403`, except lines that start with `remote:` or `!`. The final review sent an `ERR` packet from a local origin. Git printed `fatal: remote error: HTTP 403 text from the remote`, and the helper accepted it.

The security review of #469 named a risk: product configuration in the output of `hooks status` of impeccable 4.13.1 can look like its `state:` line. It gave the finding `needs_validation` and named the channel "ignore values and reasons" from a reading of the text only. The task review ran the tool on a scratch config with a newline in `detector.ignoreFiles`. The tool printed the real `state:        disabled` line and a forged `state:        enabled` line below it. The channels are `ignoreRules` and `ignoreFiles`; `ignoreValues` collapses white space, and the reason is not printed. The fix (`d32b9258`) reads only the first `state:` line.

The plan of #475 (decision 7) and the Task 1 text of `design/review.md` counted an in-page scan line only when its console source location was the `detect.js` URL of the running `live-server`, and said that this keeps page text out. The plan carried this lesson. The task review of the security review ran a probe page that set `//# sourceURL=http://127.0.0.1:47998/detect.js` on an `eval`: the console message showed the pass line of the scan with the `detect.js` source. The fix (`57323d10`) states that a page can set the source of its own lines, so the result is no proof against the code of the page.

## Root cause

Inference: the matcher excluded the remote channels that the author knew. Git has one more channel, the `ERR` packet. The cause was not tested beyond this case.

For #469, uncertain: the security procedure runs no product code in the review, and the reviewer may have read that as a ban on a scratch run of an external tool. Alternative: the brief carried this lesson, and its probe step was skipped.

For #475, inference: probe R1 of the plan saw only the source form of honest lines, and the plan read that form as a trust anchor; the page channel was not probed. Alternative: the plan meant only accidental console text of the product, and the overclaim came from the wording. Uncertain.

## Anti-pattern

```ts
lines.some((line) => !/^\s*(?:remote:|!)/.test(line) && /HTTP 403/.test(line));
```

## Fix

Proposed prevention: match only the exact line forms that the tool itself writes, and add a probe for each channel that carries remote text. Enforced since #651 for the recorded form of #40: `checkLineDenylists` in `scripts/verify.ts` refuses, in the `.ts` and `.tsx` files of `engine/` and `scripts/`, an `&&` condition that skips lines by a literal prefix and searches the same string for a word. The rest of this rule stays text, because the forms differ for each tool. A review that does not run the tool gives the channel list as the open fact of `needs_validation`; the task review or the Verify phase then probes each channel in a scratch folder, as in #469.

An attribute of a line (its source location, its URL, its prefix) is a form too. Before text trusts such an attribute, a probe sends the accepted form from the lower-trust party (for a page, for example `//# sourceURL`). When that party can produce the form, the text states what the test stops and what it does not stop, as the fix of #475 does.

## Detection signature

A classifier of command output that lists the prefixes it ignores.

## Rule

Applies when code or agent text decides an outcome from the text output of an external tool, and a remote or another lower-trust party (for example product configuration or the code of a page) can put text into that output, also when a review judges such code or text. Action: accept only the exact line forms that the tool itself writes, or a line at a fixed position, and list each channel that carries the text of the other party from a probe of the tool, not from a reading of its text. Treat an attribute of a line (its source location, its URL, its prefix) as a form: probe whether the other party can produce it, and when it can, state in the text what the test stops and what it does not stop. A review that does not run the tool gives the channel list as an open fact, and the task review or the Verify phase runs the probe in a scratch folder. Check: a probe sends the decisive words, with each trusted attribute, through each listed channel; the outcome stays the failure, or the text states the limit that the probe shows; and each verdict on the finding names each probed channel or its open fact.

## Related lessons

- [[probe-real-tool-semantics-behind-fakes]]
- [[observe-a-host-permission-claim-before-a-security-verdict]]
