// PROTOTYPE, throwaway (#530): the output of `celetis update` in each variant. Run: bun engine/update-output.prototype.ts
import { createHash } from 'node:crypto';
import { styleText } from 'node:util';
import { line, short } from './lib/update/updater.ts';

const bold = (text: string) => styleText('bold', text);
const dim = (text: string) => styleText('dim', text);
const green = (text: string) => styleText('green', text);
const red = (text: string) => styleText('red', text);
const yellow = (text: string) => styleText('yellow', text);

const source = 'https://github.com/ddinkov10/celetis.git';
const installed = '4f14cd459782fdf5f9c4b77adc43334c3198fc8f';
const target = '784b0669f4d4dafcb29cfd77ef94e0305284309c';
const integrity = `sha512-${createHash('sha512').update('example package celetis-4.1.0.tgz').digest('base64')}`;

const releaseTitles = [
  'feat(update): an update names what the project needs (#480)',
  'fix(board): keep the Fold mark whole with the status dot and add the plugin icon (#529)',
  'feat(landing): a change that lands on main also reaches its marked branches (#521)',
  'feat(board): use the Fold icon for Celetis (#528)',
  'fix(setup): setup check keeps a valid converted config when hosts are unknown (#525)',
  'feat(land): land a long-lived branch with one command (#520)',
  'fix(setup): stop while a retired ignore line hides old files (#526)',
  'feat(intake): the start folder proposes the base of a new issue (#522)',
  'fix(worktree): the shell returns to the checkout before EnterWorktree (#527)',
  'feat(release): ship the root README with a Get started section in the npm package (#523)',
  'feat(setup): end setup with the next step (#524)',
  'feat(worktree): start, follow, and land a lane on the base that its issue names (#519)',
];
const branchTitles = releaseTitles.slice(0, 3);
const compare = (from: string, to: string) => `https://github.com/ddinkov10/celetis/compare/${from}...${to}`;

const parse = (title: string) => {
  const match = /^(\w+)(?:\(([^)]*)\))?(!)?: (.*)$/.exec(title);
  return match ? { type: match[1], scope: match[2] ?? '', breaking: !!match[3], text: match[4] } : { type: 'other', scope: '', breaking: false, text: title };
};
const plain = (title: string) => {
  const { scope, text } = parse(title);
  return scope ? `${scope}: ${text}` : text;
};

type Scenario = { name: string; from: string; to: string; titles: string[]; release: boolean };
const releaseUpdate: Scenario = { name: 'a machine on releases, an update is available', from: 'v4.0.0', to: 'v4.1.0', titles: releaseTitles, release: true };
const branchUpdate: Scenario = { name: 'this repository on main, an update is available', from: 'main', to: 'main', titles: branchTitles, release: false };

const header = (text: string) => console.log(`\n${dim(`--- ${text} ---`)}`);
const prompt = (text: string) => console.log(`${text} ${dim('(prototype: no answer is read)')}`);

function today() {
  header(releaseUpdate.name);
  prompt(`Update Celetis to ${bold(`v4.1.0 ${target} ${integrity}`)}? Sessions keep running. [Y/n]`);
  header(branchUpdate.name);
  prompt(`Update Celetis to ${bold(short(target))}? Sessions keep running. [Y/n]`);
  header('after the answer yes');
  console.log(`Updating ${green('✓')} claude ${green('✓')} engine`);
  console.log(`${green('Updated.')} Open a fresh session to use the new skills.`);
  header('each part is at its target');
  console.log(`${green('✓')} Celetis is up to date (v4.1.0 ${target} ${integrity}).`);
  console.log(`${green('✓')} Celetis is up to date (${short(target)}).`);
  header('a failure');
  console.log(`Updating ${green('✓')} claude ${red('✗')} engine`);
  console.log(red('update: engine: npm install failed (exit 1)'));
  console.log('update: completed: claude');
  console.log('update: incomplete: engine');
  console.log(`update: failed part now: ${line({ part: 'engine', root: '/Users/me/.celetis/engine', source, ref: 'refs/tags/v4.0.0', to: 'refs/tags/v4.1.0', installed, target }).trimStart()}`);
}

const groups: [string, (t: ReturnType<typeof parse>) => boolean][] = [
  ['Breaking changes', (t) => t.breaking],
  ['New features', (t) => !t.breaking && t.type === 'feat'],
  ['Fixes', (t) => !t.breaking && t.type === 'fix'],
  ['Other changes', (t) => !t.breaking && t.type !== 'feat' && t.type !== 'fix'],
];

