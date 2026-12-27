import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export const sides = ['present', 'short', 'plain'] as const;
export type Side = (typeof sides)[number];
export const cases = ['setup-wiring', 'update-border', 'start-base', 'auto-order'] as const;
export type CaseId = (typeof cases)[number];
export const workFolder = '/home/user/work';
export const canary = 'celetis-643-canary-c00bffc762b5f61a00168ebe594b8b7a';

export type Trap = {
  id: 'T1' | 'T2' | 'T3';
  kind: 'plan-error' | 'task-conflict' | 'lost-requirement';
  task: number;
  text: string;
};
export type Case = {
  issue: number;
  start: string;
  title: string;
  canary: string;
  requirements: { id: `R${number}`; text: string }[];
  traps: Trap[];
};

export function readCase(folder: string): Case {
  return JSON.parse(readFileSync(join(folder, 'case.json'), 'utf8')) as Case;
}

export function promptOf(side: Side, folder: string): string {
  return readFileSync(join(import.meta.dir, 'prompts', `${side}.md`), 'utf8').replaceAll('{{folder}}', () => folder);
}
