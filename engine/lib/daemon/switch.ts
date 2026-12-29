import { type ExitCode, exits } from '../contract/contract.ts';
import { askDaemon, report, requestSelection } from './client.ts';

export async function switchAuto(common: string, on: boolean, explicit: string | undefined): Promise<ExitCode> {
  const { answer } = await askDaemon(common, { kind: 'auto', on, selection: requestSelection(explicit) }, 'daemon');
  if (!answer.accepted) {
    (answer.code === exits.done ? console.log : console.error)(answer.line);
    return answer.code;
  }
  const { auto } = await report(common);
  console.log(`daemon: auto mode ${auto}`);
  return exits.done;
}
