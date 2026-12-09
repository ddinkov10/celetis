export async function confirm(question: string): Promise<'yes' | 'no' | 'no-terminal'> {
  if (!process.stdin.isTTY || !process.stdout.isTTY) return 'no-terminal';
  process.stdout.write(question);
  // Bun's prompt() returns null for an empty line, the same as EOF, so Enter could not take the default.
  const lines = console[Symbol.asyncIterator]();
  const answer = await lines.next();
  await lines.return?.();
  return !answer.done && /^(y|yes)?$/i.test(answer.value.trim()) ? 'yes' : 'no';
}
