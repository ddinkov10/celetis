import { HostError } from '../command/errors.ts';
import { type ExitCode, exits } from '../contract/contract.ts';
import { askDaemonSession, report, requestSelection } from '../daemon/client.ts';
import { parseCoordinatorAnswer } from '../daemon/types.ts';
import { inAgentSession, requireCan } from '../host/hosts.ts';
import { isHost } from '../host/names.ts';
import { requireWired } from '../setup/status.ts';

export async function requestOpen(
  { common, main }: { common: string; main: string },
  explicit: string | undefined,
  open: { form: 'chief'; auto: boolean; head?: string } | { form: 'coordinator'; token: string },
): Promise<ExitCode> {
  if (open.form === 'chief' && open.auto && inAgentSession(process.env))
    throw new HostError(
      'chief: only a person starts the chief with auto mode, and this is an agent session; run celetis chief --auto in your own terminal',
      exits.prerequisite,
    );
  const selection = requestSelection(explicit);
  const chosen = selection.explicit ?? selection.environment;
  if (isHost(chosen)) {
    requireCan(chosen, { kind: 'interactive', command: 'chief' }, 'celetis');
    await requireWired(main, chosen, 'celetis');
  }
  const { identity, answer } = await askDaemonSession(
    common,
    open.form === 'chief'
      ? { kind: 'chief-open', selection, auto: open.auto }
      : { kind: 'chief-coordinator', selection, token: open.token },
    parseCoordinatorAnswer,
  );
  if (!answer.accepted) {
    (answer.code === exits.done ? console.log : console.error)(answer.line);
    return answer.code;
  }
  const tab = open.form === 'chief' ? 'Chief' : 'Coordinator';
  if (open.form === 'chief' && open.head !== undefined) console.log(open.head);
  console.log(
    answer.opened
      ? `chief: opened the ${open.form} session of the daemon PID ${identity.pid} in the tab ${tab}`
      : `chief: a ${open.form} session runs; its tab ${tab} is at the front`,
  );
  for (const name of answer.otherMode ?? [])
    console.log(`chief: the ${name} session did not start with the permission mode auto; it can stop at a prompt`);
  if (open.form === 'chief' && open.auto) console.log(`daemon: auto mode ${(await report(common)).auto}`);
  return exits.done;
}
