import { tokens } from './tokens.ts';

const boardMove = 'engine/board/page/board/move.ts';
const transitionWords = new Set(['startViewTransition', 'ViewTransition']);

export function checkBoardTransitions(files: ReadonlyMap<string, string>): string[] {
  const errors: string[] = [];
  for (const [file, source] of files) {
    if (!/^engine\/board\/page\/.+\.tsx?$/.test(file)) continue;
    for (const token of tokens(source)) {
      const isRefused =
        file === boardMove
          ? token.kind === 'word' && token.text === 'document'
          : (token.kind === 'word' || token.kind === 'string') && transitionWords.has(token.text);
      if (isRefused)
        errors.push(
          `${file}:${token.line}: The board page runs view transitions only through ${boardMove}, scoped to the board (#442).`,
        );
    }
  }
  return errors;
}
