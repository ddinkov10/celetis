import { readFailedAttempt } from '../../attempt/attempt.ts';
import { createOperation } from '../../command/operation.ts';
import type { Config } from '../../config/core.ts';
import { exits } from '../../contract/contract.ts';
import { actionsOf, causeLabels } from '../../failure/failure.ts';
import { landingResult, type PressAnswer, type PressIo } from '../../landing/press.ts';
import { readSetAside } from '../../queue/set-aside.ts';
import { staleLine } from '../../run/engine.ts';
import { archiveSession } from '../../run/quota-recovery.ts';
import { createLockOwner, isRecorded, issueLock, type LockOwner } from '../../state/locks.ts';
import type { IssueKey } from '../../tracker/key.ts';
import { acceptanceLine, steps } from '../../workflow/workflow.ts';
import { codexStopLine, landingOf, type Selection, stopLine } from '../types.ts';
import type { Phase } from './phase.ts';
import { refusal, refused409, reply } from './reply.ts';
import type { Runs } from './runs.ts';
import type { Scope } from './server.ts';
import type { Trunk } from './trunk.ts';

export function createPresses(
  { checkout, place, identity, entries }: Scope,
  phase: Phase,
  { landings }: Trunk,
  { begin, liveEntry, answerRun }: Runs,
) {
  const { main, top, common } = place;
  const { start } = identity;
  const pressing = new Set<IssueKey>();
  const pressOnce = async (number: IssueKey, act: () => Promise<Response>) => {
    if (pressing.has(number))
      return refusal(409, `daemon: a press of #${number} runs; wait for its answer`, exits.prerequisite);
    pressing.add(number);
    try {
      return await act();
    } finally {
      pressing.delete(number);
    }
  };
  const releaseIssue = async (owner: LockOwner, number: IssueKey) => {
    const name = issueLock(number);
    const cause = (await owner.release(name)) === null ? null : await owner.release(name);
    if (cause !== null)
      console.error(
        `daemon: cannot release the lock ${name}: ${cause}; restart the daemon: celetis daemon stop, then celetis daemon start`,
      );
  };
  const resumeRun = async (number: IssueKey, terminal: string | null) => {
    const entry = liveEntry(number);
    if (entry) {
      try {
        await entry.handle.resume(terminal);
      } catch (error) {
        return refused409(error);
      }
      return reply(200, { accepted: true, run: null });
    }
    const failed = terminal === null ? await readFailedAttempt(common, number) : null;
    if (failed === null || !actionsOf(failed.cause, failed.attempt.host).includes('resume'))
      return refusal(409, staleLine(number), exits.prerequisite);
    return answerRun(begin({ kind: 'resume', number, selection: {} }, false));
  };
  const freshRun = async (number: IssueKey, terminal: string | null) => {
    if (landingOf(landings.rows(), number))
      return refusal(
        409,
        `daemon: a landing of #${number} runs. Wait for the landing to end, then press again.`,
        exits.prerequisite,
      );
    const entry = liveEntry(number);
    if (!entry && terminal !== null) return refusal(409, staleLine(number), exits.prerequisite);
    try {
      await entry?.handle.fresh(terminal);
    } catch (error) {
      return refused409(error);
    }
    const failed = await readFailedAttempt(common, number);
    if (failed === null)
      return refusal(409, `daemon: #${number} has no failed attempt now; read the board again`, exits.prerequisite);
    const { host, work } = failed.attempt;
    if (host === 'codex') return refusal(409, `daemon: ${codexStopLine}`, exits.prerequisite);
    const step = steps.find((each) => each === work);
    if (step === undefined || !actionsOf(failed.cause, host).includes('fresh'))
      return refusal(
        409,
        `daemon: #${number}: ${causeLabels[failed.cause]} has no Start fresh; read the board again`,
        exits.prerequisite,
      );
    const owner = createLockOwner(main, start);
    const holder = await owner.take(issueLock(number));
    try {
      if (holder !== null || liveEntry(number))
        return refusal(409, `daemon: #${number} runs now; read the board again`, exits.prerequisite);
      await archiveSession(main, number, failed.attempt.id, owner);
    } catch (error) {
      return refused409(error);
    } finally {
      await releaseIssue(owner, number);
    }
    return answerRun(
      begin({ kind: 'number', number, selection: { explicit: host }, effort: null, model: null, step }, true),
    );
  };
  const acceptRun = async (number: IssueKey, selection: Selection) => {
    try {
      const { readDecision } = await import('../../resolver/resolver.ts');
      const { lineOf } = await import('../../resolver/lines.ts');
      const { next, stderr } = await readDecision(number, await createOperation(checkout, selection, 'main'));
      process.stderr.write(stderr);
      if (next.kind === 'observed') return refusal(409, lineOf(number, next), exits.blocked);
      if (next.kind !== 'stop' || next.reason !== 'epic-waits')
        return refusal(409, `run: #${number} is no epic that waits for its acceptance`, exits.prerequisite);
      const { why, closed, total } = next;
      const wait = { why, closed, total };
      const aside = await readSetAside(common).catch((error: Error) => error);
      if (aside instanceof Error) return refusal(409, `run: ${aside.message}; nothing started`, exits.blocked);
      if (aside.has(number))
        return refusal(
          409,
          `run: #${number} is set aside, so nothing started; only the maintainer starts its acceptance: celetis accept-epic ${number}`,
          exits.prerequisite,
        );
      if (await isRecorded(common, number, acceptanceLine(number, wait)))
        return refusal(
          409,
          `run: an earlier acceptance of #${number} changed nothing (${why}); for a second attempt, run celetis accept-epic ${number}`,
          exits.prerequisite,
        );
      return answerRun(begin({ kind: 'accept', number, selection, wait }, true));
    } catch (error) {
      return refused409(error);
    }
  };
  const pressIo = (config: Config): PressIo => ({
    main,
    top,
    config,
    owner: createLockOwner(main, start),
    busy: (number) =>
      landingOf(landings.rows(), number) ||
      [...entries.values()].some(({ handle, outcome }) => outcome === null && handle.view().issue === number)
        ? `daemon: #${number} has a landing or a run now; wait for its end, then press again`
        : null,
    land: async ({ number, subject }) =>
      phase.stopping
        ? { code: exits.prerequisite, line: stopLine }
        : landingResult(
            landings.answer({ kind: 'land', number, subject, selection: {}, from: main }, new AbortController().signal),
          ),
  });
  const press = (number: IssueKey, act: (io: PressIo) => Promise<PressAnswer>) =>
    pressOnce(number, async () => {
      try {
        const { mainConfig } = await createOperation(checkout, {}, 'main');
        if (!mainConfig) return refusal(409, 'daemon: the main checkout has no configuration', exits.prerequisite);
        const answer = await act(pressIo(mainConfig));
        return answer.ok ? reply(200, { accepted: true, run: null }) : refusal(409, answer.line, answer.code);
      } catch (error) {
        return refused409(error);
      }
    });
  return { pressOnce, releaseIssue, resumeRun, freshRun, acceptRun, press };
}

export type Presses = ReturnType<typeof createPresses>;
