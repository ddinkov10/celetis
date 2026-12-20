import { Radio } from '@base-ui/react/radio';
import { RadioGroup } from '@base-ui/react/radio-group';
import { useQuery } from '@tanstack/react-query';
import { cn } from 'cn';
import { type ReactNode, useEffect, useState } from 'react';
import type { Board, DaemonView } from '../../types.ts';
import { age, clock } from '../../view.ts';
import { AgentOrder } from '../agents/agents.tsx';
import { viewOptions } from '../query.ts';
import { openShortcuts } from '../shortcuts/shortcuts.tsx';
import { shellStore, useShellStore } from '../store.ts';
import { THEMES, type Theme, THEME_WORDS } from '../theme/choice.ts';
import { Button } from '../ui/button.tsx';
import { Card, CardDescription, CardTitle } from '../ui/card.tsx';
import { Kbd } from '../ui/kbd.tsx';
import { ProtoSwitch } from '../ui/proto-switch.tsx';
import { ProtoLayer } from './proto-layer.tsx';
import { capital, SERVER_DOWN } from '../ui.ts';
import { UpdateControl } from '../update/update.tsx';
import { Icon } from './icon.tsx';
import { SCREEN, ScreenBody, ScreenHeader } from './screen.tsx';

type Tone = 'ok' | 'fail' | 'wait' | 'off';

const AUTO: Record<DaemonView['auto'], { tone: Tone; title: string; words: string }> = {
  on: { tone: 'ok', title: 'Auto mode starts each auto step.', words: 'Auto mode is on.' },
  off: { tone: 'off', title: 'Auto mode is off: auto steps wait.', words: 'Auto mode is off.' },
  stopping: { tone: 'off', title: 'Auto mode stops after its current work.', words: 'Auto mode is stopping.' },
};

const SMALL =
  'h-6 gap-[7px] rounded-sm border-0 px-2 transition-all duration-0 text-xs font-normal phone:min-h-11 phone:min-w-11';

function Code({ children }: { children: string }) {
  return <code className="font-mono text-xs leading-none">{children}</code>;
}

function Row({ isFirst = false, children }: { isFirst?: boolean; children: ReactNode }) {
  return (
    <div
      className={cn(
        'mt-3.5 flex flex-wrap items-center justify-end gap-x-4 gap-y-2.5 phone:justify-start',
        !isFirst && 'border-t border-border pt-3.5',
      )}
    >
      {children}
    </div>
  );
}

function RowText({ id, label, help }: { id: string; label: string; help: string }) {
  return (
    <div className="min-w-0 flex-[1_1_280px] phone:basis-full">
      <span className="text-[0.8125rem] font-medium text-foreground" id={`${id}-label`}>
        {label}
      </span>
      <p className="mt-0.5 mb-0 text-xs leading-[1.45] text-pretty text-muted-foreground" id={`${id}-help`}>
        {help}
      </p>
    </div>
  );
}

function Automation({ daemon, isDown }: { daemon: DaemonView | null; isDown: boolean }) {
  const auto = isDown ? null : (daemon?.auto ?? null);
  return (
    <Card id="ctl-auto" aria-labelledby="ctl-auto-title">
      <CardTitle id="ctl-auto-title">Automation</CardTitle>
      <CardDescription>
        Auto mode of the daemon starts each auto step by itself. The board shows its state only.
      </CardDescription>
      <p className="mt-3 mb-0 text-[0.8125rem] text-card-foreground" id="ctl-auto-state">
        {isDown ? (
          <>
            No daemon answers. Start it in a terminal: <Code>celetis daemon start</Code>
          </>
        ) : auto ? (
          AUTO[auto].words
        ) : (
          'The daemon state is not read yet.'
        )}
      </p>
      <p className="mt-3 mb-0 text-[0.8125rem] text-card-foreground" id="ctl-auto-command" hidden={auto === null}>
        {auto && (
          <>
            Change it in a terminal: <Code>{`celetis daemon auto ${auto === 'on' ? 'off' : 'on'}`}</Code>
          </>
        )}
      </p>
    </Card>
  );
}

const DOT: Record<Tone, string> = {
  ok: 'bg-ready',
  fail: 'bg-caution',
  wait: 'bg-muted-foreground',
  off: 'bg-muted-foreground',
};

