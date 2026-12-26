import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { expect, test } from '../../engine/node_modules/@playwright/test/index.js';

const shell = join(import.meta.dirname, '../../plugins/celetis/skills/prototype/logic-demo.html');
let folder = '';
test.beforeAll(() => {
  folder = mkdtempSync(join(tmpdir(), 'celetis-demo-'));
});
test.afterAll(() => rmSync(folder, { recursive: true, force: true }));

function demoUrl(name: string, modules: string, config: string): string {
  const fill = (html: string, slot: string, part: string, text: string) => {
    const [open, close] = [`<!-- slot: ${slot} -->`, `<!-- end of slot: ${slot} -->`];
    const [from, to] = [html.indexOf(open) + open.length, html.indexOf(close)];
    return `${html.slice(0, from)}\n<script data-part="${part}">\n${text}\n</script>\n${html.slice(to)}`;
  };
  const file = join(folder, `${name}.html`);
  writeFileSync(
    file,
    fill(fill(readFileSync(shell, 'utf8'), 'modules', 'module', modules), 'config', 'config', config),
  );
  return pathToFileURL(file).href;
}

const parts = `events: [['SAVE', 'Save pressed'], ['DONE', 'Save done']], guardText: {}, guardReasons: {}, rules: []`;
const saving = `{ meta: { stage: 'Saving the file', kind: 'run' }, on: { DONE: 'saved' } }`;
const machine = (inner: string) => `XState.setup({}).createMachine({ id: 'save', initial: 'idle', context: {}, states: {
  idle: { meta: { stage: 'Idle', kind: 'idle' }, on: { SAVE: 'saving' } },
  saving: ${inner},
  saved: { meta: { stage: 'Saved', kind: 'ok' } },
} })`;
const demo = (scenarios: string) =>
  `const DEMO = { title: 'Save', subtitle: 'S', freeStory: 'F', groups: {}, about: 'A', scenarios: [${scenarios}] };`;

const compare = () =>
  demoUrl(
    'compare',
    `function TodayModule() { return { machine: ${machine(saving)}, ${parts}, fields: [] }; }
     function ProposedModule() { return { machine: ${machine(`{ initial: 'a', states: { a: { meta: { stage: 'Writing', kind: 'run' }, on: { DONE: '#save.saved' } } } }`)}, ${parts}, fields: [] }; }`,
    `const FLOWS = [{ key: 'today', name: 'Today', module: TodayModule }, { key: 'proposed', name: 'Proposed', module: ProposedModule }];
     ${demo(`{ key: 'save', tab: 'Save', kind: 'happy', story: 'S', actions: ['save'] }`)}`,
  );

const shipped = pathToFileURL(shell).href;

test('the diagram marks a state that is a leaf in one flow and compound in the other', async ({ page }) => {
  await page.goto(`${compare()}#scenario=save&step=1`);
  await expect(page.locator('#canvas').getByText('You are here', { exact: true })).toBeVisible();
  await page.locator('input[name="view"][value="today"]').check({ force: true });
  const group = page.locator('#canvas [data-group="saving"]');
  await expect(group).toBeVisible();
  await expect(page.locator('#canvas').getByText('You are here', { exact: true })).toBeVisible();
  await expect(page.locator('#canvas').getByText('Saving the file', { exact: true })).toBeVisible();
});

test('a field that throws gives the notice of a demo that cannot run', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  await page.goto(
    demoUrl(
      'throws',
      `function SaveModule() { return { machine: ${machine(saving)}, ${parts}, fields: [{ id: 'deep', label: 'Deep', value: (s) => s.context.a.b }] }; }`,
      `const FLOWS = [{ key: 'save', name: 'Save', module: SaveModule }]; ${demo('')}`,
    ),
  );
  await expect(page.locator('#notice')).toContainText('This demo cannot run');
  await expect(page.locator('#notice')).toContainText('the field "deep"');
  expect(errors).toEqual([]);
});

for (const key of ['Alt+ArrowLeft', 'Control+ArrowLeft', 'Meta+ArrowLeft'])
  test(`a scenario tab leaves ${key} to the browser`, async ({ page }) => {
    await page.goto(`${shipped}#scenario=second-factor`);
    await page.locator('#tab-second-factor').focus();
    await page.keyboard.press(key);
    await expect(page.locator('#tab-second-factor')).toHaveAttribute('aria-selected', 'true');
  });

test('a link to another scenario at the same step is announced', async ({ page }) => {
  await page.goto(`${shipped}#scenario=sign-in&step=3`);
  await expect(page.locator('#live')).toHaveText('Step 3: Tokens received. Now: Signed in.');
  await page.evaluate("location.hash = '#scenario=second-factor&step=3'");
  await expect(page.locator('#tab-second-factor')).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#live')).toHaveText('Step 3: Second factor requested. Now: Waiting for the code.');
});

