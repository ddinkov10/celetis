const HEADING = /^ {0,3}#{1,6}[ \t]+(.*?)(?:[ \t]+#+)?[ \t\r]*$/;
const SPEC = /^Spec: \d{4}-\d{2}-\d{2}[ \t\r]*$/;

const isBlank = (line: string) => line.trim() === '';

export const withoutIntent = (title: string): string => title.replace(/^Intent: /, '');

export function bodyWithoutTitle(body: string, title: string): string {
  const names = [title, withoutIntent(title)];
  const lines = body.split('\n');
  let at = lines.findIndex((line) => !isBlank(line));
  if (at >= 0 && SPEC.test(lines[at] ?? '')) {
    at = lines.findIndex((line, index) => index > at && !isBlank(line));
  }
  if (at < 0) return body;
  const heading = HEADING.exec(lines[at] ?? '');
  if (!heading || !names.includes(heading[1] ?? '')) return body;
  let end = at + 1;
  while (end < lines.length && isBlank(lines[end] ?? '')) end++;
  return [...lines.slice(0, at), ...lines.slice(end)].join('\n');
}
