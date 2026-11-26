/* Horizontal scrollytelling of the Modules section on desktop; up to 1024px the
   cards stay in a column and slide in from the sides (SIDE_MEDIA).

   Markup (Modules.astro): .modules-stage[data-modules-scrolly] > .modules-runway >
   .modules-sticky > .modules-frame > .modules-track > cards. The runway is as tall as
   the sticky viewport plus the horizontal travel, so 1px of vertical scroll moves the
   track 1px sideways while the sticky viewport is pinned.

   This script always measures the real scroll viewport (`.page-frame` from 1280px,
   the root scroller below) into `--modules-viewport-h`. When the browser supports
   CSS scroll-driven animations the CSS does the rest; otherwise it writes the track
   shift and each card's entry progress (or, in the column, its --card-in) on every
   scroll frame. */

export const SCROLLY_MEDIA = '(min-width: 1025px) and (prefers-reduced-motion: no-preference)';
/** Up to 1024px the cards stay in a column and slide in from the sides instead. */
export const SIDE_MEDIA = '(max-width: 1024px) and (prefers-reduced-motion: no-preference)';
/** Share of the card's cover range (viewport plus card height) its slide-in takes,
    as `cover 0% cover 35%` in CSS. */
export const SIDE_RANGE = 0.35;

/** Share of a card's width the scroll must cover for it to settle once it enters. */
export const CARD_SETTLE_RATIO = 0.75;

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/** Vertical progress through the pinned phase, 0 when the runway reaches the sticky
    offset and 1 when its bottom leaves the sticky viewport. */
export function trackProgress(
  runwayTop: number,
  runwayHeight: number,
  stickyTop: number,
  viewportHeight: number,
): number {
  const distance = runwayHeight - viewportHeight;
  if (distance <= 0) return 0;
  return clamp01((stickyTop - runwayTop) / distance);
}

/** How far a card has settled, 0 while it is still past the right edge of the sticky
    viewport, 1 once the track moved it CARD_SETTLE_RATIO of its width inside. */
export function cardProgress(
  cardLeft: number,
  cardWidth: number,
  shift: number,
  enterEdge: number,
): number {
  if (cardWidth <= 0) return 1;
  return clamp01((enterEdge - (cardLeft - shift)) / (cardWidth * CARD_SETTLE_RATIO));
}

/** How far a card has slid in, 0 as its top enters the viewport's bottom edge and
    1 after SIDE_RANGE of its cover range. */
export function sideProgress(top: number, height: number, viewportHeight: number): number {
  const range = SIDE_RANGE * (viewportHeight + height);
  if (range <= 0) return 1;
  return clamp01((viewportHeight - top) / range);
}

/** easeOutCubic, matching the cards' cubic-bezier(0.33, 1, 0.68, 1) in CSS. */
export function easeOutCubic(t: number): number {
  return 1 - (1 - t) ** 3;
}

export function supportsScrollTimeline(): boolean {
  return typeof CSS !== 'undefined' && CSS.supports?.('animation-timeline: view()') === true;
}

export function initModulesScrolly(): void {
  const stage = document.querySelector<HTMLElement>('[data-modules-scrolly]');
  const runway = stage?.querySelector<HTMLElement>('.modules-runway');
  const sticky = stage?.querySelector<HTMLElement>('.modules-sticky');
  const frame = stage?.querySelector<HTMLElement>('.modules-frame');
  const track = stage?.querySelector<HTMLElement>('.modules-track');
  if (!stage || !runway || !sticky || !frame || !track) return;

  const media = window.matchMedia(SCROLLY_MEDIA);
  const sideMedia = window.matchMedia(SIDE_MEDIA);
  const useCss = supportsScrollTimeline();
  stage.dataset.modulesScrolly = useCss ? 'css' : 'js';

  const cards = [...track.querySelectorAll<HTMLElement>('[data-module-card]')];
  // `.page-frame` only scrolls from 1280px; below it the page scrolls on the root.
  const frameScroller = stage.closest<HTMLElement>('.page-frame');
  const scroller = () =>
    frameScroller && getComputedStyle(frameScroller).overflowY !== 'visible' ? frameScroller : null;

  let current: HTMLElement | null = null;
  let frameId = 0;

  const viewportHeight = (el: HTMLElement | null) =>
    el ? el.clientHeight : document.documentElement.clientHeight;

  const measure = () => {
    if (!media.matches) {
      stage.style.removeProperty('--modules-viewport-h');
      return;
    }
    const stickyTop = parseFloat(getComputedStyle(sticky).top) || 0;
    const height = viewportHeight(current) - stickyTop;
    stage.style.setProperty('--modules-viewport-h', `${height}px`);
  };

  const updateSides = () => {
    const scrollerTop = current ? current.getBoundingClientRect().top + current.clientTop : 0;
    const height = viewportHeight(current);
    cards.forEach((card) => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty(
        '--card-in',
        sideProgress(rect.top - scrollerTop, rect.height, height).toFixed(4),
      );
    });
  };

  const update = () => {
    frameId = 0;
    if (!useCss && sideMedia.matches) updateSides();
    if (useCss || !media.matches) return;
    const scrollerTop = current ? current.getBoundingClientRect().top + current.clientTop : 0;
    const stickyTop = parseFloat(getComputedStyle(sticky).top) || 0;
    const progress = trackProgress(
      runway.getBoundingClientRect().top - scrollerTop,
      runway.offsetHeight,
      stickyTop,
      sticky.offsetHeight,
    );
    const visible = frame.clientWidth - parseFloat(getComputedStyle(frame).paddingLeft) * 2;
    // offsetWidth, not scrollWidth: the unsettled cards' transforms add scrollable overflow.
    const travel = Math.max(0, track.offsetWidth - visible);
    const shift = travel * progress;
    // Cards enter at the right edge of the sticky viewport, past the frame padding.
    const enterEdge = visible + (sticky.clientWidth - visible) / 2;
    track.style.setProperty('--track-shift', `${-shift}px`);
    cards.forEach((card) => {
      card.style.setProperty(
        '--card-progress',
        easeOutCubic(cardProgress(card.offsetLeft, card.offsetWidth, shift, enterEdge)).toFixed(4),
      );
    });
  };

  const schedule = () => {
    if (!frameId) frameId = requestAnimationFrame(update);
  };

  const bindScroller = () => {
    const next = scroller();
    if (next !== current) {
      (current ?? window).removeEventListener('scroll', schedule);
      current = next;
      (current ?? window).addEventListener('scroll', schedule, { passive: true });
    }
    measure();
    schedule();
  };

  const reset = () => {
    track.style.removeProperty('--track-shift');
    cards.forEach((card) => {
      card.style.removeProperty('--card-progress');
      card.style.removeProperty('--card-in');
    });
  };

  // The scroller itself changes at 1280px, so rebind on every resize.
  current = scroller();
  (current ?? window).addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', bindScroller, { passive: true });
  media.addEventListener?.('change', () => {
    if (!media.matches) reset();
    bindScroller();
  });
  measure();
  update();
}
