import { printable } from '../config/core.ts';
import { exits } from '../contract/contract.ts';
import { checkBody, checkLabel, checkTitle, recordState, repeatedMistakes, selectCheck } from '../lesson/check.ts';
import { LessonError } from '../lesson/record.ts';
import { readLessonsAt } from '../lesson/store.ts';
import { ensureLabels, sameLabel } from '../setup/labels.ts';
import { repositoryLayout, StateError, withLock } from '../state/state.ts';
import type { IssueKey } from '../tracker/key.ts';
import { writeRefreshHint } from '../tracker/refresh-hints.ts';
import { type Issue, type Tracker, TrackerError } from '../tracker/tracker.ts';
import { baseRefspec } from '../workflow/base.ts';
import { described, type LandingTools } from './frame.ts';

export async function requireRecord(
  tools: LandingTools,
  tracker: Pick<Tracker, 'name'>,
  issue: Pick<Issue, 'key' | 'title' | 'labels'>,
  branch: string,
): Promise<void> {
  const { main, die, git } = tools;
  if (!issue.labels.some((label) => sameLabel(tracker, label, checkLabel))) return;
  const tip = await git(['rev-parse', `refs/heads/${branch}`]);
  const lessons = await readLessonsAt(main, tip).catch((error: unknown) => {
    const message = error instanceof Error ? error.message : String(error);
    if (error instanceof LessonError && error.code === exits.usage)
      return die(
        'repair',
        printable(`the lessons of ${branch} do not validate: ${message}; repair them, then land again`),
      );
    return die('blocked', printable(`cannot read the lessons of ${branch}: ${message}`));
  });
  if (recordState(lessons, issue) === 'missing')
    die(
      'repair',
      printable(
        `#${issue.key} has the label ${checkLabel}, and no lesson at the tip of ${branch} records its result; add a review with the follow-up verified or not-needed and the reference #${issue.key} to the lesson, commit it, then land again`,
      ),
    );
}

export async function openLessonCheck(
  tools: LandingTools,
  tracker: Tracker,
  trunk: string,
  landed: IssueKey,
): Promise<void> {
  const { main, common, git, interrupted } = tools;
  const shown = printable(trunk);
  const again = `the next landing on ${shown} tries again`;
  const warn = (text: string) => console.log(`land: warning: ${text}`);
  const causeOf = (error: unknown) => printable((error instanceof TrackerError ? error.text : described(error)).trim());
  try {
    await git(['fetch', '-q', 'origin', baseRefspec(trunk)]);
    const lessons = await readLessonsAt(main, await git(['rev-parse', `refs/remotes/origin/${trunk}`]));
    if (repeatedMistakes(lessons).length === 0) return;
    await withLock(repositoryLayout(common).lessonCheckLock, async () => {
      const issues = (await tracker.issues('all', checkLabel)).filter(({ pull }) => !pull);
      const due = selectCheck(lessons, issues);
      if (due === null) return;
      const labels = ['needs-triage', checkLabel] as const;
      await ensureLabels(tracker, labels);
      const wanted = `for a check of the lesson ${due.lesson}`;
      const issue = await tracker
        .createIssue({ title: checkTitle(due), body: checkBody(due, landed), labels })
        .catch((error: unknown) => {
          interrupted();
          const cause = causeOf(error);
          warn(
            error instanceof TrackerError && error.refused
              ? `${tracker.name} refused the issue ${wanted}; no issue was written; ${again}: ${cause}`
              : `the issue ${wanted} has no readable answer; the issue can exist; ${again}: ${cause}`,
          );
          return null;
        });
      if (issue === null) return;
      const url = printable(issue.url);
      console.log(`land: opened #${issue.key} ${wanted}: ${url}`);
      await writeRefreshHint(main, issue.key);
      if (!issue.labels.some((label) => sameLabel(tracker, label, checkLabel)))
        warn(`${url} has no label ${checkLabel}; add it, or the next landing on ${shown} can open a second issue`);
    });
  } catch (error) {
    interrupted();
    if (error instanceof StateError && error.kind === 'busy' && error.lock === 'lessonCheck') return;
    warn(`no issue for the check of a lesson: ${causeOf(error)}; ${again}`);
  }
}
