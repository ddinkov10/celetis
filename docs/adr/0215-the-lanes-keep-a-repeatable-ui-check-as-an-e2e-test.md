# The lanes keep a repeatable UI check as an e2e test

## Date

2026-12-20

## Related

- [Issue #493](https://github.com/ddinkov10/celetis/issues/493): the spec (the body of the issue,
  `Spec: 2026-12-20`).
- [ADR-0018](0018-setup-proposes-and-tests-the-worktree-setup.md): its clause "Setup installs no
  tool." is narrowed here.
- [ADR-0100](0100-agent-browser-checks-run-in-a-background-browser.md): its browser roles are
  narrowed here for a Verify scenario that is an e2e test.
- [ADR-0060](0060-impeccable-gives-the-options-of-web-and-mobile-look-decisions.md),
  [ADR-0067](0067-component-research-binds-behavior-and-guides-looks.md), and
  [ADR-0112](0112-the-lanes-of-a-web-product-consult-modern-web-guidance.md): optional tools that a
  session never installs. Their clauses stay true.

## Context

Celetis had no tool for a repeatable UI check. A Verify scenario of a web app saved no test, and a check of a mobile app by hand proved one build only. The maintainer asked for "a capability to run and write e2e tools there and use real device or simulator to achieve it" (issue #493).

## Constraints and evidence

- A lab on macOS, on 2026-12-20, with Xcode 27.3 and an iOS simulator (iPhone 17, iOS 26.3). Tools: `e2e` 0.26.1, `@e2e-dev/web` 0.17.2, `@e2e-dev/mobile` 0.13.1 with agent-device 0.21.45. Hosts: Claude Code 2.1.353 (`claude --version`) and OpenCode 2.5.1 (`opencode --version`), read on 2026-12-20.
- A run that stops before its tests keeps the earlier `.e2e/report.json` on disk. A reader must check the report time, and no older report counts as a result.
- Exit 0 covers a skipped test and a flaky test. Exit 1 is a test failure, and exits 2 and 3 are config, collection, and process errors. So the exit code alone is no PASS.
- A second run can take a simulator that the first run holds, with no lock error. The first run then exits 1 with `APP_NOT_OPEN: ... No active session`, so its report is not its result. Read the held device with `agent-device session list` before a run; that list covers one agent-device state folder only.
- `e2e` is before 1.0. Android was not checked: this Mac has no `adb`. Native Windows runs `e2e` only inside WSL, by its documents.
- Codex was not checked (ADR-0146 of this repository).

## Decision

- The suggested runner is `e2e`, with its mobile engine on agent-device. The maintainer picked this tool in issue #493.
- One shared procedure module holds the rules of the runner, the device, the test, and the PASS. The lanes cite it. No engine command and no contract field change.
- Setup offers the install of `e2e` once, after one yes of the maintainer, and runs the tool's installer in the main checkout. This is the one exception to the rule that setup installs no tool. The lanes install nothing, and they run no `init`, `upgrade`, `login`, `explore`, `telemetry`, or `feedback` of the runner.
- A lane runs a mobile test only on a `device` that the runner config names. A physical phone is
  used only when the maintainer named it. When the config has a real-device target and that device
  is available, the lane uses it. Otherwise it uses the simulator or the emulator and prints one
  line with the reason. A lane never passes `--device` and never sets `E2E_DEVICE`. A value that a
  person set in the machine's environment counts as a device that the maintainer named. The record
  of a run names the device and its UDID.
- A test uses exact locators and no agent or model step, so it needs no model key.
- A skipped test, a flaky test, or a run with no test is no PASS.
- The saved tests do not join a landing suite by themselves. Each product decides that in its own suite command.

## Constitution

Read: `CONSTITUTION.md`, amended 2026-12-02.

- Serves: 2 Autonomous steps: an agent runs a mobile check that waits for a person today.
- Serves: 3 Verified landing: the check of a change becomes a repeatable test on the lane commit.
- Tension: 4 Product neutrality: setup suggests one named tool. Goal 2 wins, because each product can refuse the offer.
- Hard limits and non-goals: none touched. The runner, its config, and its tests are files of the product, and Celetis adds no check to a landing suite.

## Alternatives considered

- **B, an engine command.** A config section and a command `celetis e2e` would enforce the device rule. Rejected for now: it wraps a tool that is before 1.0 in an interface that Celetis must maintain. The engine can take over the device rule later, when agents break it.
- **C, only the skill that `e2e` ships.** Rejected: that skill does not know the lanes. Nothing gives the device rule, the failing test before a fix, or one test per check.
- **Maestro or Playwright only.** Rejected as the suggested tool: Maestro does not support a physical iPhone, and Playwright does not drive a native app. A product that already has one of them keeps it.

## Consequences

- A repeatable UI scenario of a lane becomes a saved test. A look check stays a look check.
- Each machine needs Node, Xcode or the Android SDK, and the signing values for a physical iPhone. Claude Code needs one approval of the project MCP server.
- The device rule is text, so the engine does not enforce it. The committed `device` name limits the risk, because the runner then uses only that device.
- ADR-0060, ADR-0067, and ADR-0112 keep their clauses: the lanes still install no optional tool.
- Open checks: a physical phone, connected and disconnected; Android; native Windows; the MCP server of the runner in a step session; Codex.

## Reconsider when

- The runner changes its config or its commands in a way that breaks the module, or it reaches 1.0.
- Agents break the device rule in a run. Then the rule moves into an engine command (alternative B).
- A product needs a runner that `e2e` does not cover.