function StatusRow({
  id,
  tone,
  title,
  name,
  children,
}: {
  id: string;
  tone: Tone;
  title: string;
  name: string;
  children: ReactNode;
}) {
  return (
    <span
      className="mt-3 flex min-h-7 min-w-0 items-center gap-[7px] text-[0.8125rem] tabular-nums"
      id={id}
      data-tone={tone}
      title={title || undefined}
    >
      <i className={cn('size-1.5 flex-none rounded-full', DOT[tone])} />
      <span className="text-muted-foreground">{name}</span>
      <span
        className={cn('min-w-0 font-medium wrap-anywhere', tone === 'fail' ? 'text-caution' : 'text-card-foreground')}
      >
        {children}
      </span>
    </span>
  );
}

const useNow = () => {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  return now;
};

function Status({ data, isDown }: { data: Board | undefined; isDown: boolean }) {
  const now = useNow();
  const control = useShellStore((state) => state.control);
  const source = data?.source ?? { readAt: null, error: null };
  const name = capital(data?.tracker ?? 'Issues');
  const readAgain = data?.tracker ? `Read ${data.tracker} again` : 'Read the issues again';
  const terminal = data?.terminal;
  const daemon = data?.daemon ?? null;
  const freshTone: Tone = isDown || source.error ? 'fail' : source.readAt ? 'ok' : 'wait';
  const freshTitle =
    !isDown && source.error
      ? `cannot read: ${source.error}`
      : source.readAt
        ? `${name} was read at ${clock(source.readAt)}`
        : '';
  const terminalTone: Tone = terminal?.ok === true ? 'ok' : terminal?.ok === false ? 'fail' : 'wait';
  const daemonItem = isDown
    ? { text: 'not running', tone: 'fail' as const, title: 'The board server does not answer.' }
    : daemon
      ? {
          text: `auto ${daemon.auto}`,
          tone: AUTO[daemon.auto].tone,
          title: `The daemon PID ${daemon.pid} runs. ${AUTO[daemon.auto].title}`,
        }
      : { text: 'checking', tone: 'wait' as const, title: '' };
  return (
    <Card id="ctl-status" aria-labelledby="ctl-status-title">
      <CardTitle id="ctl-status-title">Board status</CardTitle>
      <CardDescription>What the board reads, and the parts that Run and Go use.</CardDescription>
      <StatusRow id="fresh" tone={freshTone} title={freshTitle} name={name}>
        {isDown ? (
          SERVER_DOWN
        ) : source.error ? (
          `cannot read: ${source.error}`
        ) : source.readAt ? (
          <>
            read{' '}
            <time className="time tabular-nums" dateTime={source.readAt} title={clock(source.readAt, true)}>
              {age(source.readAt, now)} ago
            </time>
          </>
        ) : (
          'no data yet'
        )}
      </StatusRow>
      <StatusRow
        id="terminal"
        tone={terminalTone}
        title={terminal?.error ? `herdr: ${terminal.error}` : 'Run and Go use herdr'}
        name="herdr"
      >
        {terminal?.ok === true ? 'up' : terminal?.ok === false ? 'down' : 'checking'}
      </StatusRow>
      <StatusRow id="daemon" tone={daemonItem.tone} title={daemonItem.title} name="Daemon">
        {daemonItem.text}
      </StatusRow>
      <Button
        variant="outline"
        id="refresh"
        className="mt-3 phone:min-h-11 phone:min-w-11 data-done:[&_.icon]:text-ready"
        aria-busy={control.refresh === 'busy' || undefined}
        data-done={control.refresh === 'done' ? '' : undefined}
        title={control.refresh === 'done' ? `${readAgain}: done` : `${readAgain} (r)`}
        onClick={() => void shellStore.refresh()}
      >
        <Icon name="refresh" />
        <span className="label">Refresh</span>
      </Button>
    </Card>
  );
}


