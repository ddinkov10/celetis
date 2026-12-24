import { Icon } from '../app/icon.tsx';
import { SCREEN, ScreenBody, ScreenHeader } from '../app/screen.tsx';
import { useShellStore } from '../store.ts';
import { Card, CardTitle } from '../ui/card.tsx';
import { useVariant } from '../app/variant.ts';
import { ThroughputChange } from './looks.tsx';
import { sparkPath, type Tile, tileOf } from './tiles.ts';

const SMALL = 'm-0 text-[0.75rem] leading-normal';

function TileCard({ tile }: { tile: Tile }) {
  const spark = tile.state.kind === 'line' ? sparkPath(tile.state.points) : null;
  return (
    <Card role="group" aria-label={tile.name}>
      <CardTitle>{tile.label}</CardTitle>
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
        <p className="my-0 mr-auto ml-0 font-mono text-[1.5rem] leading-8 font-semibold text-foreground">
          {tile.value}
        </p>
        {tile.state.kind !== 'line' && (
          <p className="m-0 text-[0.8125rem] leading-[1.4] text-muted-foreground">{tile.state.text}</p>
        )}
        {spark && (
          <>
            <svg
              className="h-8 w-24 flex-none fill-none stroke-card-foreground stroke-[1.5] [stroke-linecap:round] [stroke-linejoin:round]"
              viewBox="0 0 96 32"
              aria-hidden="true"
            >
              <path d={spark.d} />
              <circle
                className="fill-foreground stroke-none"
                cx={String(spark.dot.x)}
                cy={String(spark.dot.y)}
                r="2.5"
              />
            </svg>
            <span
              className="font-mono text-[0.6875rem] leading-none font-normal text-card-foreground"
              aria-hidden="true"
            >
              {spark.last % 1 ? spark.last.toFixed(1) : String(spark.last)}
            </span>
          </>
        )}
      </div>
      <p className="mt-1 mb-0 text-[0.75rem] leading-normal text-card-foreground">{tile.unit}</p>
      {tile.change && (
        <p className={`${SMALL} flex items-center gap-1 text-card-foreground`}>
          {tile.change.dir && <Icon name={tile.change.dir === 'up' ? 'trend-up' : 'trend-down'} />}
          <span>{tile.change.text}</span>
        </p>
      )}
      <p className={`${SMALL} text-muted-foreground`}>{tile.window}</p>
    </Card>
  );
}

export function Throughput() {
  const board = useShellStore((state) => state.inputs.board);
  const variant = useVariant();
  return (
    <section className={SCREEN} id="area-throughput" aria-labelledby="area-throughput-title">
      <ScreenHeader id="area-throughput-title" title="Throughput" />
      <ScreenBody>
        {variant === 1 ? (
          board && <ThroughputChange board={board} />
        ) : (
          <div className="grid grid-cols-[minmax(0,1fr)] gap-3 min-[720px]:grid-cols-2">
            {board && (['landed', 'median'] as const).map((kind) => <TileCard key={kind} tile={tileOf(kind, board)} />)}
          </div>
        )}
      </ScreenBody>
    </section>
  );
}
