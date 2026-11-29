# A look decision can create or replace the visual world

## Date

2026-11-29

## Related

- [Issue #408](https://github.com/ddinkov10/celetis/issues/408): the intent and the spec (the body of the issue, `Spec: 2026-11-29`), with its external facts, its design probe, and its approaches. The plan is the comment [Plan](https://github.com/ddinkov10/celetis/issues/408#issuecomment-7262896081). "Decision 4" and "decision 6" in this record name decisions of that plan.
- [ADR-0044](0044-the-plugin-owns-the-prototype-skill.md): the plugin owns the prototype skill. The hand-built variants stay for the kinds that `impeccable` does not serve.
- [ADR-0146](0146-codex-support-stays-as-it-is-until-the-maintainer-resumes-it.md): this change adds no Codex work.
- `plugins/celetis/references/procedures/ui.md`, "The visual world"; `plugins/celetis/references/procedures/design.md`, "The pick" (the direction round) and "The design document after the build"; `plugins/celetis/skills/plan/SKILL.md` (the design document task and the scenario of the world tokens); `plugins/celetis/docs/issue-tracker.md`, "What lives on the issue", "Prototype".

## Supersedes

- [impeccable gives the options of web and mobile look decisions](0060-impeccable-gives-the-options-of-web-and-mobile-look-decisions.md), in part, one clause of "Decision": "never runs its `init`, `document`, `extract`, or `doctor`". It holds for `init`, `extract`, and `doctor`. For `document`, the lane runs it in the design document task of a world change and nowhere else. The sentence "The review refines and never redesigns. The design review is the last task of the plan of a web or mobile UI change" is also narrowed: on the world path the design document task comes after the design review. The other clauses of those bullets stay, among them "never installs it", "It is no dependency in `plugin.json`", and "It never runs a command that changes the direction".
- [A security review runs security-audit on a trust-boundary change](0111-a-security-review-runs-security-audit-on-a-trust-boundary-change.md), in part, in "Decision", item 6: "It is the last task before the Verify phase, after the design-review task." On the world path the security-review task comes after the design-review task and the design document task. A plan with no world path has the order of ADR-0111.
- [The hand-built prototype picks in one ask](0159-the-hand-built-prototype-picks-in-one-ask.md), in part, in "Decision", item 3: the sentence "Two variants that differ only in color or copy count as one". For the column of a visual world, two worlds that share their palette family or their type voice count as one. For every other column the sentence stays. Item 10 stays: the web takes the hand-built path when the maintainer asks, and the visual world is one more column that takes it on that ask.
- [A motion pass builds the motion of a UI change](0163-a-motion-pass-builds-the-motion-of-a-ui-change.md), in part, in "Decision": the sentence "The order of the last tasks is the motion pass, the design review, the security review, and then the Verify phase." On the world path the design document task comes after the design review and before the security review. The sentence "It stays the last review before the security review" stays: the design document task is no review.

## Context

The trunk at 9c6314c had no path for a change of the visual world. `plugins/celetis/references/procedures/ui.md`, "The whole app", said: "The visual world of `DESIGN.md` (the color, the type, and the components) stays. A change of the visual world is a redesign, and it does not take this path." The structure round of `design.md`, "The pick", keeps the world of `DESIGN.md` on every card too. So a maintainer who wanted a new palette, new type, and a new identity for a product had no lane step that gives the options, takes the pick, builds the world in one change, and records it. The change went outside the lane, with no options and no `DESIGN.md` that matches the built result.

`impeccable` 4.8.0 has a round for this decision, "Create or replace the visual world" of its `reference/new-work.md`. It writes `DESIGN.md` at the finish from the built world. But ADR-0060 said that the lane never runs `document`, so the lane could not run that last part.

The maintainer decided two points in the `specify` session of #408 (2026-11-29). Quoted as the spec has them:

- The writer of `DESIGN.md` after the build is `impeccable` `document`. The maintainer answered "A" to: "A. The build runs impeccable `document` after the design review. It reads the built code and writes `DESIGN.md` and `.impeccable/design.json`. The lane commits both. A new ADR replaces that clause of ADR-0060."
- The paths are "A plus B". Web and mobile take the `impeccable` direction round (A). Desktop and terminal take hand-built world variants (B), a layer on A for the kinds that `impeccable` does not serve. The maintainer confirmed: "so B is a layer on A, for something different from web and mobile?", then "A plus B".

## Constraints and evidence

- Probe of the spec (impeccable 4.8.0, macOS, a scratch folder with a minimal `PRODUCT.md`): `concept-seed --scope direction --mode operate` exited 0 and printed a PRESENTATION block that says "Code-led round" and "Build path: code-led. A surface in operate mode builds in code whatever the project records". One mode was run. The PRESENTATION block of a Persuade or Experience round with an image generator was not observed. `impeccable context` listed image converters only, no image generator. `concept-seed` got its catalog from the network (`source: api`).
- Probe of the plan (decision 2): `serve-question --start` accepted a payload with `"buildPath": {"value": "code", "toggle": false}` and no `comp`, the page answered 200, and `--stop` printed `stopped`.
- The input contract of the shipped `impeccable-documenter` agent says "An existing DESIGN.md path means update, not replace". The spec decides "overwrite" for an existing `DESIGN.md`, because the spec replaces the world (decision 4).
- `document` in scan mode finds design assets in CSS custom properties, a Tailwind config, theme files, token files, and the rendered output. With an existing `DESIGN.md` it asks refresh, overwrite, or merge, and its Step 3 asks for qualitative language. It writes `.impeccable/design.json` beside `DESIGN.md`.
- `new-work.md` says that on exit 4 of `--wait` the session should re-present once and then "proceed unattended with the assigned direction". ADR-0060 decided that no session picks a look.
- The probes and the plan are in #408: its spec and its `## Plan` comment. The Verify results of the build are no part of this record.

## Decision

The maintainer decided the points marked "maintainer". The other points are calls of the `specify` and `plan` sessions, approved with the spec.

1. **A column and a test of a world.** "The two paths" of `ui.md` has the column "A visual world". A look decision takes it when the issue, its newest `## Captured` record, or a message of the maintainer before step 3 asks for a new or replaced visual world. A world change replaces the palette and the type of the whole product together, with its materials and signature. A request that keeps the type, changes only colors or one accent, or adds a mode such as dark mode is no world change, and it takes the existing columns. The column needs an existing screen of the kind, so the prototype is sub-shape A with variant `0`. Only `specify` takes the column. "The whole app" now points a world change to this column.
2. **The paths are A plus B** (maintainer). Web and mobile take the `impeccable` direction round. Desktop and terminal take hand-built world variants, and so does the web on the ask for hand-built variants. Mobile has no hand-built form.
3. **The direction round** (`design.md`, "The pick"). The session runs `concept-seed --scope direction` with the visitor mode of the first screen and writes the payload. The round is code-led only: the payload holds `"buildPath": {"value": "code", "toggle": false}`, and no card declares a `comp`. The session runs no `surface-brief write`, and the direction contract goes into the `## Prototype` record. The maintainer picks by the terminal question and the decision page, as in the structure round. On exit 4 the page starts again, and the session never takes the assigned direction for the maintainer. The locked card is the one new variant, `1`, built on the first screen through the tokens or theme of the product.
4. **Hand-built world variants** (`ui.md`, "The visual world"). 3 by default, 4 at most, 2 at least. Each variant is one world with a name, a source, and the axis `world`. Two worlds that share their palette family or their type voice count as one, in place of the color-or-copy rule of ADR-0159. The craft bar is WCAG 2.2 SC 1.4.3 on the web, each appearance of the product on a desktop app, and a form with no color for a terminal program.
5. **One change, one world.** The build applies the picked world to the whole product in one change, through its tokens or theme, so the trunk never shows two worlds. The design review covers the first screen and the rest state of each other top-level screen of the kind.
6. **The design document task** (`design.md`, "The design document after the build"; `plan`) (maintainer). It comes after the design-review task and before the security-review task. On web and mobile it runs `document` by its reference, in scan mode, with the answers of the spec: "overwrite" for an existing `DESIGN.md`, and the locked card with the direction contract as the qualitative language. It checks that each color and font token of the built token or theme source occurs in the front matter, and it writes a missing one by hand (decision 6 of the plan). It commits `DESIGN.md` and `.impeccable/design.json` in one commit. This is the only place where a lane commits `.impeccable/design.json`. On desktop and terminal, and when the skill or `document` is missing at build time, it writes `DESIGN.md` by hand from the built code, and it prints no "not available" line.
7. **The scenario of the world tokens.** The Verify phase of a world change searches the built token or theme source: each color and font token of the new `DESIGN.md` occurs there, and each color and font value of the `DESIGN.md` of the trunk that the new front matter does not also hold is gone. With no `DESIGN.md` on the trunk, only the first part runs. It needs no hold.
8. **A world and a shell in one request.** The issue does the world only. The hand-over names the shell part as a new request for `/celetis:intake`.

## Constitution

Read: `CONSTITUTION.md`, amended 2026-11-12.

- Serves: 1 Intent to release: a change of the visual world has a path from intent to the trunk.
- Serves: 4 Product neutrality: the path is a column of the kind table, and the product names its first screen, its tokens, and its `DESIGN.md`.
- Hard limits and non-goals: none touched.

## Alternatives considered

- **Approach C of the spec: a theme builder from one source color** (Material Theme Builder, the shadcn base color). It covers color only, not type, materials, or identity, so it is a tune of the existing world. Dropped.
- **The shipped `impeccable-documenter` agent** (decision 4 of the plan). Its input contract is "update, not replace", and the spec decides "overwrite". The task runs `document` by its reference and still meets the bar of `new-work.md`: a token-bearing `DESIGN.md` and `.impeccable/design.json`.
- **A comp-led round.** Not now. The probe of the plan showed that the code-led payload works with no image generator, and the comp-led PRESENTATION was not observed.
- **The unattended branch of `new-work.md` at exit 4**, which takes the assigned direction. Rejected by ADR-0060: no session picks a look for the maintainer.
- **Hand-built variants only, on every kind.** Rejected by the maintainer ("A plus B"): `impeccable` gives better options than the hand-built prototype where it serves the kind.

## Consequences

- A maintainer can pick a new or replaced visual world inside a lane, and the `DESIGN.md` of the product matches the built world after the landing.
- The task commits `.impeccable/design.json`, the only commit of that file by a lane. The look decision itself still commits no file under `.impeccable/`.
- The text is written against `impeccable` 4.8.0. A change of `document`, of its questions, or of `concept-seed` can break the rule. A missing `document` falls back to the hand-written path.
- `concept-seed` reads its catalog from the network, and the catalog gives the challengers. A roll without the network is degraded to one card with re-roll.
- The comp-led PRESENTATION of a Persuade or Experience round with an image generator was not observed. The session makes no comp in that case too.
- The task asks the maintainer no question of `document`. A question that its answers do not cover sends the task to the hand-written path, and its report says so.
- The check of the tokens depends on a search of the built source. A product with no token or theme layer gets one in the build.
- The direction round and the design document task are unchecked on Codex and OpenCode. No Codex work was done and no Codex check ran (ADR-0146).

## Reconsider when

- `impeccable` changes `document`, the direction round, or the `buildPath` of its payload.
- A product needs a comp-led round, and an image generator is available.
- The maintainer wants the world path in `bug` or in a direct run of the prototype skill.
- `impeccable` serves the world options of desktop and terminal kinds.
