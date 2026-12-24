import { useQuery } from '@tanstack/react-query';
import { cn } from 'cn';
import { useState } from 'react';
import type { IssueKey } from '../../../lib/tracker/key.ts';
import { isShown } from '../../domains.ts';
import type { Sign } from '../../tones.ts';
import type { BoardHistory, HistoryRow } from '../../types.ts';
import { clock } from '../../view.ts';
import { Icon } from '../app/icon.tsx';
import { viewOptions } from '../query.ts';
import { useShellStore } from '../store.ts';
import { Button, buttonVariants } from '../ui/button.tsx';
import { TabsContent } from '../ui/tabs.tsx';
import { SERVER_DOWN } from '../ui.ts';
import { act } from './actions.ts';
import { useDomains } from './domain.tsx';
import { Link, useKeptFocus, useKeptScroll, WARNING } from './parts.tsx';
import { IssueList, IssueRow, StateSign } from './row.tsx';
import { openIssue, screen, useScreen } from './state.ts';

const LANDED: Sign = { tone: 'neutral', icon: 'check', word: 'Landed' };
const LINK = '[a&:hover]:underline [a&:hover]:underline-offset-[3px]';

const makeVisual = async (number: IssueKey) => {
  if (screen.visualPresses().has(number)) return;
  screen.setVisualPresses((presses) => presses.add(number));
  await act('/api/visual', { number }, 'Make visual failed');
  screen.setVisualPresses((presses) => presses.delete(number));
};

function VisualAct({ entry, isPressed }: { entry: HistoryRow; isPressed: boolean }) {
  const { number } = entry;
  const state = isPressed && entry.visual === 'none' ? 'starting' : entry.visual;
  if (state === 'ready') {
    return (
      <a
        className={buttonVariants({ variant: 'secondary', size: 'action', className: 'phone:min-h-11' })}
        href={`/visual/${entry.sha}`}
        target="_blank"
        rel="noreferrer"
        aria-label={`Open visual of #${number}`}
        data-visual={number}
      >
        <Icon name="open" />
        Open visual
      </a>
    );
  }
  if (state === 'making') {
    return (
      <span
        className="inline-flex min-h-7 items-center gap-1.5 px-[11px] text-sm font-medium text-working phone:-ml-[11px] phone:min-h-11 [&_.icon]:size-[13px] motion-safe:[&_.icon]:animate-turn-slow"
        role="status"
        tabIndex={-1}
        aria-label={`Making visual of #${number}`}
        data-visual={number}
      >
        <Icon name="works" />
        Making visual
      </span>
    );
  }
  const text = state === 'starting' ? 'Starting visual' : 'Make visual';
  return (
    <Button
      variant="quiet"
      size="action"
      className="phone:-ml-[11px] phone:min-h-11"
      aria-busy={state === 'starting' ? 'true' : undefined}
      aria-label={`${text} of #${number}`}
      data-visual={number}
      onClick={state === 'starting' ? undefined : () => void makeVisual(number)}
    >
      <Icon name="diff" />
      {text}
    </Button>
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
  let empty: string | null = null;
  if (!history) empty = error ? `Cannot read history: ${error}` : 'Loading landed history…';
  else if (!entries.length) {
    empty = picked.length ? 'No landed issue matches the filter.' : `No landed issues found on ${history.trunk}.`;
  }
  return (
    <div className="min-h-0 flex-1 overflow-y-auto phone:scroll-pb-[calc(var(--dock)+8px)]">
      <div className="mx-auto w-full max-w-[920px] px-4 pb-8 phone:px-3">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-1 pt-6 pb-5 phone:pt-4 phone:pb-4">
          <h2 className="m-0 text-lg font-semibold text-foreground [overflow-wrap:anywhere]">
            {history ? `Landed on ${history.trunk}` : 'Landed history'}
          </h2>
          {history && <span className="ml-auto text-sm text-muted-foreground">Latest 20 issues</span>}
        </div>
        {history && error && (
          <p className={cn(WARNING, 'mb-4')} role="status">
            {`${error}. History shows the last good read.`}
          </p>
        )}
        <IssueList name="Landed issues" empty={empty}>
          {entries.map((entry) => (
            <IssueRow
              key={entry.number}
              size="compact"
              lead={<StateSign sign={LANDED} isNamed />}
              number={entry.number}
              title={entry.title}
              onOpen={() => openIssue(entry.number, 'conversation', 'history')}
              facts={[
                { key: 'commit', content: <CommitLink entry={entry} /> },
                {
                  key: 'time',
                  content: (
                    <time dateTime={entry.committedAt} title={`Commit time: ${clock(entry.committedAt, true)}`}>
                      {clock(entry.committedAt, true)}
                    </time>
                  ),
                },
              ]}
              acts={<VisualAct entry={entry} isPressed={presses.has(entry.number)} />}
            />
          ))}
        </IssueList>
        {history?.url && (
          <Link
            className="mt-3 inline-block px-1 text-sm text-card-foreground underline underline-offset-[3px] [overflow-wrap:anywhere]"
            url={history.url}
          >{`View ${history.trunk}`}</Link>
        )}
      </div>
    </div>
  );
}

function CommitLink({ entry }: { entry: HistoryRow }) {
  return (
    <Link
      className={cn('relative font-mono text-xs text-muted-foreground', LINK)}
      url={entry.commitUrl}
      label={`Commit ${entry.sha}`}
      title={entry.sha}
    >
      {entry.sha.slice(0, 7)}
    </Link>
  );
}

export function History() {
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
      {wasShown && <Landed history={history} error={isError ? SERVER_DOWN : sourceError} presses={presses} />}
    </TabsContent>
  );
}
