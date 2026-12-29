import { mergeProps } from '@base-ui/react/merge-props';
import { useRender } from '@base-ui/react/use-render';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from 'cn';

const badgeVariants = cva(
  'group/badge inline-flex w-fit shrink-0 gap-1 overflow-hidden whitespace-nowrap rounded-sm border border-transparent text-xs leading-none font-medium tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring [&>svg]:pointer-events-none',
  {
    variants: {
      variant: {
        default: 'h-5 items-center justify-center bg-primary px-2 text-primary-foreground',
        secondary: 'h-5 items-center justify-center bg-secondary px-2 text-secondary-foreground',
        outline: 'h-5 items-center justify-center border-border px-2 text-foreground',
        number:
          'h-auto min-h-5 min-w-6 items-center justify-center overflow-visible border-0 bg-accent px-1.5 font-sans text-card-foreground',
        needs:
          'h-[18px] min-w-[18px] items-center justify-center border-0 rounded-[9px] bg-needs px-[5px] leading-[18px] font-semibold text-primary-foreground',
      },
    },
    defaultVariants: { variant: 'default' },
  },
);

export function Badge({
  className,
  variant = 'default',
  render,
  ...props
}: useRender.ComponentProps<'span'> & VariantProps<typeof badgeVariants>) {
  return useRender({
    defaultTagName: 'span',
    props: mergeProps<'span'>({ className: cn(badgeVariants({ variant }), className) }, props),
    render,
    state: { slot: 'badge', variant },
  });
}
