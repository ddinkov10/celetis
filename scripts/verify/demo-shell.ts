import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { plugin } from './roles.ts';

const root = dirname(dirname(import.meta.dir));

const demoShellPath = `${plugin}skills/prototype/logic-demo.html`;
const demoLongLines = '<!-- Long lines start here: the fonts, the licenses, and the libraries. -->';
const demoParts: ReadonlySet<string> = new Set(['module', 'config', 'core', 'library', 'page']);
const demoMarkers = [
  '<!-- slot: modules -->',
  '<!-- end of slot: modules -->',
  '<!-- slot: config -->',
  '<!-- end of slot: config -->',
];
const demoLicenses = ['engine/node_modules/xstate/LICENSE', 'engine/board/fonts/OFL.txt'];
const urlAttributes: ReadonlySet<string> = new Set([
  'src',
  'srcset',
  'href',
  'xlink:href',
  'data',
  'action',
  'poster',
  'formaction',
  'ping',
  'background',
  'cite',
  'longdesc',
  'manifest',
  'codebase',
  'archive',
  'icon',
]);
const svgNamespace = 'http://www.w3.org/2000/svg';
function cssLoads(css: string, offset: number): { at: number; text: string }[] {
  const found: { at: number; text: string }[] = [];
  for (const token of css.matchAll(/url\(\s*(["']?)([^)]*?)\1\s*\)|"([^"]*)"|'([^']*)'|\\|@import\b/gi)) {
    const [text, , url, double, single] = token;
    const string = double ?? single;
    const local =
      url !== undefined
        ? /^(?:data:|#)/i.test(url) && !url.includes('\\')
        : string !== undefined && !/[:/\\]/.test(string);
    if (!local) found.push({ at: offset + token.index, text });
  }
  return found;
}

type Load = { line: number; text: string };

function scriptLoads(code: string): { at: number; text: string }[] {
  return [
    ...code.matchAll(
      /\b(?:https?|wss?|ftp):\/\/[^\s"'`)]*|["'`]\/\/|\b(?:XMLHttpRequest|WebSocket|EventSource|sendBeacon|importScripts|SharedWorker)\b|\b(?:fetch|import|Worker)\s*\(/gi,
    ),
  ]
    .filter((use) => use[0] !== svgNamespace)
    .map((use) => ({ at: use.index, text: use[0] }));
}

function attributeLoads(name: string, value: string): { at: number; text: string }[] {
  const loads =
    value.includes('&#') ||
    (urlAttributes.has(name) && !/^\s*(?:data:|#)/i.test(value)) ||
    (name === 'content' && /url\s*=/i.test(value)) ||
    /(?:^|[^a-z])(?:https?|wss?|ftp):|^\s*\/\//i.test(value);
  if (loads) return [{ at: 0, text: `${name}="${value}"` }];
  return name === 'style' ? cssLoads(value, 0) : [];
}

// The browser's tokenizer decides where a comment or a script ends, so the check reads the shell through HTMLRewriter.
function networkLoads(shell: string): Load[] {
  const mark = String.fromCharCode(0);
  const parts: { kind: 'attribute' | 'script' | 'style'; name: string; text: string }[] = [];
  let part = '';
  const marked = new HTMLRewriter()
    .on('*', {
      element(element) {
        element.before(`${mark}${parts.length}${mark}`);
        for (const [name, value] of element.attributes)
          parts.push({ kind: 'attribute', name: name.toLowerCase(), text: value });
      },
    })
    .on('script, style', {
      element(element) {
        part = element.tagName === 'style' ? 'style' : (element.getAttribute('data-part') ?? '');
        parts.push({ kind: element.tagName === 'style' ? 'style' : 'script', name: part, text: '' });
      },
      text(chunk) {
        const last = parts.at(-1);
        if (last && last.kind !== 'attribute') last.text += chunk.text;
      },
    })
    .transform(shell);
  const lines: number[] = [];
  for (const found of marked.matchAll(new RegExp(`${mark}(\\d+)${mark}`, 'g')))
    lines[Number(found[1])] = marked.slice(0, found.index).split('\n').length;
  const loads: Load[] = [];
  let line = 1;
  parts.forEach((p, index) => {
    line = lines[index] ?? line;
    const found =
      p.kind === 'attribute'
        ? attributeLoads(p.name, p.text)
        : p.kind === 'style'
          ? cssLoads(p.text, 0)
          : p.name === 'library'
            ? []
            : scriptLoads(p.text);
    for (const { at, text } of found) loads.push({ line: line + p.text.slice(0, at).split('\n').length - 1, text });
  });
  return loads;
}

export function checkDemoShell(texts: ReadonlyMap<string, string>): string[] {
  const shell = texts.get(demoShellPath);
  if (shell === undefined) return [`${demoShellPath}: the logic demo shell is missing; run scripts/build.ts`];
  const errors: string[] = [];
  const say = (text: string) => errors.push(`${demoShellPath}: ${text}`);
  const lineOf = (at: number) => shell.slice(0, at).split('\n').length;
  for (const marker of demoMarkers) {
    const count = shell.split(marker).length - 1;
    if (count !== 1) say(`the slot marker ${marker} is there ${count} times; it must be there once`);
  }
  for (const tag of shell.matchAll(/<script\b([^>]*)>/gi)) {
    const part = /\bdata-part="([^"]*)"/.exec(tag[1] ?? '')?.[1];
    if (!part || !demoParts.has(part))
      say(`line ${lineOf(tag.index)}: a <script> block has no data-part of ${[...demoParts].join(', ')}`);
  }
  const seen = new Set<number>();
  for (const { line, text } of networkLoads(shell).sort((x, y) => x.line - y.line)) {
    if (seen.has(line)) continue;
    seen.add(line);
    say(`line ${line}: ${text.slice(0, 80)} loads from the network; a demo loads nothing from the network`);
  }
  for (const path of demoLicenses) {
    let text = texts.get(path);
    try {
      text ??= readFileSync(join(root, path), 'utf8');
    } catch {
      say(`${path} is missing, so the check cannot find its license text`);
      continue;
    }
    if (!shell.includes(text.trimEnd())) say(`the shell does not hold the exact text of ${path}`);
  }
  const cores = [...shell.matchAll(/<script\b[^>]*\bdata-part="core"[^>]*>([\s\S]*?)<\/script>/gi)];
  const [core] = cores;
  if (cores.length !== 1 || !core) say(`the shell has ${cores.length} core blocks; it must have one`);
  else {
    const word = /\b(?:document|window|location)\b/.exec(core[1] ?? '');
    if (word) say(`the core block names ${word[0]}; the core reads no DOM and no URL`);
  }
  const lines = shell.split('\n');
  const long = lines.indexOf(demoLongLines);
  if (long < 0) say(`the line ${demoLongLines} is missing`);
  else
    lines.slice(0, long).forEach((line, at) => {
      if (line.length > 240)
        say(`line ${at + 1} has ${line.length} characters; each line before the long lines has at most 240`);
    });
  return errors;
}
