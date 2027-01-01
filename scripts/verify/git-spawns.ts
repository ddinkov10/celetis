import { type Token, tokens } from './tokens.ts';

const processStarts: ReadonlySet<string> = new Set([
  'run',
  'runProcess',
  'spawn',
  'spawnSync',
  'execFile',
  'execFileSync',
]);
const gitModule = 'engine/lib/process/git.ts';

export function checkGitSpawns(files: ReadonlyMap<string, string>): string[] {
  const errors: string[] = [];
  for (const [file, source] of files) {
    if (!/^engine\/.+\.tsx?$/.test(file) || file === gitModule) continue;
    const list = tokens(source);
    const starts = new Set(processStarts);
    for (const [index, token] of list.entries()) {
      if (token.kind !== 'word' || token.text !== 'import') continue;
      for (let at = index + 1; at < list.length && !['from', ';'].includes(list[at]?.text ?? ''); at++)
        if (list[at]?.text === 'as' && processStarts.has(list[at - 1]?.text ?? ''))
          starts.add(list[at + 1]?.text ?? '');
    }
    for (const [index, token] of list.entries()) {
      if (token.kind !== 'word') continue;
      const [open, first, second] = [list[index + 1], list[index + 2], list[index + 3]];
      const member = list[index - 1]?.text === '.' ? list[index - 2]?.text : undefined;
      const isGit = (value?: Token) => value?.kind === 'string' && value.text === 'git';
      const refused =
        (starts.has(token.text) && open?.text === '(' && (isGit(first) || (first?.text === '[' && isGit(second)))) ||
        (token.text === '$' &&
          member === 'Bun' &&
          ['string', 'template'].includes(open?.kind ?? '') &&
          open?.text.startsWith('git '));
      if (refused)
        errors.push(
          `${file}:${token.line}: Start git through ${gitModule}, not ${member ? `${member}.` : ''}${token.text}.`,
        );
    }
  }
  return errors;
}