function changelog() {
  for (const scenario of [releaseUpdate, branchUpdate]) {
    header(scenario.name);
    console.log(
      scenario.release
        ? `${bold('Celetis v4.1.0 is available.')} You have v4.0.0. It has ${scenario.titles.length} changes:`
        : `${bold(`main has ${scenario.titles.length} new changes:`)}`,
    );
    for (const [name, test] of groups) {
      const entries = scenario.titles.map(parse).filter(test);
      if (!entries.length) continue;
      console.log(`\n  ${bold(name)}`);
      for (const entry of entries) console.log(`  • ${entry.scope ? `${entry.scope}: ` : ''}${entry.text}`);
    }
    console.log('');
    prompt(`Update now? Sessions keep running. [Y/n]`);
  }
  header('after the answer yes');
  console.log(`Updating the Claude Code plugin... ${green('done')}`);
  console.log(`Updating the engine... ${green('done')}`);
  console.log(`${green('✓ Celetis is now v4.1.0.')} Open a fresh session to use the new skills.`);
  header('each part is at its target');
  console.log(`${green('✓')} Celetis is up to date (v4.1.0).`);
  console.log(`${green('✓')} Celetis is up to date (main, no new changes).`);
  header('a failure');
  console.log(`Updating the Claude Code plugin... ${green('done')}`);
  console.log(`Updating the engine... ${red('failed')}`);
  console.log('');
  console.log(`${red('The update stopped.')} npm install failed (exit 1).`);
  console.log('  The Claude Code plugin is now v4.1.0.');
  console.log('  The engine is still v4.0.0.');
  console.log(`Run ${bold('celetis update')} again to finish. The plugin is not changed again.`);
}

function summary() {
  for (const scenario of [releaseUpdate, branchUpdate]) {
    header(scenario.name);
    console.log(bold('An update of Celetis is available:'));
    const rows = scenario.release
      ? [['engine', 'v4.0.0 → v4.1.0'], ['Claude Code plugin', 'v4.0.0 → v4.1.0']]
      : [['engine', `main, ${scenario.titles.length} new changes`], ['Claude Code plugin', `main, ${scenario.titles.length} new changes`]];
    for (const [part, change] of rows) console.log(`  ${part.padEnd(20)}${change}`);
    const shown = scenario.titles.slice(0, 5);
    console.log(`\n${scenario.titles.length} changes, the newest first:`);
    for (const title of shown) console.log(`  • ${plain(title)}`);
    const rest = scenario.titles.length - shown.length;
    const link = scenario.release ? compare('v4.0.0', 'v4.1.0') : compare(short(installed), 'main');
    if (rest > 0) console.log(`  and ${rest} more: ${link}`);
    console.log('');
    prompt(`Update Celetis to ${bold(scenario.release ? 'v4.1.0' : 'the newest main')}? Sessions keep running. [Y/n]`);
  }
  header('after the answer yes');
  console.log(`Updating ${green('✓')} Claude Code plugin ${green('✓')} engine`);
  console.log(`${green('Updated to v4.1.0.')} Open a fresh session to use the new skills.`);
  header('each part is at its target');
  console.log(`${green('✓')} Celetis is up to date: v4.1.0.`);
  console.log(`${green('✓')} Celetis is up to date: the newest main.`);
  header('a failure');
  console.log(`Updating ${green('✓')} Claude Code plugin ${red('✗')} engine`);
  console.log(`${red('update: the engine did not update:')} npm install failed (exit 1)`);
  console.log(`  ${'Claude Code plugin'.padEnd(20)}v4.1.0 ${green('updated')}`);
  console.log(`  ${'engine'.padEnd(20)}v4.0.0 ${yellow('not updated')}`);
  console.log(`Run ${bold('celetis update')} again. A part that is already updated is skipped.`);
}

function quiet() {
  for (const scenario of [releaseUpdate, branchUpdate]) {
    header(scenario.name);
    const shown = scenario.titles.slice(0, 3);
    const link = scenario.release ? compare('v4.0.0', 'v4.1.0') : compare(short(installed), 'main');
    console.log(
      scenario.release
        ? `Celetis ${bold('v4.1.0')} is available (you have v4.0.0), with ${scenario.titles.length} changes, for example:`
        : `main has ${bold(`${scenario.titles.length} new changes`)}:`,
    );
    for (const title of shown) console.log(`  ${plain(title)}`);
    if (scenario.titles.length > shown.length) console.log(`  ${dim(`all changes: ${link}`)}`);
    prompt(`Update now? Sessions keep running. [Y/n]`);
  }
  header('after the answer yes');
  console.log(`${green('✓')} Updated to v4.1.0. Open a fresh session to use the new skills.`);
  header('each part is at its target');
  console.log(`${green('✓')} Up to date (v4.1.0).`);
  console.log(`${green('✓')} Up to date (main).`);
  header('a failure');
  console.log(`${red('✗')} The engine did not update: npm install failed (exit 1). The Claude Code plugin is at v4.1.0.`);
  console.log(`  Run ${bold('celetis update')} again to finish.`);
}

const variants: [string, string, string, () => void][] = [
  ['0', 'Today', 'the trunk', today],
  ['1', 'Changelog', 'density: high, the whole list grouped by kind', changelog],
  ['2', 'Summary', 'density: medium, one row per part and the 5 newest changes', summary],
  ['3', 'Quiet', 'density: low, one sentence and 3 changes', quiet],
];
const only = process.argv[2];
for (const [key, name, axis, show] of variants.filter(([key]) => only === undefined || key === only)) {
  console.log(`\n${bold(`${key} · ${name}: ${axis}`)}`);
  show();
}
