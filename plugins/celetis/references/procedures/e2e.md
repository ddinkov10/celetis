# The e2e tests of a product

The rules of an end-to-end (e2e) test of the product in a lane. Each rule names a role: the e2e runner of the product. The suggested runner is `e2e`, and each `e2e` command in this file is the example of one runner. The rules of this file rank above the skill or the guide of the runner where the two differ.

## Contents

- The runner: how a step finds the e2e runner of the product.
- No runner: the one line of a project with no runner.
- The device: the device that a run can use.
- The e2e task: the Verify scenarios that become e2e tests.
- The test: how the build writes a test.
- The PASS: how Verify runs a test and reads its result.

## The runner

Find the e2e runner of the product in this order:

1. A line of the `AGENTS.md` of the product that names the e2e runner. The table below gives each form of a line. The line `End-to-end tests: none.` ends the search, also when a config file of a runner exists. The lanes then use no runner, and "No runner" does not apply.
2. With no such line, the config file of an e2e runner, for example `e2e.config.ts` or `playwright.config.ts`. Search the whole project, not only its root. A file of an installed package does not count.
3. With neither, the project has no e2e runner, and "No runner" applies.

An agent reads each line as text, and no program parses it.

| Line of the `AGENTS.md` of the product | Act |
| --- | --- |
| `End-to-end tests use e2e; read .agents/skills/e2e/SKILL.md before writing or running one.` This is the line that `e2e init` writes | The runner is `e2e`. Read that skill before you write or run a test |
| A line that names another runner, for example Playwright or Maestro, and its run command | The runner is that runner. Run its tests with that command |
| A build line of a mobile target: the command that builds the app for that target, and the path of the result | Run that command in the lane before a run on that target |
| `End-to-end tests: none.` | The line records a "no" of the maintainer, and it names no runner. With it, the lanes print nothing, and setup offers nothing |

A product with a mobile app has one build line for each target. On Android, the targets can share one line, because the same `.apk` runs on a phone and on an emulator. The test files and the target of a check come from the e2e task of the plan, not from these lines.

When two runners cover the same platform and no line picks one, `plan` asks the maintainer. The question is an entry of the list "Answers before the build" of `### Your steps`. An unattended session takes the runner that has the most tests for that platform. It records the decision by `<plugin>/references/procedures/stop/unattended.md`, "The record".

## No runner

In a project with no e2e runner, `plan` and `bug` print this one line:

```text
e2e: this project has no e2e runner; /celetis:setup can add one.
```

The line prints only for a change that would get an e2e test. For `plan`, that is a change with a scenario that meets the conditions of "The e2e task". For `bug`, it is a bug that shows in the UI. Each other change prints nothing, for example a backend change. The step then goes on with no e2e test, and its other rules do not change. A lane installs no runner, and it changes no runner of the product.

## The device

These rules hold for each run of an e2e test, and for each other act of a session on a device.

- **Only a named device.** Run a mobile test only on a `device` that the config of the runner names. A target with no `device` is not ready, because `e2e` then takes any booted device. A reachable personal phone counts as booted. Start no run on such a target. A Verify scenario then gives no result on that target. The one exception is a value of `E2E_DEVICE` that the person set on the machine: the target is then usable.
- **No device flag.** Never pass `--device`, and never set `E2E_DEVICE`. A value that the person set in the environment of the machine stays valid. It counts as a name that the maintainer gave.
- **A target with no `device`.** `plan` asks which device to use, as an entry of "Answers before the build". The e2e task writes the answer into the config, and it lands with the change. An unattended session picks a simulator or an emulator. That pick is no block of `<plugin>/references/procedures/stop/unattended.md`, "What still blocks". A phone that nobody named stays a block there.
- **`E2E_DEVICE` of the machine.** A person whose machine has other devices sets `E2E_DEVICE` there. The runner `e2e` then uses that device for each mobile target. So the rule "The real device comes first" does not apply. Read the kind of that device from the device list of the runner. Take the target that has the build for that kind.
- **A physical phone.** Only the maintainer names a physical phone, in the config or in the answer to the device question. That name is the permission. For a connected phone that nobody named, `bug` and `plan` offer it as the first option of the device question. An unattended session does not use it, and takes a simulator or an emulator.
- **The real device comes first.** When the config has both targets, use the target of the real device if that device is available. Available means: the device list of the runner shows it, no other session holds it, and the machine has its build and signing values. Otherwise use the target of the simulator or the emulator, and print one line with the reason. The record names the device that ran.
- **Each run decides.** Decide the target at each run, and pass it with `--target`. A list in `device` is no fallback, because `e2e` runs the tests across all devices of a list.
- **The fallback** is for a device that is not available, also when it disconnects during the run. A test that fails on the real device is a FAIL, and a pass on a simulator does not replace it.
- **Real hardware.** A behavior that needs real hardware, for example a camera, has no fallback. With no real device, it gives no result.
- **Hidden.** A browser and a simulator stay hidden. Never pass `--headed`.

