import { useQuery } from '@tanstack/react-query';
import { cn } from 'cn';
import { type ReactNode, useEffect, useState } from 'react';
import type { Board, DaemonView } from '../../types.ts';
import { age, clock } from '../../view.ts';
import { AgentOrder } from '../agents/agents.tsx';
import { terminalWord } from '../home.ts';
import { viewOptions } from '../query.ts';
import { openShortcuts } from '../shortcuts/shortcuts.tsx';
import { shellStore, useShellStore } from '../store.ts';
import { THEME_WORDS, THEMES } from '../theme/choice.ts';
import { Button } from '../ui/button.tsx';
import { Kbd } from '../ui/kbd.tsx';
import { Segments } from '../ui/segments.tsx';
import { SETTINGS_ROW, SettingsCard, SettingsRow } from '../ui/settings.tsx';
import { Switch } from '../ui/switch.tsx';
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

function Code({ children }: { children: string }) {
  return <code className="font-mono text-xs leading-none">{children}</code>;
}

function Automation({ daemon, isDown }: { daemon: DaemonView | null; isDown: boolean }) {
  const auto = isDown ? null : (daemon?.auto ?? null);
  return (
    <SettingsCard id="ctl-auto" title="Automation">
      <SettingsRow
        id="ctl-auto-mode"
        label="Auto mode"
        value={isDown ? 'No daemon answers' : auto ? capital(auto) : 'Not read yet'}
        help={
          isDown ? (
            <>
              Start the daemon in a terminal: <Code>celetis daemon start</Code>
            </>
          ) : (
            <>
              The daemon starts each auto step by itself.
              {auto && (
                <>
                  {' '}
                  Change it in a terminal: <Code>{`celetis daemon auto ${auto === 'on' ? 'off' : 'on'}`}</Code>
                </>
              )}
            </>
          )
        }
      />
    </SettingsCard>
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
  action,
}: {
  id: string;
  tone: Tone;
  title: string;
  name: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <li
      id={id}
      data-tone={tone}
      title={title || undefined}
      className={cn(SETTINGS_ROW, 'flex min-h-12 items-center gap-3 py-2 text-[0.8125rem]')}
    >
      <span className="min-w-0 flex-1 text-foreground">{name}</span>
      <span
        className={cn(
          'inline-flex min-w-0 items-center gap-2 text-end wrap-anywhere tabular-nums',
          tone === 'fail' ? 'text-caution' : 'text-muted-foreground',
        )}
      >
        <i className={cn('size-1.5 flex-none rounded-full', DOT[tone])} />
        <span>{children}</span>
      </span>
      {action}
    </li>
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
      ? `Cannot read: ${source.error}`
      : source.readAt
        ? `${name} was read at ${clock(source.readAt)}`
        : '';
  const terminalTone: Tone = terminal?.ok === true ? 'ok' : terminal?.ok === false ? 'fail' : 'wait';
  const daemonItem = isDown
    ? { text: 'Not running', tone: 'fail' as const, title: 'The board server does not answer.' }
    : daemon
      ? {
          text: `Auto ${daemon.auto}`,
          tone: AUTO[daemon.auto].tone,
          title: `The daemon PID ${daemon.pid} runs. ${AUTO[daemon.auto].title}`,
        }
      : { text: 'Checking', tone: 'wait' as const, title: '' };
  return (
    <SettingsCard id="ctl-status" title="Board status">
      <ul className="m-0 list-none p-0">
        <StatusRow
          id="fresh"
          tone={freshTone}
          title={freshTitle}
          name={name}
          action={
            <Button
              variant="secondary"
              id="refresh"
              className="phone:min-h-11 phone:min-w-11 data-done:[&_.icon]:text-ready"
              aria-busy={control.refresh === 'busy' || undefined}
              data-done={control.refresh === 'done' ? '' : undefined}
              title={control.refresh === 'done' ? `${readAgain}: done` : `${readAgain} (r)`}
              onClick={() => void shellStore.refresh()}
            >
              <Icon name="refresh" />
              <span className="label">Refresh</span>
            </Button>
          }
        >
          {isDown ? (
            SERVER_DOWN
          ) : source.error ? (
            `Cannot read: ${source.error}`
          ) : source.readAt ? (
            <>
              Read{' '}
              <time className="time tabular-nums" dateTime={source.readAt} title={clock(source.readAt, true)}>
                {age(source.readAt, now)} ago
              </time>
            </>
          ) : (
            'No data yet'
          )}
        </StatusRow>
        <StatusRow
          id="terminal"
          tone={terminalTone}
          title={terminal?.error ? `Herdr: ${terminal.error}` : 'Run and Go use Herdr'}
          name="Herdr"
        >
          {terminalWord(terminal?.ok)}
        </StatusRow>
        <StatusRow id="daemon" tone={daemonItem.tone} title={daemonItem.title} name="Daemon">
          {daemonItem.text}
        </StatusRow>
      </ul>
    </SettingsCard>
  );
}

function Preferences() {
  const { theme, notify, keys } = useShellStore((state) => state.settings);
  const isNotifying = useShellStore((state) => state.control.isNotifying);
  const isBlocked = 'Notification' in window && Notification.permission === 'denied';
  return (
    <SettingsCard id="ctl-prefs" title="Notifications, keys, and theme">
      <SettingsRow
        id="notify"
        label="Notifications"
        help={
          isBlocked
            ? 'The browser blocks notifications for this page. Allow them in its site settings.'
            : 'A system notification shows when a card needs you and the board is not in front.'
        }
      >
        <Switch
          id="notify"
          checked={notify && !isBlocked}
          isBusy={isNotifying}
          onCheckedChange={() => void shellStore.toggleNotify()}
        />
      </SettingsRow>
      <SettingsRow
        id="keys"
        label="Single-key shortcuts"
        help="The keys of a focused card always work."
        className="no-hover:hidden"
      >
        <Switch id="keys" checked={keys} onCheckedChange={(next) => shellStore.setKeys(next)} />
      </SettingsRow>
      <button
        type="button"
        onClick={openShortcuts}
        className={cn(
          'flex min-h-12 w-[calc(100%-16px)] phone:w-[calc(100%-12px)] items-center gap-2 border-0 border-solid bg-transparent py-2.5 ps-0 text-start text-[0.8125rem] text-foreground focus-visible:-outline-offset-2 no-hover:hidden [&:hover_.icon]:text-foreground',
          SETTINGS_ROW,
        )}
      >
        <span className="flex-1">All shortcuts</span>
        <Kbd>?</Kbd>
        <span className="text-muted-foreground [&_.icon]:size-3">
          <Icon name="chevron" />
        </span>
      </button>
      <SettingsRow id="theme" label="Theme" value={THEME_WORDS[theme]}>
        <Segments
          aria-labelledby="theme-label"
          value={theme}
          onValueChange={(next) => shellStore.setTheme(next)}
          items={THEMES.map((each) => ({ value: each, text: THEME_WORDS[each], icon: `theme-${each}` }))}
        />
      </SettingsRow>
    </SettingsCard>
  );
}

export function Control() {
  const { data, isError } = useQuery(viewOptions);
  return (
    <section className={SCREEN} id="area-control" aria-labelledby="area-control-title">
      <ScreenHeader id="area-control-title" title="Control" />
      <ScreenBody isNarrow>
        <SettingsCard
          id="ctl-agents"
          tabIndex={-1}
          title="Agents"
          note="New default work uses the first available agent. Drag a handle, or press it for the move actions."
        >
          <AgentOrder />
        </SettingsCard>
        <Automation daemon={data?.daemon ?? null} isDown={isError} />
        <SettingsCard id="ctl-updates" title="Updates">
          <SettingsRow
            id="ctl-updates-celetis"
            label="Engine and plugins"
            help="An update starts only after your click. The daemon restarts after it."
          >
            <UpdateControl />
          </SettingsRow>
        </SettingsCard>
        <Preferences />
        <Status data={data} isDown={isError} />
      </ScreenBody>
    </section>
  );
}
