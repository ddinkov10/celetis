import { isLaneBranch, issueBranch } from '../workflow/workflow.ts';

export function branchName(value: string): boolean {
  if (!value || value.startsWith('-') || value === '@') return false;
  if ([...value].some((char) => char <= ' ' || char === '\x7f' || '~^:?*[\\'.includes(char))) return false;
  if (value.includes('..') || value.includes('@{')) return false;
  if (value.startsWith('/') || value.endsWith('/') || value.includes('//') || value.endsWith('.')) return false;
  return value.split('/').every((part) => !part.startsWith('.') && !part.endsWith('.lock'));
}

export const trunkName = (value: string) =>
  branchName(value) && value !== 'HEAD' && !isLaneBranch(value) && !issueBranch(value);

export function trunkOf(config: Readonly<{ trunk?: string }> | null | undefined, defaultBranch: string): string {
  return config?.trunk ?? defaultBranch;
}

export type LaneStart = { kind: 'start' } | { kind: 'refused'; line: string };

export function laneStart(
  input: Readonly<{ field: string | null; trunk: string; checkout: string; wired: boolean }>,
): LaneStart {
  const { field, trunk, checkout, wired } = input;
  const shown = checkout || 'HEAD';
  const refused = (line: string): LaneStart => ({ kind: 'refused', line });
  if (field !== null && checkout !== field)
    return refused(
      `the main checkout is on ${shown}, and the trunk is ${field}; run celetis land --branch ${shown}, then switch the main checkout to ${field}`,
    );
  if (wired) return { kind: 'start' };
  if (checkout !== trunk) return refused(`${trunk} has no wiring; land ${shown} on ${trunk} first`);
  return refused(`${trunk} has no wiring on origin; push the setup commit to origin/${trunk} first`);
}

export type SetupTrunk =
  | { kind: 'wired'; trunk: string; write: boolean }
  | { kind: 'ask'; branch: string }
  | { kind: 'refused'; line: string; exit: 'usage' | 'prerequisite' };

export function setupTrunk(
  input: Readonly<{
    branch: string;
    defaultBranch: string;
    named: string | null;
    answer: string | null;
    onOrigin: boolean;
    form: 'check' | 'write';
  }>,
): SetupTrunk {
  const { branch, defaultBranch, named, answer, onOrigin, form } = input;
  const elsewhere = (trunk: string): SetupTrunk => ({
    kind: 'refused',
    line: `the main checkout is on ${branch || 'a detached HEAD'}, not on ${trunk}; switch to ${trunk} first`,
    exit: 'prerequisite',
  });
  if (branch === '') return elsewhere(named ?? defaultBranch);
  if (named !== null) return branch === named ? { kind: 'wired', trunk: named, write: true } : elsewhere(named);
  if (branch !== defaultBranch && !trunkName(branch)) return elsewhere(defaultBranch);
  if (branch === defaultBranch && answer === null) return { kind: 'wired', trunk: defaultBranch, write: false };
  if (answer !== null && answer !== branch)
    return { kind: 'refused', line: `--trunk ${answer}: not the current branch ${branch}`, exit: 'usage' };
  if (branch !== defaultBranch && !onOrigin)
    return {
      kind: 'refused',
      line: `${branch} is not on origin; push ${branch} first, or switch to ${defaultBranch}`,
      exit: 'prerequisite',
    };
  if (answer === null) return form === 'check' ? { kind: 'ask', branch } : elsewhere(defaultBranch);
  return { kind: 'wired', trunk: branch, write: true };
}
