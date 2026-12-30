// PROTOTYPE of #573, throwaway. Not for the trunk.
import { cn } from 'cn';
import type { ReactNode } from 'react';
import { age, clock } from '../../view.ts';
import { Icon } from '../app/icon.tsx';
import { MetaLine, StateText } from '../board/meta.tsx';
import { IssueCount, SectionLabel } from '../board/parts.tsx';
import { FRAME, StateSign, TitleButton } from '../board/row.tsx';
import { buttonVariants } from '../ui/button.tsx';
import { Card as CardSurface, FRAME_INSET } from '../ui/card.tsx';

type Request = Readonly<{
  ref: string;
  title: string;
  url: string;
  asker: string;
  waitsFor: string;
  state?: string;
  why: string;
  command?: string;
  since: string;
  work?: { number: string; step: string; runs?: true };
}>;

const ago = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();
const url = (id: number) => `https://dev.azure.com/example/mobile-platform/_workitems/edit/${id}`;

export const FOR_YOU: readonly Request[] = [
  {
    ref: 'AB#1451',
    title: 'Add a field for the tax number to the customer form',
    url: url(1451),
    asker: 'Maria',
    waitsFor: 'you',
    state: 'Waits for your yes',
    why: 'Maria asks for this work. Say yes or no on the work item, or to the chief.',
    since: ago(25),
  },
  {
    ref: 'AB#1420',
    title: 'Return the stock count for each warehouse',
    url: url(1420),
    asker: 'Webshop Factory',
    waitsFor: 'you',
    state: 'Message not read',
    why: 'Webshop Factory wrote 10 comments to you here in 24 hours. To read the next one, run this in a terminal:',
    command: 'celetis chief',
    since: ago(70),
  },
];

export const FOR_OTHERS: readonly Request[] = [
  {
    ref: 'AB#1398',
    title: 'Show the delivery date in the list of orders',
    url: url(1398),
    asker: 'Maria',
    waitsFor: 'Maria',
    why: 'Is this the planned date or the real date of the delivery?',
    since: ago(27 * 60),
    work: { number: '612', step: 'implement' },
  },
  {
    ref: 'AB#1432',
    title: 'Export the list of orders as a CSV file',
    url: url(1432),
    asker: 'Maria',
    waitsFor: 'Maria',
    why: 'Which columns do you need in the file?',
    since: ago(190),
  },
  {
    ref: 'AB#1440',
    title: 'Return a clear error when a token is expired',
    url: url(1440),
    asker: 'Webshop Factory',
    waitsFor: 'Webshop Factory',
    why: 'Which error code does your app read for an expired token?',
    since: ago(42),
  },
];

export const IN_WORK: readonly Request[] = [
  {
    ref: 'AB#1388',
    title: 'Show the name of the driver on the delivery page',
    url: url(1388),
    asker: 'Maria',
    waitsFor: '',
    why: '',
    since: ago(38),
    work: { number: '609', step: 'implement', runs: true },
  },
  {
    ref: 'AB#1405',
    title: 'Return the opening hours of each shop',
    url: url(1405),
    asker: 'Webshop Factory',
    waitsFor: '',
    why: '',
    since: ago(12),
    work: { number: '617', step: 'verify', runs: true },
  },
];

export const people = () =>
  [...new Set(FOR_OTHERS.map((each) => each.waitsFor))].map((name) => ({
    name,
    requests: FOR_OTHERS.filter((each) => each.waitsFor === name),
  }));

const Since = ({ at }: { at: string }) => (
  <time className="tabular-nums" dateTime={at} title={clock(at, true)}>
    {age(at, Date.now())}
  </time>
);

function OpenItem({ request, variant = 'secondary' }: { request: Request; variant?: 'primary' | 'secondary' | 'quiet' }) {
  return (
    <a
      className={buttonVariants({ variant, size: 'action', className: 'no-underline' })}
      href={request.url}
      target="_blank"
      rel="noreferrer"
      aria-label={`Open work item ${request.ref}: ${request.title}`}
    >
      <Icon name="go" />
      Open work item
    </a>
  );
}

