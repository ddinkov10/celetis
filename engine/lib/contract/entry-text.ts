const entryPath = 'plugins/celetis/references/procedures/entry.md';
const claudePath = 'plugins/celetis/references/procedures/entry/claude.md';

export function entryParts(entry: string, claude: string): { readonly line: string; readonly contract: string } {
  function heading(title: string, after: number) {
    const index = entry.indexOf(`\n${title}\n`, after);
    if (index < 0) throw new Error(`${entryPath} needs the heading ${title} after the one before it`);
    return index;
  }

  const lineAt = heading('## The entry line', 0);
  const withoutAt = heading('## Entry without the hook', lineAt + 1);
  const contractAt = heading('## The contract', withoutAt + 1);
  if (entry.includes('\n### Claude Code\n'))
    throw new Error(`${entryPath} holds ### Claude Code; that part belongs in ${claudePath}`);
  if (!claude.startsWith('### Claude Code\n')) throw new Error(`${claudePath} needs to start with ### Claude Code`);
  const line = entry.slice(lineAt + '\n## The entry line\n'.length, withoutAt).trim();
  if (!line.startsWith('**Celetis entry.** ') || line.includes('\n'))
    throw new Error(`${entryPath}: the entry line is one line that starts with **Celetis entry.**`);
  return { line, contract: `${entry.slice(contractAt + 1).trim()}\n\n${claude.trim()}` };
}
