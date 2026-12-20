import { expect, test } from 'bun:test';
import { shownStage } from './stages.ts';

const at = (...counts: number[]) => counts.map((count, index) => ({ key: String(index), count }));

test.each([
  ['the pressed stage, also when it is empty', at(2, 0, 1), '1', '1'],
  ['the first stage with a card, with no press', at(0, 3, 1), null, '1'],
  ['the first stage with a card, when the pressed stage is gone', at(0, 0, 4), 'hold', '2'],
  ['the first stage, when each stage is empty', at(0, 0), null, '0'],
  ['no stage, with an empty list', [], '0', null],
])('shows %s', (_name, stages, pressed, shown) => {
  expect(shownStage(stages, pressed)).toBe(shown);
});
