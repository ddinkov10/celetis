import { HostError } from '../../command/errors.ts';
import { type ExitCode, exits } from '../../contract/contract.ts';
import { forbidden } from '../../state/schemas.ts';
import {
  type ChiefCommentAnswer,
  type ChiefCommentsAnswer,
  type ChiefStatusAnswer,
  type CoordinatorAnswer,
  type DaemonAnswer,
  type DaemonStatus,
  type QueueAnswer,
  type ScreenAnswer,
  textLimit,
} from '../types.ts';

export type Said = Readonly<{ status: number; answer: DaemonAnswer }>;

export const clip = (line: string) => line.slice(0, textLimit);

export const printable = (text: string) => text.replace(forbidden, ' ');

export const reply = (
  status: number,
  value:
    | DaemonAnswer
    | QueueAnswer
    | CoordinatorAnswer
    | ChiefStatusAnswer
    | ChiefCommentAnswer
    | ChiefCommentsAnswer
    | ScreenAnswer
    | DaemonStatus,
) => Response.json(value, { status });

export const refused = (status: number, line: string, code: ExitCode): Said => ({
  status,
  answer: { accepted: false, line: clip(line), code },
});

export const send = ({ status, answer }: Said) => reply(status, answer);

export const refusal = (status: number, line: string, code: ExitCode) => send(refused(status, line, code));

export const codeOf = (error: unknown) => (error instanceof HostError ? error.code : exits.internal);

export const described = (error: unknown) => (error instanceof Error ? error.message : String(error));

export const crashed = (error: unknown) => {
  console.error(error instanceof Error ? (error.stack ?? error.message) : String(error));
  return refusal(500, `daemon: ${described(error)}`, exits.internal);
};

export const refused409 = (error: unknown) => {
  if (!(error instanceof HostError)) throw error;
  return refusal(409, error.message, error.code);
};

export const sessionReply = async (
  work: () => Promise<{
    status: number;
    answer: DaemonAnswer | CoordinatorAnswer | ChiefStatusAnswer | ChiefCommentAnswer | ChiefCommentsAnswer;
  }>,
) => {
  try {
    const { status, answer } = await work();
    return reply(status, answer);
  } catch (error) {
    return refused409(error);
  }
};
