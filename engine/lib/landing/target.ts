import { createHash } from 'node:crypto';
import type { HostSelection } from '../command/operation.ts';
import { printable } from '../config/core.ts';
import { branchLandLock, landLock } from '../state/locks.ts';
import type { IssueKey } from '../tracker/key.ts';

export type IssueLanding = Readonly<{ number: IssueKey; subject: string; selection: HostSelection; from: string }>;
export type BranchLanding = Readonly<{ branch: string; remove: boolean; selection: HostSelection; from: string }>;
export type Landing = IssueLanding | BranchLanding;
export type LandingTarget = Readonly<{ issue: IssueKey }> | Readonly<{ branch: string }>;

const hashOf = (branch: string) => createHash('sha256').update(branch).digest('hex').slice(0, 16);

export const targetOf = (landing: Landing): LandingTarget =>
  'branch' in landing ? { branch: landing.branch } : { issue: landing.number };

export const shownTarget = (target: LandingTarget): string =>
  'branch' in target ? printable(target.branch) : `#${target.issue}`;

export const targetTag = (target: LandingTarget): string =>
  'branch' in target ? `land-${printable(target.branch)}` : landLock(target.issue);

export const targetLock = (target: LandingTarget): string =>
  'branch' in target ? branchLandLock(hashOf(target.branch)) : landLock(target.issue);

export const againCommand = (landing: Landing): string =>
  'branch' in landing
    ? `celetis land --branch ${printable(landing.branch)}${landing.remove ? ' --remove' : ''}`
    : `celetis --agent <host> land ${landing.number}`;

export function temporaryNames(branch: string): Readonly<{ folder: string; ref: string }> {
  const hash = hashOf(branch);
  return { folder: `land-${hash}`, ref: `celetis-land/${hash}` };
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
