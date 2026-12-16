---
{
  "schema": 1,
  "name": "take-each-identity-value-of-a-fake-host-from-its-real-reader",
  "description": "Fake hosts gave values that their readers do not take: a plan gave a synthetic host the status app claude, so the step end never ended a session (#156), and a fake claude sent no OSC 7501 status, so the board never saw its session through three fixes (#515)",
  "tags": [
    "test",
    "false-negative",
    "platform-quirk",
    "recurring",
    "refix"
  ],
  "date": "2026-12-08",
  "status": "active",
  "source": "The verify session of #515 on Claude Code, scenario V4, 2026-12-16\n\nverify session of ddinkov10/celetis#156, rebuild of the lab fixture of Task 8",
  "incidents": [
    {
      "id": "a0c9b4bf-5d63-42d8-80be-8b5583854814",
      "date": "2026-12-16",
      "action": "The session pressed Accept with a fake claude that sent no OSC 7501 status, then tried a native fake and a daemon restart from the installed engine before it read the session readers.",
      "expected": "The card of #46 shows the session of the new tab, and a second press answers that #46 already has a session.",
      "observed": "Three presses opened a tab and the fake got /celetis:accept-epic #46, but the card stayed in starts and then showed Session not detected; hc get gave status null.",
      "source": {
        "kind": "tool-output",
        "excerpt": "hc get t4: \"status\":null,\"reported\":false; after the fake wrote ]7501;app=claude-code:state=idle: card {\"state\":\"waits\",\"go\":true,\"sessionId\":\"t11\"} and second press {\"error\":\"#46 already has a session; use Go\"} 409",
        "reference": "issue #515, Runtime verification for #515, V4"
      },
      "inference": "Inferred: the fake was built from the argv and prompt of the plan, with no read of readTerminal and sessionsOf. Uncertain: whether the daemon restart from the installed engine was also needed.",
      "diagnosis": [
        "not-followed"
      ],
      "revision": "6dab091c4c530d2bdfa17ee3f248cca1b559faef",
      "brief": "The Verify phase of the plan of #515 lists .celetis/lessons/take-each-identity-value-of-a-fake-host-from-its-real-reader.md among its lesson rules.",
      "lesson": {
        "name": "take-each-identity-value-of-a-fake-host-from-its-real-reader",
        "revision": "e5e1221ca0cff5605455869d9cf912fc920b9024",
        "digest": "3c2c2c69e96955933bc9585f4c3d224dee914dd4e39c5885a2199431ebb5aa45"
      }
    },
    {
      "id": "11461ac3-f1ee-4018-baa2-a02349679ca1",
      "date": "2026-12-08",
      "action": "Task 8 of the plan of #156 told the synthetic Claude host of the lab fixture to report its status as `\\x1b]7501;state=working:app=claude\\x1b\\\\` (the task facts of Task 8), and the Verify fixture first used that value.",
      "expected": "The synthetic host reports the status that the step end of the daemon accepts as the status of a Claude step, so the daemon ends the session at its idle turn as it ends a real Claude Code session.",
      "observed": "The session reported `done`, and the daemon never sent `/exit`. `sessionTurn` in `engine/lib/run/activities.ts` returns null when `view.host !== host`, and `readTerminal` maps the status app through `hostAdapter(host).app`, which is `claude-code` for Claude. With `app=claude-code` the step end sent `/exit` and the host exited 0.",
      "source": {
        "kind": "tool-output",
        "excerpt": "claude.log: `#5824aff report done` and no `typed \"/exit\"` line for 15 s; hc get: `\"status\":\"done\"`; after the fix: `#d7e2e8f typed \"/exit\\n\"`, `#d7e2e8f exit 0`; engine/lib/terminal/terminal.ts:46 `const hostOf = (app: unknown): Host | null => hosts.find((host) => hostAdapter(host).app === app) ?? null;`",
        "reference": "https://github.com/ddinkov10/celetis/issues/156#issuecomment-7515077877"
      },
      "inference": "The plan took the value from the form that the engine writes for its own hold status (`app=celetis-hold`) and the host name, not from the reader of the status. Uncertain: the implement session may have used another value in its own fixture, which this container did not have.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "637bf27f29ea47c4f9a0ad6161e6daf16a7792a1"
    }
  ],
  "recurrences": 1,
  "reviews": [
    {
      "id": "2ca4d979-3045-4bd1-b9e5-adb8de911c6c",
      "requestDigest": "b9073ed6d068d81a905a3ae61e647fda901b4ddc22ea8182b4c59400a2cb7ef2",
      "date": "2026-12-08",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #156; claude child opus/high\n\nEdit, then approve (reviewer rules: Approve, with Edit first when its text needs a correction). The proposal has observed tool-output evidence (claude.log with no typed /exit line under app=claude, and /exit with exit 0 under app=claude-code), and its rule states applicability, action, and check; it widens no permission, skips no check, and adds no network or credential act. No live or historical lesson holds its incident or states its rule: derive-fixture-state-from-real-producers covers derived state of a fixture from real producers, derive-plan-oracle-values-from-real-producers covers expected oracle values, and probe-real-tool-semantics-behind-fakes covers the target inputs of a faked tool. Correction: a value taken only from the product reader can hide a mismatch between that reader and the real program that the fake stands for, which probe-real-tool-semantics-behind-fakes and take-a-native-result-shape-from-a-recorded-real-call guard against; the edit adds one recorded real emission when the check can run the real program, else an explicit not-confirmed label, so that the rules stay compatible. The edit also links take-a-native-result-shape-from-a-recorded-real-call. Evidence, incidents, tags, and description are unchanged.",
      "related": [
        "take-each-identity-value-of-a-fake-host-from-its-real-reader"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "No structural follow-up beyond the prevention that the lesson body names as proposed; this review changes lesson data only."
      }
    },
    {
      "id": "a0f9e998-1089-4dae-89aa-5b58585d62d0",
      "requestDigest": "9954bacf97a3348db585db570737ad3ccb7f8a5cd54466115e38b978ce6188d5",
      "date": "2026-12-16",
      "decision": "merge",
      "source": "agent review: lesson curation in the landing of #515; claude child opus/high\n\nMerge (reviewer rules: merge a proposal into an active lesson that states the same rule, and keep every incident). The proposal has observed tool-output evidence (hc get gave status null for the fake tab; after the fake wrote app=claude-code the card showed the session and a second press answered 409). Its rule, take each value that the session readers read from the reader and show it to the reader before the first press, is the rule of take-each-identity-value-of-a-fake-host-from-its-real-reader applied to the session readers of the board, and its incident names that lesson as one that was in the lesson rules and not followed. No live or historical lesson holds its incident. It widens no permission, skips no check, and adds no network or credential act. The survivor keeps both incidents in input order and the prior review, adds the tags recurring and refix, extends the rule with every value of each reader and a control before the first act, and keeps the facts of the code (readTerminal, sessionsOf) apart from the inferred causes and the untested alternative of the daemon restart.",
      "related": [
        "check-that-the-board-reads-a-fake-host-session-before-the-press",
        "take-each-identity-value-of-a-fake-host-from-its-real-reader"
      ],
      "followUp": {
        "state": "proposed",
        "detail": "A shared fake host of the lab that takes its status app from the host adapter and emits OSC 7501 with the foreground program of the real host, so that no fixture writes these identity values by hand. The #515 incident recurred while this lesson was in the lesson rules of the phase. This structural work needs separate authorization; this review changes lesson data only."
      }
    }
  ]
}
---
# Take each identity value of a fake host from the code that reads it

