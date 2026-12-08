import { Meter as MeterPrimitive } from '@base-ui/react/meter';
import { cn } from 'cn';

function Meter({
  className,
  indicatorClassName,
  ...props
}: MeterPrimitive.Root.Props & { indicatorClassName?: string }) {
  return (
    <MeterPrimitive.Root data-slot="meter" {...props}>
      <MeterPrimitive.Track
        data-slot="meter-track"
        className={cn('block h-1.5 w-12 overflow-hidden rounded-full bg-border', className)}
      >
        <MeterPrimitive.Indicator
          data-slot="meter-indicator"
          className={cn('block h-full rounded-full bg-working', indicatorClassName)}
        />
      </MeterPrimitive.Track>
    </MeterPrimitive.Root>
  );
}

export { Meter };