function Preferences() {
  const { theme, notify, keys } = useShellStore((state) => state.settings);
  const isNotifying = useShellStore((state) => state.control.isNotifying);
  const isBlocked = 'Notification' in window && Notification.permission === 'denied';
  const isOn = notify && !isBlocked;
  const notifyHelp = isBlocked
    ? 'The browser blocks notifications for this page. Allow them in its site settings.'
    : 'A system notification shows when a card needs you and the board is not in front.';
  return (
    <Card id="ctl-prefs" inset="none" className="overflow-hidden shadow-raise" aria-labelledby="ctl-prefs-title">
      <CardTitle id="ctl-prefs-title" className="px-4 pt-3.5 pb-2.5">Notifications, keys, and theme</CardTitle>
      <div className="ms-4 border-t border-border py-2.5 pe-4">
        <div className="flex min-h-7 items-center gap-4 phone:min-h-11">
          <span id="notify-label" className="min-w-0 flex-1 text-[0.8125rem] text-foreground">Notifications</span>
          <ProtoSwitch id="notify" checked={isOn} isBusy={isNotifying} onChange={() => void shellStore.toggleNotify()} />
        </div>
        <p id="notify-help" className="m-0 max-w-[52ch] text-xs text-pretty text-muted-foreground">{notifyHelp}</p>
      </div>
      <div className="ms-4 border-t border-border py-2.5 pe-4">
        <div className="flex min-h-7 items-center gap-4 phone:min-h-11">
          <span id="keys-label" className="min-w-0 flex-1 text-[0.8125rem] text-foreground">Single-key shortcuts</span>
          <ProtoSwitch id="keys" checked={keys} onChange={(next) => shellStore.setKeys(next)} />
        </div>
        <p id="keys-help" className="m-0 max-w-[52ch] text-xs text-pretty text-muted-foreground">The keys of a focused card always work.</p>
      </div>
      <button type="button" onClick={openShortcuts} className="ms-4 flex min-h-12 w-[calc(100%-16px)] items-center gap-2 border-0 border-t border-solid border-border bg-transparent py-2.5 ps-0 pe-4 text-start text-[0.8125rem] text-foreground focus-visible:-outline-offset-2 [&:hover_.icon]:text-foreground">
        <span className="flex-1">All shortcuts</span>
        <Kbd>?</Kbd>
        <span className="text-muted-foreground [&_.icon]:size-3"><Icon name="chevron" /></span>
      </button>
      <div className="ms-4 flex min-h-12 items-center gap-4 border-t border-border py-2.5 pe-4">
        <span id="theme-label" className="min-w-0 flex-1 text-[0.8125rem] text-foreground">Theme</span>
        <span className="text-[0.8125rem] text-muted-foreground" aria-hidden="true">{THEME_WORDS[theme]}</span>
        <RadioGroup aria-labelledby="theme-label" value={theme} onValueChange={(next) => shellStore.setTheme(next as Theme)} className="flex gap-0.5 rounded-[9px] border border-border bg-secondary p-0.5">
          {THEMES.map((each) => (
            <Radio.Root key={each} value={each} aria-label={THEME_WORDS[each]} title={THEME_WORDS[each]} className="grid h-[26px] w-9 cursor-pointer place-items-center rounded-[7px] border border-transparent text-muted-foreground hover:text-foreground focus-visible:-outline-offset-2 data-checked:border-border-strong data-checked:bg-card data-checked:text-foreground data-checked:shadow-raise phone:h-11 phone:w-11 [&_.icon]:size-3.5"><Icon name={`theme-${each}`} /></Radio.Root>
          ))}
        </RadioGroup>
      </div>
    </Card>
  );
}

export function Control() {
  const { data, isError } = useQuery(viewOptions);
  return (
    <section className={SCREEN} id="area-control" aria-labelledby="area-control-title">
      <ScreenHeader id="area-control-title" title="Control" />
      <ScreenBody isNarrow>
        <Card id="ctl-agents" tabIndex={-1} aria-labelledby="ctl-agents-title">
          <CardTitle id="ctl-agents-title">Agents</CardTitle>
          <CardDescription>
            New default work uses the first available agent. Drag a handle, or press it for the move actions.
          </CardDescription>
          <div className="mt-3">
            <AgentOrder />
          </div>
        </Card>
        <Automation daemon={data?.daemon ?? null} isDown={isError} />
        <Card id="ctl-updates" aria-labelledby="ctl-updates-title">
          <CardTitle id="ctl-updates-title">Updates</CardTitle>
          <CardDescription>
            The installed engine and plugins of Celetis. Update and restart needs your click, and the daemon restarts
            after it.
          </CardDescription>
          <div className="mt-3">
            <UpdateControl />
          </div>
        </Card>
        <Preferences />
        <Status data={data} isDown={isError} />
      </ScreenBody>
      <ProtoLayer />
    </section>
  );
}
