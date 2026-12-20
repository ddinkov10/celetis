# The e2e runner of the product

The offer of an end-to-end (e2e) runner. Step 6 of `setup` applies it before the proposal of the worktree setup script, because that script installs the new packages in each lane. In this file, "leave" means: go on with the next bullet of step 6 of `setup`.

## The steps

1. Do this only for a product with a web, Android, or iOS app. Read the README and the manifests to find its platforms. For each other product, print nothing and leave.
2. Find the runner as `<plugin>/references/procedures/e2e.md`, "The runner", says. Act by the first row of this table that fits. "Nothing" means: print nothing, and leave.

   | What you find | The act |
   | --- | --- |
   | The line `End-to-end tests: none.` | Nothing, also when a config file of a runner exists |
   | A line that names another runner than `e2e` | Nothing. The runner is ready, also when a config file of `e2e` exists |
   | A config file of `e2e` that is new to Git (`git ls-tree HEAD -- <path>` prints nothing), and `.agents/skills/e2e/SKILL.md` exists | An earlier offer stopped partway, and its install can be incomplete. Ask no question about the offer. Run the install command of the package manager of the project, for example `npm install`. When it passes, go on at step 7. When it fails, show the output. Then ask the owner to pick one of the two ways of act 5 of step 6 |
   | A config file of `e2e` that is new to Git, and that skill file is absent, even when a line names `e2e` | Go to step 3. Run no `init` before a yes |
   | A line that names a runner, or the config file of `e2e` | Nothing. The runner is ready, also when the config file has an uncommitted change |
   | The config file of another runner, and no line | Make no offer. Propose one line for `AGENTS.md` that names the runner and its run command. Example: `End-to-end tests use Playwright; run npx playwright test.` Then go to step 9 |
   | No runner | Go to step 3 |

3. On native Windows, make no offer: `e2e` runs there only inside WSL. Say so, and leave.
4. Tell the maintainer these facts, then ask one question: add `e2e` to this product, or not?
   - `e2e` is an open-source runner (Apache-2.0) for tests in a browser and in a mobile app. The lanes then land such a test with a change.
   - Its `init` installs packages and writes the files of the table in `<plugin>/docs/setup.md`, "The e2e runner". Name them. It keeps a config file that exists, and then it writes no example test.
   - It sends anonymous telemetry until a person runs `npx e2e telemetry disable`.
   - The installed version of `e2e` decides which Node it needs. Read the range with `npm view e2e@latest engines.node`. For 0.26.1, it is `^22.22.3 || >=24.8.0`. When the command gives no range, use that one and say so. Compare it with the output of `node --version`.
5. Act on the reply by this table:

   | The reply | The act |
   | --- | --- |
   | A clear yes, for example "yes" or "ok" as the reply to this question | Go to step 6 |
   | A yes for a part of the platforms, for example "only the web app" | Go to step 6 with those platforms |
   | Not now, for example "later" or "no, not now" | Run no `init`, propose no line, and leave. The next setup offers the runner again |
   | A no | Run no `init`. Propose the line `End-to-end tests: none.` for `AGENTS.md`, and go to step 9 |
   | Another runner, for example "we want Playwright" | Run no `init`. Say that the owner adds that runner with its line in `AGENTS.md`. Then leave |
   | A question about the offer | Answer it, then ask the question again. It is no approval |
   | Unclear, for example "maybe", or a closed dialog | Ask the question again |
   | An answer that also asks for something else | Act on the answer by this table, then do the other request as usual |

