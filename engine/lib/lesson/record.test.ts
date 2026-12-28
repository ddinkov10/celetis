import { expect, test } from 'bun:test';
import { sha256 as hash } from '../local/format.ts';
import {
  type CaptureRequest,
  captureChanges,
  completedReview,
  ignorePath,
  type Lesson,
  LessonError,
  lessonFile,
  lessonsPath,
  parseLesson,
  pendingPath,
  queuePath,
  type ReviewRequest,
  reviewChanges,
  reviewSnapshot,
  serializeLesson,
  stable,
  storePath,
  validateCapture,
  validateIgnore,
  validateReviewRequest,
  validateReviewSnapshot,
  validateStore,
} from './record.ts';

const candidate = '11111111-1111-4111-8111-111111111111';
const other = '22222222-2222-4222-8222-222222222222';
const pending = `${pendingPath}/${candidate}.md`;
const rejected = `${pendingPath}/_rejected/${candidate}.md`;
const live = `${lessonsPath}/quote-the-path.md`;
const body = '# Quote the path\n\n## What happened\n\nA\n\n## Root cause\n\nB\n\n## Fix\n\nC\n\n## Rule\n\nD\n';
const incident = (id: string) => ({
  id,
  date: '2026-01-02',
  action: 'ran a command',
  expected: 'it works',
  observed: 'it failed',
  source: { kind: 'user-report' as const, excerpt: 'the report' },
  inference: 'the path had a space',
  diagnosis: ['not-followed' as const],
});
const capture: CaptureRequest = {
  schema: 1,
  candidate,
  expected: null,
  name: 'quote-the-path',
  description: 'Quote each path',
  tags: ['shell'],
  date: '2026-01-02',
  source: 'session one',
  incidents: [incident('i1')],
  body,
};

function captured(input = capture, files = new Map<string, string>()) {
  const after = captureChanges(files, input);
  if (!after) throw new Error('the capture added nothing');
  return after;
}
const read = (files: ReadonlyMap<string, string>, path: string) => parseLesson(files.get(path) as string, path);
const activated = (lesson: Lesson) =>
  serializeLesson({ ...lesson, status: 'active', candidate: undefined, reason: undefined, replacement: undefined });
const request = (over: Partial<ReviewRequest>): ReviewRequest => ({
  schema: 1,
  id: 'r1',
  date: '2026-01-03',
  source: 'the reviewer',
  followUp: { state: 'not-needed', detail: 'none' },
  decision: 'approve',
  candidates: [],
  lessons: [],
  reason: 'the rule is right',
  ...over,
});
function approval(files = captured()) {
  const document = activated(read(files, pending));
  return request({ candidates: [candidate], lessons: [{ name: capture.name, document }] });
}
const twoIncidents = { ...capture, incidents: [incident('i1'), incident('i2')] };
const approved = (input = capture) => {
  const files = captured(input);
  return reviewChanges(files, approval(files));
};
const retirement = (lesson: Lesson) =>
  serializeLesson({
    ...lesson,
    status: 'superseded',
    candidate: undefined,
    replacement: undefined,
    reason: 'no longer true',
  });

function refusal(run: () => unknown, path: string, part: string, code = 2) {
  let error: unknown;
  try {
    run();
  } catch (thrown) {
    error = thrown;
  }
  expect(error).toBeInstanceOf(LessonError);
  const { message, code: actual } = error as LessonError;
  expect(message).toStartWith(path);
  expect(message).toContain(part);
  expect(actual as number).toBe(code);
}

test('a capture adds one pending proposal and one queue row', () => {
  const files = captured();
  expect([...files.keys()].sort()).toEqual([pending, queuePath].sort());
  expect(
    files
      .get(queuePath)
      ?.split('\n')
      .filter((line) => line.startsWith('| [')),
  ).toEqual([`| [${candidate}](${candidate}.md) | quote-the-path | 2026-01-02 | Quote each path |`]);
  expect(() => validateStore(files)).not.toThrow();
  const lesson = read(files, pending);
  expect(lesson).toMatchObject({ status: 'pending-review', candidate, recurrences: 0, reviews: [] });
  expect(parseLesson(serializeLesson(lesson), pending)).toEqual(lesson);
});

