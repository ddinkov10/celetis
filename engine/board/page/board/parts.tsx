import { cn } from 'cn';
import { type FocusEvent, type MouseEvent, type ReactNode, useEffect, useLayoutEffect, useRef } from 'react';
import type { Registry } from '../../../lib/host/names.ts';
import type { Pull } from '../../../lib/resolver/types.ts';
import { cardSign, type Sign, type Tone } from '../../tones.ts';
import type { Action, Card, DaemonView } from '../../types.ts';
import { age, agentOf, clock, knownAgent, prFacts } from '../../view.ts';
import { Icon } from '../app/icon.tsx';
import { Badge } from '../ui/badge.tsx';
import { Button, buttonVariants, TAP } from '../ui/button.tsx';
import { AGENT_ICONS, safeUrl, TYPES } from '../ui.ts';
import { pressId, screen, useScreen } from './state.ts';

export const WARNING =
  'm-0 rounded-lg border border-[color-mix(in_srgb,var(--amber)_30%,transparent)] bg-[color-mix(in_srgb,var(--amber)_9%,transparent)] px-2.5 py-2 text-xs leading-[1.45] text-foreground [overflow-wrap:anywhere]';

const MARK = 'grid min-h-[18px] w-[18px] flex-none place-items-center rounded-xs';
const LETTER = `${MARK} font-sans text-xs leading-none font-semibold text-foreground`;
const BOXED = 'bg-accent [box-shadow:inset_0_0_0_1px_var(--line-strong)]';
const NUM = 'whitespace-nowrap font-mono text-xs text-card-foreground tabular-nums';
const NUM_LINK = `inline-flex min-h-6 min-w-6 items-center [&:hover]:text-foreground ${TAP}`;
const CHIP =
  'inline-flex min-h-[22px] items-center gap-1.5 rounded-sm border pr-2 pl-1.5 font-sans text-xs leading-none font-medium whitespace-nowrap [&_.icon]:size-3';
const CHIP_LINK = `[&:hover]:border-border-strong [&:hover]:text-foreground ${TAP}`;
const NEUTRAL = 'border-border bg-secondary text-card-foreground';
const GOOD =
  'border-[color-mix(in_srgb,var(--ready)_28%,transparent)] bg-[color-mix(in_srgb,var(--ready)_8%,transparent)] text-ready';
const WAITING = `${NEUTRAL} [&_.icon]:text-muted-foreground`;
const CHIP_TONES: Record<string, string> = {
  pr: `${NEUTRAL} font-mono font-normal`,
  'checks-pass': GOOD,
  'checks-fail':
    'border-[color-mix(in_srgb,var(--danger)_30%,transparent)] bg-[color-mix(in_srgb,var(--danger)_8%,transparent)] text-[color-mix(in_srgb,var(--fg)_30%,var(--danger))]',
  'checks-pending': WAITING,
  'review-approved': GOOD,
  'review-changes':
    'border-[color-mix(in_srgb,var(--amber)_30%,transparent)] bg-[color-mix(in_srgb,var(--amber)_8%,transparent)] text-caution',
  'review-required': WAITING,
};
const GATE =
  'inline-flex min-h-[18px] cursor-help items-center rounded-xs px-1.5 font-sans text-xs leading-none font-medium';
const GATE_ON = 'bg-[color-mix(in_srgb,var(--ready)_13%,transparent)] text-ready';
const GATE_OFF = 'border border-dashed border-border-strong bg-transparent text-card-foreground';

const TONES: Record<Tone, string> = {
  needs:
    'bg-[color-mix(in_srgb,var(--needs-tint)_13%,transparent)] text-[color-mix(in_srgb,var(--fg)_20%,var(--needs))]',
  working:
    'bg-[color-mix(in_srgb,var(--working)_13%,transparent)] text-[color-mix(in_srgb,var(--fg)_30%,var(--working))]',
  danger: 'bg-[color-mix(in_srgb,var(--danger)_13%,transparent)] text-[color-mix(in_srgb,var(--fg)_30%,var(--danger))]',
  caution: 'bg-[color-mix(in_srgb,var(--amber)_13%,transparent)] text-[color-mix(in_srgb,var(--fg)_20%,var(--amber))]',
  neutral: 'bg-accent text-card-foreground',
};

export const UNREAD =
  'size-[7px] flex-none rounded-[50%] bg-foreground shadow-[0_0_0_3px_color-mix(in_srgb,var(--fg)_14%,transparent)]';

export function UnreadDot({ className }: { className?: string }) {
  return (
    <i className={cn(UNREAD, className)} title="Changed since you last looked">
      <span className="sr-only">Changed since you last looked</span>
    </i>
  );
}

export function SignBadge({
  sign,
  isTurning = false,
  id,
  className,
  children,
}: {
  sign: Sign;
  isTurning?: boolean;
  id?: string;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <Badge
      id={id}
      variant="state"
      className={cn(TONES[sign.tone], isTurning && 'motion-safe:[&>.icon]:animate-turn', className)}
      title={sign.word}
    >
      <Icon name={sign.icon} />
      <span className="block truncate">{sign.word}</span>
      {children}
    </Badge>
  );
}

