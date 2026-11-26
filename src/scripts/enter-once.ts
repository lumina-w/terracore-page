/* One-time entrance of a block's items (Benefits, Pricing, Footer). The root
   `[data-enter]` gets 'on', which hides its `[data-enter-item]`s; each one gets
   `data-entered` when it scrolls into view and never leaves again. Items that
   enter together cascade among themselves through --enter-delay, in diagonal
   order of the grid, with `[data-enter-last]` items after the rest. What each
   item does is the component's CSS. Without the script, or with reduced motion,
   the root stays unflagged and nothing hides. */

const MOTION = '(prefers-reduced-motion: no-preference)';

/** Diagonal rank (row + column) of each box, from its position on screen, so the
    cascade follows the grid whatever its column count. */
export function diagonalRanks(boxes: { top: number; left: number }[]): number[] {
  const rank = (values: number[]) => {
    const sorted = [...new Set(values.map(Math.round))].sort((a, b) => a - b);
    return values.map((v) => sorted.indexOf(Math.round(v)));
  };
  const rows = rank(boxes.map((b) => b.top));
  const cols = rank(boxes.map((b) => b.left));
  return boxes.map((_, i) => rows[i] + cols[i]);
}

/** Cascade slots of a batch: diagonal order, `last` items after all the others. */
export function cascadeSlots(boxes: { top: number; left: number }[], last: boolean[]): number[] {
  const ranks = diagonalRanks(boxes);
  // The others close the gap the last ones leave in the diagonal order
  const steps = [...new Set(ranks.filter((_, i) => !last[i]))].sort((a, b) => a - b);
  return ranks.map((r, i) => (last[i] ? steps.length : steps.indexOf(r)));
}

export function initEnterOnce(root: HTMLElement | null, staggerMs: number): void {
  if (!root || !window.matchMedia(MOTION).matches || !('IntersectionObserver' in window)) {
    return;
  }
  root.dataset.enter = 'on';

  // Items that enter together cascade among themselves; later ones start over
  const io = new IntersectionObserver(
    (entries) => {
      const entering = entries.filter((e) => e.isIntersecting);
      const slots = cascadeSlots(
        entering.map((e) => e.boundingClientRect),
        entering.map((e) => e.target.hasAttribute('data-enter-last')),
      );
      entering.forEach((entry, i) => {
        const item = entry.target as HTMLElement;
        item.style.setProperty('--enter-delay', `${slots[i] * staggerMs}ms`);
        item.dataset.entered = '';
        io.unobserve(item);
      });
    },
    { threshold: 0.2, rootMargin: '0px 0px -10% 0px' },
  );
  root.querySelectorAll<HTMLElement>('[data-enter-item]').forEach((item) => io.observe(item));
}
