import { posix } from 'node:path';
import { run } from '../../engine/lib/process/process.ts';
import { plugin } from './roles.ts';

const concretePath = (code: string) =>
  code.includes('/') &&
  !/[<*\s]|YYYY/.test(code) &&
  !code.startsWith('/') &&
  !/(^|\/)\.\.(\/|$)/.test(code) &&
  !code.endsWith('/') &&
  posix.extname(code) !== '';

const durableScope = (path: string) => path.endsWith('.md') && !path.startsWith('.celetis/lessons/');

export function spanPaths(files: ReadonlyMap<string, string>): ReadonlyMap<string, readonly string[]> {
  const found = new Map<string, string[]>();
  for (const [file, text] of files) {
    if (!durableScope(file)) continue;
    const paths: string[] = [];
    Bun.markdown.render(text, {
      codespan: (code) => {
        if (concretePath(code)) paths.push(code);
        return '';
      },
    });
    found.set(file, paths);
  }
  return found;
}

const linkHrefs = (text: string) => {
  const found: string[] = [];
  Bun.markdown.render(text, {
    link: (_, { href }) => {
      found.push(href);
      return '';
    },
  });
  return found;
};

const decode = (text: string) => {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
};

function durableLink(file: string, href: string, tracked: readonly string[]): boolean {
  const bare = href.replace(/[?#].*/, '');
  if (bare === '') return false;
  const target = posix.join(posix.dirname(file), decode(bare)).replace(/\/+$/, '');
  if (!bare.endsWith('/') && tracked.includes(target)) return true;
  const prefix = target === '.' ? '' : `${target}/`;
  return tracked.some((path) => path.startsWith(prefix));
}

export function checkDurableCitations(files: ReadonlyMap<string, string>, ignored: ReadonlySet<string>): string[] {
  const errors: string[] = [];
  for (const [file, paths] of spanPaths(files))
    for (const path of paths)
      if (ignored.has(path))
        errors.push(
          `verify: citation: ${file}: ${path} is in a folder that git ignores; cite a tracked file or a durable link`,
        );
  const tracked = [...files.keys()];
  for (const [file, text] of files) {
    if (!durableScope(file) || file.startsWith(plugin)) continue;
    for (const href of linkHrefs(text)) {
      if (/^[a-z][a-z0-9+.-]*:/i.test(href) || /^[#/]/.test(href)) continue;
      if (!durableLink(file, href, tracked))
        errors.push(`verify: citation: ${file}: ${href} is not a tracked file or folder`);
    }
  }
  return errors;
}

export async function ignoredFolders(root: string, paths: readonly string[]): Promise<ReadonlySet<string>> {
  if (!paths.length) return new Set();
  const folderOf = (path: string) => `${posix.dirname(path)}/`;
  const folders = [...new Set(paths.map(folderOf))];
  const listed = await run('git', ['check-ignore', '--stdin', '-z'], {
    cwd: root,
    input: folders.map((folder) => `${folder}\0`).join(''),
  });
  if (listed.code > 1) throw new Error(listed.stderr);
  const listedFolders = new Set(listed.stdout.split('\0'));
  return new Set(paths.filter((path) => listedFolders.has(folderOf(path))));
}
