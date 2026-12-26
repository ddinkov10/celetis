const quarter = 15 * 60_000;
const west = -12 * 4 * quarter;
const east = 14 * 4 * quarter;
const mark = ' UTC';
const form = /^[A-Z][a-z]{2} [A-Z][a-z]{2} [ \d]\d \d{2}:\d{2}:\d{2} \d{4}$/;

export const startText = (lstart: string): string => (lstart ? `${lstart}${mark}` : '');

function read(text: string): Readonly<{ time: number; low: number; high: number }> | null {
  const marked = text.endsWith(mark);
  const lstart = marked ? text.slice(0, -mark.length) : text;
  if (!form.test(lstart)) return null;
  const time = Date.parse(`${lstart}${mark}`);
  // A v4 text is the local time of an unknown zone, and each zone is a multiple of 15 minutes from UTC.
  return marked ? { time, low: 0, high: 0 } : { time, low: west, high: east };
}

export function sameStart(a: string, b: string): boolean {
  if (a === b) return a !== '';
  const [first, second] = [read(a), read(b)];
  if (!first || !second) return false;
  const apart = first.time - second.time;
  return apart % quarter === 0 && apart >= first.low - second.high && apart <= first.high - second.low;
}

function lstartOf(time: number): string {
  const [weekday, day, month, year, clock] = new Date(time).toUTCString().split(/,? /);
  return `${weekday} ${month} ${String(Number(day)).padStart(2)} ${clock} ${year}`;
}

export function localStarts(start: string): string[] {
  const from = start.endsWith(mark) ? read(start) : null;
  if (!from) return [];
  return Array.from({ length: (east - west) / quarter + 1 }, (_, step) => lstartOf(from.time + west + step * quarter));
}
