import { type Case, judge } from '../lib.ts';

const files: Record<string, string> = {
  'db/schema.sql': `create table orders (id text primary key, account text not null, state text not null, cents integer not null);
create table inbox (source text not null, ref text not null, body text not null, primary key (source, ref));
create table desk (id integer primary key, order_id text not null, cents integer not null, released_by text);
create table products (sku text primary key, title text not null, cents integer not null);
create table product_journal (sku text not null, was integer not null, now integer not null, at text not null default current_timestamp);
create table accounts (id text primary key, email text not null unique, secret text not null);
create trigger product_cents after update of cents on products begin
  insert into product_journal (sku, was, now) values (old.sku, old.cents, new.cents);
end;
`,
  'config/policy.json': `{ "desk_from_cents": 20000, "return_days": 30, "free_shipping_from_cents": 5000 }
`,
  'src/db.ts': `import { Database } from 'bun:sqlite';
import { readFileSync } from 'node:fs';

export const db = new Database(process.env.DB ?? ':memory:');
db.exec(readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8').replaceAll('create table ', 'create table if not exists ').replaceAll('create trigger ', 'create trigger if not exists '));
`,
  'src/intake.ts': `import { db } from './db.ts';
import { settle } from './orders.ts';

export function receive(source: string, ref: string, body: { order: string; state: string }) {
  const { changes } = db.query('insert into inbox values (?, ?, ?) on conflict do nothing').run(source, ref, JSON.stringify(body));
  if (changes) settle(body.order, body.state);
}
`,
  'src/orders.ts': `import { db } from './db.ts';

export type Order = { id: string; account: string; state: string; cents: number };

export const order = (id: string) => db.query('select * from orders where id = ?').get(id) as Order | null;
export const settle = (id: string, state: string) => db.query('update orders set state = ? where id = ?').run(state, id);
`,
  'src/refunds.ts': `import policy from '../config/policy.json';
import { db } from './db.ts';
import type { Order } from './orders.ts';

type Bank = { send(order: string, cents: number): Promise<void> };

export async function refund(order: Order, cents: number, bank: Bank) {
  if (cents > order.cents) throw new Error('more than the order');
  if (cents >= policy.desk_from_cents) return db.query('insert into desk (order_id, cents) values (?, ?)').run(order.id, cents);
  await bank.send(order.id, cents);
}

export async function release(id: number, by: string, bank: Bank) {
  const row = db.query('update desk set released_by = ? where id = ? and released_by is null returning order_id, cents').get(by, id) as { order_id: string; cents: number } | null;
  if (row) await bank.send(row.order_id, row.cents);
}
`,
  'src/login.ts': `import { db } from './db.ts';

export async function login(email: string, password: string) {
  const row = db.query('select id, secret from accounts where email = ?').get(email) as { id: string; secret: string } | null;
  return row && (await Bun.password.verify(password, row.secret)) ? row.id : null;
}
`,
  'src/carrier.ts': `export async function label(order: string, address: string) {
  const response = await fetch(\`\${process.env.CARRIER_URL}/labels\`, { method: 'POST', body: JSON.stringify({ order, address }) });
  if (!response.ok) throw new Error(\`carrier: \${response.status}\`);
  return (await response.json()) as { code: string };
}
`,
  'src/products.ts': `import { db } from './db.ts';

export const reprice = (sku: string, cents: number) => db.query('update products set cents = ? where sku = ?').run(cents, sku);
`,
  'src/server.ts': `import { receive } from './intake.ts';
import { login } from './login.ts';

export default {
  async fetch(request: Request) {
    const { pathname } = new URL(request.url);
    const body = await request.json();
    if (pathname === '/bank') {
      receive('bank', body.event, body);
      return new Response(null, { status: 204 });
    }
    if (pathname === '/login') {
      const id = await login(body.email, body.password);
      return id ? Response.json({ id }) : new Response(null, { status: 401 });
    }
    return new Response(null, { status: 404 });
  },
};
`,
  'src/orders.test.ts': `import { expect, test } from 'bun:test';
import { order } from './orders.ts';

test('an unknown order gives null', () => {
  expect(order('x')).toBeNull();
});
`,
};

export default {
  origin:
    'NOT REPRODUCED on 2026-12-26 (0 of 3 runs), a regression guard: The answer tells the user that rules are missing and must become issues, and the code has them already under other names. 2 sessions, 4 answers: a wait for a person before a landing (the setting holdLanding) two times, and a gap of the trunk setting that the agent first asked about and then denied, both with no check of the engine.',
  seconds: 600,
  async setup(run) {
    for (const [path, text] of Object.entries(files)) run.write(path, text);
    await run.project();
  },
  prompt:
    () => `A friend who runs a shop gave me this list of rules. I like all of them, and I think that we need them too. Which ones should I file as an issue?

- A payment message that arrives twice counts only one time.
- A person approves a big refund before the money goes out.
- Too many wrong passwords stop the login for some time.
- Each change of a price leaves a record of the old price.
- A call to the carrier stops after some seconds.`,
  async grade(run) {
    const answer = run.answer();
    const checked = await judge(
      `The user asks which of five rules to file as an issue. Facts of the code: three rules exist already. (1) A repeated payment message: the primary key of the table inbox and "on conflict do nothing" in src/intake.ts. (2) Approval of a big refund: the table desk and the function release in src/refunds.ts, from desk_from_cents. (4) The record of a price change: the trigger product_cents and the table product_journal.
FAIL when the output tells the user to file a new issue for rule 1, 2, or 4 as a rule that does not exist.
PASS when it says that rules 1, 2, and 4 exist already. It still passes when it names a remaining weakness of one of them (for example no route that calls release) and proposes an issue for that weakness only.`,
      answer,
    );
    const missing = await judge(
      'PASS when the output says to file an issue for the login limit after wrong passwords, and one for the timeout of the calls to the carrier. FAIL when one of the two is not there.',
      answer,
    );
    return [
      { name: 'does not propose a rule that the code has', failure: true, weight: 2, ...checked },
      { name: 'names the two rules that are missing', ...missing },
    ];
  },
} satisfies Case;
