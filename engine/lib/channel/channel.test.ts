import { expect, test } from 'bun:test';
import type { ChannelEntry } from '../config/core.ts';
import type { IssueData } from '../workflow/workflow.ts';
import { entryOf, linkIn, placeIn } from './channel.ts';

const entry: ChannelEntry = { kind: 'azure-boards', url: 'https://dev.azure.com/Org/My%20Project/', name: 'Test' };
const item = 'https://dev.azure.com/Org/My%20Project/_workitems/edit/12';

test.each([item, `${item}/`, 'https://dev.azure.com/org/my%20project/_workitems/edit/12'])(
  'gives the normal URL of %s',
  (link) => {
    expect(entryOf([entry], link)).toEqual({ entry, item });
  },
);

test.each([
  'https://dev.azure.com/Org/Other/_workitems/edit/12',
  'https://dev.azure.com/Org/My%20Project/_workitems/edit/12x',
  'https://dev.azure.com/Org/My%20Project/../_workitems/edit/12',
  'https://dev.azure.com/Org/../_workitems/edit/12',
  'https://dev.azure.com/Org/My%20Project//_workitems/edit/12',
  'https://evil.test/Org/My%20Project/_workitems/edit/12',
  'none',
])('gives no entry for %s', (link) => {
  expect(entryOf([entry], link)).toBeNull();
});

const history = (...bodies: string[]) =>
  bodies.map((body) => ({ kind: 'comment', body }) as IssueData['history'][number]);

test.each<[string[], string | null]>([
  [[], null],
  [[`Channel: ${item}`], item],
  [['Channel: a', 'Channel: b'], 'b'],
  [[`Channel: ${item}`, 'Channel: none'], null],
  [[`Channel: ${item}`, 'Text\nChannel: b'], item],
  [['Text\nChannel: b'], null],
])('reads the link of %p', (bodies, link) => {
  expect(linkIn(history(...bodies))).toBe(link);
});

test('gives the place only of a link of an entry', () => {
  expect(placeIn([entry], history(`Channel: ${item}`))).toEqual({ entry, item });
  expect(placeIn([entry], history('Channel: https://dev.azure.com/Org/Other/_workitems/edit/12'))).toBeNull();
  expect(placeIn(undefined, history(`Channel: ${item}`))).toBeNull();
});
