import { expect, test } from 'bun:test';
import { ignoreLines, ignores } from './wiring.ts';

test('ignoreLines keeps the whole list at the project root of a whole-repository project', () => {
  expect(ignoreLines('')).toEqual({ project: ignores, top: [] });
});

test('ignoreLines puts only the lane line at the Git top level of a subfolder project', () => {
  expect(ignoreLines('android')).toEqual({
    project: ['.celetis/scratch/', '.celetis/lessons/_pending/', '.celetis.local.yaml', '..celetis.local.yaml.*'],
    top: ['.claude/worktrees/'],
  });
});
