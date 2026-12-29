import type { IssueKey } from '../../../lib/tracker/key.ts';
import { queueNote } from '../../commands.ts';
import { isShown } from '../../domains.ts';
import { startedSign } from '../../tones.ts';
import { laneTrack } from '../../view.ts';
import { useDomains } from '../board/domain.tsx';
import { MISSES } from '../board/parts.tsx';
import { IssueItems, IssueRow, StateSign, StepBar } from '../board/row.tsx';
import { openIssue } from '../board/state.ts';
import { queueSize, queueText } from '../home.ts';
import { QueueSection, TextButton } from './controls.tsx';
import { type EntryView, type QueueState, queueStore } from './state.ts';

function StartedRow({ number, view, queue }: { number: IssueKey; view: EntryView; queue: QueueState }) {
  const { board, isBusy, isAuthoritative } = queue;
  const { entry, item } = view;
  const next = item?.next;
  const card = queueStore.find(number);
  const step = (next?.kind === 'run' ? next.step : entry.current?.step) ?? card?.step;
  const steps = card && step ? laneTrack({ type: card.type, step }, board?.flow) : null;
  const host = entry.activeHost ? board?.registry[entry.activeHost].name : null;
  const isWaiting = board?.columns.waiting.some((each) => each.number === number);
  const sign = startedSign(card, entry.state, Boolean(item?.error), isWaiting);
  // The error of these two stops is the resolver line, which names a command with a placeholder.
  const isCommandLine = next?.kind === 'stop' && (next.reason === 'deferred' || next.reason === 'land-by-hand');
  const error = isCommandLine ? null : item?.error;
  const isLocked = isBusy || !isAuthoritative;
  const facts = [];
  if (card?.failure) facts.push({ key: 'failure', content: card.failure.label });
  if (host) facts.push({ key: 'agent', content: host });
  return (
    <IssueRow
      size="large"
      lead={<StateSign sign={sign} />}
      number={number}
      title={card?.title ?? `Issue #${number}`}
      control={`title-${number}`}
      onOpen={card ? () => openIssue(number, 'status', 'history') : undefined}
      state={entry.state}
      sign={sign}
      step={steps ? null : step}
      facts={facts}
      notes={[error, queueNote(entry, next)].filter((note) => typeof note === 'string')}
      steps={steps && <StepBar steps={steps} tone={sign.tone} />}
      acts={
        item?.actions.continue && next?.kind === 'run' ? (
          <TextButton
            variant="primary"
            text="Continue"
            control={`continue-${number}`}
            label={`Continue #${number}`}
            isDisabled={isLocked}
            action={() =>
              queueStore.act({ kind: 'continue', number, step: next.step, expected: queueStore.expected() })
            }
          />
        ) : item?.actions.retry ? (
          <TextButton
            text="Try again"
            control={`retry-${number}`}
            label={`Try again #${number}`}
            isDisabled={isLocked}
            action={() =>
              queueStore.act({
                kind: 'retry',
                number,
                step: next?.kind === 'run' ? next.step : null,
                expected: queueStore.expected(),
              })
            }
          />
        ) : null
      }
    />
  );
}

export function StartedList({ queue }: { queue: QueueState }) {
  const picked = useDomains();
  const shown = (queue.submitted?.record?.numbers ?? []).flatMap((number) => {
    const view = queueStore.entry(number);
    return view && isShown(queueStore.find(number)?.domains, picked) ? [{ number, view }] : [];
  });
  const isRead = queueSize(queue.submitted) !== null;
  const empty = shown.length ? null : !isRead ? queueText(null) : picked.length ? MISSES : 'No issue is running';
  return (
    <QueueSection title="Started" count={isRead ? shown.length : null}>
      <IssueItems name="Started" empty={empty} hasTopBorder>
        {shown.map(({ number, view }) => (
          <StartedRow key={number} number={number} view={view} queue={queue} />
        ))}
      </IssueItems>
    </QueueSection>
  );
}
