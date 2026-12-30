import { cn } from 'cn';
import { type Tile, tileOf } from '../../tiles.ts';
import { clock, failedRead } from '../../view.ts';
import { Icon } from '../app/icon.tsx';
import { BoardReading, SCREEN, ScreenBody, ScreenHeader } from '../app/screen.tsx';
import { Value, WARNING } from '../board/parts.tsx';
import { FRAME } from '../board/row.tsx';
import { useShellStore } from '../store.ts';
import { IssueChart } from '../timeline/chart.tsx';
import { FRAME_INSET } from '../ui/card.tsx';

function Bars({ bars }: { bars: NonNullable<Tile['bars']> }) {
  const max = Math.max(...bars.map((bar) => bar.value ?? 0), 0.1);
  return (
    <>
      <div className="grid h-16 grid-cols-8 items-end gap-1.5" aria-hidden="true">
        {bars.map((bar, at) => (
          <i
            key={at}
            className={cn(
              'block min-h-0.5 rounded-xs',
              bar.value === null
                ? 'bg-border'
                : at === 7
                  ? 'bg-foreground'
                  : at === 6
                    ? 'bg-muted-foreground'
                    : 'bg-border-strong',
            )}
            style={{ height: `${((bar.value ?? 0) / max) * 100}%` }}
          />
        ))}
      </div>
      <ol className="sr-only">
        {bars.map((bar, at) => (
          <li key={at}>{bar.text}</li>
        ))}
      </ol>
    </>
  );
}

function TileCard({ tile }: { tile: Tile }) {
  return (
    // biome-ignore lint/a11y/useSemanticElements: a tile holds no form control, so it is no fieldset
    <div
      role="group"
      aria-label={tile.name}
      className={cn(FRAME, 'grid content-start min-[720px]:row-span-3 min-[720px]:grid-rows-subgrid')}
    >
      <div className={cn(FRAME_INSET, 'grid content-start gap-4 py-5')}>
        <h3 className="m-0 text-sm font-semibold text-card-foreground">{tile.label}</h3>
        <div className="grid gap-1.5">
          <p className="m-0 flex items-center gap-2 text-[1.75rem] leading-9 font-semibold tracking-[-0.02em] text-foreground">
            {tile.dir && (
              <span className="grid flex-none text-card-foreground [&_.icon]:size-6">
                <Icon name={tile.dir === 'up' ? 'trend-up' : 'trend-down'} />
              </span>
            )}
            {tile.lead}
          </p>
          {tile.under.map((line) => (
            <p key={line} className="m-0 text-sm text-muted-foreground">
              {line}
            </p>
          ))}
        </div>
      </div>
      <dl className="m-0 grid grid-cols-2 border-y border-border bg-panel text-sm">
        {(['Last 7 days', '7 days before'] as const).map((name, at) => (
          <div
            key={name}
            className={cn(
              FRAME_INSET,
              'flex items-baseline justify-between gap-2 border-l border-border py-2.5 first:border-l-0 rail:flex-col rail:gap-0.5',
            )}
          >
            <Value name={name} className="m-0">
              {tile.weeks[at]}
            </Value>
          </div>
        ))}
      </dl>
      <div className={cn(FRAME_INSET, 'grid content-start gap-3 py-4')}>
        {tile.bars && <Bars bars={tile.bars} />}
        <p className="m-0 text-xs text-muted-foreground">{tile.foot}</p>
      </div>
    </div>
  );
}

export function Throughput() {
  const board = useShellStore((state) => state.inputs.board);
  const history = board?.trends.delivery;
  return (
    <section className={SCREEN} id="area-throughput" aria-labelledby="area-throughput-title">
      <ScreenHeader id="area-throughput-title" title="Throughput" />
      <ScreenBody>
        {!board && <BoardReading />}
        {history?.error && (
          <p className={WARNING} role="status">
            {failedRead('history', history.error, history.readAt ? clock(history.readAt) : undefined)}
          </p>
        )}
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4 min-[720px]:grid-cols-2 min-[720px]:gap-y-0">
          {board && (['landed', 'median'] as const).map((kind) => <TileCard key={kind} tile={tileOf(kind, board)} />)}
        </div>
        <IssueChart />
      </ScreenBody>
    </section>
  );
}
