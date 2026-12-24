import { cn } from 'cn';
import type { Board } from '../../types.ts';
import { Icon } from '../app/icon.tsx';
import { FRAME } from '../board/row.tsx';
import { type Kind, type Tile, tileOf } from './tiles.ts';

// PROTOTYPE (#546): the accepted look of Throughput.
const KINDS = ['landed', 'median'] as const;
const SMALL = 'text-xs text-muted-foreground';

const textOf = (kind: Kind, value: number | null) =>
  value === null ? '–' : kind === 'landed' ? String(value) : value.toFixed(1);

const viewOf = (kind: Kind, board: Board) => {
  const tile = tileOf(kind, board);
  const series = board.trends.delivery.windows?.map((each) => (kind === 'landed' ? each.landed : each.medianDays)) ?? [];
  const [lead = null, rest = ''] = tile.change ? tile.change.text.split(/ (?=than |as )/) : [];
  return { kind, tile, series, lead, rest, now: series[7] ?? null, before: series[6] ?? null };
};
type View = ReturnType<typeof viewOf>;

const Trend = ({ tile, className }: { tile: Tile; className?: string }) =>
  tile.change?.dir ? (
    <span className={cn('grid flex-none text-card-foreground', className)}>
      <Icon name={tile.change.dir === 'up' ? 'trend-up' : 'trend-down'} />
    </span>
  ) : null;

function Bars({ view }: { view: View }) {
  const max = Math.max(...view.series.map((value) => value ?? 0), 0.1);
  return (
    <div className="grid h-16 grid-cols-8 items-end gap-1.5" aria-hidden="true">
      {view.series.map((value, at) => (
        <i
          key={at}
          className={cn(
            'block min-h-0.5 rounded-xs',
            value === null ? 'bg-border' : at === 7 ? 'bg-foreground' : at === 6 ? 'bg-muted-foreground' : 'bg-border-strong',
          )}
          style={{ height: `${((value ?? 0) / max) * 100}%` }}
        />
      ))}
    </div>
  );
}

const unitOf = (kind: Kind) => (kind === 'landed' ? '' : ' d');

function Missing({ tile }: { tile: Tile }) {
  return tile.state.kind === 'line' ? null : (
    <p className="m-0 text-sm text-muted-foreground">{tile.state.text}</p>
  );
}

const Foot = ({ view }: { view: View }) => (
  <p className={cn('m-0', SMALL)}>
    {view.kind === 'median' && `${view.tile.unit} · `}
    {view.tile.window} · from {view.tile.source}
  </p>
);

export function ThroughputChange({ board }: { board: Board }) {
  return (
    <div className="mx-auto grid w-full max-w-[1280px] grid-cols-[minmax(0,1fr)] gap-4 min-[720px]:grid-cols-2">
      {KINDS.map((kind) => {
        const view = viewOf(kind, board);
        const { tile } = view;
        return (
          <section key={kind} role="group" aria-label={tile.name} className={cn(FRAME, 'grid content-start')}>
            <div className="grid gap-4 px-5 py-5 phone:px-4">
              <h3 className="m-0 text-sm font-semibold text-card-foreground">{tile.label}</h3>
              <div className="grid gap-1.5">
                <p className="m-0 flex items-center gap-2 text-[1.75rem] leading-9 font-semibold tracking-[-0.02em] text-foreground">
                  <Trend tile={tile} className="[&_.icon]:size-6" />
                  {view.lead ?? tile.value}
                </p>
                {view.rest && <p className="m-0 text-sm text-muted-foreground">{view.rest}</p>}
                <Missing tile={tile} />
              </div>
            </div>
            <dl className="m-0 grid grid-cols-2 border-y border-border bg-panel text-sm">
              {([['Last 7 days', view.now], ['7 days before', view.before]] as const).map(([name, value]) => (
                <div key={name} className="flex items-baseline justify-between gap-2 border-l border-border px-5 py-2.5 first:border-l-0 rail:flex-col rail:gap-0.5 phone:px-4">
                  <dt className="text-muted-foreground">{name}</dt>
                  <dd className="m-0 font-mono font-medium text-foreground">
                    {textOf(kind, value)}
                    {value !== null && unitOf(kind)}
                  </dd>
                </div>
              ))}
            </dl>
            <div className="grid gap-3 px-5 py-4 phone:px-4">
              {view.series.length > 0 && <Bars view={view} />}
              <Foot view={view} />
            </div>
          </section>
        );
      })}
    </div>
  );
}
