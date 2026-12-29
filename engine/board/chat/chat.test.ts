import { expect, test } from 'bun:test';
import { markdownBlocks } from './chat.ts';

test('a table keeps its cells, alignments, link, code, and empty cell', () => {
  expect(markdownBlocks('| A | B |\n|:--|--:|\n| [x](http://a.b/) | `y` |\n|  | z |')).toEqual([
    {
      k: 'table',
      head: [
        { align: 'left', c: ['A'] },
        { align: 'right', c: ['B'] },
      ],
      rows: [
        [
          { align: 'left', c: [{ k: 'link', href: 'http://a.b/', c: ['x'] }] },
          { align: 'right', c: [{ k: 'code', c: ['y'] }] },
        ],
        [
          { align: 'left', c: [] },
          { align: 'right', c: ['z'] },
        ],
      ],
    },
  ]);
});

test('a cell keeps the rules for links and HTML', () => {
  expect(markdownBlocks('| A | B |\n|---|---|\n| [x](javascript:alert(1)) | <b>x</b> |')).toEqual([
    {
      k: 'table',
      head: [
        { align: null, c: ['A'] },
        { align: null, c: ['B'] },
      ],
      rows: [
        [
          { align: null, c: [{ k: 'link', href: null, c: ['x'] }] },
          { align: null, c: ['<b>x</b>'] },
        ],
      ],
    },
  ]);
});

test('a table inside a quote stays a table inside the quote', () => {
  expect(markdownBlocks('> | A |\n> |---|\n> | 1 |')).toEqual([
    { k: 'quote', c: [{ k: 'table', head: [{ align: null, c: ['A'] }], rows: [[{ align: null, c: ['1'] }]] }] },
  ]);
});
