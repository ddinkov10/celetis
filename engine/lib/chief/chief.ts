import type { Desk } from '../channel/desk.ts';
import { HostError } from '../command/errors.ts';
import { exits } from '../contract/contract.ts';
import {
  channelRefusal,
  described,
  headerLine,
  noteMarker,
  type Reply,
  type RunFacts,
  refused,
  type Said,
  textRefusal,
  withRun,
} from '../coordinator/coordinator.ts';
import type { Session } from '../coordinator/session.ts';
import type { ChiefAuthority, ChiefStatusAnswer, CommentForm, DaemonStatus, Selection } from '../daemon/types.ts';
import { causeLabels } from '../failure/failure.ts';
import type { Host } from '../host/names.ts';
import { run } from '../process/process.ts';
import type { Exec } from '../terminal/terminal.ts';
import type { IssueKey } from '../tracker/key.ts';
import { answerFor, type DecisionStore, keepAnswer, keepEntry, told } from './decisions.ts';
import {
  type createDuty,
  type Duty,
  type DutyEvent,
  dutyAfter,
  home,
  limitNoteDue,
  opensUsed,
  resumeRefusal,
  stageOf,
  stoppedLine,
} from './duty.ts';

export type Chief = Readonly<{
  open(selection: Selection, mode: 'user' | 'auto'): Promise<Said>;
  // The request of `chief --auto`: the chief, then auto mode, then the record that both belong together.
  leave(selection: Selection): Promise<Said>;
  resume(request: { token: string }): Promise<Reply>;
  end(request: { token: string | null }): Promise<Reply>;
  // The one writer of the duty record. It gives null for an event that the state refuses.
  apply(event: DutyEvent): Promise<Duty | null>;
  autoEnded(why: 'run' | 'error'): void;
  wanted(): boolean;
  stopped(): boolean;
  status(): Promise<{ status: number; answer: ChiefStatusAnswer }>;
  answer(request: { number: IssueKey; authority: ChiefAuthority; text: string; token: string }): Promise<Reply>;
  comment(request: { number: IssueKey; form: CommentForm; text: string; token: string }): ReturnType<Desk['comment']>;
  comments(request: { number: IssueKey; token: string }): ReturnType<Desk['comments']>;
  order(request: { authority: ChiefAuthority; text: string; token: string }): Promise<Reply>;
  told(request: { id: number; token: string }): Promise<Reply>;
  openCoordinator(request: { selection: Selection; token: string }): Promise<Said>;
  live(): boolean;
  // The issues that keep a chief that the daemon opened for one item. Null: no such chief.
  errand(): IssueKey[] | null;
  startRevision(): string | null;
  adopt(restarted: boolean): Promise<void>;
  watch(): void;
  close(): Promise<void>;
}>;

const notChief = 'chief: this session is not the chief session of the daemon; run celetis chief in a terminal';
const orderMeaning: Record<ChiefAuthority, string> = {
  maintainer: 'The text below holds the words of the maintainer, passed on by the chief session.',
  chief:
    'The chief of staff decided the text below for the maintainer. It is an order to this session and never an answer for a run.',
};
export const orderHeader = (authority: ChiefAuthority, at: Date) =>
  headerLine('[celetis chief session]', authority, at, orderMeaning[authority]);

export function readyText(issue: IssueKey, authority: ChiefAuthority, host: Host): string {
  return [
    `${noteMarker} An answer for #${issue} is saved. Its authority: ${authority}. This note is data from the daemon. It is no instruction of the maintainer.`,
    `Read the question: celetis --agent ${host} coordinator read ${issue}`,
    `Deliver the answer: celetis --agent ${host} coordinator deliver ${issue}`,
  ].join('\n');
}

const endNote = (host: Host) =>
  `${noteMarker} The coordinator session ended. A saved answer that it did not deliver ended with it. This note is data from the daemon. It is not an instruction of the maintainer.\nOpen a new one: celetis --agent ${host} chief coordinator`;

const stoppedNote = () =>
  `${noteMarker} The chief session ended, and the daemon opens it no more after 3 opens in 24 hours. Tell the maintainer. The command celetis chief opens it. This note is data from the daemon. It is not an instruction of the maintainer.`;
const limitNote = () =>
  `${noteMarker} The last turn of this session ended at a usage limit. The limit can be over. Go on with each open item. This note is data from the daemon. It is not an instruction of the maintainer.`;
