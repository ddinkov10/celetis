import { readConfig } from '../config/config.ts';
import type { RunState } from '../run/engine.ts';
import { admit, classify, HOLD_MS, inLine, type Waiter } from '../slot/slot.ts';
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
  line: readonly Waiter[];
}>;
export type Slots = {
  wait(waiter: Waiter, signal: AbortSignal): Promise<'admitted'>;
  leave(id: string): void;
  reserve(id: string): boolean;
  free(): boolean;
  nudge(): void;
  view(): SlotsView;
};

const TICK_MS = 5_000;
const DEFAULT_MAX = 3;

export function createSlots(options: {
  main: string;
  runs: () => readonly RunHoldView[];
  read: (terminal: string) => Promise<Terminal | null>;
  now: () => number;
}): Slots {
  const { main, runs, read, now } = options;
  const line = new Map<string, Waiter>();
  const waiting = new Map<string, () => void>();
  const released = new Map<string, string>();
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
    const counts = await Promise.all(
      all.map(async ({ id, hold, state }) => {
        const mark = released.get(id);
        if (mark !== undefined) {
          if (mark === holdKey(hold)) return 1;
          released.delete(id);
        }
        if (hold === null) return 0;
        if (hold.kind === 'admitted') return 1;
        const terminal = await read(hold.terminal).catch((failure: unknown) => {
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

  const pass = async () => {
    readMax();
    working = await count();
    if (max === null) return;
    for (const id of admit(working, [...line.values()], max)) {
      const resolve = waiting.get(id);
      line.delete(id);
      waiting.delete(id);
      const run = runs().find((one) => one.id === id);
      released.set(id, holdKey(run?.hold ?? null));
      working++;
      resolve?.();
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
      } finally {
        busy = false;
        schedule();
      }
    })();
  };

  return {
    wait(waiter, signal) {
      return new Promise<'admitted'>((resolve, reject) => {
        if (released.has(waiter.id)) {
          line.delete(waiter.id);
          resolve('admitted');
          return;
        }
        const abort = () => {
          reject(signal.reason);
          if (!waiting.has(waiter.id)) return;
          line.delete(waiter.id);
          waiting.delete(waiter.id);
          nudge();
        };
        if (signal.aborted) {
          reject(signal.reason);
          return;
        }
        line.set(waiter.id, waiter);
        waiting.set(waiter.id, () => {
          signal.removeEventListener('abort', abort);
          resolve('admitted');
        });
        signal.addEventListener('abort', abort, { once: true });
        nudge();
      });
    },
    leave(id) {
      line.delete(id);
      waiting.delete(id);
      released.delete(id);
      nudge();
    },
    reserve(id) {
      if (max === null || line.size > 0 || working >= max) return false;
      released.set(id, holdKey(runs().find((one) => one.id === id)?.hold ?? null));
      working++;
      return true;
    },
    free: () => max !== null && line.size === 0 && working < max,
    nudge,
    view: () => Object.freeze({ working, max, error, line: inLine([...line.values()]) }),
  };
}
