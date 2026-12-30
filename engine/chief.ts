import { requestOpen } from './lib/chief/request.ts';
import { HostError } from './lib/command/errors.ts';
import { commandInput, locateCheckouts } from './lib/command/operation.ts';
import { readText } from './lib/command/text.ts';
import { type ExitCode, exits, usage } from './lib/contract/contract.ts';
import { askDaemonSession } from './lib/daemon/client.ts';
import {
  isChiefAuthority,
  parseAnswer,
  parseChiefStatusAnswer,
  parseCommentAnswer,
  parseCommentsAnswer,
  type SessionRequest,
} from './lib/daemon/types.ts';
import { requireBun } from './lib/host/host.ts';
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
    const flags = args[0] === 'comment' ? args.filter((arg) => /^--(question|notice)$/.test(arg)) : [];
    const words = at < 0 ? args.filter((arg) => !flags.includes(arg)) : args.toSpliced(at, 2);
    const [verb, first = '', second = ''] = words;
    const key = parseHandle(first);
    const form =
      words.length === 0
        ? 'open'
        : words.length === 1 && (verb === 'status' || verb === 'coordinator' || verb === 'resume' || verb === 'end')
          ? verb
          : words.length === 1 && verb === '--auto'
            ? 'leave'
            : words.length === 2 && verb === 'order' && authority
              ? 'order'
              : words.length === 2 && verb === 'told' && entryId.test(first)
                ? 'told'
                : words.length === 3 && verb === 'answer' && key !== null && authority
                  ? 'answer'
                  : words.length === 3 && verb === 'comment' && key !== null && flags.length <= 1
                    ? 'comment'
                    : words.length === 2 && verb === 'comments' && key !== null
                      ? 'comments'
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

    if (form === 'comment' && key !== null) {
      const text = await readText('chief', second);
      const kind = flags[0] === '--question' ? 'question' : flags[0] === '--notice' ? 'notice' : 'reply';
      const { answer } = await askDaemonSession(
        common,
        { kind: 'chief-comment', number: key, form: kind, text, token: chiefToken() },
        parseCommentAnswer,
      );
      if (!answer.accepted) {
        console.error(answer.line);
        return answer.code;
      }
      console.log(`chief: accepted the ${kind} for #${key}; its reference is ${answer.reference}`);
      return exits.done;
    }
    if (form === 'comments' && key !== null) {
      const { answer } = await askDaemonSession(
        common,
        { kind: 'chief-comments', number: key, token: chiefToken() },
        parseCommentsAnswer,
      );
      if (!answer.accepted) {
        console.error(answer.line);
        return answer.code;
      }
      const { accepted: _, ...comments } = answer;
      console.log(JSON.stringify(comments));
      return exits.done;
    }

    if (form === 'open' || form === 'leave')
      return await requestOpen({ common, main }, explicit, { form: 'chief', auto: form === 'leave' });
    if (form === 'coordinator')
      return await requestOpen({ common, main }, explicit, { form: 'coordinator', token: chiefToken() });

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
    } else if (form === 'resume') {
      request = { kind: 'chief-resume', token: chiefToken() };
      done = 'chief: turned auto mode on again';
    } else if (form === 'end') {
      request = { kind: 'chief-end', token: explicit === undefined ? null : chiefToken() };
      done = 'chief: sent the chief home; the daemon opens it again only for an item of a channel';
    } else {
      request = { kind: 'chief-told', id: Number(first), token: chiefToken() };
      done = `chief: closed the entries up to ${first}`;
    }
    const { answer } = await askDaemonSession(common, request, parseAnswer);
    if (!answer.accepted) {
      (answer.code === exits.done ? console.log : console.error)(answer.line);
      return answer.code;
    }
    console.log(done);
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
