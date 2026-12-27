import { promptOf, sides } from './case.ts';

const [form, side, folder, ...rest] = process.argv.slice(2);
const known = sides.find((name) => name === side);
if (form !== 'prompt' || !known || !folder || rest.length > 0) {
  console.error(`usage: trial.ts prompt <${sides.join('|')}> <folder>`);
  process.exit(2);
}
process.stdout.write(promptOf(known, folder));
