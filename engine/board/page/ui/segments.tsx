import { Radio } from '@base-ui/react/radio';
import { RadioGroup } from '@base-ui/react/radio-group';
import { cn } from 'cn';
import { Icon } from '../app/icon.tsx';

export const TRACK = 'flex w-fit max-w-full gap-0.5 rounded-[9px] border border-border bg-secondary p-0.5';
export const SEGMENT =
  'inline-flex h-[26px] flex-none cursor-pointer items-center justify-center rounded-[7px] border border-transparent px-2.5 text-sm leading-none font-medium whitespace-nowrap text-muted-foreground transition-[background-color,border-color,color,box-shadow] duration-150 [&:hover:not([aria-disabled=true])]:text-foreground focus-visible:-outline-offset-2 data-checked:border-border-strong data-checked:bg-card data-checked:text-foreground data-checked:shadow-raise aria-selected:border-border-strong aria-selected:bg-card aria-selected:text-foreground aria-selected:shadow-raise aria-disabled:cursor-not-allowed aria-disabled:opacity-[0.42] phone:h-11 phone:min-w-11 [&_.icon]:size-3.5';

type Item<T extends string> = { value: T; text: string; control?: string; isDisabled?: boolean };
type Items<T extends string> = (Item<T> & { icon?: never })[] | (Item<T> & { icon: string })[];
type Name = { 'aria-label': string; 'aria-labelledby'?: never } | { 'aria-labelledby': string; 'aria-label'?: never };

export function Segments<T extends string>({
  value,
  onValueChange,
  items,
  ...name
}: { value: T; onValueChange(next: T): void; items: Items<T> } & Name) {
  return (
    <RadioGroup
      value={value}
      onValueChange={(next) => onValueChange(next as T)}
      className={cn(TRACK, 'flex-wrap')}
      {...name}
    >
      {items.map((item) => (
        <Radio.Root
          key={item.value}
          value={item.value}
          readOnly={item.isDisabled}
          aria-disabled={item.isDisabled || undefined}
          data-control={item.control}
          aria-label={item.icon && item.text}
          title={item.icon && item.text}
          className={cn(SEGMENT, item.icon && 'w-9 px-0 phone:w-11')}
        >
          {item.icon ? <Icon name={item.icon} /> : item.text}
        </Radio.Root>
      ))}
    </RadioGroup>
  );
}