test('a repeated capture adds nothing, before and after an approval', () => {
  expect(captureChanges(captured(), capture)).toBeNull();
  expect(captureChanges(approved(), capture)).toBeNull();
});

test('an incident ID with other evidence is refused', () => {
  const changed = { ...capture, incidents: [{ ...incident('i1'), observed: 'it hung' }] };
  refusal(() => captureChanges(captured(), changed), pending, 'incident i1 has unequal evidence');
});

test('a second incident joins the proposal and keeps one queue row', () => {
  const files = captured();
  const after = captured(
    { ...capture, expected: hash(files.get(pending) as string), incidents: [incident('i2')] },
    files,
  );
  const lesson = read(after, pending);
  expect(lesson.incidents.map((item) => item.id)).toEqual(['i1', 'i2']);
  expect(lesson.recurrences).toBe(1);
  expect(
    after
      .get(queuePath)
      ?.split('\n')
      .filter((line) => line.startsWith('| [')),
  ).toHaveLength(1);
  expect(() => validateStore(after)).not.toThrow();
});

test('a second incident with a stale digest needs a prerequisite', () => {
  const input = { ...capture, expected: hash('old'), incidents: [incident('i2')] };
  refusal(() => captureChanges(captured(), input), pending, 'pending digest changed', 3);
});

test('an incident of another proposal is refused with the file of its owner', () => {
  const input = { ...capture, candidate: other, incidents: [incident('i1'), incident('i2')] };
  refusal(
    () => captureChanges(captured(), input),
    `${pendingPath}/${other}.md`,
    `incident i1 already belongs to ${pending}`,
  );
});

test('an approval moves the proposal to a live lesson and does not change its input', () => {
  const files = captured(twoIncidents);
  const before = new Map(files);
  const input = approval(files);
  expect(completedReview(files, input)).toBe(false);
  const after = reviewChanges(files, input);
  expect(files).toEqual(before);
  expect(after.has(pending)).toBe(false);
  expect(after.get(queuePath)).not.toContain(candidate);
  const lesson = read(after, live);
  expect(lesson.status).toBe('active');
  expect(lesson.incidents).toEqual(twoIncidents.incidents);
  expect(lesson.reviews.map((item) => item.id)).toEqual(['r1']);
  expect(completedReview(after, input)).toBe(true);
  refusal(() => reviewChanges(after, input), 'review', 'already applied');
  refusal(() => completedReview(after, { ...input, reason: 'another' }), live, 'different request digest');
});

test('an approval that changes the proposal text is refused', () => {
  const files = captured();
  const document = activated({ ...read(files, pending), description: 'Another text' });
  const input = request({ candidates: [candidate], lessons: [{ name: capture.name, document }] });
  refusal(() => reviewChanges(files, input), live, 'approve preserves the proposal text');
});

test('a retirement keeps the earlier reviews and all incidents', () => {
  const files = approved(twoIncidents);
  const input = request({
    id: 'r2',
    decision: 'retire',
    lessons: [{ name: capture.name, document: retirement(read(files, live)) }],
  });
  const lesson = read(reviewChanges(files, input), live);
  expect(lesson.status).toBe('superseded');
  expect(lesson.reviews.map((item) => item.id)).toEqual(['r1', 'r2']);
  expect(lesson.incidents).toEqual(twoIncidents.incidents);
});

test('an edit that drops one incident is refused', () => {
  const files = approved(twoIncidents);
  const lesson = read(files, live);
  const document = activated({ ...lesson, incidents: lesson.incidents.slice(0, 1), recurrences: 0 });
  const input = request({ id: 'r2', decision: 'edit', lessons: [{ name: capture.name, document }] });
  refusal(() => reviewChanges(files, input), live, 'earlier incidents');
});

test('an edit that drops the earlier review is refused', () => {
  const files = approved();
  const document = activated({ ...read(files, live), reviews: [] });
  const input = request({ id: 'r2', decision: 'edit', lessons: [{ name: capture.name, document }] });
  refusal(() => reviewChanges(files, input), live, 'earlier reviews');
});

