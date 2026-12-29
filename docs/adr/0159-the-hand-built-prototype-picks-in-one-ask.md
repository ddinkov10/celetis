# The hand-built prototype picks in one ask

## Date

2026-12-29

## Related

- [Issue #406](https://github.com/ddinkov10/celetis/issues/406): the intent and the spec. The maintainer decisions are in the comments [Maintainer input for specify](https://github.com/ddinkov10/celetis/issues/406#issuecomment-7260816001), [Maintainer decision on the division of the design tools](https://github.com/ddinkov10/celetis/issues/406#issuecomment-7260865647), [the same, revised](https://github.com/ddinkov10/celetis/issues/406#issuecomment-7260891607), and [Scope correction and three gaps](https://github.com/ddinkov10/celetis/issues/406#issuecomment-7260992554).
- [ADR-0080](0080-a-look-decision-bypasses-the-page-csp-on-its-own-browser-tab.md): the CSP bypass stays for `generate` and Assessment B. The picker needs no bypass, because its styles go into a stylesheet of the prototype ([issue #406](https://github.com/ddinkov10/celetis/issues/406), part 4). Its rule "no hand-built variants because of the CSP" stays. Its decision "The captures hide the bar through the `style` property of its element" stays true for the picker: each capture hides the picker as `plugins/celetis/references/procedures/ui.md`, "Captures", says.
- [ADR-0146](0146-codex-support-stays-as-it-is-until-the-maintainer-resumes-it.md): this change adds no Codex work.
- [ADR-0192](0192-without-impeccable-the-look-decision-takes-the-hand-built-path-with-the-quality-bar.md): with no `impeccable`, each variant meets the quality bar of the plugin, and no look decision stops for it.
- [ADR-0158](0158-a-prototype-branch-stays-on-origin-after-the-landing.md): the prototype branch stays on `origin` while the issue is open, so Verify can render the pick again from it.
- `plugins/celetis/references/procedures/ui.md`, `plugins/celetis/references/procedures/design.md`, `plugins/celetis/skills/prototype/PICKER.md`, `plugins/celetis/THIRD-PARTY-NOTICES.md`
- [ADR-0213](0213-a-project-can-run-unattended.md): an unattended session asks nothing and picks the variant itself.
- [ADR-0224](0224-a-chief-session-decides-for-the-maintainer.md): a run that a chief reads takes the hand-built path, captures before the pick, and the chief session can pick.

## Context

The maintainer said of the hand-built prototype: "i can't say that i like the hand-build prototype we have , something feels off". Asked what feels off, the maintainer chose "Weak designs" and added: "too many settings , the picker is bad and the flow to actually selec things make you slow and not fast". The maintainer also said: "i think to drop states as a whole".

The hand-built path of the trunk at 4e40ff2 (`plugins/celetis/references/procedures/ui.md` of that commit, "The procedure", steps 3, 4, and 7) built 3 new variants by default and 5 at most, each with a pattern and a trade-off. Its bar had a state menu, the keys `[` and `]`, and `?variant=` and `state=`. The `impeccable` path named its variant `A`. A capture of each variant and each state came before the pick, and the pick was a typed line `<variant>-<state>-<size>: <the part>`. That text names no axis for the variants and no craft bar.

## Constraints and evidence

- Emil Kowalski's `prototype` skill at commit `cdc447a` builds 3 to 5 variants, each on a named axis, behind a fixed picker, with a hand-over table and a `riff` round (https://github.com/emilkowalski/skills/blob/cdc447ac47ade70daa931b5134a56f9ba0b26e95/skills/prototype/SKILL.md). Its picker is a pill at the bottom center with the keys `1` to `N`, `←` `→`, and `R` (https://github.com/emilkowalski/skills/blob/cdc447ac47ade70daa931b5134a56f9ba0b26e95/skills/prototype/PICKER.md). The repository is under the MIT License.
- The first 7705 bytes of `PICKER.md`, above "Celetis rules", equal the file of Emil Kowalski at `cdc447a` (`wc -c` of that file and `cmp` of the two, 2026-11-29). His reference wiring reads `v` as a 1-based index and ignores the key `0`. With a `0` item (Today of #404), that wiring is not used as it is: `PICKER.md`, "Celetis rules", maps each key to the item that has it.
- Claude Code 2.1.329: `AskUserQuestion` takes 1 to 4 questions with 2 to 4 options each, always allows "Other" as free text, and marks a recommended option with "(Recommended)" at the end of its label. So a pick of at most 4 new variants fits one ask.
- impeccable 4.8.0: `reference/craft-floor.md` lists checks on the built result, and its first line says to load it "after the direction is settled". `reference/harden.md` tests long and short text, special characters, many items, no data, errors, and long translations.
- The toolbar guide of modern-web-guidance asks for `role="toolbar"`, `aria-pressed`, and one tab stop (https://github.com/GoogleChrome/modern-web-guidance/blob/main/skills/modern-web-guidance/guides/ui-components/toolbar.md). The copied picker is a `nav` with `aria-current` and a tab stop for each item. The two conflict.
- Apple and Android guidance name touch targets of 44 pt and 48 dp. The web pill is 28 px. The native spec has no checked product.

## Decision

The maintainer decided the points marked "maintainer". The other points are calls of the `specify` and `plan` sessions, approved with the spec.

1. **One key scheme.** `0` is Today (the baseline of #404). `1` to `N` are the new variants. The letters `A` to `E` go. The same key is used in the picker, `?v=`, the launch argument, the environment variable, the capture names, and the options of the pick. An unknown or out-of-range value opens on `1`.
2. **A brief replaces the list of states** on both paths (maintainer). The brief is one sentence that names the context of each variant. No state switch and no `?state=` parameter stay. A moment that real use cannot reach is made by a fixture. A capture repro of `bug` and an after-fix capture of Verify use a short kebab-case label, and the file is `<label>-<size>.png`.
3. **Strong hand-built variants.** 3 by default and 4 at most. Each variant has a name and a named axis (layout, density, personality, motion, or interaction model), and no two share an axis position. Outside the column of a visual world, two variants that differ only in color or copy count as one. In that column, two worlds that share their palette family or their type voice count as one (ADR-0164). Each variant meets a craft bar and fully works. A converged variant is cut and named in the hand-over. When the skill list holds `impeccable`, the session loads `craft-floor.md` after the names and axes are set. When `impeccable` is missing at that lane point, the variant meets the quality bar of the plugin in place of the craft floor (ADR-0192). No look decision stops for it. A terminal variant meets clig.dev instead.
4. **One picker for each platform** (maintainer: copied exactly). The web picker is Emil Kowalski's text in `PICKER.md` under the MIT notice of `THIRD-PARTY-NOTICES.md`. Celetis adds the rules of `PICKER.md`, "Celetis rules", and changes nothing of the look. The rules are the key scheme (`0` for Today, `1` to `N` with `N` at most 4), the `0` item first, the key mapping with a `0` item, the fallback to the key `1`, the production guard, the stylesheet rule so that the CSP of the product applies, and the picker as chrome. Mobile and desktop have one native spec with the look of the web picker, compiled only into the debug build. The terminal has no picker: still output prints all variants, and moving output uses `PROTOTYPE_VARIANT` and one VHS GIF of each variant. The picker renders on every path, also with one item.
5. **The pick is one ask with two questions.** "Which variant?" with the recommended variant first, and "Build it, or riff on it?". Free text takes each other answer, such as a merge, Today, or a new direction, and the session keeps it verbatim. Free text that asks for a new direction with no key starts a new round with no carried variant. When one follow-up still names no variant, the session asks the question of the pick again. No session picks, except an unattended session (ADR-0213): it asks nothing and picks by the table "The steps" of `stop/unattended.md`. In a run with the line `- chief: yes`, the session makes no pick. It asks in the text of its message, and the chief session can answer (ADR-0224). A recommendation and a host timeout are no pick (ADR-0060). `AskUserQuestion` takes the two questions in one ask. A host part that does not say so gets them one after another.
6. **The riff.** The picked variant moves, unchanged, to key `1` of a new round, which adds 2 or 3 diverging variants, 4 at most. Each round is committed on the prototype branch before the next one.
7. **Captures come after the pick**, on every path, for the picked variant and `0`. The steps "The hand-over and the pick" and "The captures" change places, and each cited step number changes with them. A run with `- chief: yes` captures each new variant before the pick, because the chief reads no live page (ADR-0224).
8. **The build beside the pick** (the render of the pick again is a call of the plan: [decision 5 of "Decisions of the plan"](https://github.com/ddinkov10/celetis/issues/406#issuecomment-7261541983)). On every path, the plan of a look decision has a Verify scenario that renders the pick again from the prototype branch and its commit in a detached worktree outside the lane (ADR-0158), captures the build, and posts each pair. The Verify agent judges the pair by eye. A change of the layout, the hierarchy, the primary action, or the axis is a FAIL. A change of production rules is no FAIL.
9. **The design review runs `harden`** on a change that renders data, in its first round, so edge cases keep a check after the states go.
10. **The web takes the hand-built path when the maintainer asks.** A run with `- chief: yes` takes it too (ADR-0224). `impeccable` stays the default on the web (maintainer: "First option is impeccable"). The ask is a line with the word `hand-built` in the issue, its newest `## Captured` record, or a message of the maintainer before step 3. The whole web app keeps the `impeccable` path, also after an ask. A failure of the skill or of a command of the check takes the hand-built path with the quality bar of the plugin (ADR-0192). A missing browser still stops a look decision on that path, and a missing `PRODUCT.md` runs `init` (ADR-0191).
11. **The whole app keeps its inventory and its keys.** It has no state switch: each key is reached by the real navigation of the app or by a fixture, and a capture of the skeleton is `1-<key>-<size>.png`.
12. **The `impeccable` path** runs `shape` for its discovery questions without the states question. After the lock or the accept, the same picker switches between `0` and `1` on the real screen in place of the old bar.

## Constitution

Read: `CONSTITUTION.md`, amended 2026-11-12.

- Serves: 1 Intent to release: a pick that takes one ask, and a build that is checked against the pick, move a look decision to the trunk faster.
- Serves: 2 Autonomous steps: the Verify agent judges the build beside the pick, so the scenario needs no hold. The pick stays a live question in the tab of the step.
- Serves: 4 Product neutrality: one picker spec for each platform, named by role, fits each kind of product.
- Hard limits and non-goals: none touched.

## Alternatives considered

- **B. A side-by-side grid of the variants.** Histoire and Chromatic show variants side by side. The maintainer rejected it: one variant at a time, full size, with no thumbnails. The side-by-side view stays only for the build beside the pick.
- **C. The `emil` plugin as a run-time dependency.** The maintainer rejected it: it is not a run-time dependency of Celetis. Its text is vendored with the MIT notice.
- **D. The pick in the page,** with a pick button that sends the answer to the session. Rejected: the copied picker has no pick control, and ADR-0060 decided that a browser pick is a terminal question that the board shows as "needs you".
- **A stop for a failed `impeccable` check, and a hand-over that says that no craft floor was loaded.** Decisions 3 and 10 said so until ADR-0192. Dropped: the lane stopped, or built variants with no written bar.
- **A picker that adapts to the look of the product.** Rejected: the picker is chrome.

## Consequences

- The maintainer sees 3 or 4 distinct variants, switches with one key, and picks in one ask.
- The picker text of Emil Kowalski is copied, so a later change of upstream needs a new read. The reference wiring is not used as it is with a `0` item.
- The copied picker conflicts with the toolbar guide of modern-web-guidance (`nav` and `aria-current` against `role="toolbar"` and one tab stop). The maintainer's "copied exactly" wins. A prototype is never shipped, so the cost stays in the review of a prototype.
- The native spec has no checked product. The first product of each kind checks its values.
- The two-question ask is unchecked on Codex and OpenCode. No Codex work was done and no Codex check ran (ADR-0146). A host part that does not say that its tool takes two questions gets them one after another.
- No capture of a variant exists before the pick, so the maintainer judges the variants live.
- The state switch and its per-state captures are gone. An edge case keeps a check only through `harden` in the design review and the fixture of the brief.
- A product `AGENTS.md` that names letter keys, `?variant=`, `?state=`, or the list of states updates its text. The maintainer of each product owns that adoption (ADR-0031).
- The accept run of the issue is one real look decision on the hand-built path, for example a component of the board, judged by the maintainer after the landing.

## Reconsider when

- Emil Kowalski's picker changes its markup, its keys, or its license.
- The maintainer finds that 4 variants are too many or too few in real use.
- A host takes two questions in one ask in a form that the text does not use yet, or one ask stops taking two.
- `impeccable` serves hand-built-quality variants on each platform, so the hand-built path has no case.
