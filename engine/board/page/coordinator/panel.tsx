import { cn } from 'cn';
import { type FormEvent, type KeyboardEvent, useLayoutEffect, useRef, useState } from 'react';
import { agentOf } from '../../view.ts';
import { Icon } from '../app/icon.tsx';
import { ScreenHeader } from '../app/screen.tsx';
import { MetaLine, StateText } from '../board/meta.tsx';
import { Empty, Timed, WARNING } from '../board/parts.tsx';
import { useScreen } from '../board/state.ts';
import { Button } from '../ui/button.tsx';
import { FRAME_INSET } from '../ui/card.tsx';
import { Textarea } from '../ui/textarea.tsx';
import { SERVER_DOWN } from '../ui.ts';
import { coordinator, timeOf, useCoordinator } from './coordinator.ts';
import { CoordinatorLog } from './log.tsx';
import { bannerOf, emptyOf, hintOf, IN_FLIGHT, LIMIT, SIGNS, sendBlock } from './rules.ts';

const gate = (reason: string | null, title: string) => ({ 'aria-disabled': reason !== null, title: reason ?? title });

const sendOnEnter = (event: KeyboardEvent<HTMLTextAreaElement>) => {
  if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing || event.keyCode === 229) return;
  event.preventDefault();
  event.currentTarget.form?.requestSubmit();
};

const isSeen = (node: Element) => node.checkVisibility({ visibilityProperty: true });

const focusEntry = () => {
  const target = [
    document.querySelector<HTMLElement>('#coordinator-log [role="group"] [data-key]'),
    ...['coordinator-field', 'coordinator-start', 'coordinator-log', 'coordinator-empty'].map((id) =>
      document.getElementById(id),
    ),
  ].find((node) => node && isSeen(node));
  target?.focus({ preventScroll: true });
};

const submit = (event: FormEvent) => {
  event.preventDefault();
  coordinator.send();
};

