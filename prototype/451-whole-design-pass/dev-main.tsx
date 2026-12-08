import { shellStore } from '../../engine/board/page/store.ts';
import '../../engine/board/page/main.tsx';

const KEY = 'prototype:shell';
const saved = sessionStorage.getItem(KEY);
if (saved) shellStore.setShell({ ...shellStore.get().shell, ...JSON.parse(saved), details: null });
shellStore.subscribe(() => {
  const { area, tab } = shellStore.get().shell;
  sessionStorage.setItem(KEY, JSON.stringify({ area, tab }));
});
