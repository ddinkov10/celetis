import { readFile } from 'node:fs/promises';
import { isDeepStrictEqual } from 'node:util';
import { z } from 'zod';
import { HostError } from '../command/errors.ts';
import { exits } from '../contract/contract.ts';
import type { Selection } from '../daemon/types.ts';
import { causes, failureError } from '../failure/failure.ts';
import { selection } from '../host/selection.ts';
import { count, issueKey } from '../state/schemas.ts';
import { writeAtomic } from '../state/state.ts';
import { slotWorks } from '../workflow/workflow.ts';

export const runFailure = z.strictObject({
  issue: issueKey,
  step: z.enum(slotWorks).nullable(),
  cause: z.enum(causes).nullable(),
  error: failureError.nullable(),
  detail: z.string(),
  at: count,
});
export const dutyShape = z.strictObject({
  schema: z.literal(1),
  state: z.enum(['home', 'wanted', 'stopped']),
  selection,
  opens: z.array(count).readonly(),
  together: z.boolean(),
  autoStop: z.enum(['run', 'error']).nullable(),
  failures: z.array(runFailure.readonly()).readonly(),
});

export type RunFailure = Readonly<z.output<typeof runFailure>>;
export type Duty = Readonly<z.output<typeof dutyShape>>;
export type DutyEvent =
  | { type: 'YOU_OPENED_CHIEF'; selection: Selection; lived: boolean }
  | {
      type:
        | 'YOU_LEFT'
        | 'YOU_SENT_CHIEF_HOME'
        | 'YOU_TURNED_AUTO_ON'
        | 'YOU_TURNED_AUTO_OFF'
        | 'CHIEF_TURNED_AUTO_ON'
        | 'COMPUTER_RESTARTED';
    }
  | { type: 'RUN_FAILED'; failure: RunFailure }
  | { type: 'CHIEF_OPENED_AGAIN' | 'OPENS_USED_UP'; at: number };

export const home: Duty = {
  schema: 1,
  state: 'home',
  selection: {},
  opens: [],
  together: false,
  autoStop: null,
  failures: [],
};

const dayMs = 86_400_000;
const opensLimit = 3;
const limitNoteMs = 3_600_000;
export const stoppedLine = `daemon: the daemon opens the chief no more after ${opensLimit} opens in 24 hours; open it: celetis chief`;
const recentOpens = (duty: Duty, now: number) => duty.opens.filter((at) => now - at < dayMs);

export const opensUsed = (duty: Duty, now: number): number =>
  duty.state === 'stopped' ? duty.opens.length : recentOpens(duty, now).length;

export const sameFailure = (a: RunFailure, b: RunFailure): boolean => a.cause === b.cause && a.error === b.error;

export function resumeRefusal(duty: Duty, auto: 'on' | 'off' | 'stopping'): string | null {
  if (!duty.together) return 'the chief and auto mode were not started together';
  if (auto === 'on') return 'auto mode is on';
  if (auto === 'stopping') return 'auto mode still ends';
  if (duty.autoStop !== 'run') return 'auto mode did not stop by a failed run';
  const repeated = duty.failures.some((one, i) => duty.failures.slice(i + 1).some((later) => sameFailure(one, later)));
  return repeated ? 'the same failure came twice' : null;
}

export function dutyAfter(duty: Duty, event: DutyEvent): Duty | null {
  const cleared = { ...duty, autoStop: null, failures: [] };
  switch (event.type) {
    case 'YOU_OPENED_CHIEF':
      return {
        ...duty,
        state: 'wanted',
        selection: event.selection,
        opens: duty.state === 'wanted' && event.lived ? duty.opens : [],
      };
    case 'YOU_LEFT':
      return { ...cleared, state: 'wanted', together: true };
    case 'YOU_SENT_CHIEF_HOME':
      return { ...duty, state: 'home', together: false, opens: [] };
    case 'YOU_TURNED_AUTO_ON':
      return cleared;
    case 'YOU_TURNED_AUTO_OFF':
    case 'COMPUTER_RESTARTED':
      return { ...cleared, together: false };
    case 'CHIEF_TURNED_AUTO_ON':
      return duty.state === 'wanted' && resumeRefusal(duty, 'off') === null ? { ...duty, autoStop: null } : null;
    case 'RUN_FAILED':
      return { ...duty, autoStop: duty.autoStop ?? 'run', failures: [...duty.failures, event.failure] };
    case 'CHIEF_OPENED_AGAIN':
      return duty.state === 'wanted' && opensUsed(duty, event.at) < opensLimit
        ? { ...duty, opens: [...recentOpens(duty, event.at), event.at] }
        : null;
    case 'OPENS_USED_UP':
      return duty.state === 'wanted' && opensUsed(duty, event.at) >= opensLimit
        ? { ...duty, state: 'stopped', opens: recentOpens(duty, event.at) }
        : null;
  }
}

export const limitNoteDue = (since: number, last: number | null, now: number): boolean =>
  now - (last ?? since) >= limitNoteMs;

export const stages = ['noChief', 'open.works', 'open.limited', 'closed', 'stopped'] as const;

export function stageOf(duty: Duty, lives: boolean, limited: boolean): (typeof stages)[number] {
  if (duty.state === 'home') return 'noChief';
  if (duty.state === 'stopped') return 'stopped';
  if (!lives) return 'closed';
  return limited ? 'open.limited' : 'open.works';
}

export function createDuty(path: string): Readonly<{
  read(): Promise<Duty | null>;
  update(change: (duty: Duty) => Duty): Promise<Duty>;
}> {
  let writing: Promise<unknown> = Promise.resolve();

  const read = async (): Promise<Duty | null> => {
    try {
      return dutyShape.parse(JSON.parse(await readFile(path, 'utf8')));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
      throw new HostError(`chief: cannot read the duty record ${path}`, exits.blocked, { cause: error });
    }
  };

  return {
    read,
    update: (change) => {
      const next = writing.then(async () => {
        const before = (await read()) ?? home;
        const after = change(before);
        if (isDeepStrictEqual(after, before)) return before;
        const changed = dutyShape.parse(after);
        await writeAtomic(path, `${JSON.stringify(changed)}\n`, { mode: 0o600 });
        return changed;
      });
      writing = next.catch(() => {});
      return next;
    },
  };
}
