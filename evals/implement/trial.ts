import { join, resolve } from 'node:path';
import { cases, promptOf, sides } from './case.ts';
import { prepare } from './prepare.ts';
import { prove } from './prove.ts';

const [form, ...args] = process.argv.slice(2);
const sideOf = (word: string | undefined) => sides.find((name) => name === word);
const usage = () => {
  console.error(`usage: trial.ts prompt <${sides.join('|')}> <folder>
       trial.ts prepare <${cases.join('|')}> <${sides.join('|')}> <folder>
       trial.ts prove <${cases.join('|')}>`);
  process.exitCode = 2;
};

if (form === 'prompt') {
  const [word, folder, ...rest] = args;
  const side = sideOf(word);
  if (side && folder && rest.length === 0) process.stdout.write(promptOf(side, folder));
  else usage();
} else if (form === 'prepare') {
  const [id, word, folder, ...rest] = args;
  const side = sideOf(word);
  const known = cases.find((name) => name === id);
  if (known && side && folder && rest.length === 0) {
    try {
      await prepare(join(import.meta.dir, 'cases', known), side, resolve(folder));
    } catch (error) {
      console.error(`trial.ts: ${(error as Error).message}`);
      process.exitCode = 1;
    }
  } else usage();
} else if (form === 'prove') {
  const [id, ...rest] = args;
  const known = cases.find((name) => name === id);
  if (known && rest.length === 0) {
    try {
      const failures = await prove(join(import.meta.dir, 'cases', known));
      for (const failure of failures) console.log(failure);
      console.log(`prove: ${failures.length ? 'FAIL' : 'PASS'} ${known}`);
      if (failures.length) process.exitCode = 1;
    } catch (error) {
      console.error(`trial.ts: ${(error as Error).message}`);
      process.exitCode = 1;
    }
  } else usage();
} else usage();
