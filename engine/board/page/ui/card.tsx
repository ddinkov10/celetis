import { mergeProps } from '@base-ui/react/merge-props';
import { useRender } from '@base-ui/react/use-render';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from 'cn';
import type * as React from 'react';

export const FRAME_INSET = 'px-4 phone:px-3';
export const FRAME_HEAD = cn(FRAME_INSET, 'flex min-h-[44px] items-center py-1.5');
export const TITLE_TRACKING = 'tracking-[-0.012em]';
export const FRAME_TITLE = cn('m-0 text-base leading-[1.38] font-semibold text-foreground', TITLE_TRACKING);

const cardVariants = cva('group/card rounded-xl border border-border bg-card text-card-foreground', {
  variants: { inset: { default: 'min-w-0 px-4 py-3.5 shadow-raise', none: '' } },
  defaultVariants: { inset: 'default' },
});

function Card({
  className,
  inset,
  render,
  ...props
}: useRender.ComponentProps<'section'> & VariantProps<typeof cardVariants>) {
  return useRender({
    defaultTagName: 'section',
    props: mergeProps<'section'>({ className: cn(cardVariants({ inset }), className) }, props),
    render,
    state: { slot: 'card' },
  });
}

function CardTitle({ className, ...props }: React.ComponentProps<'h3'>) {
  return <h3 data-slot="card-title" className={cn(FRAME_TITLE, className)} {...props} />;
}

function CardDescription({ className, ...props }: React.ComponentProps<'p'>) {
  return (
    <p
      data-slot="card-description"
      className={cn('mt-2 mb-0 text-sm leading-normal text-pretty text-muted-foreground', className)}
      {...props}
    />
  );
}

export { Card, CardDescription, CardTitle };
