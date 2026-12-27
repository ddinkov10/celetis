# A person starts the lane quick, and the lane lands in one session

## Date

2026-12-27

## Related

- [Issue #513](https://github.com/ddinkov10/celetis/issues/513): the request, the approved spec, and the plan.
- These records changed a clause:
  - [ADR-0018](0018-setup-proposes-and-tests-the-worktree-setup.md): the lane branches that setup lists.
  - [ADR-0029](0029-the-repository-keeps-no-tests.md): the changes that have no `verify`.
  - [ADR-0033](0033-one-workflow-definition-and-the-skip-rule.md): the lanes and the landing steps.
  - [ADR-0036](0036-the-engine-enforces-the-lifecycle-and-the-landing.md): the decisions that are landable.
  - [ADR-0057](0057-the-step-before-decides-the-effort-of-the-next-step.md): the steps that decide no effort.
  - [ADR-0096](0096-the-lanes-of-auto-mode-are-tracked-policy.md): the names of `autoLanes`.
  - [ADR-0127](0127-the-gates-are-keyed-by-lane.md): the keys of `gates`.
  - [ADR-0129](0129-triage-is-a-stage-before-the-lanes.md): the lanes, the steps, and the stages.
  - [ADR-0135](0135-github-actions-runs-only-the-documentation-deploy.md): the branches that `parked-lanes` watches.
  - [ADR-0143](0143-a-held-change-lands-only-by-its-released-content.md): the lanes that are never held.
  - [ADR-0170](0170-setup-converts-an-older-config-file.md): the lanes that get a converted gate.
  - [ADR-0212](0212-a-project-names-its-domains-in-celetis-yaml.md): the count of the labels.
  - [ADR-0213](0213-a-project-can-run-unattended.md): the gate and the session line of an unattended project.
- `personOnly` of `engine/lib/workflow/workflow.ts` holds the rule of Decision 2.
- `plugins/celetis/skills/quick/SKILL.md` holds the procedure of the lane.

## Context

A small behavior change ran the same steps as a large one. The lane `chore` permits no behavior change, and `hotfix` is for a production fire. The maintainer asked for a "short / quick flow to land a change without the steps machinery". The request was a single shorter path.

## Constraints and evidence

- #502 changed 6 lines and took 39 minutes from its creation to its landing. #456 changed 34 lines and took 18 minutes.
- The maintainer accepted the trade: "some details can be missed but its a quick way to make a change fast".
- The user invokes the lane "for particular problem he wants solved". Triage, intake, and auto mode do not select it.
- A project can already have its own label `quick`.
- Major 4 is covered, so the change only adds.
- Prior art: GSD Core has a quick command beside its full flow (https://github.com/open-gsd/gsd-core/blob/f75f491cbc0c315ee4d16176e8e4e5f956ecacd5/gsd-core/workflows/fast.md).

## Decision

The maintainer picked the fifth lane in the spec of #513.

1. **The lane.** The lane `quick` has one step, `quick`, that also lands the change. Its branch prefix is `quick/`. The landing keeps the verify gate and the full suite.
2. **Only a person starts it.** `personOnly` is the one predicate. Auto mode never takes the lane, and its gate is always `manual`, also when a project runs unattended. `autoLanes` and `gates` do not accept `quick`. A step session of the lane never gets the line `- unattended: yes`, and keeps the question tool.
3. **The label.** The label is `quick-lane`, not `quick`. A project can already use the label `quick`, and an update would then move or stop such an issue. The label `enhancement` of the lane `feature` is the precedent for another name.

## Constitution

Read: `CONSTITUTION.md`, amended 2026-12-02.

- Serves: 1 Intent to release: a small change goes from the request to the trunk on one short path.
- Serves: 3 Verified landing: the check, the verify gate, and the full suite stay on the tip that lands.
- Tension: 2 Autonomous steps: auto mode never starts this lane. Goal 1 wins: the path serves a problem that a person selects. A live question waits in the tab of the session.
- Hard limits and non-goals: none touched.

## Alternatives considered

- **A mode of `feature` and `bug`,** as the one-shot route of BMAD. Two labels must agree, each step of both lanes gets a branch, and auto mode needs an exception for each such issue.
- **A skill on the label `chore`.** Auto mode can take a chore, and a resumed issue starts `chore`, which permits no behavior change.
- **A shorter normal lane,** as BMAD v7.3.0 and spec-kit do. It keeps a spec for each change, and the request is a separate path with no spec.
- **A wider `chore` or `hotfix`.** Each loses the one claim that permits its short path.
- **The label `quick`.** It can collide with a label of a project.

## Consequences

- A small change goes to the trunk in one session.
- No reviewer reads the change. A check that fails first, the nearest working case, and the suite reduce this risk. They do not remove it.
- Each place that lists the current lanes names `quick`, or leaves it out because only a person starts it.
- How much faster the lane is than a full lane is not measured.

## Confirmation

- The unit test `only a person starts quick` of `engine/lib/workflow/workflow.test.ts`.
- The integration test `tests/integration/quick-lane.test.ts`.

## Reconsider when

- Another lane needs the rule that only a person starts it.
- A second path to the lane, for example auto mode, gets a safe condition.
