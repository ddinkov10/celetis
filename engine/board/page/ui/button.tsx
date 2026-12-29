import { Button as ButtonPrimitive } from '@base-ui/react/button';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from 'cn';
import { Icon } from '../app/icon.tsx';

export const TAP =
  'phone:relative phone:before:absolute phone:before:top-1/2 phone:before:left-1/2 phone:before:h-[max(100%,44px)] phone:before:w-[max(100%,44px)] phone:before:content-[""] phone:before:[transform:translate(-50%,-50%)]';
const LABEL = 'text-sm leading-none font-medium whitespace-nowrap';
const FADE = '[transition:background-color_.15s,border-color_.15s,color_.15s,opacity_.15s,scale_.1s,transform_.1s]';

const variants = cva(
  'group/button inline-flex shrink-0 select-none items-center justify-center rounded-lg border border-transparent py-0 focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring active:scale-[0.97] aria-busy:cursor-progress aria-busy:opacity-70 motion-safe:aria-busy:[&_.icon]:animate-turn aria-disabled:cursor-not-allowed aria-disabled:opacity-[0.42] aria-disabled:active:scale-100 aria-busy:aria-disabled:cursor-progress aria-busy:aria-disabled:opacity-70 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        primary: `${TAP} select-auto ${FADE} bg-primary text-primary-foreground [&:hover:not([aria-disabled=true])]:opacity-[0.88]`,
        secondary: `${TAP} select-auto ${FADE} border-border bg-secondary text-foreground [&:hover:not([aria-disabled=true])]:border-border-strong [&:hover:not([aria-disabled=true])]:bg-accent`,
        quiet: `${TAP} select-auto ${FADE} bg-transparent text-card-foreground [&:hover:not([aria-disabled=true])]:bg-accent [&:hover:not([aria-disabled=true])]:text-foreground`,
        icon: `${TAP} grid select-auto justify-normal place-items-center ${FADE} border-0 bg-transparent text-muted-foreground [&:hover:not([aria-disabled=true])]:bg-accent [&:hover:not([aria-disabled=true])]:text-foreground`,
      },
      size: {
        default: `h-7 gap-1.5 px-[11px] ${LABEL} [&_svg]:pointer-events-none [&_.icon]:size-[13px]`,
        action: `min-h-7 gap-1.5 px-[11px] ${LABEL} [&_.icon]:size-[13px]`,
        icon: 'size-[26px] rounded-[7px] p-0 [&_.icon]:size-3.5',
      },
    },
    defaultVariants: { variant: 'primary', size: 'default' },
  },
);

export const buttonVariants = (props: Parameters<typeof variants>[0]) => cn(variants(props));

export function Button({
  className,
  variant = 'primary',
  size = 'default',
  isBusy = false,
  children,
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof variants> & { isBusy?: boolean }) {
  return (
    <ButtonPrimitive
      data-slot="button"
      aria-busy={isBusy || undefined}
      className={buttonVariants({ variant, size, className })}
      {...props}
    >
      {isBusy && <Icon name="works" />}
      {children}
    </ButtonPrimitive>
  );
}
