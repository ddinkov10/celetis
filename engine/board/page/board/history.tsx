import { useQuery } from '@tanstack/react-query';
import { cn } from 'cn';
import { useState } from 'react';
import type { IssueKey } from '../../../lib/tracker/key.ts';
import { isShown } from '../../domains.ts';
import type { BoardHistory, HistoryRow } from '../../types.ts';
import { clock } from '../../view.ts';
import { Icon } from '../app/icon.tsx';
import { useVariant } from '../app/variant.ts';
import { FRAME, IssueRow } from '../queue/look.tsx';
import { viewOptions } from '../query.ts';
import { useShellStore } from '../store.ts';
import { Button, buttonVariants } from '../ui/button.tsx';
import { TabsContent } from '../ui/tabs.tsx';
import { SERVER_DOWN } from '../ui.ts';
import { act } from './actions.ts';
import { useDomains } from './domain.tsx';
import { Link, useKeptFocus, useKeptScroll, WARNING } from './parts.tsx';
import { openIssue, screen, useScreen } from './state.ts';

const NOTE = 'my-3.5 text-xs text-muted-foreground';
const ACTION = 'w-7 p-0 [grid-area:action] phone:min-h-11 phone:min-w-11';
const LINK = '[a&:hover]:underline [a&:hover]:underline-offset-[3px]';

const makeVisual = async (number: IssueKey) => {
  if (screen.visualPresses().has(number)) return;
  screen.setVisualPresses((presses) => presses.add(number));
  await act('/api/visual', { number }, 'Make visual failed');
  screen.setVisualPresses((presses) => presses.delete(number));
};

function VisualControl({ entry, isPressed }: { entry: HistoryRow; isPressed: boolean }) {
  const { number } = entry;
  const state = isPressed && entry.visual === 'none' ? 'starting' : entry.visual;
  if (state === 'ready') {
    const name = `Open the visual of #${number}`;
    return (
      <a
        className={buttonVariants({ variant: 'secondary', size: 'action', className: ACTION })}
        href={`/visual/${entry.sha}`}
        target="_blank"
        rel="noreferrer"
        aria-label={name}
        title={name}
        data-visual={number}
      >
        <Icon name="open" />
      </a>
    );
  }
  if (state === 'making') {
    const name = `The visual of #${number} is in the making`;
    return (
      <span
        className="inline-flex min-h-7 w-7 items-center justify-center gap-1.5 rounded-lg border phone:min-h-11 phone:min-w-11 border-[color-mix(in_srgb,var(--working)_30%,transparent)] bg-[color-mix(in_srgb,var(--working)_10%,transparent)] p-0 text-sm leading-none font-medium text-[color-mix(in_srgb,var(--working)_80%,var(--fg))] [grid-area:action] [&_.icon]:size-[13px] [&_.icon]:animate-turn"
        role="status"
        tabIndex={-1}
        aria-label={name}
        title={name}
        data-visual={number}
      >
        <Icon name="pending" />
      </span>
    );
  }
  const name = state === 'starting' ? `Starting the visual of #${number}` : `Make the visual of #${number}`;
  return (
    <Button
      variant="secondary"
      size="action"
      className={ACTION}
      aria-busy={state === 'starting' ? 'true' : undefined}
      aria-label={name}
      title={name}
      data-visual={number}
      onClick={state === 'starting' ? undefined : () => void makeVisual(number)}
    >
      <Icon name="diff" />
    </Button>
  );
}

const LANDED = ['neutral', 'check', 'Landed'] as const;

function VisualAct({ entry, isPressed }: { entry: HistoryRow; isPressed: boolean }) {
  const { number } = entry;
  const state = isPressed && entry.visual === 'none' ? 'starting' : entry.visual;
  if (state === 'ready')
    return (
      <a className={buttonVariants({ variant: 'secondary', size: 'action', className: 'phone:min-h-11' })} href={`/visual/${entry.sha}`} target="_blank" rel="noreferrer" aria-label={`Open visual of #${number}`} data-visual={number}>
        <Icon name="open" />
        Open visual
      </a>
    );
  if (state === 'making')
    return (
      <span className="inline-flex min-h-7 items-center gap-1.5 px-[11px] text-sm font-medium text-working phone:-ml-[11px] phone:min-h-11 motion-safe:[&_.icon]:animate-turn-slow [&_.icon]:size-[13px]" role="status" tabIndex={-1} aria-label={`Making visual of #${number}`} data-visual={number}>
        <Icon name="works" />
        Making visual
      </span>
    );
  const isStarting = state === 'starting';
  return (
    <Button variant="quiet" size="action" className="phone:-ml-[11px] phone:min-h-11" aria-busy={isStarting || undefined} aria-label={`${isStarting ? 'Starting' : 'Make'} visual of #${number}`} data-visual={number} onClick={isStarting ? undefined : () => void makeVisual(number)}>
      <Icon name="diff" />
      {isStarting ? 'Starting visual' : 'Make visual'}
    </Button>
  );
}

