import { expect, test } from 'bun:test';
import { parseHunks } from './change.ts';

const patch = `diff --git a/a.ts b/a.ts
index 1..2 100644
--- a/a.ts
+++ b/a.ts
@@ -3 +3,2 @@ head
--- a removed comment
+one
+two
@@ -9,0 +11 @@
+three
diff --git a/b.png b/b.png
index 1..2 100644
Binary files a/b.png and b/b.png differ
diff --git a/c.txt b/c.txt
index 1..2 100644
--- a/c.txt
+++ b/c.txt
@@ -7 +7 @@
-before
\\ No newline at end of file
+after
\\ No newline at end of file`;

test('each hunk has its path and its line in the old file', () => {
  expect(parseHunks(patch, ['a.ts', 'b.png', 'c.txt'])).toEqual([
    { path: 'a.ts', line: 3, old: ['-- a removed comment'], new: ['one', 'two'] },
    { path: 'a.ts', line: 9, old: [], new: ['three'] },
    { path: 'c.txt', line: 7, old: ['before'], new: ['after'] },
  ]);
});
