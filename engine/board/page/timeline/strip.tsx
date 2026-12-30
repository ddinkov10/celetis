import { cn } from 'cn';
import { HOUR, hoursOf, type Phase, WEEK_HOURS } from '../../timeline.ts';
import type { TimelineIssue } from '../../types.ts';
import { FRAME_INSET } from '../ui/card.tsx';
import { PHASE_FILL } from './marks.tsx';
import { type Hours, moveTo } from './range.ts';

const DAY = new Intl.DateTimeFormat('en-GB', { weekday: 'short' });

export type View = Readonly<{
  from: number;
  to: number;
  isFollowing: boolean;
  hours: Hours;
  now: number;
  text: string;
}>;

export function Strip({ issues, view }: { issues: readonly TimelineIssue[]; view: View }) {
  const { from, to, isFollowing, hours, now, text } = view;
  const start = now - WEEK_HOURS * HOUR;
  const slots = hoursOf(issues, now).map((parts) => Object.entries(parts) as [Phase, number][]);
  const peak = Math.max(...slots.map((parts) => parts.reduce((sum, [, ms]) => sum + ms, 0)), 1);
  const x = (at: number) => Math.min(100, Math.max(0, ((at - start) / (WEEK_HOURS * HOUR)) * 100));
  const max = WEEK_HOURS - hours;
  // A place between two ends keeps off both, so that Home and End still change the value there.
  const inner = Math.min(max - 1, Math.max(1, Math.round((from - start) / HOUR)));
  const value = isFollowing ? max : from <= start ? 0 : inner;
  const days = Array.from({ length: 7 }, (_, i) => new Date(now - i * 24 * HOUR).setHours(0, 0, 0, 0));
  return (
    <div className={cn(FRAME_INSET, 'grid gap-2 border-t border-border bg-panel pt-3 pb-2')}>
      <div className="relative h-14 rounded-lg has-focus-visible:outline-2 has-focus-visible:outline-offset-6 has-focus-visible:outline-ring has-focus-visible:outline-solid">
        <div className="absolute inset-0 flex items-end" aria-hidden="true">
          {slots.map((parts, i) => (
            <span key={i} className="flex h-full min-w-0 flex-1 flex-col-reverse not-last:pr-px">
              {parts.map(
                ([phase, ms]) =>
                  ms > 0 && <i key={phase} className={PHASE_FILL[phase]} style={{ height: `${(ms / peak) * 100}%` }} />,
              )}
            </span>
          ))}
        </div>
        <span
          aria-hidden="true"
          className="absolute inset-y-0 left-0 rounded-l-xs bg-panel opacity-65 dark:opacity-40"
          style={{ width: `${x(from)}%` }}
        />
        <span
          aria-hidden="true"
          className="absolute inset-y-0 right-0 rounded-r-xs bg-panel opacity-65 dark:opacity-40"
          style={{ width: `${100 - x(to)}%` }}
        />
        <span
          aria-hidden="true"
          className="absolute -inset-y-1 rounded-sm border-2 border-foreground"
          style={{ left: `${x(from)}%`, width: `${x(to) - x(from)}%` }}
        />
        <input
          type="range"
          aria-label="Hours in view, over the last 7 days"
          aria-valuetext={text}
          className="absolute inset-0 m-0 h-full w-full cursor-ew-resize opacity-0"
          min={0}
          max={max}
          step={1}
          value={value}
          onChange={({ currentTarget }) => {
            const next = Number(currentTarget.value);
            moveTo(next === max ? null : start + (next + hours) * HOUR, now);
          }}
        />
      </div>
      <div className="relative h-4 text-xs text-muted-foreground" aria-hidden="true">
        {days.map(
          (day) =>
            day > start &&
            x(day) < 95 && (
              <span key={day} className="absolute whitespace-nowrap" style={{ left: `${x(day)}%` }}>
                {DAY.format(day)}
                <span className="phone:hidden">{` ${new Date(day).getDate()}`}</span>
              </span>
            ),
        )}
      </div>
    </div>
  );
}
