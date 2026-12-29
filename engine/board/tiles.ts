import { grammar } from '../lib/tracker/grammar.ts';
import type { Board } from './types.ts';
import { clock, readingOf } from './view.ts';

export type Tile = {
  label: string;
  dir: 'up' | 'down' | null;
  lead: string;
  under: readonly string[];
  weeks: readonly [now: string, before: string];
  bars: readonly { value: number | null; text: string }[] | null;
  foot: string;
  name: string;
};

export type Kind = 'landed' | 'median';

const NONE = '–';
const BEFORE = 'the 7 days before';

export const tileOf = (kind: Kind, board: Pick<Board, 'trends'>): Tile => {
  const read = board.trends.delivery;
  const windows = read.windows;
  const series = windows?.map((each) => (kind === 'landed' ? each.landed : each.medianDays));
  const span = 'last 8 weeks';
  const source = kind === 'landed' ? 'the trunk history' : 'the issues and the trunk history';
  const stale = series && read.error && read.readAt ? clock(read.readAt) : null;
  const few =
    series && series.filter((point) => point !== null).length < 2
      ? grammar().kind === 'local'
        ? 'No landings listed'
        : 'Too few landings yet'
      : null;
  const unread = series ? null : read.error ? 'Cannot read the history' : readingOf('history');
  const now = windows?.[7];
  const before = windows?.[6];
  const label = kind === 'landed' ? 'Landed per week' : 'Intent to landing';
  const sample = now ? `median of ${now.landed} landings` : null;
  let said = kind === 'median' ? sample : now ? `${now.landed} issues in 7 days` : '';
  let dir: Tile['dir'] = null;
  let lead = NONE;
  let under = unread && !read.error ? [unread] : [];
  let change: string | null = null;
  const compare = (gap: number, amount: string, more: string, less: string) => {
    if (!gap) {
      lead = 'Same';
      under = [`as ${BEFORE}`];
      change = `same as ${BEFORE}`;
      return;
    }
    dir = gap > 0 ? 'up' : 'down';
    lead = `${amount} ${gap > 0 ? more : less}`;
    under = [`than ${BEFORE}`];
    change = `${lead} than ${BEFORE}`;
  };
  if (now && before) {
    if (kind === 'landed') {
      const gap = now.landed - before.landed;
      compare(gap, String(Math.abs(gap)), 'more', 'fewer');
    } else if (now.medianDays === null) {
      change = 'no landing in the last 7 days';
      under = ['No landing in the last 7 days'];
    } else {
      said = `median ${now.medianDays.toFixed(1)} days of ${now.landed} landings in the last 7 days`;
      if (before.medianDays === null) {
        lead = `${now.medianDays.toFixed(1)} d`;
        change = `no landing in ${BEFORE}`;
        under = [change];
      } else {
        const gap = Math.round((Number(now.medianDays.toFixed(1)) - Number(before.medianDays.toFixed(1))) * 10) / 10;
        compare(gap, `${Math.abs(gap).toFixed(1)} d`, 'slower', 'faster');
      }
    }
  }
  if (few) under.push(under.length ? few.toLowerCase() : few);
  const weekOf = (value: number | null | undefined) =>
    value == null ? NONE : kind === 'landed' ? String(value) : `${value.toFixed(1)} d`;
  const changeText = change ? `, ${change.replace(/^(\S+) d /, '$1 days ')}` : '';
  const trend = unread || few ? `${unread ?? few}.` : `Trend over the ${span}, from ${source}.`;
  return {
    label,
    dir,
    lead,
    under,
    weeks: [weekOf(series?.[7]), weekOf(series?.[6])],
    bars:
      series?.map((value) => ({
        value,
        text: value === null ? 'no landing' : kind === 'landed' ? `${value} landed` : `${value.toFixed(1)} days`,
      })) ?? null,
    foot: `${kind === 'median' && sample ? `${sample} · ` : ''}${stale ? `last read ${stale}` : span} · from ${source}`,
    name: `${label}${said ? `: ${said}` : ''}${changeText}. ${kind === 'median' ? 'Down is good. ' : ''}${trend}${stale ? ` Last read ${stale}.` : ''}`,
  };
};