const second: CaptureRequest = {
  ...capture,
  candidate: other,
  name: 'quote-the-argument',
  source: 'session two',
  incidents: [incident('i2')],
};
const secondLive = `${lessonsPath}/${second.name}.md`;
function twoLive() {
  const files = captured(second, approved());
  const document = activated(read(files, `${pendingPath}/${other}.md`));
  return reviewChanges(files, request({ id: 'r2', candidates: [other], lessons: [{ name: second.name, document }] }));
}
const historyOf = (lesson: Lesson, over: object) =>
  serializeLesson({
    ...lesson,
    status: 'superseded',
    candidate: undefined,
    replacement: capture.name,
    reason: 'replaced',
    ...over,
  });
function merge(files: ReadonlyMap<string, string>, over: object = {}) {
  const [first, absorbed] = [read(files, live), read(files, secondLive)];
  const survivor = activated({
    ...first,
    source: 'session one\n\nsession two',
    incidents: [...first.incidents, ...absorbed.incidents],
    recurrences: 1,
    reviews: [...first.reviews, ...absorbed.reviews],
  });
  return request({
    id: 'r3',
    decision: 'merge',
    lessons: [
      { name: capture.name, document: survivor },
      { name: second.name, document: historyOf(absorbed, over) },
    ],
  });
}

test('a merge keeps the union of the history and supersedes the absorbed lesson', () => {
  const files = twoLive();
  const after = reviewChanges(files, merge(files));
  const survivor = read(after, live);
  expect(survivor.status).toBe('active');
  expect(survivor.source).toBe('session one\n\nsession two');
  expect(survivor.incidents.map((item) => item.id)).toEqual(['i1', 'i2']);
  expect(survivor.reviews.map((item) => item.id)).toEqual(['r1', 'r2', 'r3']);
  const absorbed = read(after, secondLive);
  expect(absorbed).toMatchObject({ status: 'superseded', replacement: capture.name });
  expect(absorbed.reviews.map((item) => item.id)).toEqual(['r2', 'r3']);
});

test('a merge that drops the history of the absorbed lesson is refused', () => {
  const files = twoLive();
  refusal(() => reviewChanges(files, merge(files, { reviews: [] })), secondLive, 'earlier reviews');
});

function supersede(files: ReadonlyMap<string, string>, over: object = {}) {
  const old = read(files, live);
  return request({
    id: 'r2',
    decision: 'supersede',
    lessons: [
      { name: 'quote-each-path', document: activated({ ...old, name: 'quote-each-path' }) },
      { name: capture.name, document: historyOf(old, { replacement: 'quote-each-path', ...over }) },
    ],
  });
}

test('a supersede writes the replacement and keeps the old lesson as history', () => {
  const files = approved();
  const after = reviewChanges(files, supersede(files));
  const replacement = read(after, `${lessonsPath}/quote-each-path.md`);
  expect(replacement.status).toBe('active');
  expect(replacement.reviews.map((item) => item.id)).toEqual(['r1', 'r2']);
  expect(read(after, live)).toMatchObject({ status: 'superseded', replacement: 'quote-each-path' });
});

test('a supersede that changes the content of the old lesson is refused', () => {
  const files = approved();
  const input = supersede(files, { description: 'Another text' });
  refusal(() => reviewChanges(files, input), live, 'keep the old lesson content');
});

test('an edit changes the text of a live lesson and keeps its history', () => {
  const files = approved();
  const document = activated({ ...read(files, live), description: 'Another text' });
  const input = request({ id: 'r2', decision: 'edit', lessons: [{ name: capture.name, document }] });
  const lesson = read(reviewChanges(files, input), live);
  expect(lesson.description).toBe('Another text');
  expect(lesson.reviews.map((item) => item.id)).toEqual(['r1', 'r2']);
});

