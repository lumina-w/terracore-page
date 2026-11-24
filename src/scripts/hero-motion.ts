/* Hero motion (Hero.astro). The entrance is pure CSS; this script only adds:
   - the count-up of the float chips' figures as each chip lands;
   - the pointer depth (--px/--py eased toward the cursor, fine pointers only);
   - the scroll exit when the browser lacks scroll-driven animations (--hero-exit
     from the real scroller: `.page-frame` from 1280px, the root below).
   The stage flag `data-hero-motion` ('css' or 'js') turns the CSS layers on. */

const MOTION = '(prefers-reduced-motion: no-preference)';
const EXIT_MEDIA = `(min-width: 1025px) and ${MOTION}`;
const POINTER_MEDIA = `(pointer: fine) and ${MOTION}`;
/** Scroll distance of the exit, as a share of the viewport height (70vh in CSS). */
export const EXIT_RANGE = 0.7;
const COUNT_MS = 600;
const EASE = 0.08;

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

export function exitProgress(scrollTop: number, viewportHeight: number): number {
  if (viewportHeight <= 0) return 0;
  return clamp(scrollTop / (viewportHeight * EXIT_RANGE), 0, 1);
}

/** Cursor offset from the box center, -1..1 on each axis. */
export function pointerOffset(
  x: number,
  y: number,
  box: { left: number; top: number; width: number; height: number },
): { px: number; py: number } {
  if (box.width <= 0 || box.height <= 0) return { px: 0, py: 0 };
  return {
    px: clamp(((x - box.left) / box.width) * 2 - 1, -1, 1),
    py: clamp(((y - box.top) / box.height) * 2 - 1, -1, 1),
  };
}

/** Splits a chip title like "+3% producción" into its sign, figure and rest. */
export function parseCount(text: string): { sign: string; value: number; rest: string } | null {
  const match = /^([+-]?)(\d+)(.*)$/s.exec(text);
  if (!match) return null;
  return { sign: match[1], value: Number(match[2]), rest: match[3] };
}

export function supportsScrollTimeline(): boolean {
  return typeof CSS !== 'undefined' && CSS.supports?.('animation-timeline: scroll()') === true;
}

function countUp(hero: HTMLElement): void {
  hero.querySelectorAll<HTMLElement>('.float-chip').forEach((chip) => {
    const title = chip.querySelector<HTMLElement>('.float-chip__title');
    const parsed = title && parseCount(title.textContent ?? '');
    if (!title || !parsed) return;
    const render = (n: number) => {
      title.textContent = `${parsed.sign}${n}${parsed.rest}`;
    };
    // The count starts when the chip's entrance does
    const delay = parseFloat(getComputedStyle(chip).animationDelay) * 1000 || 0;
    render(0);
    setTimeout(() => {
      const start = performance.now();
      const step = (now: number) => {
        const t = clamp((now - start) / COUNT_MS, 0, 1);
        render(Math.round(parsed.value * (1 - (1 - t) ** 3)));
        if (t < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }, delay);
  });
}

function pointerDepth(hero: HTMLElement): void {
  const media = window.matchMedia(POINTER_MEDIA);
  let target = { px: 0, py: 0 };
  const current = { px: 0, py: 0 };
  let frame = 0;
  let inView = true;

  const tick = () => {
    frame = 0;
    current.px += (target.px - current.px) * EASE;
    current.py += (target.py - current.py) * EASE;
    hero.style.setProperty('--px', current.px.toFixed(4));
    hero.style.setProperty('--py', current.py.toFixed(4));
    const settled =
      Math.abs(target.px - current.px) < 0.001 && Math.abs(target.py - current.py) < 0.001;
    if (!settled) frame = requestAnimationFrame(tick);
  };
  const run = () => {
    if (!frame) frame = requestAnimationFrame(tick);
  };

  hero.addEventListener('pointermove', (e) => {
    if (!media.matches || !inView || e.pointerType !== 'mouse') return;
    target = pointerOffset(e.clientX, e.clientY, hero.getBoundingClientRect());
    run();
  });
  hero.addEventListener('pointerleave', () => {
    target = { px: 0, py: 0 };
    run();
  });
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    if (!inView) {
      target = { px: 0, py: 0 };
      run();
    }
  }).observe(hero);
}

function scrollExitFallback(hero: HTMLElement): void {
  const media = window.matchMedia(EXIT_MEDIA);
  const frameScroller = hero.closest<HTMLElement>('.page-frame');
  const scroller = () =>
    frameScroller && getComputedStyle(frameScroller).overflowY !== 'visible' ? frameScroller : null;
  let current = scroller();
  let frame = 0;

  const update = () => {
    frame = 0;
    if (!media.matches) {
      hero.style.removeProperty('--hero-exit');
      return;
    }
    const top = current ? current.scrollTop : window.scrollY;
    hero.style.setProperty('--hero-exit', exitProgress(top, window.innerHeight).toFixed(4));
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
  media.addEventListener?.('change', rebind);
  update();
}

export function initHeroMotion(): void {
  const hero = document.querySelector<HTMLElement>('[data-hero-motion]');
  if (!hero) return;
  const useCss = supportsScrollTimeline();
  hero.dataset.heroMotion = useCss ? 'css' : 'js';
  if (!window.matchMedia(MOTION).matches) return;

  countUp(hero);
  pointerDepth(hero);
  if (!useCss) scrollExitFallback(hero);
}
