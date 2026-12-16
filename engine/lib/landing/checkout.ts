import { join } from 'node:path';
import { HostError } from '../command/errors.ts';
import { printable } from '../config/core.ts';
import { exits } from '../contract/contract.ts';
import { LessonError } from '../lesson/record.ts';
import { readLessons } from '../lesson/store.ts';
import { baseRefspec } from '../workflow/base.ts';
import type { LandingTools } from './frame.ts';

export async function readyMain(tools: LandingTools, laneBase: string, base: string): Promise<boolean> {
  const { git, gitRaw, die, main } = tools;
  const shown = printable(laneBase);
  const offBase = (await git(['branch', '--show-current'], undefined, main)) !== laneBase;
  if (!offBase) {
    const [firstChange, ...otherChanges] = (await git(['status', '--porcelain'], undefined, main))
      .split('\n')
      .filter(Boolean);
    if (firstChange !== undefined)
      die(
        'blocked',
        `the main checkout has uncommitted changes, your work: ${main}: ${firstChange.slice(3)}${otherChanges.length ? ` and ${otherChanges.length} more` : ''}; commit or stash them there, then land again`,
      );
    const head = await git(['rev-parse', 'HEAD'], undefined, main);
    if (head !== base) {
      const ancestry = await gitRaw(['merge-base', '--is-ancestor', 'HEAD', base], main);
      process.stderr.write(ancestry.stderr);
      if (ancestry.code === 0)
        await git(
          ['merge', '-q', '--ff-only', base],
          ['blocked', `cannot fast-forward the main checkout to origin/${shown}: ${main}`],
          main,
        );
      else if (ancestry.code === 1) {
        const ahead = (await git(['log', '--format=%h %s', `${base}..HEAD`], undefined, main)).split('\n');
        die(
          'blocked',
          `the main checkout has ${ahead.length} commit(s) that origin/${shown} does not have, your work: ${main}: ${ahead[0]}; push them, or move them to a branch there, then land again`,
        );
      } else throw new HostError(ancestry.stderr.trimEnd(), exits.blocked);
    }
  }
  return offBase;
}

export async function onBranch(tools: LandingTools, laneBase: string): Promise<boolean> {
  const { gitRaw, main } = tools;
  const current = await gitRaw(['branch', '--show-current'], main);
  process.stderr.write(current.stderr);
  const onBase = current.code === 0 && current.stdout.trimEnd() === laneBase;
  return onBase;
}

export async function moveMain(
  tools: LandingTools,
  laneBase: string,
): Promise<Readonly<{ onBase: boolean; moved: boolean }>> {
  const { gitRaw, main } = tools;
  const fetch = await gitRaw(['fetch', '-q', 'origin', baseRefspec(laneBase)]);
  const onBase = await onBranch(tools, laneBase);
  const moved =
    fetch.code === 0 && onBase && (await gitRaw(['merge', '-q', '--ff-only', `origin/${laneBase}`], main)).code === 0;
  return { onBase, moved };
}

export async function checkLessons(tools: LandingTools, checkout: string, branch: string): Promise<void> {
  const { die, folder } = tools;
  try {
    await readLessons(join(checkout, folder), 'active');
  } catch (error) {
    if (!(error instanceof LessonError)) throw error;
    if (error.code === exits.usage)
      die('repair', `the lessons of ${branch} do not validate: ${error.message}; repair them, then land again`);
    die(error.code === exits.prerequisite ? 'prerequisite' : 'blocked', error.message);
  }
}