const Command = ({ text }: { text?: string }) => text && <> <code className="font-mono text-xs text-foreground">{text}</code></>;

const openLink = (request: Request) => () => window.open(request.url, '_blank', 'noreferrer');

export function RequestCard({ request }: { request: Request }) {
  return (
    <CardSurface
      inset="none"
      render={<article />}
      className="card relative flex flex-none cursor-default flex-col gap-1.5 rounded-xl px-3.5 py-3 transition-[border-color,background-color] duration-150 ease-[ease] [box-shadow:var(--raise)] [&:hover]:border-border-strong [&:hover]:bg-card-hover"
      aria-labelledby={`t-${request.ref}`}
    >
      <h4
        className="m-0 min-w-0 font-sans text-base leading-5 font-semibold tracking-[-0.012em] text-pretty text-foreground [overflow-wrap:anywhere]"
        id={`t-${request.ref}`}
      >
        <TitleButton className="align-top tracking-[inherit]" textClassName="line-clamp-2" onOpen={openLink(request)}>
          {request.title}
        </TitleButton>
      </h4>
      <p className="m-0 text-sm text-pretty text-card-foreground [overflow-wrap:anywhere]">{request.why}
        <Command text={request.command} />
      </p>
      <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1.5">
        <MetaLine
          className="flex-[1_1_112px]"
          parts={[
            ...(request.state
              ? [
                  {
                    key: 'state',
                    content: <StateText sign={{ tone: 'needs', icon: 'person', word: request.state }} note={null} />,
                  },
                ]
              : []),
            ...(request.work ? [{ key: 'step', content: request.work.runs ? request.work.step : `${request.work.step} on hold` }] : []),
            ...(request.work ? [{ key: 'number', content: `#${request.work.number}` }] : []),
            { key: 'ref', content: request.ref },
            { key: 'since', content: <Since at={request.since} /> },
          ]}
        />
        <span className="ml-auto inline-flex flex-none items-center">
          <OpenItem request={request} variant={request.state === 'Waits for your yes' ? 'primary' : 'secondary'} />
        </span>
      </div>
    </CardSurface>
  );
}

function GroupHead({ id, name, count, level }: { id: string; name: string; count: number; level: 'h3' | 'h4' }) {
  return (
    <div className="flex items-center gap-2 px-1 pt-1.5 pb-2">
      <SectionLabel level={level} id={id}>
        {name}
      </SectionLabel>
      <IssueCount count={count} />
    </div>
  );
}

export function NeedsRequests() {
  return (
    // biome-ignore lint/a11y/useSemanticElements: the same form as the other groups of the column
    <div className="group flex flex-col gap-2" role="group" aria-labelledby="g-requests">
      <GroupHead id="g-requests" name="External requests" count={FOR_YOU.length} level="h3" />
      {FOR_YOU.map((request) => (
        <RequestCard key={request.ref} request={request} />
      ))}
    </div>
  );
}

export function PersonGroups() {
  return people().map(({ name, requests }) => (
    // biome-ignore lint/a11y/useSemanticElements: the same form as the other groups of the fold
    <div key={name} className="flex flex-col gap-2" role="group" aria-label={`Waits for ${name}`}>
      <GroupHead id={`p-${name}`} name={`Waits for ${name}`} count={requests.length} level="h4" />
      {requests.map((request) => (
        <RequestCard key={request.ref} request={request} />
      ))}
    </div>
  ));
}

const CELL = 'px-3 py-2 align-top text-start font-normal';
const HEAD_CELL = 'px-3 py-2 text-start text-xs font-medium text-muted-foreground';

export type OtherWait = Readonly<{ key: string; who: string; title: string; why: string; since: string; open: () => void }>;

