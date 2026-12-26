import { expect, test } from 'bun:test';
import { captureLine } from './captures.ts';

const repository = 'https://github.com/example/project';
const line = (alt: string, name: string) => captureLine(repository, 'abc123', { alt, name, path: `1/0f/${name}` });

test('an image gives an image link to its commit', () => {
  expect(line('board', 'a.png')).toBe(`![board](${repository}/blob/abc123/1/0f/a.png?raw=true)`);
  expect(line('board', 'a.WebP')).toStartWith('![board](');
});

test('another file gives a plain link', () => {
  expect(line('clip', 'clip.MP4')).toBe(`[clip](${repository}/blob/abc123/1/0f/clip.MP4?raw=true)`);
});

test('the alt text and the name cannot end the link', () => {
  expect(line('a] (b)\nc', 'x (1) #2.png')).toBe(
    `![a\\] \\(b\\) c](${repository}/blob/abc123/1/0f/x%20%281%29%20%232.png?raw=true)`,
  );
});
