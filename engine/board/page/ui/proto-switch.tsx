import { Switch } from '@base-ui/react/switch';

// PROTOTYPE #544: throwaway parts of the variants.
export function ProtoSwitch({ id, checked, isBusy, onChange }: { id: string; checked: boolean; isBusy?: boolean; onChange(next: boolean): void }) {
  return (
    <Switch.Root
      checked={checked}
      onCheckedChange={onChange}
      aria-labelledby={`${id}-label`}
      aria-describedby={`${id}-help`}
      aria-busy={isBusy || undefined}
      className="relative inline-flex h-5 w-8 flex-none cursor-pointer items-center rounded-full border border-muted-foreground bg-transparent p-[3px] transition-[background-color,border-color] duration-150 before:absolute before:top-1/2 before:left-1/2 before:size-6 before:-translate-x-1/2 before:-translate-y-1/2 before:content-[''] focus-visible:rounded-full aria-busy:cursor-progress aria-busy:opacity-70 data-checked:border-primary data-checked:bg-primary phone:before:size-11"
    >
      <Switch.Thumb className="block size-3 rounded-full bg-muted-foreground transition-[translate,background-color] duration-150 ease-[cubic-bezier(0.2,0.8,0.2,1)] data-checked:translate-x-3 data-checked:bg-primary-foreground" />
    </Switch.Root>
  );
}