test('a historical lesson is not an input of a review', () => {
  const files = approved();
  const document = retirement(read(files, live));
  const retired = reviewChanges(
    files,
    request({ id: 'r2', decision: 'retire', lessons: [{ name: capture.name, document }] }),
  );
  const edit = request({
    id: 'r3',
    decision: 'edit',
    lessons: [{ name: capture.name, document: activated(read(retired, live)) }],
  });
  refusal(() => reviewChanges(retired, edit), live, 'historical files remain unchanged');
});

test('a rejection moves the proposal to the rejected folder with the reason', () => {
  const files = captured();
  const after = reviewChanges(files, request({ decision: 'reject', candidates: [candidate] }));
  expect(after.has(pending)).toBe(false);
  expect(after.has(live)).toBe(false);
  expect(after.get(queuePath)).not.toContain(candidate);
  expect(read(after, rejected)).toMatchObject({ reason: 'the rule is right', reviews: [{ decision: 'reject' }] });
});

test('a review of a proposal that is not in the store is refused', () => {
  const input = request({ decision: 'reject', candidates: [other] });
  refusal(() => reviewChanges(captured(), input), `${pendingPath}/${other}.md`, 'selected pending proposal is missing');
});

test('a review snapshot holds the change and a digest of its other fields', () => {
  const files = captured();
  const input = approval(files);
  const snapshot = reviewSnapshot('/repo', files, input);
  expect(snapshot.before[pending]).toBe(files.get(pending) as string);
  expect(snapshot.after[pending]).toBeNull();
  const { digest, ...fields } = snapshot;
  expect(digest).toBe(hash(stable(fields)));
  expect(validateReviewSnapshot(snapshot, 'snapshot')).toEqual(snapshot);
  const outside = { ...snapshot, before: { ...snapshot.before, 'docs/a.md': null } };
  refusal(() => validateReviewSnapshot(outside, 'snapshot'), 'snapshot.before.docs/a.md', 'invalid lesson store path');
});

const without = (path: string) => {
  const files = captured();
  files.delete(path);
  return files;
};
const sharedIncident = () => {
  const first = captured();
  const second = captured({ ...capture, candidate: other });
  const row = second.get(queuePath)?.trimEnd().split('\n').at(-1);
  return new Map([...first, ...second, [queuePath, `${first.get(queuePath)}${row}\n`]]);
};
const missingReplacement = () => {
  const lesson = read(approved(), live);
  const document = serializeLesson({
    ...lesson,
    status: 'superseded',
    candidate: undefined,
    replacement: 'gone-lesson',
    reason: 'replaced',
  });
  return new Map([[live, document]]);
};

test.each([
  ['a file with no frontmatter', () => new Map([[live, 'text']]), live, 'frontmatter'],
  [
    'a name that is not the file name',
    () => new Map([[`${lessonsPath}/another-name.md`, approved().get(live) as string]]),
    `${lessonsPath}/another-name.md`,
    'live filename',
  ],
  ['a pending file with no queue', () => without(queuePath), queuePath, 'missing queue'],
  ['a queue row with no file', () => without(pending), queuePath, 'do not agree'],
  ['one incident in two lessons', sharedIncident, `${pendingPath}/${other}.md`, 'incident i1 appears in more than one'],
  ['a replacement that does not exist', missingReplacement, live, 'replacement lesson is missing'],
])('validateStore refuses %s', (_name, store, path, part) => {
  const files = store();
  refusal(() => validateStore(files), path, part);
});

const fields = {
  schema: 1,
  name: 'quote-the-path',
  description: 'Quote each path',
  tags: ['shell'],
  date: '2026-01-02',
  status: 'active',
  source: 'session one',
  incidents: [incident('i1')],
  recurrences: 0,
  reviews: [],
};
const written = (value: object, text = body) => `---\n${JSON.stringify(value)}\n---\n${text}`;
const { schema, name, ...rest } = fields;

test('parseLesson accepts the document that the refusals change', () => {
  expect(parseLesson(written(fields), live).name).toBe('quote-the-path');
});

