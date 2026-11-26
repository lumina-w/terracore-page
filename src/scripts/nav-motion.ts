/* Header state from the scroll (Header.astro):
   - `data-scrolled` on the bar once most of the hero has gone (or after a short
     scroll on pages without a hero), which gives it a soft shadow;
   - the section in view marks its nav link with aria-current and moves the
     desktop underline (`.nav-indicator`) under it.
   The scroller is `.page-frame` from 1280px and the root below. */

/** Share of the viewport height, from its top, that a section must cross to
    become the current one. */
export const SPY_LINE = 0.35;
/** Share of the viewport the hero's bottom must rise above for the bar to count
    as scrolled. */
export const HERO_GONE = 0.5;
/** Scroll that marks the bar as scrolled on pages without a hero. */
export const SCROLLED_AT = 24;

/** The last section, in document order, whose top has crossed the line. */
export function activeSection(
  sections: { id: string; top: number }[],
  line: number,
): string | null {
  let active: string | null = null;
  for (const s of sections) if (s.top <= line) active = s.id;
  return active;
}

export function initNavMotion(): void {
  const header = document.querySelector<HTMLElement>('.nav');
  if (!header) return;
  const indicator = header.querySelector<HTMLElement>('.nav-indicator');
  const hero = document.querySelector<HTMLElement>('[data-hero-motion]');
  const frame = document.querySelector<HTMLElement>('.page-frame');
  const links = [...document.querySelectorAll<HTMLAnchorElement>('.nav-links a, .mobile-links a')];
  const targets = [...new Set(links.map((a) => a.hash.slice(1)))]
    .map((id) => document.getElementById(id))
    .filter((el): el is HTMLElement => el !== null);

  const scroller = () => (frame && getComputedStyle(frame).overflowY !== 'visible' ? frame : null);
  let current = scroller();
  let active: string | null = null;
  let frameId = 0;

  const viewport = () => {
    if (current) {
      const rect = current.getBoundingClientRect();
      return { top: rect.top + current.clientTop, height: current.clientHeight };
    }
    return { top: 0, height: document.documentElement.clientHeight };
  };

  const moveIndicator = (link: HTMLAnchorElement | undefined, jump: boolean) => {
    if (!indicator) return;
    if (!link) {
      delete indicator.dataset.active;
      return;
    }
    const style = getComputedStyle(link);
    const padLeft = parseFloat(style.paddingLeft) || 0;
    const padRight = parseFloat(style.paddingRight) || 0;
    // A first appearance lands in place instead of sliding in from the left
    if (jump) indicator.dataset.jump = '';
    indicator.style.setProperty('--ind-x', `${link.offsetLeft + padLeft}px`);
    indicator.style.setProperty('--ind-w', `${link.offsetWidth - padLeft - padRight}px`);
    indicator.dataset.active = '';
    if (jump) requestAnimationFrame(() => delete indicator.dataset.jump);
  };

  const update = () => {
    frameId = 0;
    const scrollTop = current ? current.scrollTop : window.scrollY;
    const vp = viewport();
    const scrolled = hero
      ? hero.getBoundingClientRect().bottom <= vp.top + vp.height * HERO_GONE
      : scrollTop > SCROLLED_AT;
    if (header.dataset.scrolled !== String(scrolled)) header.dataset.scrolled = String(scrolled);

    const next = activeSection(
      targets.map((el) => ({ id: el.id, top: el.getBoundingClientRect().top - vp.top })),
      vp.height * SPY_LINE,
    );
    if (next === active) return;
    const wasHidden = active === null;
    active = next;
    links.forEach((a) => {
      if (active && a.hash === `#${active}`) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    });
    moveIndicator(
      header.querySelector<HTMLAnchorElement>(`.nav-links a[href$="#${active}"]`) ?? undefined,
      wasHidden,
    );
  };
  const schedule = () => {
    if (!frameId) frameId = requestAnimationFrame(update);
  };

  (current ?? window).addEventListener('scroll', schedule, { passive: true });
  window.addEventListener(
    'resize',
    () => {
      const next = scroller();
      if (next !== current) {
        (current ?? window).removeEventListener('scroll', schedule);
        current = next;
        (current ?? window).addEventListener('scroll', schedule, { passive: true });
      }
      // The links change width with the layout: place the underline again
      active = null;
      schedule();
    },
    { passive: true },
  );
  update();
}
