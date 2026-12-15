import { describe, expect, test } from 'bun:test';
import { entryStop } from './updater.ts';

describe('entryStop', () => {
  test('a project settings layer names setup and keeps --to', () => {
    expect(entryStop('/p/.claude/settings.json', '/h/.claude/settings.json', 'v2.0.0')).toBe(
      'update: /p/.claude/settings.json declares the marketplace celetis with another source or ref than /h/.claude/settings.json; run /celetis:setup in this project (it removes an entry that it owns; remove another entry by hand), then run celetis update --to v2.0.0',
    );
  });

  test('a project settings layer with no request runs a plain update', () => {
    expect(entryStop('/p/.claude/settings.json', '/h/.claude/settings.json', null)).toBe(
      'update: /p/.claude/settings.json declares the marketplace celetis with another source or ref than /h/.claude/settings.json; run /celetis:setup in this project (it removes an entry that it owns; remove another entry by hand), then run celetis update',
    );
  });

  test('a local layer with Windows separators tells the maintainer to remove the entry', () => {
    expect(entryStop('C:\\p\\.claude\\settings.local.json', '/h/.claude/settings.json', null)).toBe(
      'update: C:\\p\\.claude\\settings.local.json declares the marketplace celetis with another source or ref than /h/.claude/settings.json; remove that entry, then run celetis update',
    );
  });
});
