# A landing opens an issue for the check of a repeated mistake

## Date

2026-12-28

## Related

- [Issue #564](https://github.com/ddinkov10/celetis/issues/564): the intent, the spec (the body of the issue, `Spec: 2026-12-26`), and the plan.
- [Issue #661](https://github.com/ddinkov10/celetis/issues/661): a check issue only for a mistake that is on record three times (`Spec: 2026-12-28`, the body of the issue).
- These records changed a clause:
  - [ADR-0036](0036-the-engine-enforces-the-lifecycle-and-the-landing.md): the exit of a signal after the change is on the lane base.
  - [ADR-0068](0068-agent-curation-at-each-landing-activates-lessons.md): a curation failure.
  - [ADR-0200](0200-new-wiring-is-a-suggestion-and-only-broken-wiring-stops.md): the sites that make a missing label.
  - [ADR-0212](0212-a-project-names-its-domains-in-celetis-yaml.md): the count of the labels.
- `engine/lib/lesson/check.ts` holds the rules. `engine/lib/landing/lesson-check.ts` holds the step and the refusal.
- `plugins/celetis/references/procedures/lesson-curation/lesson-curation.md`: the reviewer rules and the record of a check issue.

## Context

A lesson is a rule in text. A session can read the rule and still break it. The newest review of a lesson can propose a check in code. Before this decision, nothing acted on that proposal. The text told each reviewer to keep the proposal until a separate authorization. No part of Celetis gave one.

The first version of this decision counted each incident of a lesson. A lesson can hold several different mistakes. So a check issue could open for a mistake that was on record only one time.

## Constraints and evidence

- At revision `c2e8a585`, this repository held 237 active lessons. For 23 recurred lessons, the newest follow-up was `proposed`. For one recurred lesson, it was `verified` (the spec, "Problem").
- The spec quotes the request from the chat of 2026-12-24: "we need running loops too for each important part". It also quotes "a loop about lesssons to enforcing in code? for example".
- The request did not say when the loop runs, or how many changes it can start.
- Major 4 is covered, so this change only adds.
- The lesson `derive-fixture-state-from-real-producers` had nine incidents (the spec of #661, "Problem"). The check issue #645 opened at eight, and its check left seven incidents as text. The check issue #659 opened at nine, for a mistake on record one time.
- The first body of #661, in its edit history, records the source of the threshold of three. It states "the maintainer's yes in the project chat, 2026-12-28", to a proposal: "only when one and the same mistake repeats at least 3 times".
- The incidents of a stored lesson are immutable, and they do not say which of them are one mistake.
- A lesson reaches the trunk through the landing of a lane ([ADR-0068](0068-agent-curation-at-each-landing-activates-lessons.md)).
- Prior art:
  - [Factory Signals](https://factory.com/news/factory-signals) files a ticket when a friction pattern crosses a threshold.
  - [Dependabot](https://raw.githubusercontent.com/github/docs/main/content/code-security/reference/supply-chain-security/dependabot-options-reference.md) opens no more version updates while five are open.
  - [Renovate](https://docs.renovatebot.com/configuration-options/) caps its open PRs, with the default 10.
  - Renovate [uses the branch name and the PR title](https://raw.githubusercontent.com/renovatebot/renovate/main/docs/usage/key-concepts/pull-requests.md) as the key of an update.
  - Sentry [groups events by a fingerprint](https://docs.sentry.io/concepts/data-management/event-grouping/), and each group has its own count.
  - A Sentry alert [can wait until one group happens a set number of times](https://docs.sentry.io/product/monitors-and-alerts/alerts/create-alerts/).
  - Sentry [AI-enhanced grouping](https://docs.sentry.io/concepts/data-management/event-grouping.md) lets a model join similar events.

## Decision

An agent made this design with no approval of the maintainer. The specs of #564 and #661 record it as `Approval: none. Unattended: the agent decided.` Only the threshold of three has the yes of the maintainer ("Constraints and evidence").

1. **The engine opens the issue at the end of a landing.** The landing reads the lessons of the trunk on `origin`. A lesson proposes a check when it is active and its newest review is `proposed`. The follow-up of that review can name incidents in `incidents`: those whose mistake the check would reject. A lesson is due when it proposes a check, that review names three or more incidents that the lesson holds, and no issue covers it. A review with no list counts as zero. The reviewer child groups the incidents, because it already reads them and names one check. For one due lesson, the landing opens an issue with the labels `needs-triage` and `lesson-check`. A review reaches the trunk through a landing, so a landing is the right time. The step costs no model call, and it runs with or without a daemon.
   - A proposed check needs no separate authorization. The lane of its issue authorizes and checks the work.
   - No result of the step changes the exit of the landing, because the change is already on the trunk. A signal during the step still gives 128+n.
2. **The limits are 1 and 3.** One landing opens one issue at most. It opens none while three check issues are open. Each check issue costs a lane with agents, not only a review. One issue for each landing spreads the waiting lessons over many landings. Three open issues is below the defaults of Dependabot and Renovate. Both limits are judgments, not measurements. They are constants, and so is the threshold of three incidents. No user asked for a config field, and a covered major cannot remove one easily.
3. **The title is the identity.** The title of a check issue names its lesson and the count of the named incidents. An open check issue covers its lesson. A closed one covers it until the newest review names more incidents of the lesson than the title says. Exception: a closed one covers nothing when a review of the lesson has the follow-up `verified` with the reference of that issue. Its check is on the trunk, so a later proposal is for a mistake that this check accepts. So the loop keeps no state of its own, and no marker can go stale. With a close, a person declines the check for that count of incidents.
4. **The record lands with the check.** The curation at the landing of a check issue records the result in the lesson, in the lane. The result is `verified`, with the check, or `not-needed`, with the reason. The reviewer child decides it, and the claim of the lane is not proof. So a check that the lane builds reaches the trunk with its record, in one commit.
5. **A missing record refuses the landing.** While a check issue has no record, `land` refuses it with exit 4. The change does not reach the lane base. A curation child can fail, and no file of the repository then shows it. The lesson would then keep `proposed` after its check landed. A retired lesson with no active replacement needs no record. Each other landing keeps the rule that a curation failure never fails it.

## Constitution

Read: `CONSTITUTION.md`, amended 2026-12-02.

- Serves: 1 Intent to release: a proposal in a lesson becomes an intent only for a mistake that repeats.
- Serves: 2 Autonomous steps: no person asks for the check.
- Serves: 3 Verified landing: a new check and its record land on one verified tip.
- Serves: 4 Product neutrality: the engine names a lesson, a check, and incidents, and no part of a product.
- Hard limits and non-goals: none touched. The change adds no landing path and no update act. Each project builds and owns its checks.

## Alternatives considered

- **The curation child opens the issue.** It can judge a proposal. It starts only with a nonempty queue or for a check issue, and it can fail. Its lane can still be refused after it opened the issue. The limit and the identity of an issue would be agent text, not code.
- **A timer in the daemon.** This is the usual form of a control loop. A timer can find a due lesson a little earlier than the next landing. A project with no daemon would get no loop.
- **The engine records the result after the landing.** That needs a commit on the trunk outside the landing of a lane.
- **The result only on the issue.** The lesson then still says `proposed`, and the next session reads a false state.
- **The count of all incidents, with a threshold of two.** The first version of this decision used it. It adds different mistakes, so a check gets built for a mistake that did not repeat.
- **A key of its mistake on each incident.** This is a stored fingerprint. Stored incidents are immutable, so the incidents of today get no key. A capture writes before a check is known, and two sessions choose different keys for one mistake.
- **Only a number in the review.** Nobody can check the number against the incidents. The lane does not know which mistake its check must reject.
- **One lesson for each mistake, and the count of all incidents.** One rule can cover several mistakes, so useful rules would split. The lessons of today would need a rewrite.
- **A model call in the landing that groups the incidents.** The landing step costs no model call, and it runs with or without a daemon.
- **All incidents for a review with no list.** The fallback opens issues for mistakes that did not repeat.

## Consequences

- A due lesson becomes an issue at a later landing on the trunk, with no request of a person.
- The list is a judgment. The engine checks that the lesson holds each ID, not that the incidents are one mistake. A list that is too long opens an issue too early.
- A reviewer can forget the list. Then no issue opens, and nothing warns. The next review of the lesson can add it.
- The loop starts slowly. At `4f764416`, 15 active lessons had two or more incidents and a proposed check, and none had a list. A person can add a list with `/celetis:lesson-review`.
- An older engine refuses a lesson with the list, so each computer of a project needs the update. The compatibility promise does not cover an older engine that reads a new lesson.
- A second mistake in the same lesson waits for a review, also with three incidents, because a lesson has one newest follow-up. A person can propose it at once with `/celetis:lesson-review`.
- A close as not planned writes nothing to the lesson, and the count of its title covers the lesson, not one mistake. A second mistake then waits until it has more incidents than that title says.
- The reviewer never again proposes a mistake when an earlier review says that no check can reject it. Only a person can then propose it again. The reviewer also sets aside each mistake that no check in code can reject, in its own judgment.
- The engine cannot judge a proposal. A weak proposal costs a triage and a small lane, which can end with `not-needed`.
- Three check issues that wait for a person stop the loop until one closes.
- The lock of the step covers one Git repository folder. Two machines can open two issues for one lesson.
- After a person changes the title, the engine can open one more issue for the lesson.
- A person can ask for a check by hand while the loop opens its issue. The issue of the loop then waits until that issue closes.
- A check issue must not become an epic. The body of the issue says so, and no code checks it.
- After an update, a project with a lesson store can get check issues when later reviews add a list.

## Confirmation

The verify gate runs `engine/lib/lesson/check.test.ts`, `engine/lib/lesson/record.test.ts`, and `engine/lib/landing/lesson-check.test.ts`. They check the list, the due lesson, the limits, the title, and the record. They also check a store that Git cannot read. `tests/integration/lesson-check.test.ts` checks the step and the refusal through `land`. The gate does not run it.

## Reconsider when

- A general framework for loops of Celetis can hold this loop.
- A Celetis service holds the lessons, in place of files in Git.
- Most check issues end with `not-needed`.
- Due lessons wait too long behind the two limits.
- Two machines often open two issues for one lesson.
