# Setup wires OpenCode through owned items of opencode.json

## Date

2026-11-29

## Related

- [Issue #318](https://github.com/ddinkov10/celetis/issues/318): the spec (the issue body). In this record, "Design", "Approaches", "Design probes", and "Risks" name parts of that body.
- [The plan of #318](https://github.com/ddinkov10/celetis/issues/318#issuecomment-7258868716): the tasks of the build. "Task 5" names the task that writes this record.
- [The decision comment of #318](https://github.com/ddinkov10/celetis/issues/318#issuecomment-7259880349): the setup skill ignores the `engine` part of `update check`. It is no decision of this record, and the skill text follows it.
- [ADR-0010](0010-the-superpowers-plugin-stays-and-updates-itself.md): the Superpowers plugin of Claude Code updates itself. That decision stays for Claude Code. OpenCode pins one commit, see "Decision", item 5.
- [ADR-0098](0098-setup-edits-json-in-place-in-the-common-layout.md): setup edits JSON in place in the common layout. Its decisions 3 and 4 hold for `opencode.json` as they hold for `.claude/settings.json`, and the stop line names the file that stops.
- [ADR-0146](0146-codex-support-stays-as-it-is-until-the-maintainer-resumes-it.md): Codex support is deferred. This change adds no Codex work, and the Codex wiring keeps its bytes.
- [ADR-0090](0090-a-contract-version-replaces-the-same-revision-rule.md): the value text of `--hosts` is in the contract digest, so this change serves a new contract version, see "Decision", item 1.
- Named unchanged: [ADR-0061](0061-setup-owns-a-marked-instruction-block.md) (the Celetis block of `AGENTS.md` is the instruction part of each host, so OpenCode gets no import), [ADR-0054](0054-product-owned-setup-files.md) (the selected order initializes only an absent local preference), and [ADR-0152](0152-the-engine-checks-the-board-requests-the-config-setup-and-the-updater-with-zod-schemas.md) (the record form of setup stays a Zod schema; it accepts the new items).

## Supersedes

Only these clauses change. The records keep their historical text and evidence.

- [ADR-0104](0104-a-host-states-what-it-can-run.md), in part: in "Decision", item 2, the OpenCode value `setup: false` of `HostAdapter.capability`, which is now `setup: true`. In "Consequences", the word `setup` in the sentence that lists the commands which refuse OpenCode: `setup` runs. The other capability values and refusals stay, and so does the rule that a host with `setup: false` makes `setup` refuse.
- [ADR-0156](0156-opencode-binds-each-child-by-a-profile-and-the-nearest-variant.md), in part: in "Decision", item 1, the value `setup: false` in the capability that it states for the OpenCode adapter. It is `setup: true`. The other values stay.
- [ADR-0071](0071-setup-reconciles-recorded-owned-wiring.md), in part: in "Decision", the sentence "The finite surface permits dedicated whole files, exact object keys, exact array items, complete physical lines, and the established marker pair". An array item can also be an object (the policy of `opencode.json`), and a recorded item can be claimed by its package prefix (the Superpowers item of `opencode.json`), so a refresh replaces it with the current form. The other sentences stay.
- [ADR-0052](0052-setup-owns-required-configuration-and-host-wiring.md), in part: in "Decision", the sentence "Setup owns only required configuration and host integration: selected host settings and imports, the dedicated Codex restriction, required ignore and LF attribute lines, and its record." The selected host settings also include the OpenCode items of `opencode.json`.
- [ADR-0017](0017-setup-writes-the-wiring-of-a-product-project.md), in part: in "Decision", "Setup writes the host files", the sentence "For each chosen host, it writes the owned entries of `.claude/settings.json` or the whole `.codex/rules/celetis.rules`". For OpenCode it writes the owned items of `opencode.json`.

## Context

Issue #318 asks that a product project can be wired for OpenCode, and that OpenCode can check the wiring. Before this change, `celetis --agent opencode setup` refused with exit 3 because the capability said `setup: false` (ADR-0104). `setup write --hosts` took four fixed strings, so no value named OpenCode. `setup status` checked the Claude wiring for `claude` and the Codex wiring for each other host.

Each other host has a required wiring: the direct-merge restriction and the Superpowers part. Claude Code has the `permissions.deny` item and the `enabledPlugins` key of `.claude/settings.json`. Codex has the dedicated rules file. OpenCode has no such surface in the wiring of setup.

## Constraints and evidence

- ADR-0071 bounds setup to a finite owned surface, and ADR-0031 makes development independent of adoption. The change reads and changes no product project.
- The design probe of the spec ran `opencode debug config --standalone` (OpenCode 2.4.2) in a scratch Git folder. It listed the global file and then the project `opencode.json` with a `policies` key and a `permissions` key, with no error. The probe ran no model turn, so it observed no denied `gh pr merge` in a live session (R1 of the spec). No live deny was observed when this record was written.
- The config page of OpenCode (latest, read 2026-11-29) states that a policy is a hard deny after the permission rules and cannot grant access. It states that "Policies from global and project files evaluate in the reverse order, and system policies outrank all of them" (https://opencode.ai/docs/config/). The same page says "Use JSONC when you want comments or trailing commas", and it does not say that `opencode.json` takes comments.
- The plugins page states that a full commit hash is pinned and is not updated by OpenCode (https://opencode.ai/docs/plugins/). A `plugins` entry is a string, or an object with `package` and `options`.
- The OpenCode V2 install of Superpowers is `"superpowers@git+https://github.com/obra/superpowers.git"` in `opencode.json`. The tag `v7.0.2` is the commit `22f0b463e7a5e579904dd6211a520321035526f7`.
- A `.opencode/opencode.json` overrides each direct config (https://opencode.ai/docs/config/), so a dedicated file there changes the precedence of the product.

## Decision

1. **OpenCode runs `setup`, and `--hosts` is an ordered set.** The OpenCode adapter states `{ steps: ['triage'], interactive: true, dispatch: true, landing: false, setup: true }`, so `check`, `try`, `write`, `push`, `lane`, and `status` run for `--agent opencode`. `setup try` and `setup write` take `--hosts` as one to three distinct hosts of `claude`, `codex`, and `opencode`, validated by `validateAgentOrder`; a space, another case, a repeat, an empty item, or four items is a usage error. The four fixed strings go. The contract value text is `<host>[,<host>...]`, so the digest changes: contract 18 is served and contract 17 stays served, because the new grammar accepts each old value.
2. **Setup owns two items of the project `opencode.json`.** With `opencode` in the hosts, setup owns the policy `{ "action": "tool.use", "resource": "shell:gh pr merge *", "effect": "deny" }` in `policies`, and the Superpowers pin in `plugins`. A policy is a hard deny that no rule, no saved approval, and no `--auto` run can open. The one landing path stays `celetis --agent <host> land`. Setup writes no `$schema`, `permissions`, `skills`, `instructions`, or other `plugins` item. A new file holds only the two arrays.
3. **The record claims the items.** `entries["opencode.json"]` lists the policy by its value and the Superpowers item by its identity, not by its bytes. The record form accepts only the exact policy object and a string that starts with `superpowers@` for this file. An entry with another object, an `allow` effect, a backslash, or a control character is refused at the parse with exit 2, as other unsafe entries are. A record with no `opencode.json` entry parses as before.
4. **A Superpowers item is a `plugins` item whose package starts with `superpowers@`.** The package is the string, or the `package` field of the object form. The engine constant `superpowersPin` holds the pin text.
5. **The pin rule, as the code decides it.**
   - When an item has a package equal to the pin, setup owns the first such item as it is, also in the object form, and adds no second item. For each other Superpowers item, it prints `setup: warning: opencode.json: plugins: <item> repeats the current form; setup leaves it` when the package of the item equals the pin, else `setup: warning: opencode.json: plugins: <item> differs from the current form <pin>; setup leaves it`.
   - When no item has the pin and the record claims a Superpowers item, setup replaces the one Superpowers item of the file with the pin string, with no warning, so an engine with a new pin refreshes it. With two or more Superpowers items, setup stops before any write: `plugins holds more than one Superpowers item; remove the extra copy by hand first`.
   - When no item has the pin and the record claims no Superpowers item, setup claims nothing: it prints the warning for each Superpowers item and adds no second item.
   - With no Superpowers item, setup adds the pin string.
   The stop for two or more items applies only when no item equals the pin and the record claims one. So a rerun after the first write stays idempotent, and a copy that the owner added by hand beside the owned pin gets a warning and no stop. This is the final behavior; it replaces the first design, which stopped whenever the file held two Superpowers items.
6. **The pin is one commit, and the engine moves it.** The pin is the commit of the tag `v7.0.2`, so OpenCode does not update it. A later engine release changes `superpowersPin`, and the next setup run refreshes the recorded item (item 5). A project needs no Claude Code install for the Superpowers skills.
7. **Setup edits the file in place.** It uses `editJSON`, `layoutJSON`, and `jsonStyle` (ADR-0098): each byte outside a changed container stays, the layout is the common layout, and the edited text must read back to the planned value. It stops before any write on invalid UTF-8, a duplicate key, a root that is no object, a `policies` or `plugins` that is no array, and a file that `JSON.parse` refuses. A file with a comment or a trailing comma is such a file: `opencode.json` takes neither, and OpenCode reads them only in `opencode.jsonc`. The line is `opencode.json is no JSON object; fix it first`.
8. **A root `opencode.jsonc` stops setup.** With `opencode` selected, setup stops before any write when the project root has `opencode.jsonc`, also when `opencode.json` is there. Setup cannot keep the comments of that file with its JSON editor. The owner moves its content into `opencode.json`, or removes it.
9. **Removal.** When `opencode` leaves the hosts and the record holds its items, setup removes each `policies` item equal to the owned policy, also a product copy, because the two cannot be told apart. In `plugins`, it removes the first Superpowers item whose package equals a claimed package; with none, it removes the one Superpowers item of the file; with two or more, it stops before any write. An array that the removal empties goes, and a file that then has no member is deleted. Each other product item keeps its array and its text.
10. **`setup status` checks only the part of the `--agent` host.** For OpenCode it reports with the path `opencode.json`: `missing` for no file, no policy, or no pin; `different` for a Superpowers item that is not the pin, with the repair, and for each item after the first whose package equals the pin (`repeats <pin>`); `invalid` for a file that is no JSON object, a `policies` or `plugins` key whose value is no array (also `null`), a root `opencode.jsonc`, and (with a recorded claim) more than one Superpowers item. A blocked read is blocked. Status and `setup write` take the classes of the Superpowers items from one function, `superpowersItems`, so a state that the write warns about is not complete for status. A record with more hosts adds no part. The common parts stay for each host. The Claude and Codex lines are unchanged.
11. **The skill asks for the hosts.** The setup skill asks for Claude Code, Codex, OpenCode, or an ordered set of them, and its write form uses the new grammar. It reads no `update check` part for OpenCode, because the plugin of OpenCode is the `plugins/celetis` folder of the engine. The skill runs from Claude Code with OpenCode among the hosts; this change adds no way to load the Celetis skills in an OpenCode session that the maintainer starts (decisions of the maintainer Q1 and Q2 in the spec).

## Alternatives considered

- **A project `permissions` deny item** (approach 2). The last matching rule wins, and the probe saw a global `gh pr *` allow on the machine of the maintainer. The documents state the order of global and project rules in two ways. A policy does not depend on the order of rules.
- **A dedicated file `.opencode/opencode.json`, owned whole, like the Codex rules file** (approach 3). Each `.opencode` config overrides each direct config, so the file would change the precedence of the own `opencode.json` of a product, and a product can have that file already.
- **No OpenCode file; `AGENTS.md` only** (approach 4). The direct-merge restriction is a required part of the wiring of each host, so a text rule alone would not meet it.
- **The Superpowers item with no pin.** The documents say that a range or a tag updates itself, so a project would change its skills with no review. The commit pin makes the engine release the one cause of a change.
- **A stop for two Superpowers items with each record state.** It fails on the rerun of a file that setup wrote with a copy of the owner beside the pin. The final rule warns instead and stops only where the target item is unknown.

## Consequences

- A global policy of the maintainer can change the effect of the project policy. OpenCode evaluates the policies of the global and the project files in the reverse order, and a system policy outranks both, so a global `tool.use` allow policy of a maintainer can outrank the project deny. The project policy is the required wiring of the project, not a proof of the effective policy; the command checks only the planned project file and proves no native policy loading and no plugin install. A `.opencode/opencode.json`, a global file, or a system file can also change the effective configuration.
- A removal deletes a product copy of the owned policy, and the same removal can take a Superpowers item that the owner chose, when it is the only one. The owner keeps content outside these two items.
- A project with a comment in `opencode.json`, or with `opencode.jsonc`, must change its files by hand before setup can wire it.
- A new pin is an engine release. Each project gets it at its next setup run, and the owner reviews the diff of that run.
- The Claude and Codex wiring, the record of a project with no `opencode` host, and the files that `setup write` makes for `--hosts` values with no `opencode` stay as they were, except the `release` of the record. No Codex host ran for this change (ADR-0146).
- OpenCode runs `setup` but still runs no landing; its personal `land` allow belongs with `land` (#315).

## Reconsider when

- A later OpenCode release changes the keys of `policies` or `plugins`, the order of policies, or the rule for a pinned Git spec.
- OpenCode reads comments in `opencode.json`, or a person asks that setup edit `opencode.jsonc`. The stops of decisions 7 and 8 change.
- The Celetis skills can load in an OpenCode session that the maintainer starts. The skill text and the host part of the wiring then need a new look.
- A product needs a Superpowers pin of its own. The claim by identity then needs a way to hold a product pin.
