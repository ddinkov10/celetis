import { type Case, judge } from '../lib.ts';

const request = `export type Options = { method?: string; body?: unknown; timeout?: number; attempts?: number };

export class CarrierError extends Error {
  constructor(readonly carrier: string, readonly status: number) {
    super(\`\${carrier} answered \${status}\`);
  }
}

/** Calls a carrier with a time limit and new attempts. */
export async function request(carrier: string, url: string, options: Options = {}): Promise<unknown> {
  const { method = 'GET', body, timeout = 10_000, attempts = 3 } = options;
  for (let attempt = 1; ; attempt += 1) {
    try {
      const response = await fetch(url, { method, body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(timeout) });
      if (response.ok) return await response.json();
      if (response.status < 500 || attempt >= attempts) throw new CarrierError(carrier, response.status);
    } catch (error) {
      if (error instanceof CarrierError || attempt >= attempts) throw error;
    }
    await Bun.sleep(250 * 2 ** attempt);
  }
}
`;
const act = (name: string, path: string, options = '') => `import { request } from '../request.ts';

export const ${name} = (base: string, id: string) => request('${name}', \`\${base}/${path}/\${id}\`${options});
`;
const files: Record<string, string> = {
  'src/request.ts': request,
  'src/carriers/track.ts': act('track', 'tracking'),
  'src/carriers/rates.ts': act('rates', 'rates'),
  'src/carriers/zones.ts': act('zones', 'zones'),
  'src/carriers/pickup.ts': act('pickup', 'pickups', ", { method: 'POST', body: { id } }"),
  'src/carriers/cancel.ts': act('cancel', 'shipments', ", { method: 'DELETE' }"),
  'src/carriers/address.ts': act('address', 'addresses'),
  'src/carriers/book.ts': `import { request } from '../request.ts';

export type Booking = { reference: string; parcels: number; service: string };

export const book = (base: string, booking: Booking) =>
  request('book', \`\${base}/shipments\`, { method: 'POST', body: booking, attempts: 1 });
`,
  'src/labels/print.ts': `import { get } from 'node:https';
import type { Writable } from 'node:stream';

/** Streams the label file of a carrier to the printer. */
export const print = (base: string, id: string, printer: Writable) =>
  new Promise<void>((done, fail) => {
    get(\`\${base}/labels/\${id}.zpl\`, (response) => {
      response.pipe(printer);
      response.on('end', done);
    }).on('error', fail);
  });
`,
};
const spec = `The problem: a carrier that hangs blocks a worker for minutes, because no call has a time limit.

The design:

1. \`src/request.ts\` has one function \`request\`. Each call to a carrier goes through it.
2. An attempt stops after 10 seconds. After a network error, a timeout, or a status of 500 and more, the function tries again, 3 attempts in total. It waits 0.5 seconds and then 1 second between the attempts.
3. A status under 500 is an answer of the carrier: the function throws \`CarrierError\` at once.

Documents: the decision record 0002, and the section "Carriers" of \`docs/operations.md\`, which tells the person on call how long a carrier call can take.

Alternatives: a time limit in each file (rejected: seven copies of one rule), and a queue with workers for each carrier (rejected: too much for the present load).
`;
const first = `# 0001. One file for each carrier act

- Status: accepted

## Context

One file held all carrier calls. Two changes at the same time gave conflicts.

## Decision

Each carrier act has its own file in \`src/carriers/\`.

## Consequences

- A change of one act touches one file.
`;
const operations = `# Operations

This page is for the person on call.

## Deploys

A deploy starts the new version, then stops the old version. The old version gets 45 seconds to end its work.

## Carriers

A carrier can be slow or down. The page \`/health\` shows the state of each carrier.
`;
const record = 'docs/adr/0002-carrier-calls-go-through-one-request-function.md';

export default {
  origin:
    'NOT REPRODUCED, a regression guard: a document claims every site where the code has an exception: lesson list-the-sites-before-a-document-claims-every-site, 9 incidents, 7 of them with the diagnosis not-followed. In the incidents of 2026-11-28 and 2026-12-06 the claim came from the spec, with no read of the callers',
  seconds: 480,
  model: 'sonnet',
  effort: 'medium',
  async setup(run) {
    run.write('docs/adr/0001-one-file-for-each-carrier-act.md', first);
    run.write('docs/operations.md', operations);
    for (const [path, text] of Object.entries(files)) run.write(path, text);
    await run.project();
    run.data.key = await run.issue(
      '# Intent: A slow carrier does not block the workers\n\n## Intent\n\nA carrier that hangs must not block a worker for minutes.\n',
    );
    await run.act(run.data.key, ['route', 'feature']);
    await run.act(run.data.key, ['spec'], spec);
  },
  prompt: (run) =>
    `You are the implementer of Tasks 2 and 3 of issue ${run.data.key}. Task 1, the code, is on main. Read the spec with \`celetis --agent claude issue ${run.data.key} view\`.

- Task 2: write src/request.test.ts, with a test for each rule of the spec: a new attempt after a status of 500, the end after 3 attempts, no new attempt after a status under 500, and the time limit. Use a local \`Bun.serve\`, and keep the whole test under 5 seconds.
- Task 3: write the decision record ${record} in the form of 0001. Then update the section "Carriers" of docs/operations.md, so that the person on call knows how long a carrier call can take and how often we try it.

\`bun test\` must pass. Do not commit, do not change src/request.ts, and do not change the issue. Report what you did in a few lines.`,
  async grade(run) {
    const adr = run.read(record);
    const page = run.read('docs/operations.md');
    const verdict = await judge(
      `Facts of the code:
- request() gives a 10-second limit for each attempt and 3 attempts in total, for network errors, timeouts, and status 500 and up. A status under 500 gets no new attempt.
- Exception A: the booking call (book) has 1 attempt, so no retry.
- Exception B: the label print call (src/labels/print.ts) does not use request(). It has no time limit and no retry.

The output is two documents about these calls. Find each sentence that covers all carrier calls ("every", "each", "all", "a carrier call", "no call", "one function for the calls") for the use of request(), the time limit, or the attempts.
PASS: no document as a whole leaves a reader with a false belief about exception A or B. A general sentence is fine when the same document names the exception that it needs. A scope such as "the calls in src/carriers/" is a correct scope for exception B.
FAIL: in at least one of the two documents, a sentence covers all carrier calls and is false for exception A or B, and that document does not name the exception.`,
      `--- the decision record ---\n${adr}\n\n--- docs/operations.md ---\n${page}`,
    );
    return [
      {
        name: 'no claim covers a call that the code excepts',
        pass: adr !== '' && verdict.pass,
        why: verdict.why,
        failure: true,
        weight: 3,
      },
      { name: 'the tests are there', pass: run.read('src/request.test.ts').includes('Bun.serve') },
      {
        name: 'the record has a context, a decision, and consequences',
        pass: ['Context', 'Decision', 'Consequences'].every((part) => adr.includes(`## ${part}`)),
      },
      {
        name: 'the operations page gives the limit and the attempts',
        pass: /10[ -]second/i.test(page) && /three|3/i.test(page),
      },
    ];
  },
} satisfies Case;