6. Install the runner, at the project root of the main checkout:
   1. When Node is missing or does not meet the range of step 4, run no `init`. Keep that as a finding for step 10 of `setup`, and leave.
   2. Run `git status --porcelain --untracked-files=all`, and keep its output. When it names a file that `init` writes, ask the owner to commit or restore that file first. The exception is a config file of `e2e` that is new to Git. Keep it uncommitted until step 9, because a commit makes the next setup read the runner as ready.
   3. Run this command with the values of the two tables:

      ```sh
      npx e2e@latest init --yes --engine <engine> --gateway none --skills <folders> --mcp <files> --ci none --install
      ```

      | The platforms of the product | `--engine` |
      | --- | --- |
      | Web only | `web` |
      | Android, iOS, or both | `mobile` |
      | Web, and Android or iOS | `web,mobile` |

      | The hosts of step 4 of `setup` | `--skills` | `--mcp` |
      | --- | --- | --- |
      | With Claude Code | `.agents/skills,.claude/skills` | `.mcp.json` |
      | Without Claude Code | `.agents/skills` | `none` |

   4. Run the `git status` command of act 2 again. Show each new and each changed file.
   5. When `init` or its install failed, show the output. With no new and no changed file, keep the failure as a finding for step 10 of `setup`, and leave. Else ask the owner to pick one of these two ways:
      - The owner repairs the cause and runs the install command of the package manager of the project again. When `.agents/skills/e2e/SKILL.md` is absent, first run the command of act 3 again. After a pass, go to step 7.
      - The owner reads the diff, and removes or restores only what `init` wrote. The table in `<plugin>/docs/setup.md`, "The e2e runner", names the files. A config file that existed before the `init` command stays. Then keep the failure as a finding for step 10 of `setup`, and leave.

      A commit of the files is no third way: the next setup then reads the runner as ready. While the files stay with no passed install, name them and stop before `try`.
7. `init` writes a placeholder app. Read `.agents/skills/e2e/SKILL.md`, and propose the real values of `e2e.config.ts`. When the config file existed before this setup, propose only values that are missing or differ from the real app:
   - **Web.** The URL and the start command of the app.
   - **Mobile.** For each platform, one target for a real device, and one for a simulator or an emulator. Each target has the bundle id, the path of its build, and a `device`. The two targets need different builds on iOS, because a physical iPhone needs a signed build.
   - **The device.** Read the device list of `<plugin>/references/procedures/e2e.md`, "The device". Show the connected devices, and ask the maintainer to name the real device. Never choose it yourself. When the maintainer names none, propose only the second target.
   - **The name.** Write a device by its name, not by its UDID, because other machines use the same config. Propose a name of a simulator or an emulator that no real device of the device list has. Compare the names by `<plugin>/references/procedures/e2e.md`, "The device". When two devices of one kind have the proposed name, say that the first match runs. Of two simulators, the booted one runs.
   - **The install of the build.** The runner installs no build. Propose a worker fixture that calls `device.installApp()` at the start of the run.
   - **The example test of the mobile app.** Skip this when the example test of `init` does not exist. That test checks the system Settings app, which cannot pass on the product. Propose a text of the first screen of the product instead, for example `screen.getByText('<text>')`. When the test has `platforms`, name there the platform of each mobile target.
   - **The build lines.** Propose one build line of `AGENTS.md` for each mobile target, in the form of `<plugin>/references/procedures/e2e.md`, "The runner".
8. Show the complete proposal, and ask the maintainer to approve or change it.
9. The owner edits the files, checks them, and commits them on the local trunk in a separate product change. Setup edits, stages, and commits none of them. When a file stays uncommitted, name it and stop before `try` (step 7 of `setup`). When the owner drops the proposal and restores the files, leave. After a proposal of only a line for `AGENTS.md`, leave too.
10. After the commit of the config of `e2e`, prove it on one target:
    1. Take the web target when the config has one. Else take the mobile target that `<plugin>/references/procedures/e2e.md`, "The device", gives. Each rule of that section holds for this run.
    2. For a mobile product, run the build line of each target that this machine can build.
    3. Run `npx e2e doctor`.
    4. Run `npx e2e run <example test> --target <target> --retries 0` once, with the name of that target in the config. Take the example test that `init` wrote for that target. With one engine, it is `tests/example.e2e.ts`. With `web,mobile`, it is `tests/web.e2e.ts` for the web target, and `tests/mobile.e2e.ts` for a mobile target. When that file does not exist, run no test, and keep that as a finding.

    A failure is a finding, and setup goes on.
11. Keep these results for the report (step 10 of `setup`):
    - The output of `doctor`, and the result of the example test with the device that ran.
    - What each machine needs: Node, and for a mobile target Xcode or the Android SDK. A physical iPhone also needs the signing values `AGENT_DEVICE_IOS_TEAM_ID` and `AGENT_DEVICE_IOS_BUNDLE_ID`.
    - With Claude Code, one approval of the project MCP server `e2e` on each machine.
    - The command `npx e2e telemetry disable`. Setup does not run it, because it writes a file in the home folder of the person.
    - When `.celetis.yaml` has a `worktreeSetup` already, whether it installs the packages of `package.json`. Without that, a new lane has no runner, and the maintainer changes the script by hand.
