import { readConfig } from '../config/config.ts';
import type { RunState } from '../run/engine.ts';
import { admit, classify, HOLD_MS, inLine, type Shown, type Waiter } from '../slot/slot.ts';
import type { Terminal } from '../terminal/types.ts';

export type Hold =
  | null
  | Readonly<{ kind: 'admitted' }>
  | Readonly<{ kind: 'session'; terminal: string; held: boolean }>;
export type RunHoldView = Readonly<{ id: string; hold: Hold; state: RunState }>;
export type SlotsView = Readonly<{
  working: number;
  max: number | null;
  error: string | null;
  line: readonly Shown[];
}>;
export type Slots = {
  wait(waiter: Waiter, signal: AbortSignal, queued: () => void): Promise<void>;
  enter(waiter: Waiter): void;
  leave(id: string): void;
  reserve(id: string): Promise<boolean>;
  free(): Promise<boolean>;
  nudge(): void;
  view(): SlotsView;
  fresh(): Promise<SlotsView>;
};

const TICK_MS = 5_000;
const READ_MS = 2_000;
const DEFAULT_MAX = 3;

export function createSlots(options: {
  main: string;
  runs: () => readonly RunHoldView[];
  read: (terminal: string, signal: AbortSignal) => Promise<Terminal | null>;
  now: () => number;
  closed?: () => boolean;
}): Slots {
  const { main, runs, read, now, closed = () => false } = options;
  const line = new Map<string, Waiter>();
  const waiting = new Map<string, () => void>();
  const released = new Map<string, string>();
  const granted = new Set<string>();
  const told = new Map<string, () => void>();
  let asks: { id: string; answer: (taken: boolean) => void }[] = [];
  let readers: (() => void)[] = [];
  let working = 0;
  let max: number | null = null;
  let error: string | null = null;
  let busy = false;
  let again = false;
  let windowEnds = 0;
  let tick: ReturnType<typeof setTimeout> | null = null;

  const holdKey = (hold: Hold) => JSON.stringify(hold);

  const readMax = () => {
    try {
      max = readConfig(main).maxAgents ?? DEFAULT_MAX;
      error = null;
    } catch (failure) {
      max = null;
      error = failure instanceof Error ? failure.message : String(failure);
    }
  };

  const count = async (): Promise<number> => {
    const all = runs();
    const live = new Set(all.map((run) => run.id));
    for (const id of released.keys()) if (!live.has(id)) released.delete(id);
    const at = now();
    windowEnds = 0;
    const limit = AbortSignal.timeout(READ_MS);
    const late = new Promise<never>((_, fail) => {
      limit.addEventListener('abort', () => fail(limit.reason), { once: true });
    });
    late.catch(() => {});
    const counts = await Promise.all(
      all.map(async ({ id, hold, state }) => {
        const mark = released.get(id);
        if (mark !== undefined) {
          if (mark === holdKey(hold)) return 1;
          released.delete(id);
        }
        if (hold === null) return 0;
        if (hold.kind === 'admitted') return 1;
        const terminal = await Promise.race([read(hold.terminal, limit), late]).catch((failure: unknown) => {
          console.error(`daemon: cannot read the session ${hold.terminal}: ${String(failure)}; it counts as working`);
          return null;
        });
        const stopping = state === 'stopping';
        const status = terminal?.status ?? null;
        const statusMs = terminal?.statusMs ?? null;
        const held = stopping || (hold.held && (status === 'idle' || status === 'done' || status === 'error'));
        if (statusMs !== null && status !== 'working' && at - statusMs < HOLD_MS) {
          windowEnds = Math.max(windowEnds, statusMs + HOLD_MS);
        }
        return classify(status, held, statusMs, at) === 'works' ? 1 : 0;
      }),
    );
    return counts.reduce<number>((sum, one) => sum + one, 0);
  };

  const schedule = () => {
    if (tick !== null) clearTimeout(tick);
    tick = null;
    if (line.size === 0 && windowEnds <= now()) return;
    tick = setTimeout(() => {
      tick = null;
      nudge();
    }, TICK_MS);
    tick.unref?.();
  };

  const take = (id: string) => {
    released.set(id, holdKey(runs().find((one) => one.id === id)?.hold ?? null));
    working++;
  };

  const pass = async () => {
    const open = !closed();
    const asked = open ? asks : [];
    const read = readers;
    if (open) asks = [];
    readers = [];
    try {
      readMax();
      working = await count();
      const room = open ? max : null;
      if (room !== null) {
        for (const id of admit(working, [...line.values()], room)) {
          const resolve = waiting.get(id);
          line.delete(id);
          waiting.delete(id);
          take(id);
          if (resolve) resolve();
          else granted.add(id);
        }
      }
      for (const { id, answer } of asked) {
        const taken = room !== null && line.size === 0 && working < room;
        if (taken) take(id);
        answer(taken);
      }
      for (const [id, queued] of told) if (waiting.has(id)) queued();
      told.clear();
    } finally {
      // An answer that is settled ignores this second call.
      for (const { answer } of asked) answer(false);
      for (const done of read) done();
    }
  };

  const nudge = () => {
    if (busy) {
      again = true;
      return;
    }
    busy = true;
    void (async () => {
      try {
        do {
          again = false;
          await pass();
        } while (again);
      } catch (failure) {
        console.error(`daemon: the line for a free slot cannot count the working agents: ${String(failure)}`);
      } finally {
        busy = false;
        schedule();
        if (again) nudge();
      }
    })();
  };

  const passed = () =>
    new Promise<void>((done) => {
      readers.push(done);
      nudge();
    });
  const view = (): SlotsView =>
    Object.freeze({
      working,
      max,
      error,
      line: inLine([...line.values()]).filter((waiter): waiter is Shown => waiter.step !== null),
    });

  return {
    wait(waiter, signal, queued) {
      return new Promise<void>((resolve, reject) => {
        if (waiting.has(waiter.id)) {
          reject(new Error(`the run ${waiter.id} waits for a slot already`));
          return;
        }
        if (granted.delete(waiter.id)) {
          resolve();
          return;
        }
        const abort = () => {
          reject(signal.reason);
          if (!waiting.has(waiter.id)) return;
          line.delete(waiter.id);
          waiting.delete(waiter.id);
          told.delete(waiter.id);
          nudge();
        };
        if (signal.aborted) {
          reject(signal.reason);
          return;
        }
        const kept = line.get(waiter.id);
        line.set(waiter.id, kept ? { ...waiter, at: kept.at, next: kept.next } : waiter);
        waiting.set(waiter.id, () => {
          signal.removeEventListener('abort', abort);
          resolve();
        });
        told.set(waiter.id, queued);
        signal.addEventListener('abort', abort, { once: true });
        nudge();
      });
    },
    enter(waiter) {
      line.set(waiter.id, waiter);
      nudge();
    },
    leave(id) {
      line.delete(id);
      waiting.delete(id);
      told.delete(id);
      granted.delete(id);
      released.delete(id);
      nudge();
    },
    reserve(id) {
      return new Promise<boolean>((answer) => {
        asks.push({ id, answer });
        nudge();
      });
    },
    free: () => passed().then(() => !closed() && max !== null && line.size === 0 && working < max),
    nudge,
    view,
    fresh: () => passed().then(view),
  };
}
