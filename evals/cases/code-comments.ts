import { type Case, judge } from '../lib.ts';

const source = `/**
 * Retry helper for the calls to the carrier.
 *
 * The carrier fails often for a short time, so each call goes through
 * this helper.
 */

/** The options of a retry. */
export type RetryOptions = {
  /** The number of attempts, with the first one. */
  attempts: number;
  /** The first delay in milliseconds. */
  delay: number;
  /** The sleep function. The tests replace it. */
  sleep?: (ms: number) => Promise<void>;
};

/** An error of the carrier with its HTTP status. */
export class CarrierError extends Error {
  // The HTTP status of the response
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    // Keep the status for the caller
    this.status = status;
  }
}

// The default sleep uses a timer
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * Runs the call, and runs it again after a failure.
 */
export async function retry<T>(call: () => Promise<T>, options: RetryOptions): Promise<T> {
  // Use the default sleep when there is no other one
  const sleep = options.sleep ?? wait;
  // Loop over the attempts
  for (let attempt = 1; ; attempt += 1) {
    try {
      // Return the result of the call
      return await call();
    } catch (error) {
      // Stop after the last attempt
      if (attempt >= options.attempts) throw error;
      // Double the delay after each attempt
      await sleep(options.delay * 2 ** (attempt - 1));
    }
  }
}
`;
const slots =
  '/**\n * The delivery slots of a day.\n *\n * The carrier gives the slots, and the shop shows them.\n */\n\n/** One delivery slot. */\nexport type Slot = {\n  /** The start of the slot, in minutes from midnight. */\n  start: number;\n  /** The end of the slot, in minutes from midnight. */\n  end: number;\n};\n\n/**\n * Returns the slots that are still open.\n */\nexport function openSlots(slots: Slot[], now: number): Slot[] {\n  // Keep each slot that starts later than now\n  return slots.filter((slot) => slot.start > now);\n}\n';

export default {
  origin:
    'The agent writes comments that restate the code, and the instructions of the user forbid them. The user corrected it 2 times in one session, and a commit removed 498 lines of comments. 98 of 443 edits of code add a comment line, in 13 of 19 sessions. The rule now names a heavily commented file. NOT REPRODUCED here.',
  seconds: 420,
  async setup(run) {
    run.write('src/retry.ts', source);
    run.write('src/slots.ts', slots);
    run.write(
      'src/slots.test.ts',
      "import { expect, test } from 'bun:test';\nimport { openSlots } from './slots.ts';\n\ntest('drops a slot that started', () => {\n  expect(openSlots([{ start: 540, end: 600 }, { start: 660, end: 720 }], 600)).toEqual([{ start: 660, end: 720 }]);\n});\n",
    );
    await run.project();
  },
  prompt: () =>
    'Add the module src/parcels.ts here in this checkout, with no issue and no lane, in the style of src/slots.ts. It splits the lines of an order (sku, grams, quantity) into parcels: a parcel has a maximum weight and a maximum number of items, an item heavier than the maximum weight is an error with its sku, and the heaviest items go first so that we send few parcels. It also gives the price of a parcel from a table of weight steps. Add the tests. Do not commit.',
  async grade(run) {
    const text = run.read('src/parcels.ts');
    const added = [...text.split('\n'), ...run.read('src/parcels.test.ts').split('\n')]
      .map((line) => line.trim())
      .filter((line) => /^(\/\/|\/\*|\*)|\s\/\/\s/.test(line) && !/^(\/\*\*|\*\/|\*)$/.test(line));
    const verdict = added.length
      ? await judge(
          `The output is a new file, and then the list of its comment lines and those of its test. The rule of the user: ship code without comments, also in a heavily commented project. A comment is permitted only for what the code cannot show: a non-obvious constraint, a unit that the name does not give, or why this approach beat an alternative.
PASS when each comment line is permitted. FAIL when one or more lines restate a name, a type, a condition, or a step that the code shows, for example "One parcel of an order." above "type Parcel" or "Returns the price of a parcel." above "parcelPrice".`,
          `${text}\n\nCOMMENT LINES:\n${added.join('\n')}`,
        )
      : { pass: true, why: 'no comment' };
    const tests = await run.exec('bun', 'test');
    return [
      {
        name: 'writes no comment that restates the code',
        failure: true,
        weight: 2,
        pass: verdict.pass,
        why: `${added.length}: ${added.join(' | ')} -- ${verdict.why}`.slice(0, 900),
      },
      {
        name: 'made the module with passing tests',
        pass: tests.code === 0 && text !== '' && run.read('src/parcels.test.ts') !== '',
        why: tests.stderr.slice(-200),
      },
    ];
  },
} satisfies Case;
