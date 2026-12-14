import { createDocument, type DominoElement } from '@mixmark-io/domino';
import TurndownService from 'turndown';

const element = 1;
const text = 3;
const mediaSelector = 'img, video, iframe, image-component';

const escapeHtml = (value: string): string =>
  value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

export function toHtml(markdown: string): string {
  return `<pre><code class="language-markdown">${escapeHtml(markdown.replace(/\r\n?/g, '\n'))}</code></pre>`;
}

const allowedControls = new Set([9, 10, 13]);

const cannotHold = (code: number): boolean =>
  (code < 32 && !allowedControls.has(code)) || code === 0xfffe || code === 0xffff;

export function textProblem(value: string): string | null {
  for (const character of value) {
    const code = character.codePointAt(0) ?? 0;
    if (cannotHold(code))
      return `the text has a character that HTML cannot hold: U+${code.toString(16).toUpperCase().padStart(4, '0')}`;
  }
  if (!value.isWellFormed()) return 'the text has a character that HTML cannot hold: a lone surrogate';
  return null;
}

const isExactBlock = (node: DominoElement): boolean => {
  if (node.nodeType !== element || node.nodeName !== 'PRE') return false;
  const children = Array.from(node.childNodes).filter((child) => child.nodeType === element);
  const code = children[0];
  return children.length === 1 && code?.nodeName === 'CODE' && code.classList.contains('language-markdown');
};

const isBlank = (node: DominoElement): boolean =>
  node.nodeType === text
    ? (node.textContent ?? '').trim() === ''
    : node.nodeType !== element ||
      ((node.textContent ?? '').trim() === '' && node.querySelector(mediaSelector) === null);

const imageOf = (node: DominoElement): string => `![image](${node.getAttribute('src') ?? ''})`;

const converter = new TurndownService({
  headingStyle: 'atx',
  codeBlockStyle: 'fenced',
  bulletListMarker: '-',
  blankReplacement: (_content, node) => {
    const blank = node as unknown as DominoElement;
    if (blank.nodeName === 'IMAGE-COMPONENT') return imageOf(blank);
    return (node as unknown as { isBlock: boolean }).isBlock ? '\n\n' : '';
  },
});
converter.escape = (value) => value;
converter.remove(['script', 'style']);
converter.addRule('imageComponent', {
  filter: (node) => node.nodeName === 'IMAGE-COMPONENT',
  replacement: (_content, node) => imageOf(node as unknown as DominoElement),
});
converter.addRule('listItem', {
  filter: 'li',
  replacement: (content, node) => {
    const parent = node.parentNode;
    const start = parent?.getAttribute('start') ?? '';
    const first = /^-?\d+$/.test(start) ? Number(start) : 1;
    const index = Array.prototype.indexOf.call(parent?.children ?? [], node);
    const prefix = parent?.nodeName === 'OL' ? `${first + index}.  ` : '-   ';
    const body = content
      .replace(/^\n+/, '')
      .replace(/\n+$/, '\n')
      .replace(/\n(?!\n|$)/g, '\n    ');
    return `${prefix}${body}${node.nextSibling && !body.endsWith('\n') ? '\n' : ''}`;
  },
});
converter.addRule('taskItem', {
  filter: (node) => node.nodeName === 'LI' && node.hasAttribute('data-checked'),
  replacement: (content, node) => {
    const done = node.getAttribute('data-checked') === 'true';
    const body = content.replace(/^\n+/, '').replace(/\n+$/, '').replaceAll('\n', '\n  ');
    return `- [${done ? 'x' : ' '}] ${body}${node.nextSibling ? '\n' : ''}`;
  },
});

const cellText = (cell: DominoElement): string =>
  converter
    .turndown(cell as never)
    .trim()
    .replace(/\s*\n\s*/g, ' ')
    .replaceAll('|', '\\|');

converter.addRule('table', {
  filter: (node) => node.nodeName === 'TABLE',
  replacement: (_content, node) => {
    const rows = Array.from((node as unknown as DominoElement).querySelectorAll('tr')).map((row) =>
      Array.from(row.childNodes)
        .filter((cell) => cell.nodeType === element)
        .map(cellText),
    );
    const width = Math.max(1, ...rows.map((row) => row.length));
    const line = (cells: string[]): string =>
      `| ${Array.from({ length: width }, (_, i) => cells[i] ?? '').join(' | ')} |`;
    const [head = [], ...body] = rows;
    return `\n\n${[line(head), line(Array(width).fill('---')), ...body.map(line)].join('\n')}\n\n`;
  },
});

export function fromHtml(html: string): string {
  const body = createDocument(html).body;
  const children = Array.from(body.childNodes);
  const exact = children.filter(isExactBlock);
  const [block] = exact;
  if (block !== undefined && exact.length === 1 && children.every((child) => child === block || isBlank(child))) {
    return block.textContent ?? '';
  }
  return converter.turndown(body as never);
}
