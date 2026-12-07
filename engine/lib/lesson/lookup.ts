import { type LessonSnapshot, lessonTitle, ruleBody } from './record.ts';

export const pageLimit = 25_000;

type Header = (page: number, pages: number) => string;

function pack(entries: readonly string[], pages: number, header: Header): string[][] {
  const packed: string[][] = [[]];
  let size = header(1, pages).length;
  for (const entry of entries) {
    const page = packed.at(-1) as string[];
    if (page.length && size + entry.length > pageLimit) {
      packed.push([entry]);
      size = header(packed.length, pages).length + entry.length;
    } else {
      page.push(entry);
      size += entry.length;
    }
  }
  return packed;
}

export function lessonPages(active: LessonSnapshot['active'], label: string, revision: string): string[] {
  const header: Header = (page, pages) => `${label}: page ${page} of ${pages}, revision ${revision}\n`;
  const entries = [...active]
    .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
    .map((lesson) => `\n### ${lesson.name}\n${lessonTitle(lesson.body)}\n\n${ruleBody(lesson.body)}\n`);
  let pages = 1;
  let packed = pack(entries, pages, header);
  // A longer page count widens every header, so pack again until the count keeps its width.
  while (String(packed.length).length > String(pages).length) {
    pages = packed.length;
    packed = pack(entries, pages, header);
  }
  return packed.map((page, i) => header(i + 1, packed.length) + page.join(''));
}

export type RuleEntry =
  | { name: string; state: 'active'; path: string; digest: string; title: string; rule: string }
  | { name: string; state: 'superseded'; replacement?: string }
  | { name: string; state: 'missing' };
export type RuleReport = { schema: 1; root: string; lessons: RuleEntry[] };

export function lessonRules(snapshot: LessonSnapshot, names: readonly string[]): RuleReport {
  return {
    schema: 1,
    root: snapshot.root,
    lessons: names.map((name): RuleEntry => {
      const active = snapshot.active.find((lesson) => lesson.name === name);
      if (active)
        return {
          name,
          state: 'active',
          path: active.path,
          digest: active.digest,
          title: lessonTitle(active.body),
          rule: ruleBody(active.body),
        };
      const past = snapshot.history.find((lesson) => lesson.name === name);
      if (!past) return { name, state: 'missing' };
      return past.status === 'superseded' && past.replacement
        ? { name, state: 'superseded', replacement: past.replacement }
        : { name, state: 'superseded' };
    }),
  };
}