test.each([
  ['a YAML alias', `---\na: &x 1\nb: *x\n---\n${body}`, 'YAML aliases'],
  ['a wrong key order', written({ name, schema, ...rest }), 'out of order'],
  ['a wrong recurrences', written({ ...fields, recurrences: 1 }), 'recurrences must equal'],
  ['an unknown field', written({ ...fields, extra: true }), 'unknown field extra'],
  ['a wrong heading', written(fields, body.replace('## Fix', '## Repair')), 'required body headings'],
  [
    'a lesson that replaces itself',
    written({ ...fields, status: 'superseded', replacement: name, reason: 'old' }),
    'cannot replace itself',
  ],
])('parseLesson refuses %s', (_name, text, part) => {
  refusal(() => parseLesson(text, live), live, part);
});

test.each([
  ['a valid lesson', {}],
  ['a lone surrogate', { source: 'a\u{d800}' }],
  ['a line separator', { source: 'a\u{2028}b' }],
  ['an escape', { source: 'a\n"\\/\t' }],
  ['a control character', { source: 'a\x01' }],
  ['a __proto__ key', { ['__proto__']: { a: 1 } }],
  ['a merge key', { '<<': { a: 1 } }],
  ['a nested merge key', { candidate: { '<<': 1 } }],
  ['a missing field', { source: undefined }],
  ['a large number', { schema: 1e21 }],
  ['a large integer', { recurrences: 12345678901234567000 }],
])('parseLesson reads canonical JSON as it reads YAML: %s', (_name, over) => {
  const outcome = (end: string) => {
    try {
      return parseLesson(`---\n${JSON.stringify({ ...fields, ...over }, null, 2)}${end}\n---\n${body}`, live);
    } catch (error) {
      return String(error);
    }
  };
  expect(outcome('')).toEqual(outcome('\n'));
});

test.each([
  ['a duplicate key', '"schema": 1,', '"schema": 1,\n  "schema": 1,', 'invalid YAML'],
  ['a negative zero', '"recurrences": 0', '"recurrences": -0', null],
  ['an integer that loses digits', '"recurrences": 0', '"recurrences": 12345678901234567890', 'recurrences must equal'],
])('parseLesson leaves %s to the YAML parser', (_name, from, to, part) => {
  const act = () => parseLesson(`---\n${JSON.stringify(fields, null, 2).replace(from, to)}\n---\n${body}`, live);
  if (part) refusal(act, live, part);
  else expect(act().recurrences).toBe(0);
});

test('validateCapture returns a valid capture', () => {
  expect(validateCapture(capture, 'capture')).toEqual(capture);
});

test.each([
  ['an unknown field', { ...capture, extra: true }, 'capture', 'unknown field extra'],
  ['the date 2026-02-30', { ...capture, date: '2026-02-30' }, 'capture.date', 'YYYY-MM-DD'],
])('validateCapture refuses %s', (_name, value, path, part) => {
  refusal(() => validateCapture(value, 'capture'), path, part);
});

test('validateReviewRequest returns a valid request', () => {
  const input = approval();
  expect(validateReviewRequest(input, 'request')).toEqual(input);
});

test.each([
  ['an unknown field', { extra: true }, 'request', 'unknown field extra'],
  ['the date 2026-02-30', { date: '2026-02-30' }, 'request.date', 'YYYY-MM-DD'],
  [
    'a document whose name is not the selected name',
    { lessons: [{ name: 'another-name', document: written(fields) }] },
    'request.lessons[0]',
    'matching live or historical document',
  ],
])('validateReviewRequest refuses %s', (_name, over, path, part) => {
  const value = { ...approval(), ...over };
  refusal(() => validateReviewRequest(value, 'request'), path, part);
});

test.each(['*', '!a\n*'])('validateIgnore accepts %j', (text) => {
  expect(() => validateIgnore(text)).not.toThrow();
});

test.each(['a', '*\n!a'])('validateIgnore refuses %j', (text) => {
  refusal(() => validateIgnore(text), ignorePath, 'ignore conflict');
});

