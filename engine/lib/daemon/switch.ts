import { type ExitCode, exits } from '../contract/contract.ts';
import { askDaemon, report, requestSelection, unattendedProject } from './client.ts';

export async function switchAuto(
  common: string,
  { on, unattended }: Readonly<{ on: boolean; unattended: boolean }>,
  explicit: string | undefined,
  head?: string,
): Promise<ExitCode> {
  const selection = requestSelection(explicit);
  const { identity, answer } = await askDaemon(
    common,
    { kind: 'auto', on, selection, ...(unattended ? { unattended } : {}) },
    'daemon',
  );
  if (!answer.accepted) {
    (answer.code === exits.done ? console.log : console.error)(answer.line);
    return answer.code;
  }
  const read = await report(common);
  if (head !== undefined) console.log(head);
  console.log(`daemon: auto mode ${read.auto}`);
  if (!unattended) return exits.done;
  if (unattendedProject(identity.main)) console.log('daemon: unattended');
  else if (read.unattended) {
    console.log('daemon: unattended this time; no person approves a decision');
    console.log('daemon: to end it, run celetis daemon auto off');
  }
  return exits.done;
}
