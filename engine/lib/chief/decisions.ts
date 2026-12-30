import { readFile } from 'node:fs/promises';
import { z } from 'zod';
import { HostError } from '../command/errors.ts';
import { exits } from '../contract/contract.ts';
import { sameStart } from '../process/start.ts';
import type { Identity } from '../state/locks.ts';
import { count, filled, identity, issueKey, code as nonnegative } from '../state/schemas.ts';
import { writeAtomic } from '../state/state.ts';
import { isSafeId } from '../terminal/terminal.ts';
import type { IssueKey } from '../tracker/key.ts';

export const decisionEntry = z.strictObject({
  id: count,
  at: filled,
  sender: z.enum(['chief', 'coordinator']),
  issue: issueKey.nullable(),
  text: z.string(),
});
const savedAnswer = z.strictObject({
  issue: issueKey,
  authority: z.enum(['maintainer', 'chief']),
  text: z.string(),
  terminal: z.custom<string>(isSafeId),
  coordinator: identity,
  // The ended turn that the answer is for. Null: the maintainer answered a session that worked.
  turn: nonnegative.nullable().optional(),
  entry: count.optional(),
});
export const decisionsShape = z.strictObject({
  schema: z.literal(1),
  next: count,
  entries: z.array(decisionEntry).readonly(),
  answers: z.array(savedAnswer).readonly(),
  // A record of an earlier engine can hold this key. No writer keeps it.
  timeNote: identity.nullable().optional(),
});
export const writtenShape = decisionsShape.omit({ timeNote: true }).strip();

export type Entry = Readonly<z.output<typeof decisionEntry>>;
export type SavedAnswer = Readonly<z.output<typeof savedAnswer>>;
export type Decisions = Readonly<z.output<typeof decisionsShape>>;

export function addEntry(d: Decisions, added: Omit<Entry, 'id'>): Decisions {
  return { ...d, next: d.next + 1, entries: [...d.entries, { ...added, id: d.next }] };
}

export function dropEntry(d: Decisions, id: number): Decisions {
  return { ...d, entries: d.entries.filter((one) => one.id !== id) };
}

export function told(d: Decisions, id: number): Decisions | null {
  return id >= 1 && id < d.next ? { ...d, entries: d.entries.filter((one) => one.id > id) } : null;
}

export function saveAnswer(d: Decisions, answer: SavedAnswer): Decisions {
  return { ...d, answers: [...dropAnswer(d, answer.issue).answers, answer] };
}

const same = (a: Identity, b: Identity) => a.pid === b.pid && sameStart(a.start, b.start);

export function answerFor(d: Decisions, issue: IssueKey, terminal: string, coordinator: Identity): SavedAnswer | null {
  const found = d.answers.find((one) => one.issue === issue);
  return found && found.terminal === terminal && same(found.coordinator, coordinator) ? found : null;
}

export function dropAnswer(d: Decisions, issue: IssueKey): Decisions {
  return { ...d, answers: d.answers.filter((one) => one.issue !== issue) };
}

export type DecisionStore = Readonly<{
  read(): Promise<Decisions>;
  update(change: (d: Decisions) => Decisions): Promise<Decisions>;
}>;
// A write that precedes its paste: a definite refusal of the paste undoes it, and an unknown outcome keeps it.
// `done` runs after a definite send.
export type Kept = Readonly<{ undo(): Promise<unknown>; done?(): Promise<unknown>; stays: string }>;

export async function keepEntry(store: DecisionStore, added: Pick<Entry, 'sender' | 'issue' | 'text'>): Promise<Kept> {
  const { next } = await store.update((d) => addEntry(d, { ...added, at: new Date().toISOString() }));
  return { undo: () => store.update((d) => dropEntry(d, next - 1)), stays: 'its entry stays open' };
}

export async function keepAnswer(store: DecisionStore, answer: SavedAnswer): Promise<Kept> {
  const { issue, authority, text } = answer;
  let earlier: SavedAnswer | undefined;
  let entry = 0;
  await store.update((d) => {
    earlier = d.answers.find((one) => one.issue === issue);
    if (authority !== 'chief') return saveAnswer(d, answer);
    entry = d.next;
    return addEntry(saveAnswer(d, { ...answer, entry }), {
      at: new Date().toISOString(),
      sender: 'chief',
      issue,
      text,
    });
  });
  return {
    undo: () =>
      store.update((d) => dropEntry(earlier === undefined ? dropAnswer(d, issue) : saveAnswer(d, earlier), entry)),
    stays: `the answer to #${issue} stays saved`,
  };
}

export async function takeAnswer(
  store: DecisionStore,
  issue: IssueKey,
  terminal: string,
  coordinator: Identity,
  endedTurn: number | null,
  stays = false,
): Promise<(SavedAnswer & { late: boolean; kept: Kept }) | null> {
  let taken = null as SavedAnswer | null;
  let late = false;
  let pinned = false;
  await store.update((d) => {
    taken = answerFor(d, issue, terminal, coordinator);
    if (taken === null) return d;
    late = typeof taken.turn === 'number' && taken.turn !== endedTurn;
    const turn = taken.turn ?? endedTurn;
    pinned = stays && !late && turn !== null;
    if (pinned) return turn === taken.turn ? d : saveAnswer(d, { ...taken, turn });
    const left = dropAnswer(d, issue);
    return late && taken.entry !== undefined ? dropEntry(left, taken.entry) : left;
  });
  if (taken === null) return null;
  const answer = taken;
  const kept: Kept = pinned
    ? {
        undo: async () => {},
        done: () => store.update((d) => dropAnswer(d, issue)),
        stays: `the answer to #${issue} stays saved`,
      }
    : { undo: () => store.update((d) => saveAnswer(d, answer)), stays: 'the saved answer is used' };
  return { ...answer, late, kept };
}

export function createDecisions(path: string): DecisionStore {
  let writing: Promise<unknown> = Promise.resolve();

  const read = async (): Promise<Decisions> => {
    try {
      return decisionsShape.parse(JSON.parse(await readFile(path, 'utf8')));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return { schema: 1, next: 1, entries: [], answers: [] };
      throw new HostError(`chief: cannot read the decisions record ${path}`, exits.blocked, { cause: error });
    }
  };

  return {
    read,
    update: (change) => {
      const next = writing.then(async () => {
        const before = await read();
        const after = change(before);
        if (after === before) return before;
        const changed = writtenShape.parse(after);
        await writeAtomic(path, `${JSON.stringify(changed)}\n`, { mode: 0o600 });
        return changed;
      });
      writing = next.catch(() => {});
      return next;
    },
  };
}
