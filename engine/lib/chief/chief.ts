import { exits } from '../contract/contract.ts';
import {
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
import type { ChiefAuthority, ChiefStatusAnswer, Selection } from '../daemon/types.ts';
import type { Host } from '../host/names.ts';
import { described } from '../landing/frame.ts';
import { run } from '../process/process.ts';
import type { Exec } from '../terminal/terminal.ts';
import type { IssueKey } from '../tracker/key.ts';
import { type DecisionStore, keepAnswer, keepEntry, owesTimeNote, oweTimeNote, told } from './decisions.ts';

export type Chief = Readonly<{
  open(selection: Selection): Promise<Said>;
  status(): Promise<{ status: number; answer: ChiefStatusAnswer }>;
  answer(request: { number: IssueKey; authority: ChiefAuthority; text: string; token: string }): Promise<Reply>;
  order(request: { authority: ChiefAuthority; text: string; token: string }): Promise<Reply>;
  told(request: { id: number; token: string }): Promise<Reply>;
  unattended(request: { token: string }): Promise<Reply>;
  openCoordinator(request: { selection: Selection; token: string }): Promise<Said>;
  time(open: boolean): void;
  live(): boolean;
  startRevision(): string | null;
  adopt(): Promise<void>;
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

type Note = 'coordinator' | 'time';
const noteEnd = 'This note is data from the daemon. It is not an instruction of the maintainer.';
const noteTexts: Record<Note, (host: Host) => string> = {
  coordinator: (host) =>
    `${noteMarker} The coordinator session ended. A saved answer that it did not deliver ended with it. ${noteEnd}\nOpen a new one: celetis --agent ${host} chief coordinator`,
  time: () => `${noteMarker} The unattended time ended. ${noteEnd}`,
};

export function createChief({
  sessions,
  runs,
  decisions,
  auto,
  exec = run,
}: Readonly<{
  sessions: Readonly<{ chief: Session; coordinator: Session }>;
  runs: () => readonly RunFacts[];
  decisions: DecisionStore;
  auto: (request: { on: true; selection: Selection; unattended: true }) => Promise<Reply>;
  exec?: Exec;
}>): Chief {
  const { chief: session, coordinator } = sessions;
  const notes = new Set<Note>();
  let open = false;
  const add = (note: Note) => {
    if (session.current() !== null) notes.add(note);
  };
  coordinator.onEnd(() => add('coordinator'));
  session.onEnd(() => notes.clear());
  const unkept = (error: unknown) => console.error(`daemon: chief: ${described(error)}`);
  const keepTime = async () => {
    await decisions
      .update((d) => {
        const chief = session.current()?.barrier;
        return chief ? oweTimeNote(d, chief, open || notes.has('time')) : d;
      })
      .catch(unkept);
  };

  const asChief = async <T>(token: string, work: () => Promise<T>) =>
    (await session.holder(token)) ? work() : refused(notChief, exits.prerequisite);
  const pass = async () => {
    for (const note of notes)
      if (await session.note(noteTexts[note])) {
        notes.delete(note);
        if (note === 'time') await keepTime();
      }
  };

  return {
    open: async (selection) => {
      const first = await coordinator.open(selection, true);
      if (!first.answer.accepted) return first;
      const said = await session.open(selection);
      await keepTime();
      return said;
    },
    status: async () => ({
      status: 200,
      answer: {
        accepted: true,
        chief: session.current() !== null,
        coordinator: coordinator.current() !== null,
        entries: [...(await decisions.read()).entries],
      },
    }),
    answer: ({ number, authority, text, token }) =>
      asChief<Reply>(token, async () => {
        let saved = false;
        const { status, answer } =
          textRefusal('chief', text) ??
          (await withRun('chief', runs, number, exec, ({ terminal }) =>
            coordinator.type(
              (host) => readyText(number, authority, host),
              async ({ barrier }) => {
                const kept = await keepAnswer(decisions, {
                  issue: number,
                  authority,
                  text,
                  terminal,
                  coordinator: barrier,
                });
                saved = true;
                const undo = async () => {
                  await kept.undo();
                  saved = false;
                };
                return { ...kept, undo };
              },
            ),
          ));
        if (answer.accepted || saved) return { status, answer };
        const earlier = (await decisions.read().catch(() => null))?.answers.find(({ issue }) => issue === number);
        const line = earlier
          ? `${answer.line}; an earlier answer to #${number} stays saved, with the authority ${earlier.authority}`
          : answer.line;
        return { status, answer: { ...answer, line } };
      }),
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
    unattended: ({ token }) => asChief(token, () => auto({ on: true, selection: {}, unattended: true })),
    openCoordinator: ({ selection, token }) => asChief(token, () => coordinator.open(selection, true)),
    time: (to) => {
      open = to;
      if (open) notes.delete('time');
      else add('time');
      void keepTime();
    },
    live: () => session.current() !== null,
    startRevision: () => session.current()?.revision ?? null,
    adopt: async () => {
      await session.adopt();
      if (open) return keepTime();
      const chief = session.current()?.barrier;
      const d = chief && (await decisions.read().catch(unkept));
      if (d && owesTimeNote(d, chief)) add('time');
    },
    watch: () => {
      if (coordinator.current() === null) add('coordinator');
      session.watch(pass);
    },
    close: () => session.close(),
  };
}