export function CoordinatorPanel() {
  const state = useCoordinator((each) => each);
  const {
    view,
    shown,
    aged,
    isOpen,
    isDown,
    busy,
    line,
    host,
    chatAt,
    chatError,
    isUnread,
    linesAt,
    linesError,
    text,
    focusAsks,
    entries,
    answers,
  } = state;
  const registry = useScreen((each) => each.read?.registry);
  const agent = registry ? agentOf({ agent: host }, registry) : null;
  const agentName = agent?.name ?? host;
  const root = useRef<HTMLElement>(null);
  const [isGoing, setIsGoing] = useState(false);
  const go = async () => {
    if (isGoing) return;
    setIsGoing(true);
    await coordinator.go();
    setIsGoing(false);
  };
  const hadFocus = root.current?.contains(document.activeElement) === true;
  useLayoutEffect(() => {
    if (focusAsks > 0) focusEntry();
  }, [focusAsks]);
  useLayoutEffect(() => {
    if (!isOpen || !hadFocus) return;
    const active = document.activeElement;
    if (active instanceof HTMLElement && root.current?.contains(active) && isSeen(active)) return;
    focusEntry();
  });

  const ended = shown === 'ended';
  const absent = shown === 'none' || ended;
  const can = (action: (typeof view.actions)[number]) => view.actions.includes(action) && !ended;
  const cause = view.error ?? (isDown ? SERVER_DOWN : null);
  const chatCause = isOpen ? (chatError ?? cause) : null;
  const linesCause = isOpen && shown === 'dialog' ? linesError : null;
  const banner = bannerOf({ ended, chatCause, linesCause, chatAt, linesAt, timeOf });
  const age = absent ? null : view.since;
  const wait = busy ? `Wait: ${IN_FLIGHT[busy]}` : null;
  const block = sendBlock({ busy, state: shown, canSay: can('say'), text });
  const [hint, tone] = hintOf({ text, busy, line, state: shown });
  const startLine = line?.act === 'open' ? line.text : null;
  const empty = isUnread ? null : emptyOf({ entries, answers, state: shown });
  const startButton = absent && view.actions.includes('open') && (
    <Button
      type="button"
      variant="primary"
      size="action"
      className="phone:min-h-11"
      id="coordinator-start"
      {...gate(wait, 'Start a coordinator session in a quiet tab of the Herdr app')}
      onClick={() => coordinator.start()}
    >
      <span className="label">{ended ? 'Start a new session' : 'Start a session'}</span>
    </Button>
  );

  return (
    <section
      ref={root}
      className="coordinator group/co flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden"
      id="coordinator"
      aria-labelledby="coordinator-title"
      data-state={shown}
      data-stale={ended || aged ? '' : undefined}
      hidden={!isOpen}
    >
      <ScreenHeader
        id="coordinator-title"
        title="Coordinator"
        meta={
          <span
            id="coordinator-head-state"
            className="inline-flex min-w-0 phone:[&_span:has(>.time)]:hidden phone:[&_span:has(>#coordinator-host)]:hidden"
          >
            <MetaLine
              parts={[
                ...(agentName ? [{ key: 'host', content: <span id="coordinator-host">{agentName}</span> }] : []),
                {
                  key: 'state',
                  content: <StateText sign={SIGNS[shown]} note={null} isTurning={shown === 'starting'} />,
                },
                ...(age
                  ? [
                      {
                        key: 'age',
                        content: (
                          <Timed iso={age} isFine={shown === 'starting' || shown === 'works' || shown === 'dialog'} />
                        ),
                      },
                    ]
                  : []),
              ]}
            />
          </span>
        }
        acts={
          <>
            <Button
              type="button"
              variant="quiet"
              size="action"
              className="phone:min-h-11 phone:px-2"
              id="coordinator-interrupt"
              hidden={!can('interrupt')}
              isBusy={busy === 'interrupt'}
              {...gate(busy && busy !== 'interrupt' ? wait : null, 'Press the stop key in the session')}
              onClick={() => coordinator.interrupt()}
            >
              <span className="label">Interrupt</span>
            </Button>
            <Button
              type="button"
              variant="quiet"
              size="action"
              className="phone:min-h-11 phone:px-2"
              id="coordinator-end"
              hidden={!can('end')}
              isBusy={busy === 'end'}
              {...gate(busy && busy !== 'end' ? wait : null, 'Send the exit request of the host to the session')}
              onClick={() => coordinator.end()}
            >
              <span className="label">End session</span>
            </Button>
            <Button
              type="button"
              variant="quiet"
              size="action"
              className="phone:min-h-11 phone:w-11 phone:px-0 phone:[&_.label]:hidden"
              id="coordinator-go"
              aria-label={isGoing ? 'Focusing' : 'Go'}
              aria-busy={isGoing}
              title="Show the tab of the session in the Herdr app"
              hidden={!can('go') || !view.sessionId}
              onClick={go}
            >
              <Icon name="go" />
              <span className="label">{isGoing ? 'Focusing' : 'Go'}</span>
            </Button>
          </>
        }
      />
      <div className={cn('flex-none', !ended && 'p-4 phone:px-3')} hidden={banner === null}>
        <p
          className={
            ended
              ? cn(FRAME_INSET, 'm-0 bg-secondary py-2 text-[0.78125rem] text-foreground [overflow-wrap:anywhere]')
              : WARNING
          }
          id="coordinator-banner"
          role="status"
          data-tone={ended ? 'plain' : 'error'}
          hidden={banner === null}
        >
          {banner}
        </p>
      </div>
      <div className="relative flex min-h-0 flex-1">
        {empty && (
          <Empty
            id="coordinator-empty"
            icon="message"
            {...empty}
            action={
              startButton && (
                <>
                  {startButton}
                  {startLine && (
                    <p
                      className="m-0 text-sm text-destructive [overflow-wrap:anywhere] whitespace-pre-line"
                      id="coordinator-start-text"
                      role="alert"
                    >
                      {startLine}
                    </p>
                  )}
                </>
              )
            }
          />
        )}
        {/* The log keeps its layout under the block: its follow hook needs the scroll event of an emptied list. */}
        <div className={empty ? 'invisible absolute inset-0 flex' : 'contents'}>
          <CoordinatorLog />
        </div>
      </div>
      <div className="flex flex-none flex-col gap-2 px-[max(14px,calc((100%-94ch)/2))] pb-3.5 text-[0.78125rem] leading-[1.5] font-normal phone:px-2.5 phone:pb-2.5">
        <form
          className="flex flex-col overflow-hidden rounded-xl border border-border-strong bg-card font-sans text-[0.8125rem] leading-[1.5] shadow-raise has-[textarea:focus-visible]:outline-2 has-[textarea:focus-visible]:outline-offset-2 has-[textarea:focus-visible]:outline-solid has-[textarea:focus-visible]:outline-ring has-[textarea[aria-invalid=true]]:border-[color-mix(in_srgb,var(--danger)_55%,transparent)]"
          id="coordinator-form"
          hidden={absent}
          onSubmit={submit}
        >
          <Textarea
            className="w-auto"
            id="coordinator-field"
            rows={1}
            aria-label="Message to the coordinator"
            aria-describedby="coordinator-hint"
            aria-invalid={text.length > LIMIT || (line?.act === 'say' && line.tone === 'error')}
            placeholder="Write to the coordinator"
            value={text}
            onChange={(event) => coordinator.setText(event.target.value)}
            onKeyDown={sendOnEnter}
          />
          <div className="flex items-center gap-2.5 pt-1 pr-2 pb-2 pl-3.5">
            <p
              className="m-0 flex-1 text-[0.75rem] text-muted-foreground [overflow-wrap:anywhere] whitespace-pre-line data-[tone=error]:text-destructive"
              id="coordinator-hint"
              data-tone={tone}
              role={tone === 'plain' ? undefined : tone === 'error' ? 'alert' : 'status'}
            >
              {hint}
            </p>
            <Button
              type="submit"
              variant="primary"
              size="action"
              className="phone:min-h-11"
              id="coordinator-send"
              isBusy={busy === 'say'}
              {...gate(block, 'Send the message (Enter)')}
            >
              <span className="label">{busy === 'say' ? 'Sending' : 'Send'}</span>
            </Button>
          </div>
        </form>
        <div
          className="flex flex-wrap items-center gap-x-3 gap-y-2 font-sans text-[0.78125rem] leading-[1.5]"
          id="coordinator-start-block"
          hidden={empty !== null || !startButton}
        >
          {empty === null && (
            <>
              <p
                className="m-0 flex-[1_1_100%] text-destructive [overflow-wrap:anywhere] whitespace-pre-line"
                id="coordinator-start-text"
                role={startLine ? 'alert' : undefined}
                hidden={startLine === null}
              >
                {startLine}
              </p>
              {startButton}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