**The device list and the held device.** With `e2e` and its mobile engine, `npx agent-device devices --platform <platform> --json` gives the device list. Each entry has an `id`, a `name`, a `kind`, and a `booted` state. For a simulator, the `id` is its UDID. The held devices come from `npx agent-device session list`: each entry of `sessions` names a `device`, its `id`, and its `kind`. The list shows only the sessions of the state folder that this `agent-device` uses. A session with another state folder does not show there. So an empty list is no proof that the device is free. Run on an empty list: the rule below decides a run that then loses its device. Read both before each run.

- A real device that another session holds is not available, so the fallback applies.
- Start no run on a simulator or an emulator that another session holds. A later run takes the device from the earlier run. Read the list again every 2 minutes, and run when the device is free. One scenario has 10 minutes on the clock from its first wait, for all its waits and new runs together. Start no wait and no new run after that limit: the scenario then gives no result.
- A run can lose its device to a later run. With `e2e`, its output then has `APP_NOT_OPEN` and `No active session`. This end is no FAIL. For a real device, the fallback applies. For a simulator or an emulator, the wait above applies with its limit, and the test runs again.

**One name, two kinds.** Compare the names of the device list with no letter case, and with `_` equal to a space. A target of a simulator or an emulator is not ready when a real device has its `device` name. A target of a real device is not ready when a simulator or an emulator has its `device` name. Start no run on such a target. A Verify scenario then gives no result on that target.

**The boot.** Before a run on a simulator, boot it by its UDID and wait for it. With `e2e` on iOS, the example is `xcrun simctl bootstatus <udid> -b`. A run that boots the simulator itself can fail with no cause in the change. After the boot command, a first run can still fail in that way. With the code 1, that run stays a FAIL by "The PASS", and no new run replaces it. An emulator needs the same state before a run. The end of the step shuts the device down (`<plugin>/references/procedures/ui/platform-rows.md`, "The platform rows").

**Two simulators of one name.** Two or more simulators can have the name that the config gives. The runner `e2e` takes the booted one, and it boots no other. Its output and its report give only the name. So read the `booted` state of each of them in the device list before the boot:

- None is booted: boot one of them by its UDID. That one runs.
- Exactly one is booted: that one runs. Boot no other.
- Two or more are booted: shut down those that this session booted, and no other, until one stays booted. That one runs. With `e2e` on iOS, the example is `xcrun simctl shutdown <udid>`. When two or more stay booted, start the run in the background and read `npx agent-device session list` during it. Take the `id` of the new entry whose `device` is that name. With no such entry seen, the device that ran is not known, and a PASS of that run counts as no result.

The record names the UDID of the simulator that ran.

**The device daemon.** Do not stop the device daemon of the runner, because another lane can use it.

For another runner, the same rules apply to its own device setting.

## The e2e task

`plan` decides, for each Verify scenario, if it becomes an e2e test. It becomes one when all of these hold:

- The act and the decisive result are in the UI of the product.
- The scenario can run again with no person, with no personal account, and with no outside service that the project does not control. A test account of the product is permitted. Its secret comes from the environment of the machine, through the secret field of the runner. The list "During the build" of `### Your steps` names each such variable: `plan` writes it there. The maintainer can then set it before the e2e task needs it. A variable that is still missing gives no result, and the stop names it.
- It is not a capture, a design review, or another look check.

