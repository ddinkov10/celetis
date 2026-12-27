import { expect, test } from 'bun:test';
import { captureLine, isImage } from './captures.ts';

const repository = 'https://github.com/example/project';
const line = (alt: string, name: string) => captureLine(repository, 'abc123', { alt, path: `1/0f/${name}` });

test('each file gives a plain link to its commit, also an image', () => {
  expect(line('board', 'a.png')).toBe(`[board](${repository}/blob/abc123/1/0f/a.png?raw=true)`);
  expect(line('clip', 'clip.MP4')).toBe(`[clip](${repository}/blob/abc123/1/0f/clip.MP4?raw=true)`);
});

test('an image has a known extension in any letter case', () => {
  expect(['a.png', 'a.JPG', 'a.WebP'].every(isImage)).toBe(true);
  expect(['clip.MP4', 'png'].some(isImage)).toBe(false);
});

test('the alt text and the name cannot end the link', () => {
  expect(line('a] (b)\nc', 'x (1) #2.png')).toBe(
    `[a\\] \\(b\\) c](${repository}/blob/abc123/1/0f/x%20%281%29%20%232.png?raw=true)`,
  );
});
