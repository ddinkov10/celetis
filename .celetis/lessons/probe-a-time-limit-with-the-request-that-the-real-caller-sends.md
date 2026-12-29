---
{
  "schema": 1,
  "name": "probe-a-time-limit-with-the-request-that-the-real-caller-sends",
  "description": "Two probes of one idle timeout each sent another request than the claim covered, and each gave a false claim about the Unix socket of the daemon (#668)",
  "tags": [
    "networking",
    "platform-quirk",
    "process"
  ],
  "date": "2026-12-29",
  "status": "active",
  "source": "Tasks 5 and 10 of the build of #668",
  "incidents": [
    {
      "id": "b7e1c2a4-10f1-4c9e-9a57-668010100001",
      "date": "2026-12-29",
      "action": "Task 5 of #668 set idleTimeout: 0 on the Unix socket of the daemon from a probe, and Task 10 then reported that Bun applies no idle timeout to a Unix socket from another probe.",
      "expected": "Each probe uses the request that the claim covers: an open is a POST.",
      "observed": "A GET is cut after 12 s, a POST is not. The first probe used a GET and gave a false reason for the option; the second used a POST and gave a false general claim.",
      "source": {
        "kind": "tool-output",
        "excerpt": "get default -> ERR ECONNRESET, 12017 ms; post default -> ok 25003 ms (Bun 1.4.4, macOS, Bun.serve on a Unix socket)",
        "reference": "Commits c0e828b2 (option added) and 661daf2c (option removed) of #668"
      },
      "inference": "Inferred: each probe took the shortest request that shows a wait, not the request of client.ts.",
      "diagnosis": [
        "unknown"
      ],
      "revision": "c0e828b2"
    }
  ],
  "recurrences": 0,
  "reviews": [
    {
      "id": "b8d5940e-1609-4743-8c8e-7235e8d9adfc",
      "requestDigest": "0687702e798ce3a95f6e0166bce2055911323184453936d87f5dfaea3b0630f2",
      "date": "2026-12-29",
      "decision": "edit",
      "source": "agent review: lesson curation in the landing of #675; claude child opus/high\n\nEdit (reviewer rules): the proposal has observed tool-output evidence, and the commits c0e828b2 and 661daf2c hold the option, its false comment, and its removal. The rule states applicability, action, and check, widens no permission, weakens no check or gate, and adds no network or credential act. No live or historical lesson holds the incident. No merge applies: name-a-cause-only-from-two-probes-that-differ-in-that-one-factor covers a cause named from two sessions, and this rule covers the request that a probe of a time limit sends. Attributed correction of the incident, which stays unchanged: its observation \"A GET is cut after 12 s, a POST is not\" holds only for a POST with a nonempty body. The curation child ran Bun 1.4.4 on macOS with a handler that waits 16 seconds on a Unix socket: GET, POST with no body, and POST with an empty body gave ECONNRESET after 12005 ms; POST and DELETE with the body {} gave 200 after 16003 ms; with idleTimeout 0, GET and POST with no body gave 200. The edit adds this result, a rule sentence about the single factor, two related lessons, and tags of the vocabulary in place of the unknown tag \"engine\".",
      "related": [
        "probe-a-time-limit-with-the-request-that-the-real-caller-sends"
      ],
      "followUp": {
        "state": "not-needed",
        "detail": "The rule stays text, because which request a probe must copy from the real caller is a judgment. Probes of a build are temporary files, so no gate job reads them."
      }
    }
  ]
}
---
# A probe of a time limit sends the request that the real caller sends

## What happened

In the build of #668, a task set `idleTimeout: 0` on the Unix socket of the daemon (c0e828b2), for an open that waits longer than 10 seconds. Its probe sent a GET, and `Bun.serve` cut that request. Each open is a POST with a JSON body, and Bun does not cut that request. The task review passed the option with a false comment. A later task removed the option, saw no failure, and reported that a Unix socket has no idle timeout. Its probe sent only a POST.

A control then compared GET and POST, with and without the option, and the option went (661daf2c). The commit message says that a GET is cut and a POST is not.

Addendum of the curation at the landing of #675: the method is not the factor. A probe with Bun 1.4.4 on macOS, with a handler that waits 16 seconds on a Unix socket, gave these results. A GET, a POST with no body, and a POST with an empty body were cut after 12 seconds. A POST and a DELETE with the body `{}` got their answer. With `idleTimeout: 0`, a GET and a POST with no body got their answer.

## Root cause

Inferred: each probe took the shortest request that shows a wait. Neither one read the request that `engine/lib/daemon/client.ts` sends. The control changed the method and the body together, so its conclusion named the wrong factor.

## Fix

Proposed prevention, not proven enforcement: copy the request of the real caller into the probe. The rule stays text, because which request a probe must copy is a judgment.

## Rule

Applies when a probe supports a claim that a time limit of a server, a client, or a proxy cuts a request, or does not cut it. Action: read the call of the real caller, and send its method, its body, and its client in the probe. Before an option for the limit ships, remove the option and show that the real path fails without it. State the result only for the inputs that the probe sent. Name one property of the request as the cause only when two probes differ in that property alone. Check: the report names the method, the body, and the client of the probe and of the caller, and gives the result of the real path with and without the option.

## Related lessons

[[name-a-cause-only-from-two-probes-that-differ-in-that-one-factor]]
[[compare-a-new-wait-of-a-command-with-the-time-limit-of-each-caller]]