With one or more such scenarios and an e2e runner of the product, the plan has an **e2e task**. The task names each scenario, its target, and the path of its test file. It comes after the build tasks and the design tasks, and before the security review. So the final review of `implement` covers the test. The other scenarios stay as they are.

## The test

`implement` builds a task that writes an e2e test in this order:

1. Read the skill or the guide of the runner that the product has.
2. Start the app from the lane checkout. For a mobile app, run the build command of `AGENTS.md` in the lane. With no such line, `plan` finds the command in the project, and the e2e task adds the line.
3. Use the live app to find the locators. With `e2e`, the MCP tools of the runner do this when the session has them. Give them the path of the config of the lane. The server of a step session starts in the main checkout. With no MCP tools, write the test from the source, and correct it from the run output.
4. Write one behavior per test, with exact locators and `expect`. Use no agent step and no model check, also when the config has a model. Pass a secret through the secret field of the runner, never in the test text.
5. Run the new test. Then prove that it can fail. Run it one time with its expected value changed, see the failure, and restore the value.

In a lane, run no `init`, `upgrade`, `login`, `explore`, `telemetry`, and no `feedback` of `e2e`.

## The PASS

`verify` runs a scenario that is an e2e test in this order:

1. Pick the target by "The device". For a bug fix, the rule "A bug fix" below limits the targets.
2. For a mobile target, run the build command of `AGENTS.md` in the lane, on the commit under check.
3. Confirm that no program answers at the URL of the app, because the run starts the app of the lane. Stop a program that answers there only when this session started it. With another program there, the scenario gives no result. A config that reuses such a program does not change this rule.
4. Remove the report file of an earlier run, or take the report from the output of this run. A run that stops before its tests writes no report, and it leaves the earlier file in place.
5. Run the named test files, with retries off. For `e2e`:

   ```sh
   npx e2e run <test files> --target <target> --retries 0
   ```

6. Read the result from the exit code, the report of this run, and the cause that the error text names:

| The exit code of the run, and its report | Result |
| --- | --- |
| Code 0, and the report shows each named test as passed, with no skip and no flaky mark | PASS |
| Code 1, or code 0 with a named test that is skipped, flaky, or not in the report | FAIL. The fix loop of `verify` starts |
| Code 2 or 3 with a cause in the change. Examples are a crash of the app, a test file that does not load, and a named test that the run does not find | FAIL. The fix loop of `verify` starts |
| Each other end: code 2 or 3 with a cause outside the change (a device, a toolchain, a missing secret), code 4, or code 130 | No result. The scenario cannot run, and `verify` takes its stop for such a scenario |

- The exit code alone is no PASS, because `e2e` also ends with the code 0 for a skipped and for a flaky test.
- The error text of the run names the cause.
- With `e2e`, the report is `.e2e/report.json`. Each named test is an entry of `run.results` with `selected` true, and its `status` gives the result.
- A run that lost its device is no row of the table: the rule of "The device" decides it.
- For a missing secret, the stop names its variable.
- **The record.** Make the record of `<plugin>/references/procedures/runtime-verification.md`, "Confirming a target". It names the UDID of a simulator or the serial of an emulator, not only the name of the device. For two simulators of one name, the rule "Two simulators of one name" of "The device" gives that UDID. For a mobile app, it has the digest of the build. After the run, read the installed app on the named device, and compare it with that build. On a simulator, `xcrun simctl get_app_container` gives the folder of the installed app, and on Android, `adb shell pm path` gives its package. A physical iPhone gives no copy of the app. There, the accepted link is the controlled build and launch of that section. Its parts are the digest of the build and the install by this run on the named phone. The last part is the app version that the phone lists after the install. A target with no such link stays unverified. The record and each posted output hold no secret value. Replace each secret value with the name of its variable.
- A result outside the UI, for example a database row or a server log, stays a separate oracle of the scenario.
- The inputs of the scenario include the test file, the config of the runner, and the lockfile.
- For a web target, the browser of the run is a background browser of `<plugin>/references/procedures/browser/browser.md`, "The two browsers".
- **A bug fix.** Run the test on a target that showed the failure before the fix. The `## Root cause` report names each such target, and the real device comes first. A target where the test did not fail before the fix does not count. With no such target available, the check gives no result.

For another runner, its own run command, exit code, and report decide by the same rows.