export function WaitTable({ others }: { others: readonly OtherWait[] }) {
  const rows: OtherWait[] = [
    ...FOR_OTHERS.map((request) => ({
      key: request.ref,
      who: request.waitsFor,
      title: request.title,
      why: `${request.ref}${request.work ? `, #${request.work.number}` : ''}: ${request.why}`,
      since: request.since,
      open: openLink(request),
    })),
    ...others,
  ].sort((a, b) => a.since.localeCompare(b.since));
  return (
    <div className={FRAME}>
      <table className="w-full table-fixed border-collapse text-sm">
        <caption className="sr-only">What waits, and for whom</caption>
        <thead>
          <tr>
            <th scope="col" className={cn(HEAD_CELL, 'w-[104px]')}>
              Waits for
            </th>
            <th scope="col" className={cn(HEAD_CELL, 'px-0')}>
              Work
            </th>
            <th scope="col" className={cn(HEAD_CELL, 'w-[58px] text-end')}>
              Since
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.key} className="border-t border-border transition-colors duration-150 hover:bg-secondary">
              <th scope="row" className={cn(CELL, 'font-medium text-foreground wrap-anywhere')}>
                {row.who}
              </th>
              <td className={cn(CELL, 'px-0')}>
                <TitleButton
                  className="block w-full min-w-0 text-sm font-medium text-foreground"
                  textClassName="truncate"
                  onOpen={row.open}
                >
                  {row.title}
                </TitleButton>
                <span className="mt-0.5 line-clamp-2 text-xs text-pretty text-muted-foreground">{row.why}</span>
              </td>
              <td className={cn(CELL, 'text-end text-xs text-muted-foreground')}>
                <Since at={row.since} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function HomeRow({ request, lead, size }: { request: Request; lead: ReactNode; size: 'large' | 'compact' }) {
  return (
    <li
      data-key={request.ref}
      className={cn(
        FRAME_INSET,
        'group/row flex items-start gap-3 border-t border-border transition-colors duration-150 first:border-t-0 hover:bg-secondary',
        size === 'large' ? 'py-[18px]' : 'py-[9px]',
      )}
    >
      <span className="grid size-5 flex-none place-items-center">{lead}</span>
      <div className="flex min-w-0 flex-1 items-center gap-x-4">
        <div className="grid min-w-0 flex-1 justify-items-start gap-1">
          <TitleButton
            className={cn('min-w-0 font-medium text-foreground', size === 'large' ? 'text-base' : 'text-sm')}
            onOpen={openLink(request)}
          >
            {request.title}
          </TitleButton>
          <MetaLine
            parts={[
              ...(request.state
                ? [{ key: 'state', content: <span className="font-medium text-needs">{request.state}</span> }]
                : []),
              ...(request.work ? [{ key: 'step', content: request.work.runs ? request.work.step : `${request.work.step} on hold` }] : []),
              ...(request.work ? [{ key: 'number', content: `#${request.work.number}` }] : []),
              { key: 'ref', content: request.ref },
              ...(request.state || request.work?.runs ? [{ key: 'asker', content: request.asker }] : []),
              { key: 'since', content: <Since at={request.since} /> },
            ]}
          />
          {request.why && <span className="text-sm text-pretty text-card-foreground">{request.why}<Command text={request.command} /></span>}
        </div>
        <OpenItem request={request} variant={size === 'large' ? 'secondary' : 'quiet'} />
      </div>
    </li>
  );
}

export const HomeRequests = () =>
  FOR_YOU.map((request) => (
    <HomeRow
      key={request.ref}
      request={request}
      size="large"
      lead={<StateSign sign={{ tone: 'needs', icon: 'person', word: request.state ?? '' }} />}
    />
  ));

export const PersonRows = ({ requests }: { requests: readonly Request[] }) => (
  <ol className="m-0 list-none border-t border-border p-0">
    {requests.map((request) => (
      <HomeRow
        key={request.ref}
        request={request}
        size="compact"
        lead={
          <span className="text-muted-foreground">
            {request.work?.runs ? <StateSign sign={{ tone: 'working', icon: 'works', word: 'Works' }} /> : <Icon name="clock" />}
          </span>
        }
      />
    ))}
  </ol>
);
