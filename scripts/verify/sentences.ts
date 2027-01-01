import { posix } from 'node:path';
import { frontmatter } from '../../engine/lib/plugin/frontmatter.ts';
import { blocks, collapse, gap, spanOpen, tree } from './markdown.ts';

const sentenceLimit = 25;
const sentenceSegments = new Intl.Segmenter('en', { granularity: 'sentence' });
const spanToken = /\u{E003}(\d+)\u{E004}/gu;

type Sentence = { key: string; shown: string[]; count: number; line: number };

const sentenceScope = (path: string) =>
  path.endsWith('.md') && !path.startsWith('.celetis/lessons/') && posix.basename(path) !== 'THIRD-PARTY-NOTICES.md';

function sentences(text: string): Sentence[] {
  const source = text.replaceAll('\r\n', '\n');
  const parsed = frontmatter(source);
  const body = typeof parsed === 'string' ? source : parsed.body;
  const skipped = source.slice(0, source.length - body.length).split('\n').length - 1;
  const found: Sentence[] = [];
  let cursor = 0;
  const counted = { at: 0, line: 1 };
  const lineOf = (at: number) => {
    for (let index = counted.at; index < at; index++) if (body[index] === '\n') counted.line++;
    counted.at = at;
    return counted.line;
  };
  for (const { own: block } of blocks(tree(body))) {
    for (const piece of block.flow.split(gap)) {
      for (const { segment } of sentenceSegments.segment(collapse(piece))) {
        const tokens = segment.split(' ').filter(Boolean);
        if (!tokens.length) continue;
        const shown = tokens.map((token) =>
          token.replaceAll(spanToken, (_, index) => `\`${block.spans[Number(index)]}\``),
        );
        let line: number | undefined;
        for (const token of tokens) {
          const needle = token.includes(spanOpen) ? '`' : token;
          const at = body.indexOf(needle, cursor);
          if (at < 0) continue;
          line ??= lineOf(at);
          cursor = at + needle.length;
        }
        found.push({
          key: shown.join(' '),
          shown,
          count: tokens.filter((token) => /[\p{L}\p{N}]/u.test(token.replaceAll(spanToken, 'x'))).length,
          line: skipped + (line ?? lineOf(cursor)),
        });
      }
    }
  }
  return found;
}

export function checkSentences(files: ReadonlyMap<string, string>, base: ReadonlyMap<string, string>): string[] {
  const known = new Set<string>();
  for (const text of base.values()) for (const { key } of sentences(text)) known.add(key);
  const errors: string[] = [];
  for (const [path, text] of files) {
    if (!sentenceScope(path)) continue;
    for (const { key, shown, count, line } of sentences(text))
      if (count > sentenceLimit && !known.has(key))
        errors.push(
          `verify: sentences: ${path}:${line}: ${count} words (limit ${sentenceLimit}): ${shown.slice(0, 8).join(' ')} ...`,
        );
  }
  return errors;
}
