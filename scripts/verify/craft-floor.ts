const craftFloorCitation = '`<plugin>/references/procedures/design/design.md`, "The craft floor"';
const craftFloorSections: readonly { path: string; name: string; start: string; end: string }[] = [
  {
    path: 'design/pick.md',
    name: 'The direction round',
    start: '**The direction round.**',
    end: '**A child of a whole-app epic.**',
  },
  { path: 'design/pick.md', name: '`generate`', start: '**`generate`.**', end: '## The fallback of the pick' },
  { path: 'design/extract.md', name: 'The extract pass', start: '## The extract pass', end: '## The diff test' },
  {
    path: 'ui/ui.md',
    name: 'step 3, a whole web screen',
    start: '**A whole web screen on the `impeccable` path.**',
    end: '**A smaller web change.**',
  },
  {
    path: 'ui/ui.md',
    name: 'step 3, a smaller web change',
    start: '**A smaller web change.**',
    end: '**The hand-built path.**',
  },
  {
    path: 'ui/ui.md',
    name: 'step 3, the hand-built path',
    start: '**The hand-built path.**',
    end: '**The variant of today.**',
  },
  { path: 'ui/ui.md', name: 'step 5', start: '5. **The check.**', end: '6. **The live opening.**' },
  {
    path: 'ui/visual-world.md',
    name: 'Step 3, web and mobile',
    start: '**Step 3, web and mobile.**',
    end: '**Step 3, the hand-built form**',
  },
  {
    path: 'ui/visual-world.md',
    name: 'Step 3, the hand-built form',
    start: '**Step 3, the hand-built form**',
    end: '**Step 7.**',
  },
  { path: 'ui/whole-app.md', name: 'The skeleton', start: '**The skeleton.**', end: '**The record.**' },
  { path: 'design/build.md', name: 'The build tasks', start: '## The build tasks', end: '## The finish review' },
];

export function checkCraftFloor(files: ReadonlyMap<string, string>): string[] {
  const procedures = 'plugins/celetis/references/procedures/';
  const errors: string[] = [];
  const say = (path: string, text: string) => errors.push(`verify: craft floor: ${procedures}${path}: ${text}`);
  for (const { path, name, start, end } of craftFloorSections) {
    const text = files.get(procedures + path) ?? '';
    const from = text.indexOf(start);
    const to = text.indexOf(end, from + start.length);
    if (from < 0 || to < 0) say(path, `the section "${name}" is missing (${start} to ${end})`);
    else if (!text.slice(from, to).includes(craftFloorCitation))
      say(path, `the section "${name}" does not cite ${craftFloorCitation}`);
  }
  const design = files.get(`${procedures}design/design.md`) ?? '';
  const table = /^## The lane points\n([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(design)?.[1];
  if (!table) say('design/design.md', 'the section "The lane points" is missing');
  for (const row of table?.split('\n').filter((line) => /^\| (?!---|Lane point \|)/.test(line)) ?? []) {
    const [, point, command] = row.split('|');
    const named = /`generate`|concept-seed|hand-built/.exec(command ?? '')?.[0];
    if (named && !row.includes('"The craft floor"'))
      say(
        'design/design.md',
        `"The lane points", the row "${point?.trim()}": its command names ${named}, and the row does not cite "The craft floor"`,
      );
  }
  return errors;
}
