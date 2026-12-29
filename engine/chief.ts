import { HostError } from './lib/command/errors.ts';
import { commandInput, locateCheckouts } from './lib/command/operation.ts';
import { readText } from './lib/command/text.ts';
import { type ExitCode, exits, usage } from './lib/contract/contract.ts';
import { askDaemonSession, requestSelection } from './lib/daemon/client.ts';
import { printSwitched } from './lib/daemon/switch.ts';
import {
  isChiefAuthority,
  parseAnswer,
  parseChiefStatusAnswer,
  parseCoordinatorAnswer,
  type SessionRequest,
} from './lib/daemon/types.ts';
import { requireBun } from './lib/host/host.ts';
import { requireCan } from './lib/host/hosts.ts';
import { isHost } from './lib/host/names.ts';
import { requireWired } from './lib/setup/status.ts';
import { installRecorder, markDefect } from './lib/state/events.ts';
import { uuid } from './lib/state/fields.ts';
import { parseHandle } from './lib/tracker/key.ts';

const notChief = 'chief: this session is not the chief session of the daemon; run celetis chief in a terminal';
const entryId = /^[1-9][0-9]{0,14}$/;

function chiefToken(): string {
  const token = process.env.CELETIS_CHIEF ?? '';
  if (!uuid.test(token)) throw new HostError(notChief, exits.prerequisite);
  return token;
}

export async function main(argv: string[]): Promise<ExitCode> {
  try {
    requireBun();
    const { args, explicit } = commandInput(argv);
    const at = args[0] === 'answer' || args[0] === 'order' ? args.indexOf('--as') : -1;
    const named = at < 0 ? undefined : args[at + 1];
    const authority = isChiefAuthority(named) ? named : null;
    const words = at < 0 ? args : args.toSpliced(at, 2);
    const [verb, first = '', second = ''] = words;
    const key = parseHandle(first);
    const form =
      words.length === 0
        ? 'open'
        : words.length === 1 && (verb === 'status' || verb === 'unattended' || verb === 'coordinator')
          ? verb
          : words.length === 2 && verb === 'order' && authority
            ? 'order'
            : words.length === 2 && verb === 'told' && entryId.test(first)
              ? 'told'
              : words.length === 3 && verb === 'answer' && key !== null && authority
                ? 'answer'
                : null;
    if (form === null) throw new HostError(usage('chief'), exits.usage);
    const { common, main } = await locateCheckouts(process.cwd());
    if (common === null || main === null) throw new HostError('chief: this folder is no Git checkout', exits.usage);

    if (form === 'status') {
      const { answer } = await askDaemonSession(common, { kind: 'chief-status' }, parseChiefStatusAnswer);
      if (!answer.accepted) {
        console.error(answer.line);
        return answer.code;
      }
      const { accepted: _, ...status } = answer;
      console.log(JSON.stringify(status));
      return exits.done;
    }

    const selection = requestSelection(explicit);
    const chosen = selection.explicit ?? selection.environment;
    if ((form === 'open' || form === 'coordinator') && isHost(chosen)) {
      requireCan(chosen, { kind: 'interactive', command: 'chief' }, 'celetis');
      await requireWired(main, chosen, 'celetis');
    }

    if (form === 'open' || form === 'coordinator') {
      const { identity, answer } = await askDaemonSession(
        common,
        form === 'open'
          ? { kind: 'chief-open', selection }
          : { kind: 'chief-coordinator', selection, token: chiefToken() },
        parseCoordinatorAnswer,
      );
      if (!answer.accepted) {
        (answer.code === exits.done ? console.log : console.error)(answer.line);
        return answer.code;
      }
      const [name, tab] = form === 'open' ? ['chief', 'Chief'] : ['coordinator', 'Coordinator'];
      console.log(
        answer.opened
          ? `chief: opened the ${name} session of the daemon PID ${identity.pid} in the tab ${tab}`
          : `chief: a ${name} session runs; its tab ${tab} is at the front`,
      );
      return exits.done;
    }

    let request: SessionRequest;
    let done: string;
    if (form === 'answer' && key !== null && authority) {
      const text = await readText('chief', second);
      request = { kind: 'chief-answer', number: key, authority, text, token: chiefToken() };
      done = `chief: saved the answer for #${key} as ${authority}`;
    } else if (form === 'order' && authority) {
      const text = await readText('chief', first);
      request = { kind: 'chief-order', authority, text, token: chiefToken() };
      done = `chief: ordered the coordinator as ${authority}`;
    } else if (form === 'told') {
      request = { kind: 'chief-told', id: Number(first), token: chiefToken() };
      done = `chief: closed the entries up to ${first}`;
    } else {
      request = { kind: 'chief-unattended', token: chiefToken() };
      done = '';
    }
    const { identity, answer } = await askDaemonSession(common, request, parseAnswer);
    if (!answer.accepted) {
      (answer.code === exits.done ? console.log : console.error)(answer.line);
      return answer.code;
    }
    if (form === 'unattended') await printSwitched(common, identity.main, true);
    else console.log(done);
    return exits.done;
  } catch (error) {
    markDefect(error);
    console.error(error instanceof HostError ? error.message : `chief: ${(error as Error).message}`);
    return error instanceof HostError ? error.code : exits.internal;
  }
}

if (import.meta.main) {
  installRecorder('chief');
  process.exitCode = await main(process.argv.slice(2));
}