test.each([
  [live, 'live'],
  [pending, 'pending'],
  [rejected, 'rejected'],
  [`${lessonsPath}/${'a'.repeat(128)}.md`, 'live'],
  [`${lessonsPath}/${'a'.repeat(129)}.md`, null],
  ['xceletis/lessons/a.md', null],
  [`${lessonsPath}/A.md`, null],
  [`${lessonsPath}/sub/a.md`, null],
  [`${lessonsPath}/a.txt`, null],
] as const)('lessonFile of %s is %j', (path, kind) => {
  expect(lessonFile(path)).toBe(kind);
});

test.each([
  [queuePath, true],
  [ignorePath, true],
  [live, true],
  ['docs/a.md', false],
])('storePath of %s is %j', (path, accepted) => {
  expect(storePath(path)).toBe(accepted);
});

test('stable sorts the keys at each level', () => {
  expect(stable({ b: [{ d: 1, c: null }], a: 'x' })).toBe('{"a":"x","b":[{"c":null,"d":1}]}');
});

const proposed = (...incidents: string[]): ReviewRequest['followUp'] => ({
  state: 'proposed',
  detail: 'a check',
  ...(incidents.length ? { incidents } : {}),
});

test('a proposed follow-up keeps the incidents that it names', () => {
  const files = captured(twoIncidents);
  const input = { ...approval(files), followUp: proposed('i1', 'i2') };
  const after = reviewChanges(files, input);
  expect(read(after, live).reviews.at(-1)?.followUp).toEqual(proposed('i1', 'i2'));
  const snapshot = reviewSnapshot('/repo', files, input);
  expect(validateReviewSnapshot(snapshot, 'snapshot')).toEqual(snapshot);
});

test('a proposed follow-up with no list stays valid', () => {
  const files = captured();
  const input = { ...approval(files), followUp: proposed() };
  expect(validateReviewRequest(input, 'request')).toEqual(input);
  expect(read(reviewChanges(files, input), live).reviews.at(-1)?.followUp).toEqual(proposed());
});

test('a merge writes the list into each document, and the store validates', () => {
  const files = twoLive();
  const after = reviewChanges(files, { ...merge(files), followUp: proposed('i1', 'i2') });
  for (const path of [live, secondLive])
    expect(read(after, path).reviews.at(-1)?.followUp).toEqual(proposed('i1', 'i2'));
  expect(read(after, secondLive).incidents.map((item) => item.id)).toEqual(['i2']);
  expect(() => validateStore(after)).not.toThrow();
});

test('a review that names an incident outside its active result is refused', () => {
  const files = captured();
  const input = { ...approval(files), followUp: proposed('i1', 'i9') };
  refusal(() => reviewChanges(files, input), 'review', 'i9');
});

test('a decision with no active result refuses a list', () => {
  const pendingFiles = captured();
  const reject = request({ decision: 'reject', candidates: [candidate], followUp: proposed('i1') });
  refusal(() => reviewChanges(pendingFiles, reject), 'review', 'no active lesson');
  const files = approved();
  const lessons = [{ name: capture.name, document: retirement(read(files, live)) }];
  const retire = request({ id: 'r2', decision: 'retire', lessons, followUp: proposed('i1') });
  refusal(() => reviewChanges(files, retire), 'review', 'no active lesson');
});

const badLists = [
  ['an empty list', { ...proposed(), incidents: [] }, 'need a nonempty array'],
  ['an ID two times', proposed('i1', 'i1'), 'duplicate identity'],
  [
    'a verified follow-up with a list',
    { ...proposed('i1'), state: 'verified', evidence: 'x' },
    'only a proposed follow-up',
  ],
  ['a not-needed follow-up with a list', { ...proposed('i1'), state: 'not-needed' }, 'only a proposed follow-up'],
] as const;

test.each(badLists)('a review request refuses %s', (_name, followUp, part) => {
  refusal(() => validateReviewRequest({ ...approval(), followUp }, 'request'), 'request.followUp', part);
});

test.each(badLists)('a stored lesson refuses %s', (_name, followUp, part) => {
  const review = { ...read(approved(), live).reviews[0], followUp };
  refusal(() => parseLesson(written({ ...fields, reviews: [review] }), live), live, part);
});