export function StateLabel({ card, isMuted = false }: { card: Card; isMuted?: boolean }) {
  return <SignBadge sign={cardSign(card, isMuted)} isTurning={card.state === 'starts'} />;
}

export const IssueState = ({ state }: { state: string }) => (
  <Badge variant="state" className={TONES.neutral}>
    <Icon name={state === 'open' ? 'pending' : 'clear'} />
    <span>{state === 'open' ? 'Open' : 'Closed'}</span>
  </Badge>
);

export function SectionLabel({
  level: Level,
  id,
  title,
  className,
  children,
}: {
  level: 'h2' | 'h3' | 'h4';
  id?: string;
  title?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Level id={id} title={title} className={cn('m-0 text-xs font-semibold text-card-foreground', className)}>
      {children}
    </Level>
  );
}

export const MISSES = 'No issue matches the filter';

export function Empty({
  title,
  text,
  isClear = false,
  icon,
  action,
  id,
}: {
  title: string;
  text?: string;
  isClear?: boolean;
  icon?: string;
  action?: ReactNode;
  id?: string;
}) {
  if (icon)
    return (
      <div id={id} className="flex flex-1 flex-col overflow-auto px-4 py-10 phone:px-3 phone:py-6" tabIndex={-1}>
        <div className="mx-auto mt-[max(0px,calc(18vh-64px))] grid w-full max-w-[420px] justify-items-center gap-1.5 text-center">
          <span className="mb-2 grid size-10 place-items-center rounded-xl border border-border bg-card text-card-foreground shadow-raise">
            <Icon name={icon} />
          </span>
          <h3 className="m-0 text-base font-semibold text-foreground">{title}</h3>
          <p className="m-0 text-sm text-pretty text-muted-foreground">{text}</p>
          {action && <div className="mt-3 grid justify-items-center gap-2">{action}</div>}
        </div>
      </div>
    );
  return (
    <p className="empty m-0 px-1 py-2 text-sm text-muted-foreground" tabIndex={-1}>
      <span className="inline-flex items-center gap-1.5 align-top font-medium text-card-foreground [&_.icon]:size-3.5 [&_.icon]:text-ready">
        {isClear && <Icon name="clear" />}
        {title}
      </span>
      {text && <span className="block">{text}</span>}
    </p>
  );
}

export function IssueCount({ count }: { count: number }) {
  return (
    <Badge variant="number" className="relative">
      {count}
      <span className="sr-only">{count === 1 ? ' issue' : ' issues'}</span>
    </Badge>
  );
}

export function Link({
  className,
  anchorClassName,
  url,
  label,
  title,
  children,
}: {
  className: string;
  anchorClassName?: string;
  url?: string | null;
  label?: string;
  title?: string;
  children: ReactNode;
}) {
  const href = safeUrl(url);
  const shared = { 'aria-label': label, title };
  return href ? (
    <a {...shared} className={cn(className, anchorClassName) || undefined} href={href} target="_blank" rel="noreferrer">
      {children}
    </a>
  ) : (
    <span {...shared} className={className || undefined}>
      {children}
    </span>
  );
}

export function Num({
  url,
  className,
  children,
}: {
  url: string | null | undefined;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Link className={cn(NUM, className)} anchorClassName={NUM_LINK} url={url}>
      {children}
    </Link>
  );
}

export function Timed({
  iso,
  isFine = false,
  suffix = '',
  className = '',
}: {
  iso: string;
  isFine?: boolean;
  suffix?: string;
  className?: string;
}) {
  const now = useScreen((state) => state.now);
  return (
    <time className={cn('time tabular-nums', className)} dateTime={iso} title={clock(iso, true)}>
      {`${age(iso, now, isFine)}${suffix}`}
    </time>
  );
}

export function Mark({
  card,
  registry,
  identifiedByText = false,
}: {
  card: Card;
  registry: Registry;
  identifiedByText?: boolean;
}) {
  const agent = agentOf(card, registry);
  if (agent) {
    const known = knownAgent(registry, card.agent) ? card.agent : null;
    return (
      <span className={cn(LETTER, (known === null || known === 'opencode') && BOXED)} title={agent.name}>
        {known ? (
          <img
            className={known === 'opencode' ? 'size-3 object-contain' : 'size-[18px] object-contain'}
            src={AGENT_ICONS[known]}
            alt={identifiedByText ? '' : agent.name}
          />
        ) : (
          agent.letter
        )}
      </span>
    );
  }
  const name = Object.hasOwn(TYPES, card.type as string)
    ? (TYPES[card.type as string] as string)
    : card.number === null
      ? 'terminal'
      : 'nolane';
  return (
    <span
      className={`${MARK} text-card-foreground [&_.icon]:size-[13px]`}
      title={!card.type && card.number !== null ? 'No lane yet' : undefined}
    >
      <Icon name={name} />
    </span>
  );
}

