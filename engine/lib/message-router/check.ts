import { readFile, rename, rm } from 'node:fs/promises';
import { HostError } from '../command/errors.ts';
import { exits } from '../contract/contract.ts';
import { runGit } from '../process/git.ts';
import { routerSession, withLock } from '../state/state.ts';
import { type LandedEntry, mailFile } from './mail.ts';
import { noteText } from './note.ts';

async function readMail({ mail, refused }: ReturnType<typeof routerSession>): Promise<LandedEntry[] | null> {
  let text: string;
  try {
    text = await readFile(mail, 'utf8');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw error;
  }
  try {
    return mailFile.parse(JSON.parse(text)).entries;
  } catch {
    await rename(mail, refused);
    return null;
  }
}

async function laneHas(gitDir: string, commit: string): Promise<boolean> {
  const { code, stderr } = await runGit([`--git-dir=${gitDir}`, 'merge-base', '--is-ancestor', commit, 'HEAD']);
  if (code > 1) throw new HostError(`message-router: ${stderr.trimEnd()}`, exits.blocked);
  return code === 0;
}

export async function deliver(
  gitDir: string,
  session: string,
  print: (note: string) => Promise<void>,
): Promise<boolean> {
  const files = routerSession(gitDir, session);
  return withLock(files.lock, async () => {
    const entries = await readMail(files);
    if (entries === null) return false;
    const has = new Set<string>();
    for (const { commit } of entries) if (await laneHas(gitDir, commit)) has.add(commit);
    await print(noteText(entries, has));
    await rm(files.mail);
    return true;
  });
}
