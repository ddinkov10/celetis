# Prior art: how a person sees a change proposal before it is built

Date: 2026-11-29

## The question

What are the best proven techniques that let a person see a change proposal before it is built?
The scope is the prototype, the preview, the mock, the variant switch, and the visual walkthrough.
How do these techniques compare to the prototype skill of Celetis
(`plugins/celetis/skills/prototype/`)? The goal is prior art to improve that skill.

This note uses primary sources only: official documents, source repositories, and first-party
pages of the authors. Each claim has a link to its source. "(not verified)" marks a claim that
this research could not read at its primary source on 2026-11-29.

## Summary

- **Proven tools separate three axes: the variant, the state, and the environment.** Storybook
  has one story for each state, args for inputs, toolbar globals, and a viewport menu. Chromatic
  modes, Compose multipreview, and SwiftUI preview traits do the same. The web row of Celetis
  already covers the variant, the state, and the size. It has no axis for theme, text scale, or
  locale.
- **A review shows options side by side, against a baseline.** Histoire has a grid layout, and
  Compose has a Grid mode. Chromatic shows the head and the base side by side, with a diff toggle.
  v0 design mode has a before/after view. Celetis shows one variant at a time, posts a flat set of
  PNG files, and has no "today" variant to compare against.
- **The review artifact is durable and addressable.** Vercel gives a URL for each commit. Netlify
  gives a permalink whose contents "never change". Playwright commits its snapshots to version
  control. Celetis keeps its captures on the issue. But `land` deletes the prototype branch, so
  the logic demo and the variant code do not stay after the landing. This conflicts with the rule
  that keeps the prototype "as a primary source".
- **Logic tools make the state, the history, and the structure visible.** Stately Inspector draws
  state and sequence diagrams live. The Redux DevTools slider replays and steps through actions.
  Storybook can pause, rewind, and step an interaction. Bret Victor asks to "see the state" and to
  "make flow visible". The Celetis logic demo shows the current state and guided walkthroughs. It
  has no history, no rewind, no diagram, and no deep link to a step.
- **Feedback attaches to a place in the view.** Vercel Comments, Lovable comments, Chromatic
  snapshot threads, and Kiro Markdown Review pin a note to an element, a snapshot, or a passage.
  Celetis takes the pick as a terminal answer, with no reference format to a variant, a state, or
  a size.
- **Agent spec tools show the change as text; generative UI tools show it as pixels.** Copilot
  Workspace, Kiro, Spec Kit, and OpenSpec show a spec, a plan, and tasks (or spec deltas) before
  code. v0, Figma Make, Stitch, and Lovable show a live preview, generate variants, and keep
  versions. Celetis does both: a spec, plus live variants on the real screen with real data
  (sub-shape A). That real-screen rule is stronger than most of the prior art.
- **Low fidelity has a place for flow questions.** Shape Up uses breadboards (places, affordances,
  connections) and fat marker sketches. NN/g recommends low fidelity for early work. Celetis has
  no low-fidelity output on purpose (ADR-0044). A breadboard can still run as a logic demo whose
  states are places and whose actions are affordances.

## 1. Component and variant workbenches

### Storybook

