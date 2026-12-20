export type Stage = Readonly<{ key: string; count: number }>;

export function shownStage(stages: readonly Stage[], pressed: string | null): string | null {
  if (pressed !== null && stages.some((stage) => stage.key === pressed)) return pressed;
  return (stages.find((stage) => stage.count > 0) ?? stages[0])?.key ?? null;
}
