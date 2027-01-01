import { posix } from 'node:path';
import { tokens } from './tokens.ts';

const readSide: ReadonlySet<string> = new Set(
  ['perimeter', 'requests', 'reads', 'place', 'presses', 'view', 'start', 'trends'].map(
    (name) => `engine/board/${name}.ts`,
  ),
);
const engineState: ReadonlySet<string> = new Set([
  'resolver/resolver',
  'tracker/tracker',
  'code-host/code-host',
  'github/github',
  'github/tracker',
  'github/code-host',
  'plane/plane',
  'plane/client',
  'plane/text',
  'services/services',
  'command/operation',
  'run/quota-recovery',
  'agent/usage',
  'run/step-end',
  'tracker/refresh-hints',
  'process/git',
  'workflow/workflow',
]);

export function checkImports(files: ReadonlyMap<string, string>): string[] {
  const errors: string[] = [];
  for (const [file, source] of files) {
    if (!/^engine\/(?:lib|board)\/.+\.tsx?$/.test(file)) continue;
    const list = tokens(source);
    for (const [index, token] of list.entries()) {
      if (token.kind !== 'string' || !token.text.startsWith('.')) continue;
      const [before, call, member] = [list[index - 1], list[index - 2], list[index - 3]];
      const specifier =
        (before?.kind === 'word' && ['from', 'import'].includes(before.text)) ||
        (before?.text === '(' &&
          call?.kind === 'word' &&
          ['import', 'require'].includes(call.text) &&
          member?.text !== '.');
      if (!specifier) continue;
      const target = posix.join(posix.dirname(file), token.text);
      if (posix.dirname(target) === 'engine' && ![...files.keys()].some((path) => path.startsWith(`${target}/`)))
        errors.push(
          `${file}:${token.line}: A library or board module imports the library, not a command file of engine/ (ADR-0081).`,
        );
      const state = /^engine\/lib\/(.+?)(?:\.ts)?$/.exec(target)?.[1];
      if (!state || !readSide.has(file) || !engineState.has(state)) continue;
      if (
        before?.text === '(' &&
        call?.text === 'import' &&
        !new Bun.Transpiler({ loader: 'ts' })
          .scanImports(source)
          .some((use) => use.kind === 'dynamic-import' && use.path === token.text)
      )
        continue;
      let start = index;
      while (start > 0 && !(list[start]?.kind === 'word' && ['import', 'export'].includes(list[start]?.text ?? '')))
        start--;
      if (before?.text !== '(' && list[start + 1]?.text === 'type' && list[start + 2]?.text !== 'from') continue;
      errors.push(
        `${file}:${token.line}: A read-side board module reads engine state through engine/lib/board-read/board-read.ts, not engine/lib/${state}.ts (ADR-0087).`,
      );
    }
  }
  return errors;
}
