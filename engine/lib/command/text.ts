import { readFile } from 'node:fs/promises';
import { exits } from '../contract/contract.ts';
import { HostError } from './errors.ts';

export async function readText(prefix: string, file: string): Promise<string> {
  let bytes: Uint8Array;
  try {
    bytes = await readFile(file);
  } catch (error) {
    throw new HostError(`${prefix}: cannot read ${file}: ${(error as Error).message}`, exits.usage);
  }
  let text: string;
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    throw new HostError(`${prefix}: ${file} is not valid UTF-8`, exits.usage);
  }
  return text.endsWith('\n') ? text.slice(0, -1) : text;
}