## What happened

The plan of #156 described a synthetic Claude Code host for a lab fixture. Its task facts gave the status report `\x1b]7501;state=working:app=claude\x1b\\`. A fixture built from that value started real step sessions, but the daemon never ended one at its idle turn: the step end found no current turn, because `readTerminal` maps the status app with `hostAdapter(host).app`, which is `claude-code`. With `app=claude-code` the step end sent `/exit` and the session ended as a real one does.

The Verify session of #515 checked the press Accept of the board in a full lab, with a fake `claude` that wrote its argv and waited. The first fake was a Bun script, and it sent no status. The tab opened and the fake got the prompt `/celetis:accept-epic #46`, but the card stayed in `starts` and then showed "Session not detected". Two more fixes failed: a native fake named `claude` (still no session), and a restart of the lab daemon from the installed engine (still no session). `hc get` showed `"status":null` for the tab. The fourth fake wrote `\x1b]7501;app=claude-code:state=idle\x07`, and the card then showed the session (`sessionId` t11, Go), and a second press answered `#46 already has a session; use Go`. The Verify phase of the plan of #515 listed this lesson among its lesson rules.

## Root cause

Inferred for #156: the plan named the value from the host name and from the form of another status that the engine writes, and read no code that consumes the value. Alternative: the implement session used another value that was not recorded.

