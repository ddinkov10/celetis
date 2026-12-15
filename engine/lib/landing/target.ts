import { createHash } from 'node:crypto';
import type { HostSelection } from '../command/operation.ts';
import { printable } from '../config/core.ts';
import { branchLandLock, landLock, updateLandLock } from '../state/locks.ts';
import type { IssueKey } from '../tracker/key.ts';

export type IssueLanding = Readonly<{ number: IssueKey; subject: string; selection: HostSelection; from: string }>;
export type BranchLanding = Readonly<{ branch: string; remove: boolean; selection: HostSelection; from: string }>;
export type UpdateLanding = Readonly<{ update: string; selection: HostSelection; from: string }>;
export type Landing = IssueLanding | BranchLanding | UpdateLanding;
export type LandingTarget = Readonly<{ issue: IssueKey }> | Readonly<{ branch: string }> | Readonly<{ update: string }>;

const hashOf = (branch: string) => createHash('sha256').update(branch).digest('hex').slice(0, 16);

export const targetOf = (landing: Landing): LandingTarget =>
  'branch' in landing
    ? { branch: landing.branch }
    : 'update' in landing
      ? { update: landing.update }
      : { issue: landing.number };

export const shownTarget = (target: LandingTarget): string =>
  'branch' in target ? printable(target.branch) : 'update' in target ? printable(target.update) : `#${target.issue}`;

export const targetTag = (target: LandingTarget): string =>
  'branch' in target
    ? `land-${printable(target.branch)}`
    : 'update' in target
      ? `update-${printable(target.update)}`
      : landLock(target.issue);

export const targetLock = (target: LandingTarget): string =>
  'branch' in target
    ? branchLandLock(hashOf(target.branch))
    : 'update' in target
      ? updateLandLock(hashOf(target.update))
      : landLock(target.issue);

export const againCommand = (landing: Landing): string =>
  'branch' in landing
    ? `celetis land --branch ${printable(landing.branch)}${landing.remove ? ' --remove' : ''}`
    : 'update' in landing
      ? `celetis land --update ${printable(landing.update)}`
      : `celetis --agent <host> land ${landing.number}`;

export function temporaryNames(
  branch: string,
  kind: 'land' | 'update' | 'repair',
): Readonly<{ folder: string; ref: string }> {
  const hash = hashOf(branch);
  return { folder: `${kind}-${hash}`, ref: `celetis-${kind}/${hash}` };
}

export function branchArguments(argv: readonly string[]): Readonly<{ branch: string; remove: boolean }> | null {
  const at = argv.indexOf('--branch');
  const branch = argv[at + 1];
  if (at < 0 || branch === undefined || branch.startsWith('--')) return null;
  const rest = argv.toSpliced(at, 2);
  return rest.length === 0 || (rest.length === 1 && rest[0] === '--remove')
    ? { branch, remove: rest.length === 1 }
    : null;
}

export function updateArguments(argv: readonly string[]): string | null {
  const [flag, branch, ...rest] = argv;
  return flag === '--update' && branch !== undefined && !branch.startsWith('--') && rest.length === 0 ? branch : null;
}
