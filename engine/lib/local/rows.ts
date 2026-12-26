import type { Ref, Refs } from './store.ts';

const group = 250;
const projects = 8;

export function rowCache<T>() {
  const kept = new Map<
    string,
    Readonly<{ identities: string; rows: ReadonlyMap<string, Readonly<{ tip: string; value: T }>> }>
  >();
  return async (
    main: string,
    refs: Refs,
    again: (id: string) => boolean,
    parse: (part: readonly Ref[]) => Promise<ReadonlyMap<string, T>>,
  ): Promise<T[]> => {
    const identities = refs.identities.map(({ id, tip }) => `${id} ${tip}`).join('\n');
    const last = kept.get(main);
    const known = last?.identities === identities ? last.rows : null;
    const rows = new Map<string, Readonly<{ tip: string; value: T }>>();
    const stale: Ref[] = [];
    for (const ref of refs.bugs) {
      const row = known?.get(ref.id);
      if (row?.tip === ref.tip) rows.set(ref.id, row);
      if (row?.tip !== ref.tip || again(ref.id)) stale.push(ref);
    }
    for (let at = 0; at < stale.length; at += group) {
      const part = stale.slice(at, at + group);
      const parsed = await parse(part);
      for (const { id, tip } of part) {
        const value = parsed.get(id);
        if (value === undefined) throw new Error(`no row for the local issue ${id}`);
        rows.set(id, { tip, value });
      }
    }
    kept.delete(main);
    kept.set(main, { identities, rows });
    for (const oldest of kept.keys()) {
      if (kept.size <= projects) break;
      kept.delete(oldest);
    }
    return [...rows.values()].map(({ value }) => value);
  };
}