Code facts for #515: `readTerminal` of `engine/lib/terminal/terminal.ts` takes the host from `status.app` (`hostOf`), and `sessionsOf` of `engine/board/place.ts` drops a terminal whose host or status is null, and also reads the foreground program of the terminal. Inferred for #515: the session built the fake from the argv and the prompt that the plan named, and read no reader of the session before the first press, although this lesson was in its lesson rules. Alternative, not tested: the restart of the lab daemon from the installed engine was also needed; the run did not test the status report with the lane daemon.

## Fix

Proposed prevention, not enforced: before a fake host, a fake tool, or a fixture writes an identity value (an app name, a host name, a session ID form, a transcript row), find the code that reads that value in the target and copy the value from it, with its file and line in the fixture. List every value that each reader takes, not only the value that the plan names: for a session that the board or the daemon must see, the status app and state of OSC 7501 and the foreground program. Before the first press or run that needs the fake session, confirm with `hc get <terminal> --json` in the lab that `status.app` is the adapter app. When the real program that the fake stands for can run in the check, one recorded real emission confirms that the reader value is the value that the real program writes. Only a run of the behavior can confirm the value, so the rule stays text.

## Detection signature

A fixture session reports an idle or done status, and the daemon never sends the exit request; `hc get` shows the status, and the step-end record is absent or `checking`.

A press of the board answers `{"ok":true}` and the tab runs, but the card stays in `starts`, then shows "Session not detected. Check the terminal before starting again."; `hc get` gives `"status":null`.

## Rule

Applies when a plan, a fixture, or a probe makes a fake host, tool, or service emit an identity value that the product reads (a status app, a host or agent name, an ID format, a record field, a foreground program), and when a check needs the board or the daemon to see a session of a fake host. Action: find each reader of the value in the product code, list every value that each reader takes, and take each value from that reader, citing its file and line; do not derive it from a name, from another value of the same kind, or from the argv and prompt that a plan names. When the check can run the real program that the fake stands for with no network or credential act that the task does not already permit, record one real emission of the value and confirm that it equals the reader value; else name the value in the report as taken from the reader and not confirmed against the real program. Before the first act that needs the fake session (a press, a run), run one control that shows each value to its reader, for example one `hc get` of the fake terminal that shows the status app. Check: the fixture names the reader file and line of each identity value, the report gives the recorded real value or that label for each one, and one control run before the first act shows the reader accepting the value (for example `hc get` shows the adapter status app, or the step end sends its exit request to the fake host).

## Related lessons

[[probe-real-tool-semantics-behind-fakes]]
[[derive-fixture-state-from-real-producers]]
[[take-a-native-result-shape-from-a-recorded-real-call]]
[[resolve-a-fake-program-with-the-caller-before-the-first-run]]
