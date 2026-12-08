import { mountPicker, pickedKey } from './picker.ts';

const key = pickedKey();
const css = document.createElement('link');
css.rel = 'stylesheet';
css.href = `/proto/${key}.css`;
document.head.append(css);
const { shellStore } =
  key === '0'
    ? await import('../../../today-451/engine/board/page/store.ts')
    : await import('../../engine/board/page/store.ts');
await (key === '0' ? import('../../../today-451/engine/board/page/main.tsx') : import('../../engine/board/page/main.tsx'));
const KEY = 'prototype:shell';
const saved = sessionStorage.getItem(KEY);
if (saved) shellStore.setShell({ ...shellStore.get().shell, ...JSON.parse(saved), details: null });
shellStore.subscribe(() => {
  const { area, tab } = shellStore.get().shell;
  sessionStorage.setItem(KEY, JSON.stringify({ area, tab }));
});
mountPicker();
