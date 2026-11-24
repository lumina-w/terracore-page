/* Before → after pairs of the Impacto section (Impacto.astro). Each step (a pair,
   then the closing notice) plays its entrance as it scrolls into view and rewinds on
   the way up. With CSS scroll-driven animations the CSS does it all; otherwise this
   script writes each step's progress (--impact-p) from the real scroller
   (`.page-frame` from 1280px, the root below) and the same keyframes run paused at
   that point. The stage flag `data-impact-motion` ('css' or 'js') arms the CSS. */

const MOTION = '(prefers-reduced-motion: no-preference)';
/** The CSS range `entry 100% cover 60%`, as shares of the step and the cover span. */
export const START_ENTRY = 1;
export const END_COVER = 0.6;

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/** View progress of a step inside the scrollport, matching the CSS range: 0 when
    the step has fully entered from the bottom, 1 once 60% of its cover span ran. */
export function stepProgress(
  top: number,
  height: number,
  viewportTop: number,
  viewportHeight: number,
): number {
  const offset = top - viewportTop;
  const start = viewportHeight - START_ENTRY * height;
  const end = viewportHeight - END_COVER * (viewportHeight + height);
  if (start <= end) return offset <= end ? 1 : 0;
  return clamp01((start - offset) / (start - end));
}

export function supportsViewTimeline(): boolean {
  return typeof CSS !== 'undefined' && CSS.supports?.('animation-timeline: view()') === true;
}

export function initImpactMotion(): void {
  const stage = document.querySelector<HTMLElement>('[data-impact-motion]');
  if (!stage) return;
  const useCss = supportsViewTimeline();
  stage.dataset.impactMotion = useCss ? 'css' : 'js';
  if (useCss || !window.matchMedia(MOTION).matches) return;

  const steps = [...stage.querySelectorAll<HTMLElement>('[data-impact-step]')];
  const frameScroller = stage.closest<HTMLElement>('.page-frame');
  const scroller = () =>
    frameScroller && getComputedStyle(frameScroller).overflowY !== 'visible' ? frameScroller : null;
  let current = scroller();
  let frame = 0;

  const update = () => {
    frame = 0;
    const box = current?.getBoundingClientRect();
    const viewportTop = box && current ? box.top + current.clientTop : 0;
    const viewportHeight = current ? current.clientHeight : document.documentElement.clientHeight;
    steps.forEach((step) => {
      const { top, height } = step.getBoundingClientRect();
      step.style.setProperty(
        '--impact-p',
        stepProgress(top, height, viewportTop, viewportHeight).toFixed(4),
      );
    });
  };
  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(update);
  };
  const rebind = () => {
    const next = scroller();
    if (next !== current) {
      (current ?? window).removeEventListener('scroll', schedule);
      current = next;
      (current ?? window).addEventListener('scroll', schedule, { passive: true });
    }
    schedule();
  };

  (current ?? window).addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', rebind, { passive: true });
  update();
}
