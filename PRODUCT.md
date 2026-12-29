# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

The primary user is one maintainer who runs Celetis on a repository. They keep the agent board open
all day on a desktop, beside the Herdr app tabs where the agent sessions run. They watch several
sessions at once and act when a card needs them: they answer a waiting agent, start a step at a
`manual` gate, recover a stuck step, or open a new intake.

The board is for one person and one repository at a time. Each product maintainer who adopts the
plugin runs their own board on their own repository.

## Product Purpose

Celetis is a general agent harness for Claude Code and Codex. It takes a request from free text to
a change on the trunk through one GitHub issue: the intent, the lane, the spec, the plan, the
build, and the landing. The issue is the state store: each result goes onto the issue, and each
hand-off reads the issue again.

The agent board (`engine/board/`) is the only visual surface. It shows each live agent session and
each issue of the flow of one repository, and it starts a step of an issue with one press. Success
means the maintainer sees at once what needs them, acts in one press, and never loses track of an
agent that waits.

## Positioning

- The GitHub issue is the single state store. No step keeps state that the next step cannot read
  from the issue.
- One copy of the skills and procedures serves both Claude Code and Codex.
- The plugin names roles, not parts of a product. A product project keeps its own facts in its
  `AGENTS.md` and `.celetis.yaml`.
- On the board, no card moves by hand. The workflow and the daemon place each card, and the board
  starts no step by itself.

## Operating Context

- The board is a local page that the master daemon of the repository serves (`celetis daemon
  start`). The port comes from `PORT`, else `board.port` in `.celetis.yaml`, else 4403.
  `celetis daemon start` and `celetis daemon status` print its URL.
- Sessions come from herdr-core (`hc`). The Herdr app shows the agent terminals as tabs. Issues come
  from `gh`.
- The work starts with intake and triage. Triage picks one of the lanes (`bug`, `feature`, `chore`,
  `hotfix`), and each lane has its own ordered steps. Only a person starts the lane `quick`. A gate says
  who starts a step: `manual` (a press of Run) or `auto` (auto mode of the daemon).
- The maintainer works mostly on macOS. The board is checked in Chromium browsers only.
- Each board UI change is checked at 1440×900 only. The phone checks are deferred (`AGENTS.md`, "The board").

## Capabilities and Constraints

- The board is one shell: a sidebar with New intake, Search, and the five areas, and the
  work area of the current area. On a phone, a top bar holds New intake and Search, and a bottom bar holds the five areas. A load shows Home, the Inbox. It lists what needs you, what failed, and what is done, with the agents and the facts of the system. Board holds the
  tabs Agents (Needs you, Running, Idle), Pipeline (one column for each stage), Queue, and History,
  which fill the area; the details of a card open as a sheet over the tabs, and Search finds each card and command.
  Coordinator holds the coordinator chat.
  The chat is built from the session record of its host (the messages, the folded tool calls, and
  the notes of the daemon), with an inline dialog group with key controls for a dialog of its host,
  a message field, and the acts Interrupt, End session, and Go. The item Coordinator shows the state of
  that session. `engine/board/README.md`, "The layout, the
  keys, and the errors", holds the keys and the errors; the page sources in `engine/board/page/` are
  the source of truth for the layout and the copy.
- The board holds nothing of one repository: the lanes, steps, stages, and tracker name come from
  the data document. Only the folder name of the main checkout identifies the repository.
- The board page loads nothing from the network. It carries its own fonts, and its packages are
  bundled into `board.js` at build time. A visual page served at `/visual/<sha>` is the output of
  `visual-explainer`: it loads its CDN fonts and libraries, and it runs in a sandbox with an opaque
  origin.
- The trust files of the board are trust boundaries: the files that
  `engine/board/README.md`, "The trust boundary", lists, with the rules that each file enforces.
  UI work must not widen them, including the Content-Security-Policy of the board page. ADR-0065 records the one
  sandboxed route.
- Browser sources are TypeScript. `scripts/build.ts` generates the browser bundles `theme.js` and `board.js`,
  and the stylesheet `app.css` with the Tailwind CLI of the lockfile.
  Product repositories run no build.
- `scripts/verify.ts` is the only check of a landing. Its `unit` job runs each tracked unit test beside its module. A daily run holds the integration tests of `tests/integration/` and the browser tests of `tests/browser/`, and the gate refuses each other test file (ADR-0029).
- Full keyboard use is part of the product: single-key shortcuts, `⌘K` search, and card focus
  rules.

## Brand Commitments

- The name is `celetis` in code and commands, and Celetis in prose.
- Text uses plain, literal, short sentences in the style of ASD-STE100 Simplified Technical
  English. UI copy states facts and causes: for example `No issue needs you` and
  `Cannot read the board: no answer. This is the last good read, from 19:25.`
- The board stays neutral so it fits any product repository. It follows the light or dark theme
  of the OS until the maintainer picks Light or Dark with the theme control.

## Evidence on Hand

- `plugins/celetis/README.md`: the product, the requirements, the install, the full loop, the skills,
  the commands, and the update rule.
- `plugins/celetis/docs/setup.md`: what setup writes.
- `engine/board/README.md`: the board reference: the requirements, the data, the cards, the keys and errors,
  and the trust boundary. The layout and the copy are in `engine/board/page/`.
- `engine/README.md`: the daemon and the runs.
- `plugins/celetis/docs/workflow.md`: the steps of a run as a session and a person meet them, and the
  acceptance status of each host.
- `scripts/README.md`: the checks.
- `docs/adr/`: the architecture decisions, for example ADR-0020, ADR-0035, and ADR-0058 for the
  board.
- `engine/board/fonts/`: Geist and Geist Mono with `OFL.txt`.

The repository is public. Its only deployment is the documentation site at
`https://ddinkov10.github.io/celetis/` (`.github/workflows/docs.yml`, ADR-0122). GitHub Actions runs
the integration tests and the browser tests once a day. GitHub Actions does not run the verify gate
before a landing (ADR-0135). The repository has no customers, testimonials, pricing, or usage metrics. Future work must not invent
them.

## Product Principles

- Show what needs the human first. An agent that waits must never go unseen.
- One press does one thing. Each press says what happened, and a failed press names its cause.
- Never hide the state. The last good read stays on screen when a read fails, with the cause.
- The board reflects the flow; it does not own it. The issue and the daemon stay the authority.
- Stay general. Nothing on the board names a part of one product.

## Accessibility & Inclusion

- WCAG 2.2 AA is the required standard.
- Every action works from the keyboard, and focus never jumps away from the maintainer's work.
- A screen reader hears each card that enters Needs you, each start, each alert, and each toast.
- The page shows no motion when the OS asks for reduced motion.
