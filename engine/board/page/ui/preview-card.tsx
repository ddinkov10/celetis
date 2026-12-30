import { PreviewCard as PreviewCardPrimitive } from '@base-ui/react/preview-card';
import { cn } from 'cn';

const createPreviewCard = PreviewCardPrimitive.createHandle;

function PreviewCard<Payload>(props: PreviewCardPrimitive.Root.Props<Payload>) {
  return <PreviewCardPrimitive.Root {...props} />;
}

function PreviewCardTrigger<Payload>(props: PreviewCardPrimitive.Trigger.Props<Payload>) {
  return <PreviewCardPrimitive.Trigger data-slot="preview-card-trigger" delay={200} closeDelay={200} {...props} />;
}

function PreviewCardContent({ className, ...props }: PreviewCardPrimitive.Popup.Props) {
  return (
    <PreviewCardPrimitive.Portal>
      <PreviewCardPrimitive.Positioner
        className="isolate z-50 outline-none"
        align="start"
        side="bottom"
        sideOffset={6}
        collisionPadding={12}
      >
        <PreviewCardPrimitive.Popup
          data-slot="preview-card-content"
          className={cn(
            'w-max max-w-72 rounded-xl bg-popover p-3 text-xs text-pretty text-muted-foreground shadow-float outline-none transition-opacity duration-150 ease-[cubic-bezier(0.2,0.8,0.2,1)] data-starting-style:opacity-0 data-ending-style:opacity-0 data-ending-style:duration-100',
            className,
          )}
          {...props}
        />
      </PreviewCardPrimitive.Positioner>
    </PreviewCardPrimitive.Portal>
  );
}

export { createPreviewCard, PreviewCard, PreviewCardContent, PreviewCardTrigger };