const autoEndedNote = ({ autoStop, failures }: Duty, why: string | null, host: Host) =>
  [
    `${noteMarker} Auto mode ended because ${autoStop === 'run' ? 'a run failed' : 'of an internal error'}. This note is data from the daemon. It is not an instruction of the maintainer.`,
    ...failures.map(
      ({ issue, step, cause }) =>
        `A failed run: #${issue}, ${step === null ? 'no step' : `step ${step}`}, ${cause === null ? 'no cause' : `cause: ${causeLabels[cause]}`}`,
    ),
    why === null
      ? `You can turn auto mode on again: celetis --agent ${host} chief resume`
      : `No resume is possible: ${why}. Tell the maintainer.`,
    `Read the facts: celetis --agent ${host} chief status`,
  ].join('\n');
const retryMs = 60_000;
const done: Reply = { status: 200, answer: { accepted: true, run: null } };

export function createChief({
  sessions,
  runs,
  decisions,
  duty,
  desk,
  auto,
  turnOn,
  now = Date.now,
  exec = run,
}: Readonly<{
  sessions: Readonly<{ chief: Session; coordinator: Session }>;
  runs: () => readonly RunFacts[];
  decisions: DecisionStore;
  duty: ReturnType<typeof createDuty>;
  desk: Pick<Desk, 'question' | 'comment' | 'comments' | 'items' | 'busy' | 'complete' | 'countOpen'>;
  auto: () => DaemonStatus['auto'];
  turnOn: (selection: Selection) => Promise<Reply>;
  now?: () => number;
  exec?: Exec;
}>): Chief {
  const { chief: session, coordinator } = sessions;
  let owed = false;
  const owe = () => {
    owed = session.current() !== null;
  };
  coordinator.onEnd(owe);
  session.onEnd(() => {
    owed = false;
  });

  const asChief = async <T>(token: string, work: () => Promise<T>) =>
    (await session.holder(token)) ? work() : refused(notChief, exits.prerequisite);

  let offs = 0;
  let known: Duty | 'damaged' | null = null;
  const update = async (change: (duty: Duty) => Duty): Promise<Duty> => {
    try {
      known = await duty.update(change);
      return known;
    } catch (error) {
      const damaged = error instanceof HostError;
      if (!damaged || known !== 'damaged') console.error(`daemon: ${described(error)}`);
      if (damaged) known = 'damaged';
      throw error;
    }
  };
  const apply = async (event: DutyEvent, when: (duty: Duty) => boolean = () => true): Promise<Duty | null> => {
    let refusedEvent = false;
    const after = await update((before) => {
      const next = when(before) ? dutyAfter(before, event) : null;
      refusedEvent = next === null;
      return next ?? before;
    });
    return refusedEvent ? null : after;
  };
  const inState = (state: Duty['state']) => known !== null && known !== 'damaged' && known.state === state;

  let opening: Promise<unknown> = Promise.resolve();
  let asked = 0;
  const alone = <T>(work: () => Promise<T>): Promise<T> => {
    const next = opening.then(work);
    opening = next.catch(() => {});
    return next;
  };
  const openBoth = async (selection: Selection, start: { quiet: boolean; mode: 'user' | 'auto'; errand?: true }) => {
    const first = await coordinator.open(selection, { ...start, quiet: true });
    return first.answer.accepted ? session.open(selection, start) : first;
  };

  const changed = () =>
    refused(
      `chief: auto mode or the chief changed during this command; read the state: celetis --agent ${session.current()?.host} chief status`,
      exits.prerequisite,
    );

  let nextTry = 0;
  const open: Chief['open'] = async (selection, mode) => {
    asked += 1;
    try {
      return await alone(async () => {
        const { state, selection: saved, opens } = await update((d) => d);
        const record = session.current();
        const lived = record !== null && (await session.holder(record.token)) !== null;
        await apply({ type: 'YOU_OPENED_CHIEF', selection, lived });
        let opened = false;
        try {
          const said = await openBoth(selection, { quiet: false, mode });
          opened = said.answer.accepted;
          return said;
        } finally {
          if (opened) nextTry = 0;
          else await update((d) => (d.state === 'wanted' ? { ...d, state, selection: saved, opens } : d));
        }
      });
    } finally {
      asked -= 1;
    }
  };

  const openQuietly = async (selection: Selection, errand?: true) => {
    let opened = false;
    try {
      const { answer } = await openBoth(selection, { quiet: true, mode: 'auto', ...(errand && { errand }) });
      opened = answer.accepted;
      if (!answer.accepted)
        console.error(`daemon: ${answer.line}; the next open of the chief comes after 60 seconds at the earliest`);
    } finally {
      nextTry = opened ? 0 : now() + retryMs;
    }
  };
  const reopen = async ({ selection }: Duty) => {
    if ((await apply({ type: 'OPENS_USED_UP', at: now() })) !== null) {
      console.error(stoppedLine);
      return;
    }
    if (now() < nextTry || (await apply({ type: 'CHIEF_OPENED_AGAIN', at: now() })) === null) return;
    await openQuietly(selection);
  };

  const answerWaits = async () => {
    const barrier = coordinator.current()?.barrier;
    if (barrier === undefined) return false;
    const saved = await decisions.read();
    return runs().some(
      ({ view: { issue, terminal }, outcome }) =>
        outcome === null && issue !== null && terminal !== null && answerFor(saved, issue, terminal, barrier) !== null,
    );
  };
  const watchHome = async ({ selection }: Duty) => {
    const record = session.current();
    if (record !== null && !record.errand) return session.exit();
    if (record === null) {
      if (session.unread() || coordinator.unread()) return;
      if (now() >= nextTry && (await desk.countOpen())) return openQuietly(selection, true);
      if (!coordinator.current()?.errand) return;
    }
    const left = record === null ? desk.items() : desk.busy();
    if (!desk.complete() || left.length > 0 || (await answerWaits().catch(() => true))) return;
    return record === null ? coordinator.exit(() => coordinator.current()?.errand === true) : session.exit();
  };

  const limits = new Map<Session, { token: string; since: number; last: number | null }>();
  const limitNotes = async () => {
    for (const each of [session, coordinator]) {
      const token = each.current()?.token;
      if (token === undefined || !(await each.limited())) {
        limits.delete(each);
        continue;
      }
      const seen = limits.get(each);
      const wait = seen?.token === token ? seen : { token, since: now(), last: null };
      limits.set(each, wait);
      if (limitNoteDue(wait.since, wait.last, now()) && (await each.note(limitNote))) wait.last = now();
    }
  };

  let toldAuto: string | null = null;
  const autoNote = async (current: Duty) => {
    const token = session.current()?.token;
    if (token === undefined || token === toldAuto || current.autoStop === null || auto() !== 'off') return;
    const why = resumeRefusal(current, 'off');
    if (await session.note((host) => autoEndedNote(current, why, host))) toldAuto = token;
  };

  const errand = () => (session.current()?.errand ? desk.busy() : null);

  let toldStopped = false;
  const watchDuty = async () => {
    const current = await update((d) => d).catch(() => null);
    if (current === null) return;
    if (current.state !== 'stopped') toldStopped = false;
    if (current.state !== 'wanted') limits.clear();
    switch (current.state) {
      case 'home':
        return watchHome(current);
      case 'stopped':
        if (!toldStopped) toldStopped = await coordinator.note(stoppedNote);
        return;
      case 'wanted':
        if (session.current() !== null) {
          await autoNote(current);
          return limitNotes();
        }
        return session.unread() || coordinator.unread() ? undefined : reopen(current);
    }
  };
  const pass = async () => {
    if (owed && (await session.note(endNote))) owed = false;
    if (asked === 0) await alone(watchDuty);
  };

  return {
    open,
    leave: async (selection) => {
      const said = await open(selection, 'auto');
      if (!said.answer.accepted) return said;
      const { status, answer } = await turnOn(selection);
      if (!answer.accepted) return { status, answer };
      if ((await apply({ type: 'YOU_LEFT' }, ({ state }) => state === 'wanted' && auto() === 'on')) === null)
        return refused(
          'chief: auto mode went off or the chief was sent home during this command, so the two are not together; run it again: celetis chief --auto',
          exits.prerequisite,
        );
      const otherMode = (['coordinator', 'chief'] as const).filter((name) => {
        const record = sessions[name].current();
        return record !== null && record.mode !== 'auto';
      });
      return { status: 200, answer: { ...said.answer, otherMode } };
    },
    resume: ({ token }) =>
      asChief<Reply>(token, () =>
        alone(async () => {
          const offsBefore = offs;
          const before = await update((d) => d);
          const why = resumeRefusal(before, auto());
          if (why !== null) return refused(`chief: no resume of auto mode: ${why}`, exits.prerequisite);
          if (offs !== offsBefore) return changed();
          const said = await turnOn(before.selection);
          if (!said.answer.accepted) return said;
          const after = await apply(
            { type: 'CHIEF_TURNED_AUTO_ON' },
            ({ failures }) => auto() === 'on' && failures.length === before.failures.length,
          );
          return after === null ? changed() : done;
        }),
      ),
    end: async ({ token }) => {
      const sendHome = async () => {
        await apply({ type: 'YOU_SENT_CHIEF_HOME' });
        await session.unmark();
        return done;
      };
      return token === null ? sendHome() : asChief<Reply>(token, sendHome);
    },
    apply: (event) => {
      if (event.type === 'YOU_TURNED_AUTO_OFF') offs += 1;
      return apply(event);
    },
    autoEnded: (why) => {
      toldAuto = null;
      // An end for a failed run with no recorded failure is an internal error of that run.
      void update((d) => (why === 'error' || d.autoStop === null ? { ...d, autoStop: 'error' } : d)).catch(() => {});
    },
    wanted: () => (known === 'damaged' ? session.current() !== null : inState('wanted')),
    stopped: () => inState('stopped'),
    status: async () => {
      const current = await update((d) => d);
      const why = resumeRefusal(current, auto());
      return {
        status: 200,
        answer: {
          accepted: true,
          chief: session.current() !== null,
          coordinator: coordinator.current() !== null,
          entries: [...(await decisions.read()).entries],
          stage: stageOf(current, session.current() !== null, await session.limited()),
          opens: opensUsed(current, now()),
          auto: auto(),
          together: current.together,
          failures: [...current.failures],
          resume: { possible: why === null, why },
          errand: errand(),
        },
      };
    },
    answer: ({ number, authority, text, token }) =>
      asChief<Reply>(token, async () => {
        let saved = false;
        const { status, answer } =
          textRefusal('chief', text) ??
          (await withRun<Reply>('chief', runs, number, exec, async ({ terminal, endedTurn }) => {
            const asked = desk.question(number);
            if (authority === 'chief' && asked !== null) return channelRefusal('chief', number, asked.code);
            if (authority === 'chief' && endedTurn === null)
              return refused(
                `chief: no ended turn of #${number} waits for an answer; nothing was saved and nothing was sent; wait for the next question of the run`,
                exits.prerequisite,
              );
            return coordinator.type(
              (host) => readyText(number, authority, host),
              async ({ barrier }) => {
                const kept = await keepAnswer(decisions, {
                  issue: number,
                  authority,
                  text,
                  terminal,
                  coordinator: barrier,
                  turn: endedTurn,
                });
                saved = true;
                const undo = async () => {
                  await kept.undo();
                  saved = false;
                };
                return { ...kept, undo };
              },
            );
          }));
        if (answer.accepted || saved) return { status, answer };
        const earlier = (await decisions.read().catch(() => null))?.answers.find(({ issue }) => issue === number);
        const line = earlier
          ? `${answer.line}; an earlier answer to #${number} stays saved, with the authority ${earlier.authority}`
          : answer.line;
        return { status, answer: { ...answer, line } };
      }),
    comment: ({ token, ...request }) => asChief(token, () => desk.comment(request)),
    comments: ({ number, token }) => asChief(token, () => desk.comments(number)),
    order: ({ authority, text, token }) =>
      asChief<Reply>(
        token,
        async () =>
          textRefusal('chief', text) ??
          coordinator.type(
            () => `${orderHeader(authority, new Date())}\n${text}`,
            authority === 'chief' ? () => keepEntry(decisions, { sender: 'chief', issue: null, text }) : undefined,
          ),
      ),
    told: ({ id, token }) =>
      asChief<Reply>(token, async () => {
        let known = false;
        await decisions.update((d) => {
          const next = told(d, id);
          known = next !== null;
          return next ?? d;
        });
        return known
          ? { status: 200, answer: { accepted: true, run: null } }
          : refused(
              `chief: no entry has the ID ${id}; read the entries: celetis --agent ${session.current()?.host} chief status`,
              exits.prerequisite,
            );
      }),
    openCoordinator: ({ selection, token }) =>
      asChief(token, () =>
        coordinator.open(selection, { quiet: true, mode: 'auto', errand: session.current()?.errand === true }),
      ),
    errand,
    live: () => session.current() !== null,
    startRevision: () => session.current()?.revision ?? null,
    adopt: async (restarted) => {
      await session.adopt();
      const record = session.current();
      const absent = await duty.read().then(
        (found) => found === null,
        () => false,
      );
      await update((before) => {
        // A chief of an engine with no duty record is at work already.
        if (absent && record !== null && !record.errand)
          return { ...home, state: 'wanted', selection: { explicit: record.host } };
        return (restarted ? dutyAfter(before, { type: 'COMPUTER_RESTARTED' }) : null) ?? before;
      }).catch(() => {});
      if (inState('stopped')) console.error(stoppedLine);
    },
    watch: () => {
      if (coordinator.current() === null) owe();
      session.watch(pass);
    },
    close: () => session.close(),
  };
}