test('the names for Kotlin and Swift are valid when an id holds a hyphen or starts with a digit', async ({ page }) => {
  const named = (id: string, state: string) =>
    `{ machine: XState.setup({}).createMachine({ id: '${id}', initial: '${state}', context: {}, states: {
      '${state}': { meta: { stage: 'Open', kind: 'idle' }, on: { SAVE: 'saved' } }, saved: { meta: { stage: 'Saved', kind: 'ok' } } } }), ${parts}, fields: [] }`;
  await page.goto(
    demoUrl(
      'names',
      `function HyphenModule() { return ${named('sign-in', 'browser-open')}; }
       function DigitModule() { return ${named('2fa', '2nd-code')}; }`,
      `const FLOWS = [{ key: 'today', name: 'Today', module: HyphenModule }, { key: 'proposed', name: 'Proposed', module: DigitModule }];
       ${demo('').replace("title: 'Save'", "title: 'Save', names: ['kotlin', 'swift']")}`,
    ),
  );
  const text = page.locator('body');
  for (const name of ['SignInState', 'BROWSER_OPEN', 'browserOpen', '_2faState', '_2ND_CODE', '_2ndCode'])
    await expect(text).toContainText(name);
});

test('a rule that throws gives the notice of a demo that cannot run', async ({ page }) => {
  await page.goto(
    demoUrl(
      'rule',
      `function SaveModule() { return { machine: ${machine(saving)}, ${parts.replace('rules: []', "rules: [{ id: 'saved-once', text: 'R', check: (s) => s.context.a.b }]")}, fields: [] }; }`,
      `const FLOWS = [{ key: 'save', name: 'Save', module: SaveModule }]; ${demo('')}`,
    ),
  );
  await expect(page.locator('#notice')).toContainText('the rule "saved-once" failed');
});

test('the group box of the current state keeps a long stage apart from its mark', async ({ page }) => {
  const stage = 'Saving the file to the shared folder of the whole team before the next review starts';
  await page.goto(`${withStage('long', stage)}#scenario=save&step=1`);
  await page.locator('input[name="view"][value="today"]').check({ force: true });
  const group = page.locator('#canvas [data-group="saving"]');
  const mark = await group.getByText('You are here', { exact: true }).boundingBox();
  const name = await group.getByText(/^Saving the file.*…$/).boundingBox();
  expect(name && mark && name.x + name.width <= mark.x).toBe(true);
});

function withStage(name: string, stage: string): string {
  const file = join(folder, `${name}.html`);
  writeFileSync(file, readFileSync(new URL(compare()), 'utf8').replaceAll('Saving the file', stage));
  return pathToFileURL(file).href;
}

test('a long single word keeps its name apart from the mark', async ({ page }) => {
  await page.goto(`${withStage('one-word', 'Synchronisierungsbenachrichtigungseinstellungen')}#scenario=save&step=1`);
  await page.locator('input[name="view"][value="today"]').check({ force: true });
  const group = page.locator('#canvas [data-group="saving"]');
  const box = await group.locator('rect').first().boundingBox();
  const name = await group.locator('text').first().boundingBox();
  const mark = await group.getByText('You are here', { exact: true }).boundingBox();
  expect(box && name && mark && name.x + name.width <= mark.x).toBe(true);
  expect(box && name && name.x + name.width <= box.x + box.width).toBe(true);
});

test('a long stage name stays inside its group box when no mark is shown', async ({ page }) => {
  await page.goto(`${withStage('no-mark', 'Gegenzeichnungsberechtigungsprüfung läuft')}#scenario=save&step=0`);
  await page.locator('input[name="view"][value="today"]').check({ force: true });
  const group = page.locator('#canvas [data-group="saving"]');
  const box = await group.locator('rect').first().boundingBox();
  const name = await group.locator('text').first().boundingBox();
  expect(box && name && name.x + name.width <= box.x + box.width).toBe(true);
});

const CJK_STAGE = '正在将文件保存到整个团队的共享文件夹中请稍候';
const CYRILLIC_STAGE = 'ИЗЧАКВАНЕ НА ПОТВЪРЖДЕНИЕ ОТ ЦЕЛИЯ ЕКИП';
for (const [label, stage] of [
  ['cjk', CJK_STAGE],
  ['cyrillic-caps', CYRILLIC_STAGE],
  ['cyrillic-wide', 'жшщюфмы'.repeat(6)],
  ['emoji', '🚀'.repeat(30)],
  ['emoji-selector', '❤️'.repeat(30)],
  ['text-symbol', '☀™'.repeat(20)],
] as const)
  for (const step of [0, 1]) {
    test(`a long ${label} stage at step ${step} stays inside its group box and apart from the mark`, async ({
      page,
    }) => {
      await page.goto(`${withStage(`${label}-${step}`, stage)}#scenario=save&step=${step}`);
      await page.locator('input[name="view"][value="today"]').check({ force: true });
      const group = page.locator('#canvas [data-group="saving"]');
      const box = await group.locator('rect').first().boundingBox();
      const name = await group.locator('text').first().boundingBox();
      expect(box && name && name.x + name.width <= box.x + box.width).toBe(true);
      if (step === 1) {
        const mark = await group.getByText('You are here', { exact: true }).boundingBox();
        expect(mark && name && name.x + name.width <= mark.x).toBe(true);
      }
    });
  }
