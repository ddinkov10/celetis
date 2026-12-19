export const priorities = ['urgent', 'high', 'medium', 'low'] as const;
export type Priority = (typeof priorities)[number];

const levelNames = ['Urgent', 'High', 'Medium', 'Low'] as const;

export const missingLevels = (options: readonly string[]): readonly string[] =>
  levelNames.filter((level) => !options.some((option) => option.toLowerCase() === level.toLowerCase()));

export function priorityOf(value: unknown): Priority | null {
  return priorities.find((priority) => priority === value) ?? null;
}
