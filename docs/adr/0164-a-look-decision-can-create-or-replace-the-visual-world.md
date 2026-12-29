# A look decision can create or replace the visual world

## Date

2026-12-29

## Related

- [Issue #408](https://github.com/ddinkov10/celetis/issues/408): the intent and the spec (the body of the issue, `Spec: 2026-11-29`), with its external facts, its design probe, and its approaches. The plan is the comment [Plan](https://github.com/ddinkov10/celetis/issues/408#issuecomment-7262896081). "Decision 4" and "decision 6" in this record name decisions of that plan.
- [Issue #441](https://github.com/ddinkov10/celetis/issues/441): the round moves to `impeccable` 4.13.1 (`reference/new-work-world.md`) and replaces a seeded world with `--replace-world`. Its plan is the comment [Plan](https://github.com/ddinkov10/celetis/issues/441#issuecomment-7386571194).
- [ADR-0186](0186-the-plugin-cites-the-references-of-impeccable-and-states-only-its-changes.md): the text cites `new-work-world.md` and names only the changes of the round.
- [ADR-0044](0044-the-plugin-owns-the-prototype-skill.md): the plugin owns the prototype skill. The hand-built variants stay for the kinds that `impeccable` does not serve.
- [Issue #474](https://github.com/ddinkov10/celetis/issues/474): the round sends the `buildPath` of `impeccable`, and a comp-led lock builds `1` by the comp-led path. A child of the epic #467.
- [ADR-0146](0146-codex-support-stays-as-it-is-until-the-maintainer-resumes-it.md): this change adds no Codex work.
- [ADR-0191](0191-the-lane-keeps-design-md-current-with-init-extract-and-document.md): the design document task runs for each UI change, and the check of a look decision runs `init` and `document`. It replaces the world-path scope of decision 6 and the commit clauses below.
- [ADR-0192](0192-without-impeccable-the-look-decision-takes-the-hand-built-path-with-the-quality-bar.md): with no `impeccable`, a world on web or mobile takes the hand-built form. A world variant is the product for the palette and font items of the quality bar.
- `plugins/celetis/references/procedures/ui.md`, "The visual world"; `plugins/celetis/references/procedures/design.md`, "The pick" (the direction round) and "The design document after the build"; `plugins/celetis/skills/plan/SKILL.md` (the design document task and the scenario of the world tokens); `plugins/celetis/docs/issue-tracker.md`, "What lives on the issue", "Prototype".
- [ADR-0213](0213-a-project-can-run-unattended.md): an unattended session picks a world or a direction itself and takes the hand-built path.
- [ADR-0224](0224-a-chief-session-decides-for-the-maintainer.md): a run that a chief reads takes hand-built world variants.

## Context

The trunk at 9c6314c had no path for a change of the visual world. `plugins/celetis/references/procedures/ui.md`, "The whole app", said: "The visual world of `DESIGN.md` (the color, the type, and the components) stays. A change of the visual world is a redesign, and it does not take this path." The structure round of `design.md`, "The pick", then kept the world of `DESIGN.md` on every card too. So a maintainer who wanted a new palette, new type, and a new identity for a product had no lane step that gives the options, takes the pick, builds the world in one change, and records it. The change went outside the lane, with no options and no `DESIGN.md` that matches the built result.

`impeccable` 4.8.0 has a round for this decision, "Create or replace the visual world" of its `reference/new-work.md`. The round writes `DESIGN.md` at the finish from the built world. In 4.13.1 the steps of that round are in `reference/new-work-world.md`. But ADR-0060 said that the lane never runs `document`, so the lane could not run that last part.

The maintainer decided two points in the `specify` session of #408 (2026-11-29). Quoted as the spec has them:

- The writer of `DESIGN.md` after the build is `impeccable` `document`. The maintainer answered "A" to: "A. The build runs impeccable `document` after the design review. It reads the built code and writes `DESIGN.md` and `.impeccable/design.json`. The lane commits both. A new ADR replaces that clause of ADR-0060."
- The paths are "A plus B". Web and mobile take the `impeccable` direction round (A). Desktop and terminal take hand-built world variants (B), a layer on A for the kinds that `impeccable` does not serve. The maintainer confirmed: "so B is a layer on A, for something different from web and mobile?", then "A plus B".

## Constraints and evidence

- Probe of the spec (impeccable 4.8.0, macOS, a scratch folder with a minimal `PRODUCT.md`): `concept-seed --scope direction --mode operate` exited 0 and printed a PRESENTATION block that says "Code-led round" and "Build path: code-led. A surface in operate mode builds in code whatever the project records". One mode was run. The PRESENTATION block of a Persuade or Experience round with an image generator was not observed. `impeccable context` listed image converters only, no image generator. `concept-seed` got its catalog from the network (`source: api`).
- Probe of the plan (decision 2): `serve-question --start` accepted a payload with `"buildPath": {"value": "code", "toggle": false}` and no `comp`, the page answered 200, and `--stop` printed `stopped`.
- The input contract of the shipped `impeccable-documenter` agent says "An existing DESIGN.md path means update, not replace". The spec decides "overwrite" for an existing `DESIGN.md`, because the spec replaces the world (decision 4).
- `document` in scan mode finds design assets in CSS custom properties, a Tailwind config, theme files, token files, and the rendered output. With an existing `DESIGN.md` it asks refresh, overwrite, or merge, and its Step 3 asks for qualitative language. It writes `.impeccable/design.json` beside `DESIGN.md`.
- `new-work.md` of 4.8.0, and `new-work-world.md` of 4.13.1, say that on exit 4 of `--wait` the session should re-present once and then "proceed unattended with the assigned direction". ADR-0060 decided that no session picks a look. An unattended session picks by the table "The steps" of `stop/unattended.md` (ADR-0213).
- A probe of the plan of #441 (impeccable 4.13.1, 2026-12-03, a scratch folder whose `DESIGN.md` front matter has `world: "swiss-poster"`): `concept-seed --scope direction --mode operate` printed `WORLD: settled (swiss-poster, seeded from the catalog)` and dealt no other world. With `--replace-world` it printed `WORLD: replacing swiss-poster`. A re-roll with no flag printed `WORLD: settled` again, and with the flag its rerun hint kept `--replace-world`.
- The probes and the plan are in #408: its spec and its `## Plan` comment. The Verify results of the build are no part of this record.

## Decision

The maintainer decided the points marked "maintainer". The other points are calls of the `specify` and `plan` sessions, approved with the spec.

1. **A column and a test of a world.** "The two paths" of `ui.md` has the column "A visual world". A look decision takes it when the issue, its newest `## Captured` record, or a message of the maintainer before step 3 asks for a new or replaced visual world. A world change replaces the palette and the type of the whole product together, with its materials and signature. A request that keeps the type, changes only colors or one accent, or adds a mode such as dark mode is no world change, and it takes the existing columns. The column needs an existing screen of the kind, so the prototype is sub-shape A with variant `0`. Only `specify` takes the column. "The whole app" now points a world change to this column.
2. **The paths are A plus B** (maintainer). Web and mobile take the `impeccable` direction round. Desktop and terminal take hand-built world variants, and so does the web on the ask for hand-built variants. Web and mobile with no `impeccable` take hand-built world variants too, and no look decision stops for that (ADR-0192). So does each kind in a run with the line `- chief: yes` (ADR-0224). Mobile has no other hand-built form.
3. **The direction round** (`design.md`, "The pick"). The session runs `concept-seed --scope direction` with the visitor mode of the first screen and writes the payload. The payload holds `buildPath` as the PRESENTATION block of the roll says, and Celetis sets no value and no toggle of its own (#474). Decision 4 of epic #467 is the source. It says: "Remove the Celetis override (`buildPath` code, no toggle). `impeccable` chooses comp-led or code-led itself, with the toggle of its decision page." A comp-led lock builds `1` by `reference/new-work-comp.md` in the prototype checkout. The maintainer answers each approval of that path as a terminal question. An unattended session takes the hand-built path and asks none (ADR-0213). A run with `- chief: yes` takes the hand-built path too (ADR-0224). The record holds the approved comp. This is approach A of the spec of #474, which the maintainer picked. The session runs no `surface-brief write`, and the direction contract goes into the `## Prototype` record. The maintainer picks by the terminal question and the decision page. On exit 4 the page starts again, and the session never takes the assigned direction for the maintainer. An unattended session picks by the table "The steps" of `stop/unattended.md` (ADR-0213). When the front matter of the `DESIGN.md` of the product has a `world:` line, the first roll and each re-roll add `--replace-world`. Without `--replace-world`, `concept-seed` stays on the seeded world and deals no other (the probe of #441). The `## Prototype` record names the seeded world that the round replaced. The locked card is the one new variant, `1`, built on the first screen through the tokens or theme of the product.
4. **Hand-built world variants** (`ui.md`, "The visual world"). 3 by default, 4 at most, 2 at least. Each variant is one world with a name, a source, and the axis `world`. Two worlds that share their palette family or their type voice count as one, in place of the color-or-copy rule of ADR-0159. The craft bar is WCAG 2.2 SC 1.4.3 on the web, each appearance of the product on a desktop app, and a form with no color for a terminal program.
5. **One change, one world.** The build applies the picked world to the whole product in one change, through its tokens or theme, so the trunk never shows two worlds. The design review covers the first screen and the rest state of each other top-level screen of the kind.
6. **The design document task on the world path** (`design.md`, "The design document after the build"; `plan`) (maintainer). ADR-0191 holds the task of each other UI change. It comes after the design-review task and before the security-review task. On web and mobile it runs `document` by its reference, in scan mode, with the answers of the spec: "overwrite" for an existing `DESIGN.md`, and the locked card with the direction contract as the qualitative language. It checks that each color and font token of the built token or theme source occurs in the front matter, and it writes a missing one by hand (decision 6 of the plan). It commits `DESIGN.md` and `.impeccable/design.json` in one commit. The task of another UI change commits that file too, after a full run of `document` (ADR-0191). When the round replaced a seeded world, the task tells `document` so. After a full run of `document`, `DESIGN.md` keeps no `world:` line and `.impeccable/design.json` no `seededFrom` key. On the hand-written path, the report names a tracked `.impeccable/design.json` that still holds `seededFrom`. On desktop and terminal, and when the skill or `document` is missing at build time, it writes `DESIGN.md` by hand from the built code, and it prints no "not available" line.
7. **The scenario of the world tokens.** The Verify phase of a world change searches the built token or theme source: each color and font token of the new `DESIGN.md` occurs there, and each color and font value of the `DESIGN.md` of the trunk that the new front matter does not also hold is gone. With no `DESIGN.md` on the trunk, only the first part runs. It needs no hold.
8. **A world and a shell in one request.** The issue does the world only. The hand-over names the shell part as a new request for `/celetis:intake`.

## Constitution

Read: `CONSTITUTION.md`, amended 2026-12-02.

- Serves: 1 Intent to release: a change of the visual world has a path from intent to the trunk, also for a product whose world was seeded from the catalog.
- Serves: 4 Product neutrality: the path is a column of the kind table, and the product names its first screen, its tokens, and its `DESIGN.md`.
- Hard limits and non-goals: none touched.

## Alternatives considered

- **Approach C of the spec: a theme builder from one source color** (Material Theme Builder, the shadcn base color). It covers color only, not type, materials, or identity, so it is a tune of the existing world. Dropped.
- **The shipped `impeccable-documenter` agent** (decision 4 of the plan). Its input contract is "update, not replace", and the spec decides "overwrite". The task runs `document` by its reference and still meets the bar of `new-work.md`: a token-bearing `DESIGN.md` and `.impeccable/design.json`.
- **A code-led round only**, with `"buildPath": {"value": "code", "toggle": false}` in each payload. This was the decision of #408, because the comp-led PRESENTATION was not observed. Dropped by decision 4 of epic #467 (#474): it stopped a comp-led round also where `impeccable` would choose it.
- **A comp-led build in the lane, on the code that lands.** Not picked in #474. It needs a new structure of the lane, and the maintainer picked the build in the prototype checkout ("A").
- **The unattended branch of `new-work-world.md` at exit 4**, which takes the assigned direction. Rejected by ADR-0060: no session picks a look for the maintainer. An unattended session does not take the assigned direction either: it picks by the table "The steps" (ADR-0213).
- **Hand-built variants only, on every kind.** Rejected by the maintainer ("A plus B"): `impeccable` gives better options than the hand-built prototype where it serves the kind.

## Consequences

- A maintainer can pick a new or replaced visual world inside a lane, and the `DESIGN.md` of the product matches the built world after the landing.
- On the world path, the task commits `.impeccable/design.json` after a full run of `document`. The look decision of the world path runs no `document` and commits no `DESIGN.md`. The check of a look decision commits the files of `init`, and outside the world path the files of `document` too (ADR-0191).
- After a flip of the build path, the `## Prototype` record holds the kept build path. The build of the lane writes it as `buildPath` of `.impeccable/config.json` and commits it (#474).
- The lane builds `1` in code and keeps no build state of the comp-led path. Its finish review gets a code-led build line and the approved comp.
- A change of `document`, of its questions, or of `concept-seed` can break the rule. A missing `document` falls back to the hand-written path.
- `concept-seed` reads its catalog from the network, and the catalog gives the challengers. A roll without the network is degraded to one card with re-roll.
- The comp-led path is unverified. No run observed the comp-led PRESENTATION, a `BUILD PATH FLIPPED` result, or a comp-led build, because this machine has no image generator (#474, risk R1). With no image generator, the payload of `impeccable` is code-led with no toggle, so the round is as before.
- The fidelity of a comp-led build is checked in the prototype, not on the code that lands.
- The task asks the maintainer no question of `document`. A question that its answers do not cover sends the task to the hand-written path, and its report says so.
- The check of the tokens depends on a search of the built source. A product with no token or theme layer gets one in the build.
- The direction round and the design document task are unchecked on Codex and OpenCode. No Codex work was done and no Codex check ran (ADR-0146).

## Reconsider when

- `impeccable` changes `document`, the direction round, or the `buildPath` of its payload.
- A run with an image generator shows that the comp-led path or `BUILD PATH FLIPPED` differs from the text of the round.
- The maintainer wants the world path in `bug` or in a direct run of the prototype skill.
- `impeccable` serves the world options of desktop and terminal kinds.