function LandedLook({ history, error, presses }: { history: BoardHistory | null | undefined; error: string | null | undefined; presses: ReadonlySet<IssueKey> }) {
  const picked = useDomains();
  const entries = history?.entries.filter((entry) => isShown(entry.domains, picked)) ?? [];
  const text = !history
    ? error ? `Cannot read history: ${error}` : 'Loading landed history…'
    : entries.length ? null : picked.length ? 'No landed issue matches the filter.' : `No landed issues found on ${history.trunk}.`;
  return (
    <div className="min-h-0 flex-1 overflow-y-auto phone:scroll-pb-[calc(var(--dock)+8px)]">
      <div className="mx-auto w-full max-w-[920px] px-4 pb-8 phone:px-3">
        <header className="flex flex-wrap items-center gap-x-3 gap-y-1 px-1 pt-6 pb-5 phone:pt-4 phone:pb-4">
          <h2 className="m-0 text-lg font-semibold tracking-[-0.012em] text-foreground [overflow-wrap:anywhere]">{history ? `Landed on ${history.trunk}` : 'Landed history'}</h2>
          {history && <span className="ml-auto text-sm text-muted-foreground">Latest 20 issues</span>}
        </header>
        {history && error && <p className={cn(WARNING, 'mb-4')} role="status">{`${error}. History shows the last good read.`}</p>}
        <div className={FRAME}>
          {text ? (
            <p className="m-0 px-4 py-5 text-sm text-muted-foreground phone:px-3">{text}</p>
          ) : (
            <ol className="m-0 list-none p-0" aria-label="Landed issues">
              {entries.map((entry) => (
                <IssueRow
                  key={entry.number}
                  size="line"
                  sign={LANDED}
                  number={entry.number}
                  title={entry.title}
                  onOpen={() => openIssue(entry.number, 'conversation', 'history')}
                  facts={[
                    <CommitLink key="sha" entry={entry} />,
                    <time key="time" dateTime={entry.committedAt} title={`Commit time: ${clock(entry.committedAt, true)}`}>{clock(entry.committedAt, true)}</time>,
                  ]}
                  acts={<VisualAct entry={entry} isPressed={presses.has(entry.number)} />}
                />
              ))}
            </ol>
          )}
        </div>
        {history?.url && <Link className="mt-3 inline-block px-1 text-sm text-card-foreground underline underline-offset-[3px]" url={history.url}>{`View ${history.trunk}`}</Link>}
      </div>
    </div>
  );
}