test('an underscore in a state id and a leading digit in an event name keep valid Kotlin and Swift names', async ({
  page,
}) => {
  await page.goto(
    demoUrl(
      'underscore-digit',
      `function UnderscoreModule() { return { machine: XState.setup({}).createMachine({ id: 'sign-in', initial: 'idle', context: {}, states: {
        idle: { meta: { stage: 'Idle', kind: 'idle' }, on: { SAVE: 'wait__code' } },
        wait__code: { meta: { stage: 'Waiting', kind: 'run' }, on: { '2FA_DONE': 'saved' } },
        saved: { meta: { stage: 'Saved', kind: 'ok' } } } }),
        events: [['SAVE', 'Save pressed'], ['2FA_DONE', 'Code done']], guardText: {}, guardReasons: {}, rules: [], fields: [] }; }`,
      `const FLOWS = [{ key: 'today', name: 'Today', module: UnderscoreModule }, { key: 'proposed', name: 'Proposed', module: UnderscoreModule }];
       ${demo('').replace("title: 'Save'", "title: 'Save', names: ['kotlin', 'swift']")}`,
    ),
  );
  const body = page.locator('body');
  for (const name of ['WAIT__CODE', '_2FA_DONE', '_2faDone']) await expect(body).toContainText(name);
  await expect(body).not.toContainText('WAIT_CODE');
});

for (const [label, wide, narrow] of [
  ['Cyrillic', 'Изчакване на код', 'Чакане на код'],
  ['trademark-sign', 'Acme® Sync™ Cloud©', 'Cloud ©®™©®'],
] as const)
  test(`a ${label} stage name that fits its group box shows whole`, async ({ page }, { project }) => {
    const stage = project.name === 'phone' ? narrow : wide;
    await page.goto(`${withStage(`${label}-fits`, stage)}#scenario=save&step=1`);
    await page.locator('input[name="view"][value="today"]').check({ force: true });
    const group = page.locator('#canvas [data-group="saving"]');
    await expect(group.getByText(stage, { exact: true })).toBeVisible();
  });

test('a demo that cannot run shows no control of the demo', async ({ page }) => {
  await page.goto(
    demoUrl(
      'no-controls',
      `function SaveModule() { return { machine: ${machine(saving)}, ${parts}, fields: [{ id: 'deep', label: 'Deep', value: (s) => s.context.a.b }] }; }`,
      `const FLOWS = [{ key: 'save', name: 'Save', module: SaveModule }]; ${demo('')}`,
    ),
  );
  await expect(page.locator('#notice')).toContainText('This demo cannot run');
  for (const id of ['#tools', '#tabs', '#bench', '#spec']) await expect(page.locator(id)).toBeHidden();
});

test('a demo that cannot run keeps a long error message inside the page', async ({ page }) => {
  await page.goto(
    demoUrl(
      'long-error',
      `function SaveModule() { return { machine: ${machine(saving)}, ${parts}, fields: [{ id: 'deep', label: 'Deep', value: () => { throw new Error('x'.repeat(300)); } }] }; }`,
      `const FLOWS = [{ key: 'save', name: 'Save', module: SaveModule }]; ${demo('')}`,
    ),
  );
  const notice = page.locator('#notice');
  await expect(notice).toContainText('the field "deep"');
  expect(await notice.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
});

test('a cut name keeps each joined emoji whole', async ({ page }) => {
  await page.goto(`${withStage('joined-emoji', '👩‍💻'.repeat(30))}#scenario=save&step=1`);
  await page.locator('input[name="view"][value="today"]').check({ force: true });
  const name = page.locator('#canvas [data-group="saving"] text').first();
  await expect(name).toHaveText(/^(👩‍💻)+…$/u);
});

test('a cut right-to-left name shows its ellipsis at the left end', async ({ page }) => {
  await page.goto(`${withStage('rtl-cut', 'חיבור הקובץ בתיקייה המשותפת של כל הצוות')}#scenario=save&step=1`);
  await page.locator('input[name="view"][value="today"]').check({ force: true });
  const name = page.locator('#canvas [data-group="saving"] text').first();
  await expect(name).toContainText('…');
  const offset = await name.evaluate((el) => {
    const at = (el.textContent ?? '').indexOf('…');
    return el.getExtentOfChar(at).x - el.getBBox().x;
  });
  expect(offset).toBeLessThan(2);
});
