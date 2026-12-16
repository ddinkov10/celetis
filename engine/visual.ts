import { mkdir, rm } from 'node:fs/promises';
import { HostError } from './lib/command/errors.ts';
import { commandInput, createOperation, locateCheckouts } from './lib/command/operation.ts';
import { type ExitCode, exits, usage } from './lib/contract/contract.ts';
import { requireBun } from './lib/host/host.ts';
import { type Need, requireCan } from './lib/host/hosts.ts';
import { interactiveHost, runInteractive } from './lib/host/interactive.ts';
import type { Host } from './lib/host/names.ts';
import { runGit } from './lib/process/git.ts';
import { childEnv } from './lib/process/process.ts';
import { requireWired } from './lib/setup/status.ts';
import { installRecorder, markDefect, passOn } from './lib/state/events.ts';
import { isCommit } from './lib/state/fields.ts';
import { type IssueKey, parseHandle } from './lib/tracker/key.ts';
import { trunkOf } from './lib/trunk/trunk.ts';
import { hasPage, partialPage, visualFolder, visualLink, visualPage } from './lib/workflow/visual.ts';

const claudeInstall =
  '/plugin marketplace add nicobailon/visual-explainer, then /plugin install visual-explainer@visual-explainer-marketplace';
const codexInstall =
  'copy the skill to ~/.codex/skills/visual-explainer from https://github.com/nicobailon/visual-explainer';

const skillSentence: Record<Host, (sha: string) => string> = {
  claude: (sha) =>
    `Invoke the Skill tool with visual-explainer:diff-review and the argument ${sha}. Use the skill only when this session lists it as an available skill. `,
  codex: (sha) =>
    `Use the visual-explainer skill and make its diff review of the commit ${sha}. Use the skill only when this session lists it as an available skill. `,
  opencode: (sha) =>
    `Load the skill visual-explainer with the skill tool and make its diff review of the commit ${sha}. On this host, the result of that skill tool call decides whether this session has the skill, not a list of skills. `,
};
const installPath: Record<Host, () => string> = {
  claude: () => claudeInstall,
  codex: () => codexInstall,
  opencode: () =>
    'copy plugins/visual-explainer of https://github.com/nicobailon/visual-explainer to ~/.config/opencode/skills/visual-explainer',
};
const need: Need = { kind: 'interactive', command: 'visual' };

function visualText(
  host: Host,
  issue: IssueKey,
  sha: string,
  main: string,
): { title: string; prompt: string; plugin: null } {
  const partial = JSON.stringify(partialPage(main, sha));
  const page = JSON.stringify(visualPage(main, sha));
  const prompt =
    `These launcher instructions are the whole request: make the visual-explainer diff review of the commit ${sha}, the landed change of issue #${issue}, in this checkout. ` +
    skillSentence[host](sha) +
    'Do not read a copy of it from the folders of another host. ' +
    `Write the page to ${partial} and to no other path. When the page is complete, rename that file to ${page}. ` +
    `Then open ${page} in the default browser of the OS, as the delivery of the skill does. ` +
    'Change no other file, make no commit, and push nothing. ' +
    'When this session has no visual-explainer skill, say exactly "visual-explainer is not available in this session.", ' +
    `then the install path of this host: ${installPath[host]()}. ` +
    'Write no file, make no page of your own, and end the turn.';
  return { title: visualLink(issue), prompt, plugin: null };
}

function firstLine(text: string): string {
  return text.split('\n')[0] ?? '';
}

export async function main(argv: string[]): Promise<ExitCode> {
  try {
    requireBun();
    const { args, explicit } = commandInput(argv);
    const [number, sha] = args;
    const issue = parseHandle(number ?? '');
    if (args.length !== 2 || issue === null || !isCommit(sha)) throw new HostError(usage('visual'), exits.usage);
    process.env.PATH = childEnv().PATH;
    const operation = await createOperation(
      await locateCheckouts(process.cwd()),
      { explicit, environment: process.env.CELETIS_AGENT },
      'main',
    );
    const main = operation.checkout.main as string;
    if (operation.choice.kind === 'explicit') {
      requireCan(operation.choice.host, need, 'celetis');
      await requireWired(main, operation.choice.host, 'celetis');
    }
    process.chdir(main);
    const remote = await runGit(['ls-remote', '--symref', 'origin', 'HEAD'], { cwd: main });
    const named = /^ref: refs\/heads\/(\S+)\tHEAD$/.exec(firstLine(remote.stdout))?.[1];
    if (remote.code !== 0 || !named)
      throw new HostError(
        `celetis-visual: cannot read the default branch of origin: ${firstLine(remote.stderr)}`,
        exits.blocked,
      );
    const trunk = trunkOf(operation.mainConfig, named);
    const fetched = await runGit(['fetch', '-q', 'origin', `+refs/heads/${trunk}:refs/remotes/origin/${trunk}`], {
      cwd: main,
    });
    if (fetched.code !== 0)
      throw new HostError(
        `celetis-visual: cannot fetch ${trunk} from origin: ${firstLine(fetched.stderr)}`,
        exits.blocked,
      );
    const ancestor = await runGit(['merge-base', '--is-ancestor', sha, `refs/remotes/origin/${trunk}`], {
      cwd: main,
    });
    if (ancestor.code === 1) throw new HostError(`celetis-visual: ${sha} is not on origin/${trunk}`, exits.usage);
    if (ancestor.code !== 0)
      throw new HostError(
        `celetis-visual: ${sha} is not on origin/${trunk}: ${firstLine(ancestor.stderr)}`,
        exits.blocked,
      );
    if (await hasPage(main, sha))
      throw new HostError(
        `celetis-visual: the page exists: ${visualPage(main, sha)}; open it from History`,
        exits.prerequisite,
      );
    await mkdir(visualFolder(main), { recursive: true });
    await rm(partialPage(main, sha), { force: true });
    const host = await interactiveHost(operation, 'visual', 'celetis');
    return passOn(await runInteractive(operation, host, null, async (host) => visualText(host, issue, sha, main)));
  } catch (error) {
    markDefect(error);
    console.error(error instanceof HostError ? error.message : `celetis-visual: ${(error as Error).message}`);
    return error instanceof HostError ? error.code : exits.internal;
  }
}

if (import.meta.main) {
  installRecorder('visual');
  process.exitCode = await main(process.argv.slice(2));
}