- **What it is.** A story captures "the rendered state of a UI component". Each named export of a
  story file is one story, for example `Primary` and `Secondary`. The story file is
  development-only and is not in the production bundle.
  ([Storybook: How to write stories](https://storybook.js.org/docs/writing-stories))
- **How a reviewer switches.** The sidebar lists the stories. The Controls panel edits the args,
  and the reviewer can "see the results in real-time". The reviewer can save the result as a new
  story. ([Storybook: Controls](https://storybook.js.org/docs/essentials/controls))
- **Deep links.** A URL can carry args, for example `?path=/story/avatar--default&args=style:rounded;size:100`.
  Keys and values are limited to "alphanumeric characters, spaces, underscores, and dashes".
  ([Storybook: Args](https://storybook.js.org/docs/writing-stories/args))
- **Global axes.** A toolbar menu changes a global, for example a theme or a locale. "When the
  globals change, the story re-renders and the decorators rerun with the new values."
  ([Storybook: Toolbars and globals](https://storybook.js.org/docs/essentials/toolbars-and-globals))
- **Sizes.** The viewport toolbar resizes the story iframe. Keys cycle the viewports (alt + v and
  alt + shift + v). A story can lock a viewport.
  ([Storybook: Viewport](https://storybook.js.org/docs/essentials/viewport))
- **Scripted states.** A `play` function clicks and types to reach a state, then asserts. The
  Interactions panel can "pause, resume, rewind, and step through each interaction". "Anyone with
  the URL can reproduce the failure."
  ([Storybook: Interaction tests](https://storybook.js.org/docs/writing-tests/interaction-testing))
- **Sharing.** `build-storybook` writes a static web app. With CI on a pull request, the PR checks
  link to the published Storybook. Reviewers open it with no local setup.
  ([Storybook: Publish](https://storybook.js.org/docs/sharing/publish-storybook))
- **Limits.** Complex values such as JSX do not go into the URL. So some states cannot be deep
  linked. ([Storybook: Controls](https://storybook.js.org/docs/essentials/controls))
  Interaction tests "can be expensive to maintain when applied wholesale".
  ([Storybook: Interaction tests](https://storybook.js.org/docs/writing-tests/interaction-testing))

### Chromatic (review of Storybook stories)

- **What it is.** UI Review is "where you discuss intentional changes". The Changeset tab shows "a
  side-by-side view of all visual changes" of the head branch against the base. The reviewer can
  toggle the diff highlight. Comments are threaded on one snapshot.
  ([Chromatic: UI Review](https://www.chromatic.com/docs/review))
- **Modes.** A mode is a saved set of globals, for example a viewport, a theme, or a locale.
  Chromatic captures "a snapshot for each applied mode", with "independent baselines and distinct
  approvals". ([Chromatic: Modes](https://www.chromatic.com/docs/modes))
- **Baselines.** Each branch keeps its own baseline. An accepted change becomes the baseline of its
  story and mode. ([Chromatic: Branching and baselines](https://www.chromatic.com/docs/branching-and-baselines))
- **Inside Storybook.** The Visual Tests addon marks changed stories in yellow in the sidebar. Its
  panel shows the changed pixels against the baseline.
  ([Storybook: Visual tests](https://storybook.js.org/docs/writing-tests/visual-testing))
- **Limits.** UI Review needs CI builds on both the PR commit and the merge base.
  ([Chromatic: UI Review](https://www.chromatic.com/docs/review))

### Histoire

- **What it is.** A Vue story file holds `<Variant>` tags, each with a title.
- **How a reviewer compares.** The `grid` layout lets you "compare variants side by side". The
  `single` layout shows "one variant at a time", in an iframe "so CSS media queries use its own
  viewport". A view in the URL can override the layout.
  ([Histoire: Stories](https://histoire.dev/guide/vue3/stories.html))

### Ladle

- **What it is.** "A drop-in alternative to Storybook" for React only. It is built on Vite. Its
  claim is 250 KB of assets against 5.1 MB for Storybook 6.4. It indexes the stories for tools such
  as Playwright. ([Ladle docs](https://ladle.dev/docs/))
- **Limit.** "Ladle supports only React." ([Ladle docs](https://ladle.dev/docs/))

## 2. Live previews of a change

### Vercel Preview Deployments and the Vercel Toolbar

- **What it is.** Each deployment that is not production is a preview. "Each deployment gets an
  automatically generated URL", and links appear in the PR comments. A branch URL "always points to
  the latest changes on that branch". A commit URL "points to the exact deployment of that commit".
  ([Vercel: Environments](https://vercel.com/docs/deployments/environments))
- **Access.** The URL "is publicly accessible by default". Deployment protection can make it
  private. ([Vercel: Generated URLs](https://vercel.com/docs/deployments/generated-urls))
- **Feedback in place.** Comments can be "added to any part of the UI". They are on by default on
  all preview deployments. A popup asks the reviewer to refresh when a newer deployment is ready.
  ([Vercel: Comments](https://vercel.com/docs/comments))
- **Toolbar.** The toolbar also sets feature flags, uses Draft Mode, inspects layout shifts, and
  runs an accessibility audit. ([Vercel: Toolbar](https://vercel.com/docs/vercel-toolbar))

### Netlify Deploy Previews

- **What it is.** "A type of deploy that lets you preview and share changes for feedback before
  they go live." A pull request gets a URL such as `deploy-preview-42--mysitename.netlify.app`.
- **Mechanism.** The PR shows a Deploy Preview status. The Netlify Drawer gives comments,
  screenshots, video, and a mobile check. A permalink with a deploy ID has contents that "never
  change, even after you redeploy".
- **Limits.** The URL gives `Not Found` until the first deploy ends. Previews get
  `X-Robots-Tag: noindex`.
  ([Netlify: Deploy Previews](https://docs.netlify.com/site-deploys/deploy-previews/))

### Cloudflare Pages preview deployments

- **Mechanism.** Each pull request gets a unique URL that updates with new commits. Each branch
  gets a hash URL and a name alias such as `development.<project>.pages.dev`. Previews are public by
  default; an access policy can restrict them.
- **Limit.** "Deployments older than 30 days are deleted, except the project's 100 most recent and
  your current production deployment."
  ([Cloudflare: Preview deployments](https://developers.cloudflare.com/pages/configuration/preview-deployments/))

### GitHub attachments and PR templates

- **Attachments.** A comment of an issue or a PR takes images, video, and files. The limit is
  10 MB for images and GIFs and 25 MB for other files. A file in a public repository is public.
  The supported types include HTML (`.html`, `.htm`) and ZIP.
  ([GitHub: Attaching files](https://docs.github.com/en/get-started/writing-on-github/working-with-advanced-formatting/attaching-files))
- **Templates.** A PR template fills the PR body. A `template` query parameter selects one of
  several templates. ([GitHub: PR templates](https://docs.github.com/en/communities/using-templates-to-encourage-useful-issues-and-pull-requests/creating-a-pull-request-template-for-your-repository))
  A "before / after screenshot" section is a common convention of such templates (not verified: no
  primary source states it as a GitHub convention).

## 3. Visual capture and regression as evidence

### Playwright `toHaveScreenshot`

- **Mechanism.** The first run writes reference images. Later runs compare with pixelmatch, with a
  `threshold` and `maxDiffPixels`. A `stylePath` CSS file can hide volatile elements.
- **Where it lives.** The snapshots go in `<test-file>-snapshots`. "You should commit this
  directory to your version control (e.g. `git`), and review any changes to it."
- **Limit.** Rendering differs by OS, browser, and hardware. Run in the environment of the
  baseline. ([Playwright: Visual comparisons](https://playwright.dev/docs/test-snapshots))

### Percy

- **Mechanism.** Percy compares new screenshots with approved baselines in a visual difference
  view. It covers several browsers and widths. A reviewer approves a snapshot, a group, or a build,
  or requests changes. Approval updates the PR status.
- **Limit.** Free builds expire after 30 days.
  ([Percy: Visual testing basics](https://www.browserstack.com/docs/percy/overview/visual-testing-basics))

### Chromatic outside Storybook

- **Mechanism.** For Vitest, Playwright, and Cypress, Chromatic archives the DOM, styles, and
  assets, renders them in cloud browsers, and pixel-diffs them. TurboSnap captures only the tests
  that changed files affect. ([Chromatic docs](https://www.chromatic.com/docs/))

### charmbracelet VHS

- **Mechanism.** A `.tape` file scripts a terminal session. `Set Columns` and `Set Rows` set the
  size in cells, and "`Set Columns` cannot be combined with `Set Width`". One tape can write
  several outputs (GIF, MP4, WebM, PNG frames). A `.txt` or `.ascii` output can be a golden file
  in git. `vhs publish` hosts a GIF.
- **Limit.** VHS needs `ttyd` and `ffmpeg` on the `PATH`.
  ([VHS README](https://github.com/charmbracelet/vhs))

### asciinema player

- **Mechanism.** The player plays a text `.cast` recording, not video. It has speed control,
  loops, markers, idle-time skip, and a start time. It embeds in any HTML page.
  ([asciinema: Player](https://docs.asciinema.org/manual/player/))

## 4. Native previews

### SwiftUI `#Preview`

- **Mechanism.** Xcode shows "a preview of the view's content that stays up-to-date" in a canvas
  beside the code. Traits change the appearance, and a macro with `arguments` "creates a group of
  previews of a parameterized SwiftUI view, varying its inputs over the provided arguments".
  `@Previewable` lets a dynamic property appear inline in a preview.
  ([Apple: Previews in Xcode](https://developer.apple.com/documentation/swiftui/previews-in-xcode))
- **Traits.** An example is `.fixedLayout(width: 100, height: 100)`. "The macro ignores traits
  that don't apply to the current context."
  ([Apple: Preview(_:traits:_:body:)](https://developer.apple.com/documentation/swiftui/preview(_:traits:_:body:)))
- The canvas variants mode for color scheme, orientation, and Dynamic Type is not verified: the
  Xcode page did not load.

### Jetpack Compose `@Preview`

- **Mechanism.** `@Preview` shows a composable in the design view. One function can carry several
  `@Preview` annotations. Focus mode shows one preview; Grid or List mode shows "all the UI
  variants at once".
- **Axes.** `@Preview` has `widthDp`, `heightDp`, `locale`, `fontScale`, `uiMode`, `device`,
  and `wallpaper`. A custom multipreview annotation bundles several configurations, for example
  two font scales. Each multipreview "renders only its own variants", not all combinations.
- **Data.** `@PreviewParameter` with a `PreviewParameterProvider` "renders one preview per data
  element". `getDisplayName()` names each preview.
- **Interaction.** Interactive mode is "a quick way to test different states, gestures, and even
  animations". Run Preview deploys one preview to a device or an emulator. A render copies as an
  image.
- **Limits.** Previews have no network access and no file access. A `ViewModel` with dependency
  injection does not render; the page tells you to pass plain parameters instead.
  ([Android: Compose previews](https://developer.android.com/develop/ui/compose/tooling/previews))

### Expo Snack

- **Mechanism.** Snack runs React Native code in the browser, in a web player or in Expo Go. A
  saved Snack can be shared and embedded. ([expo/snack README](https://github.com/expo/snack))
- **URL switches.** `platform` (`ios`, `android`, `web`, `mydevice`), `preview`, `theme`, and
  `supportedPlatforms` set the view.
  ([Snack: URL query parameters](https://github.com/expo/snack/blob/main/docs/url-query-parameters.md))

## 5. Logic and state prototypes

### Statecharts (Harel) and statecharts.dev

- **What it is.** A statechart is a state machine in which "each state in the state machine may
  define its own subordinate state machines". It adds parallel regions, guards, delayed
  transitions, and history states.
  ([statecharts.dev: What is a statechart](https://statecharts.dev/what-is-a-statechart.html))
- The original paper is David Harel, "Statecharts: A visual formalism for complex systems",
  Science of Computer Programming, 1987 (not verified: the publisher page and the PDF did not load).

### Stately Studio and Stately Inspector (XState)

- **Studio.** The Editor models logic visually. It has a Design mode and a Simulate mode. Public
  machines appear on a Discover page. ([Stately: Studio](https://stately.ai/docs/studio))
- **Inspector.** Inspector lets you "inspect your application's state visually". It draws state
  machine diagrams and sequence diagrams in real time while the app runs.
  ([Stately: Inspector](https://stately.ai/docs/inspector))
- **Limit.** The older XState Visualizer "is deprecated and is no longer maintained".
  ([Stately: Visualizer](https://stately.ai/docs/visualizer))

### Redux DevTools time travel

- **Mechanism.** The project is "DevTools for Redux with hot reloading, action replay, and
  customizable UI". ([redux-devtools](https://github.com/reduxjs/redux-devtools))
- The slider monitor has a slider "to slide between different recorded actions", play and pause,
  step back and forward, and a "Live" replay at the original intervals.
  ([Slider monitor README](https://github.com/reduxjs/redux-devtools/blob/main/packages/redux-devtools-slider-monitor/README.md))
- Trace shows the call stack of a selected action.
  ([Trace](https://github.com/reduxjs/redux-devtools/blob/main/extension/docs/Features/Trace.md))

### Observable notebooks

- **Mechanism.** The runtime is "the reactive dataflow runtime that powers Observable Notebooks".
  Each variable is "akin to a cell in a spreadsheet". It runs again when an input changes.
  ([Observable runtime](https://github.com/observablehq/runtime))
- The notebook documentation did not load (HTTP 429). Its claims are not in this note.

### Bret Victor: explorable explanations and learnable programming

- **Explorable explanations.** A reactive document lets the reader "play with the author's
  assumptions and analyses". An explorable example "makes the abstract concrete".
  ([Explorable Explanations](https://worrydream.com/ExplorableExplanations/))
- **Learnable programming.** "If a programmer cannot see what a program is doing, she can't
  understand it." The principles are "show the data", "show comparisons", "see the state" ("every
  action must have a visible effect"), "make flow visible", and "create by reacting".
  ([Learnable Programming](https://worrydream.com/LearnableProgramming/))
- The talk "Inventing on Principle" is not verified: its page redirects to a video host that
  blocked the read.

## 6. Low-fidelity proposal techniques

### Basecamp Shape Up: breadboards and fat marker sketches

- **Breadboard.** It shows places ("screens, dialogs, or menus"), affordances ("buttons and
  fields"), and connection lines. It is words, not pictures. It lets a team "play out an idea and
  judge if the sequence of actions serves the use case".
- **Fat marker sketch.** It is for ideas where "the 2D arrangement of elements is the fundamental
  problem". The strokes are so broad that "adding detail is difficult or impossible".
- **Why.** Teams "too easily skip ahead to the wrong level of fidelity". Missing detail gives
  "room to designers in subsequent phases".
  ([Shape Up: Find the elements](https://basecamp.com/shapeup/1.3-chapter-04))

### GV Design Sprint: prototype day

- **Mechanism.** The team adopts a "fake it" philosophy. "A realistic façade is all you need to
  test with customers." The build focuses on "the customer-facing surface" and ends in one day.
  ([GV: The Design Sprint](https://www.gv.com/sprint/))
- The phrase "Goldilocks quality" is from the book *Sprint* (not verified: the GV page does not
  state it, and the book site redirects).

### NN/g on prototype fidelity

- **Dimensions.** Fidelity is "how closely it matches the look-and-feel of the final system", on
  three axes: interactivity, visuals, and content.
- **Trade-off.** A high-fidelity prototype "often look[s] like 'live' software to users", but it
  "can be time consuming" to build. A low-fidelity one takes "less time to prepare", and
  stakeholders "recognize that the work isn't finished yet".
  ([NN/g: High vs. low fidelity](https://www.nngroup.com/articles/ux-prototype-hi-lo-fidelity/))

### tldraw "make real"

- **Mechanism.** You "sketch an interface, press a button, and get a working website". Each
  result is an iframe shape on the canvas that the user can move and resize to see breakpoints.
  Iterations sit side by side. The user draws notes on a result and runs "make real" again.
  ([tldraw: Make Real, the story so far](https://tldraw.dev/blog/make-real-the-story-so-far))
- **Status.** The repository "was archived by the owner on Feb 20, 2026".
  ([tldraw/make-real](https://github.com/tldraw/make-real))

### Excalidraw

- **Mechanism.** A whiteboard with a hand-drawn look. It has live collaboration, read-only share
  links with end-to-end encryption, and export to PNG, SVG, and `.excalidraw` JSON.
  ([excalidraw/excalidraw](https://github.com/excalidraw/excalidraw))

## 7. AI and agent change-proposal views

### GitHub Copilot Workspace

- **Mechanism.** A task starts from a topic. The spec has a "current" list of the present behavior
  and a "proposed" list of success criteria. The plan lists the files to change, with steps for
  each file. "The plan is fully editable and regeneratable." Each implemented file gets an editable
  diff. "Update selected files" regenerates only the checked files.
- **Sharing.** A share link gives guests a read-only view. Other users get a copy to explore
  alternatives. A comment on an issue or a PR can carry the link.
  ([Copilot Workspace user manual: Overview](https://raw.githubusercontent.com/githubnext/copilot-workspace-user-manual/main/overview.md))
- **Run.** The workspace has a terminal for tests and builds.
  ([GitHub blog: Copilot Workspace](https://github.blog/news-insights/product-news/github-copilot-workspace/))
- **Status.** The manual repository "was archived by the owner on Sep 2, 2025".
  ([copilot-workspace-user-manual](https://github.com/githubnext/copilot-workspace-user-manual))
  The end date of the technical preview is not verified.

### GitHub Spec Kit

- **Mechanism.** The commands run in order: constitution, specify, plan, tasks, implement, and
  converge. The guide says to run each one "reviewing each result before continuing".
  ([github/spec-kit](https://github.com/github/spec-kit))
- **Artifacts.** `spec.md`, `plan.md`, `research.md`, `data-model.md`, `contracts/`,
  `quickstart.md`, and `tasks.md`. The model writes "[NEEDS CLARIFICATION: specific question]" and
  does not guess. A spec is complete only when "No [NEEDS CLARIFICATION] markers remain". The plan
  has "Phase -1: Pre-Implementation Gates".
  ([Spec Kit: spec-driven.md](https://raw.githubusercontent.com/github/spec-kit/main/spec-driven.md))
- **Limit.** All artifacts are text. Nothing shows a screen.

### AWS Kiro specs

- **Mechanism.** A spec has `requirements.md` (or `bugfix.md`), `design.md`, and `tasks.md`. A
  floating Review button opens Markdown Review, where you "comment on exact passages and send your
  comments to Kiro at once". ([Kiro: Specs](https://kiro.dev/docs/specs/))
- **Notation.** Requirements use EARS: `WHEN [condition/event] THE SYSTEM SHALL [expected behavior]`.
  The flow is Requirements, Design, Tasks, or Design first.
  ([Kiro: Feature specs](https://kiro.dev/docs/specs/feature-specs/))
- An approval gate after each phase is only implied: Quick Spec runs "without approval gates"
  (not verified as an explicit step).

### OpenSpec change proposals

- **Mechanism.** Each change is a folder in `openspec/changes/` with `proposal.md`, `specs/`,
  `design.md`, and `tasks.md`. "You review the plan before any code is written."
  ([OpenSpec README](https://github.com/Fission-AI/OpenSpec))
- **Deltas.** A delta spec has ADDED, MODIFIED, and REMOVED sections. "Reviewers see the change,
  not the unchanged context." Archive merges the deltas into the main specs and moves the folder to
  `changes/archive/` with a date prefix.
  ([OpenSpec: Concepts](https://github.com/Fission-AI/OpenSpec/blob/main/docs/concepts.md))
- The name of the validate command is not verified.

### v0 by Vercel

- **Mechanism.** v0 gives a "Real-time preview of your app". ([v0 docs](https://v0.app/docs))
- **Design mode.** The user selects elements in the live preview and edits styles or types an
  instruction. A before/after preview turns the pending edits off "so you can compare them with the
  original". "Applying creates a normal v0 chat version", so each change can be diffed and
  reverted. Design mode is not available on "mobile viewports".
  ([v0: Design mode](https://v0.app/docs/design-mode))
- **Previews.** "Preview deployments are built from working branches." The user can "restore an
  earlier chat version". ([v0: Deployments](https://v0.app/docs/deployments))

### Claude Artifacts

- **Mechanism.** Output opens in "a dedicated window alongside their conversation", where users
  "see, edit, and build upon Claude's creations in real-time".
  ([Anthropic: Claude 3.5 Sonnet](https://www.anthropic.com/news/claude-3-5-sonnet))
- An edit of an earlier message makes a branch of the chat with its own artifacts.
  ([Claude Help: Artifacts](https://support.claude.com/en/articles/9487310-what-are-artifacts-and-how-do-i-use-them))
- A version switch inside one artifact is not verified.

### Figma Make

- **Mechanism.** "Figma Make is an AI-driven, prompt-to-app tool." The workspace has a Browser
  preview, a Files view, and a Review view of code additions and deletions. An edit tool selects
  parts of the preview; a draw tool marks it up for the agent. Version history edits earlier
  versions. Previews share with permissions, and an app can publish to a URL.
  ([Figma: Explore Figma Make](https://help.figma.com/hc/en-us/articles/31304412302231-Explore-Figma-Make))

### Google Stitch

- **Mechanism.** Stitch turns a prompt or an image (a sketch, a screenshot, a wireframe) into a UI
  and front-end code. It can "generate multiple variants of your interface" to test layouts. The
  design pastes into Figma.
  ([Google Developers Blog: Stitch](https://developers.googleblog.com/en/stitch-a-new-way-to-design-uis/))
- The Stitch documentation page did not render its content.

### Lovable and Bolt

- **Lovable.** Plan mode writes "a plan you edit and approve before building", and "nothing is
  built until you approve it". ([Lovable: Chat mode](https://docs.lovable.dev/features/chat-mode))
  The preview toolbar selects elements, edits text inline, takes a drawn annotation, and pins
  comment threads to elements. ([Lovable: Visual edits](https://docs.lovable.dev/features/visual-edit))
- **Bolt.** Plan Mode lets you "talk through your idea with Bolt before it writes any code".
  ([Bolt help center](https://support.bolt.new/)) The version history view of Bolt is not
  verified.

## Comparison table

The cost column is the estimate of this note: the effort for one change, not a measured value.

| Technique | Fidelity | Live or static | Variant switch | State switch | Sizes | Shareable artifact | Cost |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Storybook | High (real component) | Live | Stories, sidebar | Args, Controls, `play` | Viewport menu, keys | Static build, PR link | Medium |
| Histoire, Ladle | High | Live | Variants; Histoire grid | Story code | Iframe viewport | Static build | Medium |
| Chromatic | High | Static snapshots | Per story | Per story | Modes | Review screen, PR check | Medium (hosted, paid) |
| Percy | High | Static snapshots | Per snapshot | Per snapshot | Widths, browsers | Dashboard, PR status | Medium (hosted, paid) |
| Playwright `toHaveScreenshot` | High | Static | None | Test code | Projects | PNG files in git | Low |
| Vercel, Netlify, Cloudflare previews | Highest (whole app) | Live | One per branch or commit | Manual | Device of the reviewer | URL per commit | Low if hosted there |
| GitHub attachments | Same as capture | Static | Separate files | Separate files | Separate files | Comment URL | Low |
| VHS | High (terminal) | Static GIF or PNG | Separate tapes | Tape script | Columns × rows | GIF, golden text | Low |
| asciinema | High (terminal) | Replay | None | Markers | Auto scale | `.cast` file | Low |
| SwiftUI `#Preview` | High | Live canvas | Several previews | `arguments`, `@Previewable` | Traits | Source file | Low |
| Compose `@Preview` | High | Live, interactive | Multipreview, grid | `@PreviewParameter` | `device`, `widthDp`, font scale | Source file, image copy | Low |
| Expo Snack | High | Live | One Snack each | Manual | Platform switch | URL, embed | Low |
| Stately Studio, Inspector | Logic only | Live | None | Simulate mode, live diagram | None | Discover page, link | Medium |
| Redux DevTools | Logic only | Replay | None | Slider, step, jump | None | Exported state (not verified) | Low |
| Observable | Logic or data | Reactive | Cells | Inputs | None | Notebook URL | Low |
| Explorable explanation | Logic or data | Reactive | Parameters | Parameters | None | Web page | Medium |
| Shape Up breadboard | Lowest (words) | Static | Several sketches | Connections | None | Sketch | Very low |
| Fat marker sketch | Low (layout) | Static | Several sketches | None | None | Sketch | Very low |
| GV sprint façade | Medium to high | Live façade | One | Scripted test | Target device | Prototype file | One day |
| tldraw make real | Medium | Live iframe | Shapes side by side | Re-prompt | Resize shape | Canvas | Low |
| Excalidraw | Low | Static | Several drawings | None | None | Share link, PNG, SVG | Very low |
| Copilot Workspace | Text plus diff | Static text | Regenerate, copy | Current vs proposed spec | None | Share link | Low |
| Spec Kit, Kiro, OpenSpec | Text | Static | None | Spec deltas (OpenSpec) | None | Markdown in repo | Low |
| v0, Figma Make, Lovable | High (generated app) | Live | Versions, before/after | Manual | Preview resize | URL, publish | Low per round |
| Google Stitch | Medium to high | Live design | Multiple variants | Manual | Not verified | Figma paste, code | Low per round |
| Claude Artifacts | Medium to high | Live | Chat branches | Manual | None | Published artifact | Low |
| Celetis UI prototype (`ui.md`) | Highest (real screen, real data) | Live, then PNG or GIF | `?variant=`, bar, ← → | `?state=`, `[` `]` | Two sizes of each row | Captures on the issue | Medium |
| Celetis logic prototype (`LOGIC.md`) | Logic only | Live | None | Free play, walkthrough tabs | None | One HTML file on a branch | Low |

## What Celetis already does

| Celetis rule | Where | Matching prior art |
| --- | --- | --- |
| The question decides the shape: logic or look | `plugins/celetis/skills/prototype/SKILL.md:10`, `:16`, `:17` | NN/g fidelity by question; Shape Up picks breadboard or sketch by problem |
| The prototype is throwaway and marked | `plugins/celetis/skills/prototype/SKILL.md:23` | GV "fake it" façade |
| Surface the full state after each action or switch | `plugins/celetis/skills/prototype/SKILL.md:27` | Victor "see the state"; Redux DevTools state view |
| One self-contained HTML file, opened by double-click | `plugins/celetis/skills/prototype/LOGIC.md:3`, `:37` | Explorable explanations; Claude Artifacts |
| A pure module (reducer, machine, functions) under a thin page | `plugins/celetis/skills/prototype/LOGIC.md:24`-`:33` | Compose previews that take plain state, not a `ViewModel`; XState machines |
| Domain words, a state panel, free play, and guided walkthrough tabs | `plugins/celetis/skills/prototype/LOGIC.md:39`-`:48` | Storybook stories as named states; GV test script |
| Variants on the real screen with real data (sub-shape A) | `plugins/celetis/references/procedures/ui.md:106`-`:110` | Vercel and Netlify previews (whole app); stronger than an isolated workbench |
| A short list of states: the rest state and each changed state | `plugins/celetis/references/procedures/ui.md:35`-`:44` | Storybook one story per state |
| A row per platform with two sizes | `plugins/celetis/references/procedures/ui.md:73`-`:78` | Storybook viewports; Compose `device`; Chromatic modes; VHS columns and rows |
| 3 to 5 variants that differ in structure | `plugins/celetis/references/procedures/ui.md:160`-`:164` | Stitch multiple variants; Histoire variants; Shape Up "wrong level of fidelity" warning |
| URL state `?variant=&state=` and a dev bar with keys | `plugins/celetis/references/procedures/ui.md:165`-`:182` | Storybook args in the URL, toolbar, viewport keys; Snack query parameters |
| A check at each size, with the keyboard | `plugins/celetis/references/procedures/ui.md:183`-`:187` | Storybook interaction tests; Vercel accessibility audit |
| A capture of each variant × state × size, posted on the issue | `plugins/celetis/references/procedures/ui.md:192`-`:197`, `:349`-`:377` | Chromatic snapshot per story and mode; Percy; GitHub attachments |
| A recommendation, then the pick of the maintainer, often a merge | `plugins/celetis/references/procedures/ui.md:198`-`:203` | Chromatic approval; Copilot Workspace editable steps |
| The `impeccable` path generates 3 options and takes an accept or a lock | `plugins/celetis/references/procedures/design.md:160`-`:181`, `:206`-`:232` | v0, Stitch, Figma Make generate-and-pick |
| A `## Prototype` record on the issue | `plugins/celetis/references/procedures/ui.md:204`-`:217` | OpenSpec change folder; Copilot Workspace share link |
| A capture repro and an after-fix capture of a visual bug | `plugins/celetis/references/procedures/ui.md:322`-`:324` | Playwright baseline and comparison |
| Captures checked for secrets before the post | `plugins/celetis/references/procedures/ui.md:356`-`:358` | GitHub: public repository files are public |
| Research before variants | `plugins/celetis/references/procedures/ui.md:138`-`:148`, `docs/adr/0044-the-plugin-owns-the-prototype-skill.md:35`-`:37` | Spec Kit `research.md`; ADR-0044 already cites Storybook, Chromatic, Compose, SwiftUI, and VHS |

## Gaps and candidate ideas

These are ideas only. This research changes no skill file. The rank is value against cost, highest
first.

1. **Keep the prototype after the landing.** `SKILL.md` keeps the prototype "as a primary source"
   on `prototype/<n>-<slug>` (`plugins/celetis/skills/prototype/SKILL.md:28`). The logic shell
   "rides along" to that branch (`plugins/celetis/skills/prototype/LOGIC.md:58`). But `land`
   deletes the prototype branches (`plugins/celetis/docs/issue-tracker.md:301`, `:302`). So the logic
   demo and the variant code are lost, and only the captures and the record stay. Idea: attach the
   logic HTML file to the issue as a capture is attached, and attach a ZIP or a patch of the
   variant code. GitHub accepts `.html` and `.zip` attachments
   ([GitHub: Attaching files](https://docs.github.com/en/get-started/writing-on-github/working-with-advanced-formatting/attaching-files)).
   Support `.html` through `celetis issue comment --attach` is not verified. Prior art: Netlify
   permalinks that "never change", Vercel commit URLs, and Playwright snapshots in git. Value high.
   Cost low.
2. **Add a "today" baseline to the variant switch.** The hand-built path builds 3 to 5 new
   variants (`plugins/celetis/references/procedures/ui.md:160`) and has no view of the current
   screen. Idea: add a key such as `0` for the screen as it is today. The bar, the arrows, and the
   captures include it, so each variant compares against it. Prior art: v0 before/after, Chromatic
   head against base, Percy baselines, Copilot Workspace current and proposed spec, and OpenSpec
   deltas. Value high. Cost low.
3. **Add a side-by-side view.** Today the bar shows one variant at a time
   (`plugins/celetis/references/procedures/ui.md:173`-`:175`), and the issue gets one image for each
   variant, state, and size. Idea: a `?view=grid` page that renders each variant of one state next
   to each other, and one contact-sheet capture as the first attachment of the comment. Prior art:
   Histoire `grid`, Compose Grid mode, Chromatic side-by-side changeset, and tldraw shapes side by
   side. Value high. Cost low to medium.
4. **Give the logic demo a deep link and an action log.** The logic demo has no URL state
   (`plugins/celetis/skills/prototype/LOGIC.md:41`-`:46`). The UI branch has one
   (`plugins/celetis/references/procedures/ui.md:176`-`:177`). Idea: write the scenario, the step,
   and the action list into the URL hash. Show a list of the actions so far. A reviewer can then
   send "scenario 2, step 3" as a link. Prior art: Storybook args in the URL, Snack query
   parameters, and the Celetis web row itself. Value medium to high. Cost low.
5. **Let the logic demo rewind and compare.** Today the panel shows the current state and "what
   just changed" (`plugins/celetis/skills/prototype/LOGIC.md:44`). Idea: click an entry of the
   action log to go back to that state. Show the state before and after side by side. Prior art:
   the Redux DevTools slider, the Storybook Interactions panel (pause, rewind, step), and Victor's
   "show comparisons" and "make flow visible". The pure module of
   `plugins/celetis/skills/prototype/LOGIC.md:33` makes this cheap: replay the actions from the
   initial state. Value medium to high. Cost low.
6. **Draw the machine when the shape is a state machine.** `LOGIC.md` offers a state machine
   shape (`plugins/celetis/skills/prototype/LOGIC.md:29`), but the page draws no diagram. Idea:
   render the states and the transitions, mark the current state, and disable each action that is
   not legal now, with its reason. Prior art: Stately Inspector live diagrams, Stately Simulate
   mode, and Harel statecharts as a visual formalism. Value medium. Cost medium: an inline SVG
   from the machine data, with no library (the file stays self-contained).
7. **Script each state once, and reuse the script.** A state today comes from `?state=` and a
   fixture (`plugins/celetis/references/procedures/ui.md:96`-`:99`). Idea: each state key gets a
   short script that reaches it by clicks and keys. The capture script runs it. The after-fix
   capture of Verify (`plugins/celetis/references/procedures/ui.md:322`-`:324`) runs the same
   script on the build, and posts its image next to the picked variant at the same state and size.
   Prior art: Storybook `play` functions and Playwright committed baselines. Value medium: it shows
   that the build matches the pick. Cost medium. A pixel diff is not useful here, because the build
   rewrites the variant under production rules
   (`plugins/celetis/references/procedures/ui.md:223`-`:224`).
8. **Give the pick a reference format.** The hand-over says "the best answer is often a merge"
   (`plugins/celetis/references/procedures/ui.md:203`), but the answer is free text. Idea: ask for
   the pick with the capture keys, for example `B-rest-1440x900: keep the header` and
   `C-rest-375x812: take the list`. The record then lists each part of the merge. Prior art:
   Chromatic threads on one snapshot, Vercel Comments on an element, Kiro comments on exact
   passages, and Lovable comments pinned to elements. A full comment layer has a high cost and is
   not proposed. Value medium. Cost low.
9. **Let a product add mode axes.** The rows have sizes only
   (`plugins/celetis/references/procedures/ui.md:73`-`:78`). Idea: the `AGENTS.md` of a product
   can name modes, for example dark theme, a large text scale, or a long locale. The check and the
   captures then cover each mode only for the rest state. Prior art: Chromatic modes, Compose
   `fontScale`, `locale`, and `uiMode` in multipreview, Storybook toolbar globals, and SwiftUI
   traits. Value medium. Cost medium to high: the captures multiply, and one comment holds at most
   50 files (`plugins/celetis/references/procedures/ui.md:377`).
10. **Run a flow question as a breadboard demo.** The skill has two questions: logic and look
    (`plugins/celetis/skills/prototype/SKILL.md:16`-`:17`). A question about the order of screens
    fits neither well. Idea: a logic demo whose states are places and whose actions are
    affordances. It runs before the look variants, with no pixels. Prior art: the Shape Up
    breadboard (places, affordances, connection lines), and NN/g low fidelity for early work. This
    keeps the rule of ADR-0044: text does not carry the look
    (`docs/adr/0044-the-plugin-owns-the-prototype-skill.md:18`-`:19`). The demo carries the flow,
    and the variants still carry the look. Value medium. Cost low, because it reuses `LOGIC.md`.
11. **A hosted live preview for a remote reviewer.** Today the live opening is local
    (`plugins/celetis/references/procedures/ui.md:188`-`:191`). Vercel, Netlify, and Cloudflare
    give a URL for each branch or commit. A published Storybook or a Snack gives the same for a
    component. Idea: a product that already has preview deployments names its preview URL in its
    `AGENTS.md`, and the hand-over gives that URL for the prototype branch. The product owns the
    hosting. Value low to medium for a single maintainer. Cost high, and it depends on each
    product.

## Not verified or not fetched

- The SwiftUI canvas variants mode (color scheme, orientation, Dynamic Type) and device selection:
  the Xcode page returned 404.
- "Goldilocks quality" of the GV sprint: the GV page does not state it, and the book site
  redirects.
- The talk "Inventing on Principle": the video page blocked the read.
- The Harel 1987 paper: the publisher page and the PDF did not load.
- The Observable notebook documentation: HTTP 429.
- The end date of the Copilot Workspace technical preview.
- The Google Stitch documentation page: no content rendered.
- The Bolt version history view, and a version switch inside one Claude artifact.
- An explicit approval step after each Kiro phase, and the name of the OpenSpec validate command.
- The Redux DevTools state export and import.
- Support of an `.html` or `.zip` file by `celetis issue comment --attach`.
- The PR "before / after screenshot" section as a GitHub convention.

## Sources

- https://storybook.js.org/docs/writing-stories
- https://storybook.js.org/docs/writing-stories/args
- https://storybook.js.org/docs/essentials/controls
- https://storybook.js.org/docs/essentials/toolbars-and-globals
- https://storybook.js.org/docs/essentials/viewport
- https://storybook.js.org/docs/writing-tests/interaction-testing
- https://storybook.js.org/docs/writing-tests/visual-testing
- https://storybook.js.org/docs/sharing/publish-storybook
- https://www.chromatic.com/docs/
- https://www.chromatic.com/docs/review
- https://www.chromatic.com/docs/modes
- https://www.chromatic.com/docs/branching-and-baselines
- https://histoire.dev/guide/vue3/stories.html
- https://ladle.dev/docs/
- https://vercel.com/docs/deployments/environments
- https://vercel.com/docs/deployments/generated-urls
- https://vercel.com/docs/comments
- https://vercel.com/docs/vercel-toolbar
- https://docs.netlify.com/site-deploys/deploy-previews/
- https://developers.cloudflare.com/pages/configuration/preview-deployments/
- https://docs.github.com/en/get-started/writing-on-github/working-with-advanced-formatting/attaching-files
- https://docs.github.com/en/communities/using-templates-to-encourage-useful-issues-and-pull-requests/creating-a-pull-request-template-for-your-repository
- https://playwright.dev/docs/test-snapshots
- https://www.browserstack.com/docs/percy/overview/visual-testing-basics
- https://github.com/charmbracelet/vhs
- https://docs.asciinema.org/manual/player/
- https://developer.apple.com/documentation/swiftui/previews-in-xcode
- https://developer.apple.com/documentation/swiftui/preview(_:traits:_:body:)
- https://developer.apple.com/documentation/swiftui/preview(_:traits:arguments:body:)
- https://developer.android.com/develop/ui/compose/tooling/previews
- https://github.com/expo/snack
- https://github.com/expo/snack/blob/main/docs/url-query-parameters.md
- https://statecharts.dev/what-is-a-statechart.html
- https://stately.ai/docs/studio
- https://stately.ai/docs/inspector
- https://stately.ai/docs/visualizer
- https://github.com/reduxjs/redux-devtools
- https://github.com/reduxjs/redux-devtools/blob/main/packages/redux-devtools-slider-monitor/README.md
- https://github.com/reduxjs/redux-devtools/blob/main/extension/docs/Features/Trace.md
- https://github.com/observablehq/runtime
- https://worrydream.com/ExplorableExplanations/
- https://worrydream.com/LearnableProgramming/
- https://basecamp.com/shapeup/1.3-chapter-04
- https://www.gv.com/sprint/
- https://www.nngroup.com/articles/ux-prototype-hi-lo-fidelity/
- https://tldraw.dev/blog/make-real-the-story-so-far
- https://github.com/tldraw/make-real
- https://github.com/excalidraw/excalidraw
- https://github.blog/news-insights/product-news/github-copilot-workspace/
- https://github.com/githubnext/copilot-workspace-user-manual
- https://raw.githubusercontent.com/githubnext/copilot-workspace-user-manual/main/overview.md
- https://github.com/github/spec-kit
- https://raw.githubusercontent.com/github/spec-kit/main/spec-driven.md
- https://kiro.dev/docs/specs/
- https://kiro.dev/docs/specs/feature-specs/
- https://github.com/Fission-AI/OpenSpec
- https://github.com/Fission-AI/OpenSpec/blob/main/docs/concepts.md
- https://v0.app/docs
- https://v0.app/docs/design-mode
- https://v0.app/docs/deployments
- https://www.anthropic.com/news/claude-3-5-sonnet
- https://support.claude.com/en/articles/9487310-what-are-artifacts-and-how-do-i-use-them
- https://help.figma.com/hc/en-us/articles/31304412302231-Explore-Figma-Make
- https://developers.googleblog.com/en/stitch-a-new-way-to-design-uis/
- https://docs.lovable.dev/features/visual-edit
- https://docs.lovable.dev/features/chat-mode
- https://support.bolt.new/
