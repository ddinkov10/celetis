import { Field } from '@base-ui/react/field';
import { Switch } from '@base-ui/react/switch';
import { ToggleGroup } from '@base-ui/react/toggle-group';
import { useQuery } from '@tanstack/react-query';
import { cn } from 'cn';
import { type ReactNode, useEffect, useState } from 'react';
import type { Board, DaemonView } from '../../types.ts';
import { age, clock } from '../../view.ts';
import { AgentOrder } from '../agents/agents.tsx';
import { viewOptions } from '../query.ts';
import { openShortcuts } from '../shortcuts/shortcuts.tsx';
import { shellStore, useShellStore } from '../store.ts';
import { THEME_WORDS, THEMES, type Theme } from '../theme/choice.ts';
import { Button } from '../ui/button.tsx';
import { Card, CardDescription, CardTitle } from '../ui/card.tsx';
import { Toggle } from '../ui/toggle.tsx';
import { capital, SERVER_DOWN } from '../ui.ts';
import { UpdateControl } from '../update/update.tsx';
import { AREA_SCREEN } from './area.ts';
import { Icon } from './icon.tsx';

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

const SWITCH =
  "relative inline-flex h-6 w-10 shrink-0 cursor-pointer items-center rounded-full border border-border-strong bg-secondary p-[2px] transition-colors duration-150 outline-none before:absolute before:-inset-2.5 before:hidden before:content-[''] pointer-coarse:before:block focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-ring data-checked:border-transparent data-checked:bg-primary data-disabled:cursor-not-allowed data-disabled:opacity-50 aria-busy:cursor-progress motion-reduce:transition-none";
const THUMB =
  'block size-[18px] rounded-full bg-muted-foreground shadow-raise transition-transform duration-150 ease-out data-checked:translate-x-4 data-checked:bg-primary-foreground motion-reduce:transition-none';
const LABEL = 'text-[0.8125rem] font-medium text-foreground';
const HELP = 'mt-0.5 mb-0 text-xs leading-[1.45] text-pretty text-muted-foreground';
const SEGMENT =
  'h-6 rounded-md border-0 bg-transparent px-2.5 text-xs font-medium text-muted-foreground shadow-none hover:border-0 hover:text-foreground data-pressed:border-0 data-pressed:bg-card data-pressed:text-foreground data-pressed:shadow-raise pointer-coarse:h-11 pointer-coarse:px-3.5';

function Preferences() {
  const { theme, notify, keys } = useShellStore((state) => state.settings);
  const isNotifying = useShellStore((state) => state.control.isNotifying);
  const isBlocked = 'Notification' in window && Notification.permission === 'denied';
  const isOn = notify && !isBlocked;
  return (
    <Card id="ctl-prefs" aria-labelledby="ctl-prefs-title">
      <CardTitle id="ctl-prefs-title">Notifications, keys, and theme</CardTitle>
      <CardDescription>Settings of this browser. A change takes effect at once.</CardDescription>
      <div className="mt-2 divide-y divide-border">
        <Field.Root className="flex items-center gap-4 py-3.5">
          <div className="min-w-0 flex-1">
            <Field.Label className={LABEL}>Notify</Field.Label>
            <Field.Description className={HELP}>
              {isBlocked
                ? 'The browser blocks notifications for this page. Allow them in the site settings of the browser.'
                : 'A system notification shows when a card needs you and the board is not in front.'}
            </Field.Description>
          </div>
          <Switch.Root
            id="notify"
            className={SWITCH}
            checked={isOn}
            disabled={isBlocked}
            aria-busy={isNotifying || undefined}
            onCheckedChange={() => void shellStore.toggleNotify()}
          >
            <Switch.Thumb className={THUMB} />
          </Switch.Root>
        </Field.Root>
        <Field.Root className="flex items-center gap-4 py-3.5">
          <div className="min-w-0 flex-1">
            <Field.Label className={LABEL}>Single-key shortcuts</Field.Label>
            <Field.Description className={HELP}>j k h l v d r / ?. The keys of a focused card always work.</Field.Description>
          </div>
          <Button variant="ghost" id="keys-open" className={SMALL} title="Keyboard shortcuts (?)" onClick={openShortcuts}>
            <Icon name="keyboard" />
            <span>Shortcuts</span>
          </Button>
          <Switch.Root id="keys-switch" className={SWITCH} checked={keys} onCheckedChange={(next) => shellStore.setKeys(next)}>
            <Switch.Thumb className={THUMB} />
          </Switch.Root>
        </Field.Root>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2.5 py-3.5">
          <div className="min-w-0 flex-[1_1_220px]">
            <span className={LABEL} id="theme-label">
              Theme
            </span>
            <p className={HELP} id="theme-help">
              System follows the setting of the device.
            </p>
          </div>
          <ToggleGroup
            value={[theme]}
            onValueChange={(next) => next[0] && shellStore.setTheme(next[0] as Theme)}
            loopFocus
            aria-labelledby="theme-label"
            aria-describedby="theme-help"
            className="inline-flex shrink-0 gap-0.5 rounded-[9px] border border-border bg-secondary p-0.5"
          >
            {THEMES.map((value) => (
              <Toggle key={value} value={value} className={SEGMENT}>
                {THEME_WORDS[value]}
              </Toggle>
            ))}
          </ToggleGroup>
        </div>
      </div>
    </Card>
  );
}

export function Control() {
  const { data, isError } = useQuery(viewOptions);
  return (
    <section
      className={cn(
        AREA_SCREEN,
        'content-start items-start justify-center justify-items-stretch gap-3.5 overflow-auto grid-cols-[minmax(0,min(100%,720px))] p-5 phone:scroll-pb-[calc(var(--dock)+8px)] phone:p-3',
      )}
      id="area-control"
      aria-labelledby="area-control-title"
    >
      <h2 className="text-sm leading-[1.38] font-semibold tracking-[-0.012em] text-foreground" id="area-control-title">
        Control
      </h2>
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
    </section>
  );
}
