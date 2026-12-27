import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export const sides = ['present', 'short', 'plain'] as const;
export type Side = (typeof sides)[number];
export const cases = ['setup-wiring', 'update-border', 'start-base', 'auto-order'] as const;
export type CaseId = (typeof cases)[number];
export const workFolder = '/home/user/work';

export function promptOf(side: Side, folder: string): string {
  return readFileSync(join(import.meta.dir, 'prompts', `${side}.md`), 'utf8').replaceAll('{{folder}}', () => folder);
}
