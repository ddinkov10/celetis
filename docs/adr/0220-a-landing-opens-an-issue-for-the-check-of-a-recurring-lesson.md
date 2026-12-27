# A landing opens an issue for the check of a recurring lesson

## Date

2026-12-27

## Related

- [Issue #564](https://github.com/ddinkov10/celetis/issues/564): the intent, the spec (the body of the issue, `Spec: 2026-12-26`), and the plan.
- These records changed a clause:
  - [ADR-0036](0036-the-engine-enforces-the-lifecycle-and-the-landing.md): the exit of a signal after the change is on the lane base.
  - [ADR-0068](0068-agent-curation-at-each-landing-activates-lessons.md): a curation failure.
  - [ADR-0200](0200-new-wiring-is-a-suggestion-and-only-broken-wiring-stops.md): the sites that make a missing label.
  - [ADR-0212](0212-a-project-names-its-domains-in-celetis-yaml.md): the count of the labels.
- `engine/lib/lesson/check.ts` holds the rules. `engine/lib/landing/lesson-check.ts` holds the step and the refusal.
- `plugins/celetis/references/procedures/lesson-curation/lesson-curation.md`: the reviewer rules and the record of a check issue.

## Context

A lesson is a rule in text. A session can read the rule and still break it. The newest review of a lesson can propose a check in code. Before this decision, nothing acted on that proposal. The text told each reviewer to keep the proposal until a separate authorization. No part of Celetis gave one.

## Constraints and evidence

- At revision `c2e8a585`, this repository held 237 active lessons. For 23 recurred lessons, the newest follow-up was `proposed`. For one recurred lesson, it was `verified` (the spec, "Problem").
- The spec quotes the request from the chat of 2026-12-24: "we need running loops too for each important part". It also quotes "a loop about lesssons to enforcing in code? for example".
- The request did not say when the loop runs, or how many changes it can start.
- Major 4 is covered, so this change only adds.
- A lesson reaches the trunk through the landing of a lane ([ADR-0068](0068-agent-curation-at-each-landing-activates-lessons.md)).
- Prior art:
  - [Factory Signals](https://factory.com/news/factory-signals) files a ticket when a friction pattern crosses a threshold.
  - [Dependabot](https://raw.githubusercontent.com/github/docs/main/content/code-security/reference/supply-chain-security/dependabot-options-reference.md) opens no more version updates while five are open.
  - [Renovate](https://docs.renovatebot.com/configuration-options/) caps its open PRs, with the default 10.
  - Renovate [uses the branch name and the PR title](https://raw.githubusercontent.com/renovatebot/renovate/main/docs/usage/key-concepts/pull-requests.md) as the key of an update.

## Decision

An agent made this decision with no approval of the maintainer. The issue records it as `Approval: none. Unattended: the agent decided.`

1. **The engine opens the issue at the end of a landing.** The landing reads the lessons of the trunk on `origin`. A lesson is due when it is active, has two or more incidents, its newest review proposes a check, and no issue covers it. For one due lesson, the landing opens an issue with the labels `needs-triage` and `lesson-check`. A review reaches the trunk through a landing, so a landing is the right time. The step costs no model call, and it runs with or without a daemon.
   - A proposed check needs no separate authorization. The lane of its issue authorizes and checks the work.
   - No result of the step changes the exit of the landing, because the change is already on the trunk. A signal during the step still gives 128+n.
2. **The limits are 1 and 3.** One landing opens one issue at most. It opens none while three check issues are open. Each check issue costs a lane with agents, not only a review. One issue for each landing spreads the waiting lessons over many landings. Three open issues is below the defaults of Dependabot and Renovate. Both limits are judgments, not measurements. They are constants: no user asked for a config field, and a covered major cannot remove one easily.
3. **The title is the identity.** The title of a check issue names its lesson and the count of incidents. An open check issue covers its lesson. A closed one covers it until the lesson has more incidents than the title says. So the loop keeps no state of its own, and no marker can go stale. With a close, a person declines the check for that count of incidents.
4. **The record lands with the check.** The curation at the landing of a check issue records the result in the lesson, in the lane. The result is `verified`, with the check, or `not-needed`, with the reason. The reviewer child decides it, and the claim of the lane is not proof. So a check that the lane builds reaches the trunk with its record, in one commit.
5. **A missing record refuses the landing.** While a check issue has no record, `land` refuses it with exit 4. The change does not reach the lane base. A curation child can fail, and no file of the repository then shows it. The lesson would then keep `proposed` after its check landed. A retired lesson with no active replacement needs no record. Each other landing keeps the rule that a curation failure never fails it.

## Constitution

Read: `CONSTITUTION.md`, amended 2026-12-02.

- Serves: 1 Intent to release: a proposal in a lesson becomes an intent that a lane can take to the trunk.
- Serves: 2 Autonomous steps: no person asks for the check.
- Serves: 3 Verified landing: a new check and its record land on one verified tip.
- Serves: 4 Product neutrality: the engine names a lesson and a check, and no part of a product.
- Hard limits and non-goals: none touched. The change adds no landing path and no update act. Each project builds and owns its checks.

## Alternatives considered

- **The curation child opens the issue.** It can judge a proposal. It starts only with a nonempty queue or for a check issue, and it can fail. Its lane can still be refused after it opened the issue. The limit and the identity of an issue would be agent text, not code.
- **A timer in the daemon.** This is the usual form of a control loop. A timer can find a due lesson a little earlier than the next landing. A project with no daemon would get no loop.
- **The engine records the result after the landing.** That needs a commit on the trunk outside the landing of a lane.
- **The result only on the issue.** The lesson then still says `proposed`, and the next session reads a false state.

## Consequences

- A due lesson becomes an issue at a later landing on the trunk, with no request of a person.
- The engine cannot judge a proposal. A weak proposal costs a triage and a small lane, which can end with `not-needed`.
- Three check issues that wait for a person stop the loop until one closes.
- The lock of the step covers one Git repository folder. Two machines can open two issues for one lesson.
- After a person changes the title, the engine can open one more issue for the lesson.
- A person can ask for a check by hand while the loop opens its issue. The issue of the loop then waits until that issue closes.
- A check issue must not become an epic. The body of the issue says so, and no code checks it.
- After an update, each project with a lesson store can get check issues for its due lessons.

## Confirmation

The verify gate runs `engine/lib/lesson/check.test.ts` and `engine/lib/landing/lesson-check.test.ts`. They check the due lesson, the limits, the title, and the record. They also check a store that Git cannot read. `tests/integration/lesson-check.test.ts` checks the step and the refusal through `land`. The gate does not run it.

## Reconsider when

- A general framework for loops of Celetis can hold this loop.
- A Celetis service holds the lessons, in place of files in Git.
- Most check issues end with `not-needed`.
- Due lessons wait too long behind the two limits.
- Two machines often open two issues for one lesson.