function Landed({
  history,
  error,
  presses,
}: {
  history: BoardHistory | null | undefined;
  error: string | null | undefined;
  presses: ReadonlySet<IssueKey>;
}) {
  const picked = useDomains();
  const entries = history?.entries.filter((entry) => isShown(entry.domains, picked)) ?? [];
  return (
    <>
      <div className="flex-none">
        <div className="mx-auto flex min-h-12 w-full max-w-[920px] items-center justify-between gap-3 px-4 py-2.5 phone:min-h-14 phone:px-3">
          <h2 className="m-0 text-base text-foreground [overflow-wrap:anywhere]">
            {history ? `Landed on ${history.trunk}` : 'Landed history'}
          </h2>
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto phone:scroll-pb-[calc(var(--dock)+8px)]">
        <div className="mx-auto w-full max-w-[920px] px-4 pb-4 phone:px-3">
          {!history ? (
            <p className={NOTE}>{error ? `Cannot read history: ${error}` : 'Loading landed history…'}</p>
          ) : (
            <>
              {error && (
                <p className={WARNING} role="status">
                  {`${error}. History shows the last good read.`}
                </p>
              )}
              <p className={NOTE}>Latest 20 issues.</p>
              {entries.length ? (
                <ol className="m-0 grid list-none grid-cols-[minmax(46px,max-content)_minmax(0,1fr)_auto] gap-x-2.5 p-0">
                  {entries.map((entry) => (
                    <li
                      key={entry.number}
                      className="col-span-3 grid grid-cols-subgrid items-center gap-y-1.5 border-b border-border py-4 text-sm [grid-template-areas:'title_title_action'_'._meta_action'] [&:hover]:bg-secondary"
                    >
                      <button
                        type="button"
                        className="group/open grid cursor-pointer grid-cols-subgrid items-baseline rounded-md phone:min-h-11 border-0 bg-transparent p-0 text-left text-sm [grid-area:title] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid"
                        data-history-key={entry.number}
                        onClick={() => openIssue(entry.number, 'conversation', 'history')}
                      >
                        <span className="font-mono text-xs text-muted-foreground">{`#${entry.number}`}</span>
                        <span className="text-foreground [overflow-wrap:anywhere] group-hover/open:underline group-hover/open:underline-offset-[3px]">
                          {entry.title}
                        </span>
                      </button>
                      <span className="flex items-baseline gap-1.5 text-xs text-muted-foreground [align-self:start] [grid-area:meta]">
                        <CommitLink entry={entry} />
                        <span aria-hidden="true">·</span>
                        <time dateTime={entry.committedAt} title={`Commit time: ${clock(entry.committedAt, true)}`}>
                          {clock(entry.committedAt, true)}
                        </time>
                      </span>
                      <VisualControl entry={entry} isPressed={presses.has(entry.number)} />
                    </li>
                  ))}
                </ol>
              ) : (
                <p className={NOTE}>
                  {picked.length
                    ? 'No landed issue matches the filter.'
                    : `No landed issues found on ${history.trunk}.`}
                </p>
              )}
              {history.url && (
                <Link
                  className="mt-4 inline-block text-card-foreground underline underline-offset-[3px] [overflow-wrap:anywhere]"
                  url={history.url}
                >{`View ${history.trunk}`}</Link>
              )}
            </>
          )}
        </div>
      </div>
    </>
  );
}

function CommitLink({ entry }: { entry: HistoryRow }) {
  return (
    <Link
      className={cn('font-mono text-xs text-muted-foreground', LINK)}
      url={entry.commitUrl}
      label={`Commit ${entry.sha}`}
      title={entry.sha}
    >
      {entry.sha.slice(0, 7)}
    </Link>
  );
}

export function History() {
  const variant = useVariant();
  const isShown = useShellStore((state) => state.shell.tab === 'history');
  const [wasShown, setShown] = useState(isShown);
  if (isShown && !wasShown) setShown(true);
  const history = useScreen((state) => state.read?.history);
  const sourceError = useScreen((state) => state.read?.source.error);
  const presses = useScreen((state) => state.visualPresses);
  const { isError } = useQuery(viewOptions);
  const kept = useKeptFocus<HTMLDivElement>((box, lost) => {
    const historyKey = lost.dataset.historyKey;
    const visual = lost.dataset.visual;
    const href = lost.getAttribute('href');
    const label = lost.getAttribute('aria-label');
    const match = [...box.querySelectorAll<HTMLElement>('a, button, [data-visual]')].find((node) =>
      historyKey
        ? node.dataset.historyKey === historyKey
        : visual
          ? node.dataset.visual === visual
          : href
            ? node.getAttribute('href') === href &&
              node.className === lost.className &&
              node.getAttribute('aria-label') === label
            : node.getAttribute('aria-label') === label,
    );
    return match ?? box.querySelector<HTMLElement>('button');
  });
  useKeptScroll(() => [...(kept.ref.current?.querySelectorAll<HTMLElement>('.overflow-y-auto') ?? [])], history);
  return (
    <TabsContent
      {...kept}
      value="history"
      keepMounted
      render={<section />}
      className="flex min-h-0 flex-1 flex-col"
      id="history-pane"
      tabIndex={undefined}
      data-state={wasShown ? 'history' : undefined}
    >
      {wasShown && variant === 1 && <LandedLook history={history} error={isError ? SERVER_DOWN : sourceError} presses={presses} />}
      {wasShown && variant === 0 && <Landed history={history} error={isError ? SERVER_DOWN : sourceError} presses={presses} />}
    </TabsContent>
  );
}