const chipIcon = (kind: string) =>
  kind === 'pr'
    ? 'pr'
    : kind.startsWith('checks-fail')
      ? 'xcircle'
      : kind.startsWith('checks-pass') || kind === 'review-approved'
        ? 'check'
        : 'clock';

export function PrChips({ pr }: { pr: Pull | null | undefined }) {
  const items = prFacts(pr);
  if (items.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map((item) => (
        <Link key={item.kind} className={cn(CHIP, CHIP_TONES[item.kind])} anchorClassName={CHIP_LINK} url={item.url}>
          <Icon name={chipIcon(item.kind)} />
          {item.text}
        </Link>
      ))}
    </div>
  );
}

export function GateLabel({ mode, className = '' }: { mode: DaemonView['auto']; className?: string }) {
  const on = mode === 'on';
  return (
    <span
      className={cn(GATE, on ? GATE_ON : GATE_OFF, className)}
      title={on ? 'Auto mode of the daemon starts this step by itself' : 'Auto mode is off: this step waits for Run.'}
    >
      {on ? 'auto' : 'auto off'}
    </span>
  );
}

export function IconButton({
  name,
  label,
  press,
  className = '',
  title = label,
  id,
}: {
  id?: string;
  name: string;
  label: string;
  press: (event: MouseEvent<HTMLButtonElement>) => unknown;
  className?: string;
  title?: string;
}) {
  return (
    <Button
      variant="icon"
      size="icon"
      id={id}
      className={className}
      aria-label={label}
      title={title}
      onClick={(event) => {
        event.stopPropagation();
        press(event);
      }}
    >
      <Icon name={name} />
    </Button>
  );
}

export function ActionButton({
  card,
  action,
  isQuiet = false,
  className: extra = '',
}: {
  card: Card;
  action: Action;
  isQuiet?: boolean;
  className?: string;
}) {
  const isBusy = useScreen((state) => state.pressing.has(pressId(card, action)));
  const variant = isQuiet || action.isGhost ? 'secondary' : 'primary';
  const shared = {
    title: action.title,
    'aria-label': action.name,
    'aria-disabled': action.isDisabled || isBusy ? ('true' as const) : undefined,
  };
  const inner = (
    <>
      <Icon name={action.icon} />
      <span className="label">{isBusy && action.busy ? action.busy : action.label}</span>
    </>
  );
  if (action.href)
    return (
      <a
        {...shared}
        data-slot="button"
        className={buttonVariants({ variant, size: 'action', className: extra })}
        href={safeUrl(action.href) ?? undefined}
        target="_blank"
        rel="noreferrer"
        onClick={(event) => event.stopPropagation()}
      >
        {inner}
      </a>
    );
  return (
    <Button
      variant={variant}
      size="action"
      className={extra}
      {...shared}
      aria-busy={isBusy ? 'true' : undefined}
      onClick={(event) => {
        event.stopPropagation();
        void screen.press(card, action);
      }}
    >
      {inner}
    </Button>
  );
}

// Chrome scroll anchoring moves a scroller when a read puts content above its view; the old redraw left the scroll alone.
// A write to scrollTop ends a smooth scroll, so a scroller between its scroll and scrollend events keeps its own position.
export const useKeptScroll = (find: () => HTMLElement[], content: unknown) => {
  const tops = useRef(new Map<HTMLElement, number>());
  const scrolling = useRef(new WeakSet<EventTarget>());
  const was = useRef(content);
  if (was.current !== content) tops.current = new Map(find().map((node) => [node, node.scrollTop] as const));
  useEffect(() => {
    const start = (event: Event) => scrolling.current.add(event.target as EventTarget);
    const end = (event: Event) => scrolling.current.delete(event.target as EventTarget);
    document.addEventListener('scroll', start, true);
    document.addEventListener('scrollend', end, true);
    return () => {
      document.removeEventListener('scroll', start, true);
      document.removeEventListener('scrollend', end, true);
    };
  }, []);
  useLayoutEffect(() => {
    if (was.current !== content)
      for (const [node, top] of tops.current)
        if (node.isConnected && !scrolling.current.has(node)) node.scrollTop = top;
    was.current = content;
  });
};

export const useKeptFocus = <T extends HTMLElement>(find: (box: T, lost: HTMLElement) => HTMLElement | null) => {
  const ref = useRef<T>(null);
  const focused = useRef<HTMLElement | null>(null);
  const held = useRef(false);
  // Read before the commit: a removed focused node leaves the focus on body after it.
  held.current = ref.current?.contains(document.activeElement) ?? false;
  useLayoutEffect(() => {
    const lost = focused.current;
    if (!ref.current || !lost || lost.isConnected) return;
    focused.current = null;
    if (held.current && document.activeElement === document.body)
      find(ref.current, lost)?.focus({ preventScroll: true });
  });
  return {
    ref,
    onFocus: (event: FocusEvent) => {
      focused.current = event.target as HTMLElement;
    },
    onBlur: (event: FocusEvent) => {
      if (event.relatedTarget) focused.current = null;
    },
  };
};
