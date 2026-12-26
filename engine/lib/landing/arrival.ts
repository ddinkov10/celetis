import { baseRefspec } from '../workflow/base.ts';
import { contains } from './branch/removal.ts';
import type { LandingTools } from './frame.ts';

export async function arrived(
  tools: LandingTools,
  push: Readonly<{ target: string; base: string; commit: string; unread: string; moved: string }>,
): Promise<boolean> {
  const { git, die } = tools;
  const { target, base, commit, unread, moved } = push;
  await git(['fetch', '-q', 'origin', baseRefspec(target)], ['blocked', unread]);
  const head = await git(['rev-parse', `refs/remotes/origin/${target}`]);
  if (await contains(tools, head, commit)) return true;
  if (head !== base) die('repair', moved);
  return false;
}
