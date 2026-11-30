---
target: landing demo v3
total_score: 26
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 3
target_identity: "file:/home/user/celetis/.claude/worktrees/prototype-429-landing-machine-spike/landing-machine.demo.html"
target_fingerprint: "sha256:16a2ddeabd4069d38759d8ed13122fb3a459d448ae96ff7ad0b5adcbb4d311b8"
target_path: /home/user/celetis/.claude/worktrees/prototype-429-landing-machine-spike/landing-machine.demo.html
timestamp: 2026-11-30T21-00-26Z
slug: landing-machine-demo-html
---
# Critique: landing-machine.demo.html (v3 spike, #429)

Method: dual-agent (A: design review, B: detector and browser evidence)

## Design Health Score: 26/40 (Acceptable)

| # | Heuristic | Score | Key issue |
|---|---|---|---|
| 1 | Visibility of system status | 3 | Phone: diagram below the fold during autoplay; no end summary |
| 2 | Match system / real world | 2 | Unexplained trunk, suite, lock, exit 143, "does not take this event" |
| 3 | User control and freedom | 3 | A refused try cuts history; a pill click in a scenario silently switches to Free play |
| 4 | Consistency and standards | 2 | Three names per event; "Running" on Waiting; lowercase ended titles; ArrowRight on a tab moves the timeline |
| 5 | Error prevention | 3 | Only legal steps are pills; bad links fall back safely |
| 6 | Recognition rather than recall | 2 | No legend for solid/dashed/grey; unlabeled dots; 9.5px guards |
| 7 | Flexibility and efficiency | 3 | Keys, links, test-path Play; no speed control or Home/End |
| 8 | Aesthetic and minimalist design | 3 | Calm at rest; 4 pills on crossing lines; every action shown twice |
| 9 | Error recovery | 3 | Refusal names its cause in machine words, for 1.1 s in autoplay |
| 10 | Help and documentation | 2 | No legend or glossary |

## Design specificity
Board tokens, both themes, Geist, Ink Next button, lock group boxes: authored for Celetis. Structure is the generic inspector. Drift from DESIGN.md: blue carries 4 meanings (One Meaning Rule); the pulse moved to the blue current node; pills get no focus ring (Ring Not Glow Rule).
Detector: CLI exit 2, 3 findings: design-system-radius (.keys kbd 4px, true), skipped-heading (h1 then h3 in #spec, true), overused-font (Geist, false positive per DESIGN.md). Browser: straggler on p#story at 375px (true). No overlay visible to the user (headless only).

## Priority issues
1. [P1] Autoplay outruns reading; the end drops the story. Fix: pause or hold refused steps; result card at the end; refused dots open their reason. /impeccable clarify
2. [P1] The diagram does not show this run's path (walked = union of all scenarios, no legend). Fix: trail from the current log only, in Ink; other edges hairline; coverage to the Spec. /impeccable distill
3. [P1] Broken at 375px: diagram below the fold, ENDED column cut off, ~8px text, 13px pills. Fix: stage first, one-line Now strip, stack ended states, 44px hit areas. /impeccable adapt
4. [P2] Developer vocabulary. Fix: one label per event, "Waiting", exit-code meanings, plain refusal, "Suite passed (this attempt)", sentence case. /impeccable clarify
5. [P2] Blue overload and weak keyboard/screen-reader support. Fix: Ink ghost pills with a blue focus ring; polite live region; roving tabindex; kbd radius on the scale; heading levels. /impeccable polish, then /impeccable audit

## Persona red flags
- Jordan (first-timer): spec question in the subtitle; unexplained exit codes; Running on Waiting; no legend; Landed with Suite passed: no.
- Sam (keyboard/screen reader): no focus ring on pills; no live region; tab arrows hijacked; 1.1 s autoplay; dots by color and title only.
- Casey (phone): diagram below the fold; ENDED column off-screen; 13px pills; tabs clipped with no fade.

## Minor observations
Landed repeated in pill; both labels lit on a shared arrow; gap in the ENDED column; label on the arrowhead; dead transport at 0/0; repeated not-allowed reasons; +/- markers instead of the chevron; each action twice; straggler on #story at 375px.

## Questions to consider
- Diagram as the only control, panel as the story?
- One "Stopped: a person must act" box instead of six?
- A verdict at the end of each scenario?
