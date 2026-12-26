import { expect, test } from 'bun:test';
import { fromHtml, textProblem, toHtml } from './text.ts';

const texts = [
  '# A\n\ntext\n',
  '\n\n  lead\n\n',
  'a <b> & &amp; "q" \'s\'\n',
  '\ttab  two  \n',
  'Жълт 😀 é\n',
  'a\u00a0b\u2028c\ufeff\n',
  '```html\n</code></pre>\n```\n',
  '',
];
test.each(texts)('a text comes back equal: %j', (text) => expect(fromHtml(toHtml(text))).toBe(text));

test('the write form', () =>
  expect(toHtml('a < b\r\nc')).toBe('<pre><code class="language-markdown">a &lt; b\nc</code></pre>'));

test('the editor adds attributes and an empty paragraph', () =>
  expect(
    fromHtml(
      '<pre class="x"><code class="hljs language-markdown" spellcheck="false">a &amp; b\n</code></pre><p class="y"></p>',
    ),
  ).toBe('a & b\n'));

test('a code block with a paragraph of a person is not exact', () => {
  const result = fromHtml(`${toHtml('# A\n')}<p>note</p>`);
  expect(result).toContain('```markdown\n# A\n```');
  expect(result).toContain('note');
});

test('a code block with an image is not exact', () => {
  const result = fromHtml(`${toHtml('# A\n')}<p><img src="https://h/i.png" alt="i"></p>`);
  expect(result).toContain('# A');
  expect(result).toContain('![i](https://h/i.png)');
});

test.each(['image-component', 'img'])('a code block beside a bare %s is not exact', (name) => {
  const result = fromHtml(`${toHtml('Spec text')}<${name} src="https://h/c.png"></${name}>`);
  expect(result).toContain('Spec text');
  expect(result).toContain('](https://h/c.png)');
});

test('an image component keeps its address', () =>
  expect(fromHtml('<image-component src="https://h/c.png"></image-component>').trim()).toBe(
    '![image](https://h/c.png)',
  ));

const IMG = '<image-component src="https://h/c.png"></image-component>';
test.each([
  [`<blockquote>${IMG}</blockquote>`, /^> !\[image\]\(https:\/\/h\/c\.png\)$/],
  [`<p>${IMG}</p>`, /^!\[image\]\(https:\/\/h\/c\.png\)$/],
  [`<ul><li>${IMG}</li></ul>`, /^- +!\[image\]\(https:\/\/h\/c\.png\)$/],
  [`<ul><li><p></p>${IMG}</li></ul>`, /^- +!\[image\]\(https:\/\/h\/c\.png\)$/],
])('an image alone in a container keeps its address: %s', (html, markdown) =>
  expect(fromHtml(html).trim()).toMatch(markdown),
);

test('an image between two paragraphs keeps its place', () =>
  expect(fromHtml(`<p>a</p>${IMG}<p>b</p>`).trim()).toBe('a\n\n![image](https://h/c.png)\n\nb'));

test.each([
  ['<h2>Title</h2><p>one<br>two</p>', /^## Title\n\none *\ntwo$/],
  [
    '<p><strong>b</strong> <em>i</em> <a href="https://h/a_b">l</a></p>',
    /^\*\*b\*\* [*_]i[*_] \[l\]\(https:\/\/h\/a_b\)$/,
  ],
  [
    '<ul data-type="taskList"><li data-checked="true"><div><p>done</p></div></li><li data-checked="false"><div><p>open</p></div></li></ul>',
    /^- +\[x\] done\n- +\[ \] open$/,
  ],
  ['<ol><li><p>a</p><ul><li><p>b</p></li></ul></li></ol>', /^1\. +a\n+ +- +b$/],
  ['<ol start="3"><li><p>a</p></li><li><p>b</p></li></ol>', /^3\. +a\n4\. +b$/],
  ['<ol start="0"><li><p>a</p></li><li><p>b</p></li></ol>', /^0\. +a\n1\. +b$/],
  ['<ol start="x"><li><p>a</p></li><li><p>b</p></li></ol>', /^1\. +a\n2\. +b$/],
  ['<ol start="1.5"><li><p>a</p></li><li><p>b</p></li></ol>', /^1\. +a\n2\. +b$/],
  ['<blockquote><p>q</p></blockquote>', /^> q$/],
  ['<pre><code class="language-ts">a < b\n</code></pre>', /^```ts\na < b\n```$/],
  [
    '<table><tbody><tr><th><p>H</p></th><th><p>I</p></th></tr><tr><td><p>a|b</p></td><td><p>c</p></td></tr></tbody></table>',
    /^\| H \| I \|\n\| --- \| --- \|\n\| a\\\|b \| c \|$/,
  ],
  ['<p>## Human steps done</p>', /^## Human steps done$/],
  ['<x-y>text</x-y><script>bad()</script>', /^text$/],
])('HTML of a person: %s', (html, markdown) => expect(fromHtml(html).trim()).toMatch(markdown));

test.each([['a\u{0}b'], ['a\u{7}b'], [String.fromCharCode(0xd800)]])('a text that HTML cannot hold: %j', (text) =>
  expect(textProblem(text)).toContain('character'),
);

test.each(['a\tb\r\nc', 'Жълт 😀'])('a good text: %j', (text) => expect(textProblem(text)).toBeNull());
