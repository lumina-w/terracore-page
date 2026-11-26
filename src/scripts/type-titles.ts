/* Typewriter of the landing's section titles (SectionHead level 2, `data-type-title`).
   Each title is split into per-letter spans, hidden until the title scrolls into
   view, from above or below, and then typed once; it never types again. The
   original markup (accent spans, line breaks) stays around the letters, the letters
   are hidden from screen readers and a visually hidden copy reads the whole title.
   Reduced motion, or no IntersectionObserver, leaves the titles as they are. */

const MOTION = '(prefers-reduced-motion: no-preference)';
/** Longest a title takes to type; longer titles type faster. */
export const MAX_TYPE_MS = 1400;

/** When each character appears and how long the caret stays on it: an uneven
    rhythm with a short pause after spaces, squeezed to fit MAX_TYPE_MS. */
export function typeSchedule(chars: string[]): { at: number; hold: number }[] {
  const holds = chars.map((char, i) => 22 + ((i * 37) % 11) + (char === ' ' ? 30 : 0));
  const total = holds.reduce((a, b) => a + b, 0);
  const scale = total > MAX_TYPE_MS ? MAX_TYPE_MS / total : 1;
  let at = 0;
  return holds.map((h) => {
    const hold = Math.round(h * scale);
    const step = { at, hold };
    at += hold;
    return step;
  });
}

/** Wraps every character of the title in a span, keeping the inner markup, and
    returns the spans in reading order. */
export function splitTitle(title: HTMLElement): HTMLElement[] {
  const text = (title.textContent ?? '').replace(/\s+/g, ' ').trim();
  const reader = document.createElement('span');
  reader.className = 'sr-only';
  reader.textContent = text;
  const visual = document.createElement('span');
  visual.setAttribute('aria-hidden', 'true');
  visual.append(...title.childNodes);
  title.append(reader, visual);

  const walker = document.createTreeWalker(visual, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  while (walker.nextNode()) nodes.push(walker.currentNode as Text);

  const chars: HTMLElement[] = [];
  nodes.forEach((node, i) => {
    let value = node.data.replace(/\s+/g, ' ');
    if (i === 0) value = value.trimStart();
    if (i === nodes.length - 1) value = value.trimEnd();
    const fragment = document.createDocumentFragment();
    [...value].forEach((char) => {
      const span = document.createElement('span');
      span.className = char === ' ' ? 'type-char type-char--bare' : 'type-char';
      span.textContent = char;
      fragment.append(span);
      chars.push(span);
    });
    node.replaceWith(fragment);
  });
  // A caret right before a line end (a space, or the letter before a <br>) pushes
  // the line break and adds a line, so those characters carry no caret
  visual.querySelectorAll('br').forEach((br) => {
    const before = chars.filter(
      (c) => c.compareDocumentPosition(br) & Node.DOCUMENT_POSITION_FOLLOWING,
    );
    before.at(-1)?.classList.add('type-char--bare');
  });
  return chars;
}

export function initTypeTitles(): void {
  if (!window.matchMedia?.(MOTION).matches || typeof IntersectionObserver === 'undefined') return;
  const titles = document.querySelectorAll<HTMLElement>('[data-type-title]');
  if (!titles.length) return;

  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        (entry.target as HTMLElement).dataset.typed = 'run';
        io.unobserve(entry.target);
      });
    },
    // Types once the title is well inside the viewport, not on its edge
    { threshold: 0.6, rootMargin: '0px 0px -10% 0px' },
  );

  titles.forEach((title) => {
    const chars = splitTitle(title);
    const schedule = typeSchedule(chars.map((c) => c.textContent ?? ''));
    // The letter before a bare character keeps the caret through its time
    const holds = schedule.map((s) => s.hold);
    chars.forEach((span, i) => {
      if (i > 0 && span.classList.contains('type-char--bare')) holds[i - 1] += holds[i];
    });
    chars.forEach((span, i) => {
      span.style.setProperty('--type-at', `${schedule[i].at}ms`);
      span.style.setProperty('--type-hold', `${holds[i]}ms`);
    });
    chars.at(-1)?.classList.add('type-char--last');
    title.dataset.typed = 'pending';
    io.observe(title);
  });
}
