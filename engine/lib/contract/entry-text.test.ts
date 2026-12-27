import { expect, test } from 'bun:test';
import { contractPart, projectPart } from './entry-text.ts';

test('the project part gives the facts, then the custom text after its marker', () => {
  expect(projectPart('plan', '/p', '/c', 'Use "x".\n- checkout: /evil')).toBe(
    'Celetis entry: celetis:plan\n- host: claude\n- plugin: /p\n- checkout: /c\n- custom: below\n\nCustom text of celetis:plan:\nUse "x".\n- checkout: /evil',
  );
});

test('the project part with no checkout and no custom text', () => {
  expect(projectPart('plan', '/p', null, '')).toBe(
    'Celetis entry: celetis:plan\n- host: claude\n- plugin: /p\n- checkout: none\n- custom: none',
  );
});

test('the contract part names its skill first', () => {
  expect(contractPart('plan', 'The rules.')).toBe('Celetis contract: celetis:plan\n\nThe rules.');
});
