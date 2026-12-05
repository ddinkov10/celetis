declare global {
  interface Element {
    startViewTransition?(update: () => void): ViewTransition;
  }
}

const CARD = '.card[data-key]';

const meets = (box: DOMRect, left: number, top: number, right: number, bottom: number) =>
  box.left < right && box.right > left && box.top < bottom && box.bottom > top;

export const isShown = (node: Element): boolean => {
  const box = node.getBoundingClientRect();
  if (box.width <= 0 || box.height <= 0 || !meets(box, 0, 0, innerWidth, innerHeight)) return false;
  for (let at = node.parentElement; at; at = at.parentElement) {
    const { overflowX, overflowY } = getComputedStyle(at);
    if (overflowX === 'visible' && overflowY === 'visible') continue;
    const rect = at.getBoundingClientRect();
    const left = rect.left + at.clientLeft;
    const top = rect.top + at.clientTop;
    if (!meets(box, left, top, left + at.clientWidth, top + at.clientHeight)) return false;
  }
  return true;
};

const apply = (commit: () => void) => {
  try {
    commit();
  } catch (error) {
    reportError(error);
  }
};

export const moveCards = async (scope: HTMLElement, commit: () => void): Promise<void> => {
  const cards = () => scope.querySelectorAll<HTMLElement>(CARD);
  const shown =
    scope.startViewTransition && scope.checkVisibility()
      ? [...cards()].filter((card) => card.dataset.key && isShown(card))
      : [];
  const named = new Set(shown.map((card) => card.dataset.key ?? ''));
  for (const card of shown) card.style.viewTransitionName = card.dataset.key ?? '';
  if (!scope.startViewTransition || named.size === 0) {
    apply(commit);
    return;
  }
  const transition = scope.startViewTransition(() => {
    apply(commit);
    const kept = new Set([...cards()].filter((card) => named.has(card.dataset.key ?? '') && isShown(card)));
    for (const card of cards()) card.style.viewTransitionName = kept.has(card) ? (card.dataset.key ?? '') : '';
  });
  const clear = () => {
    for (const card of cards()) card.style.viewTransitionName = '';
  };
  transition.ready.catch(() => {});
  transition.finished.then(clear, clear);
  await transition.updateCallbackDone.catch(() => {});
};
