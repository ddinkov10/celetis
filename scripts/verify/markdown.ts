export const collapse = (text: string) => text.replace(/\s+/g, ' ').trim();

export function leveledHeadings(text: string): { level: number; text: string }[] {
  const found: { level: number; text: string }[] = [];
  Bun.markdown.render(text, {
    codespan: (code) => `\`${code}\``,
    heading: (children, { level }) => {
      found.push({ level, text: collapse(children) });
      return '';
    },
  });
  return found;
}

type Node = { kind: string; children: (string | Node)[] };
type Text = { prose: string; flow: string; spans: string[]; lines: string[] };
type Block = { own: Text; lead?: Text };

const open = '\u{E000}';
const close = '\u{E001}';
export const gap = '\u{E002}';
export const spanOpen = '\u{E003}';
export const spanClose = '\u{E004}';

export function tree(text: string): Node {
  const mark = (kind: string) => (children: string) => `${open}${kind}${children}${close}`;
  const rendered = Bun.markdown.render(text, {
    paragraph: mark('p'),
    heading: mark('h'),
    list: mark('l'),
    listItem: mark('i'),
    tr: mark('r'),
    td: mark('c'),
    th: mark('c'),
    codespan: mark('s'),
    code: mark('k'),
  });
  const root: Node = { kind: 'root', children: [] };
  const stack = [root];
  for (const [token, kind] of rendered.matchAll(/\u{E000}([\s\S])|\u{E001}|[^\u{E000}\u{E001}]+/gu)) {
    const top = stack.at(-1) as Node;
    if (kind) {
      const node: Node = { kind, children: [] };
      top.children.push(node);
      stack.push(node);
    } else if (token === close) stack.pop();
    else top.children.push(token);
  }
  return root;
}

const flat = (node: Node): string =>
  node.children.map((child) => (typeof child === 'string' ? child : flat(child))).join('');

function own(node: Node, text: Text = { prose: '', flow: '', spans: [], lines: [] }): Text {
  for (const child of node.children) {
    if (typeof child === 'string') {
      text.prose += child;
      text.flow += child;
    } else if (child.kind === 's') {
      text.flow += `${spanOpen}${text.spans.push(flat(child)) - 1}${spanClose}`;
      text.prose += gap;
    } else if (child.kind === 'k') {
      text.lines.push(...flat(child).split('\n'));
      text.prose += gap;
      text.flow += gap;
    } else if (!['l', 'r', 'h'].includes(child.kind)) {
      text.prose += gap;
      text.flow += gap;
      own(child, text);
      text.prose += gap;
      text.flow += gap;
    }
  }
  return text;
}

export function blocks(container: Node, item?: Text): Block[] {
  const found: Block[] = [];
  let stray = '';
  let previous: Node | undefined;
  for (const child of container.children) {
    if (typeof child === 'string') {
      if (!item) stray += child;
      continue;
    }
    if (stray.trim()) found.push({ own: { prose: stray, flow: stray, spans: [], lines: [] } });
    stray = '';
    if (child.kind === 'l') {
      const lead = item ?? (previous?.kind === 'p' ? own(previous) : undefined);
      for (const each of child.children) {
        if (typeof each === 'string') continue;
        const text = own(each);
        found.push({ own: text, ...(lead ? { lead } : {}) }, ...blocks(each, text));
      }
    } else if (child.kind === 'r' || child.kind === 'h' || (!item && (child.kind === 'p' || child.kind === 'k')))
      found.push({ own: own(child.kind === 'k' ? { kind: 'block', children: [child] } : child) });
    previous = child;
  }
  if (stray.trim()) found.push({ own: { prose: stray, flow: stray, spans: [], lines: [] } });
  return found;
}
