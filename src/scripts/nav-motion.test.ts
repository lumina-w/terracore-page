// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SCROLLED_AT, activeSection, initNavMotion } from '@/scripts/nav-motion';

describe('activeSection', () => {
  const sections = [
    { id: 'modulos', top: -900 },
    { id: 'producto', top: 200 },
    { id: 'precios', top: 1200 },
  ];

  it('is the last section whose top crossed the line', () => {
    expect(activeSection(sections, 315)).toBe('producto');
    expect(activeSection(sections, 100)).toBe('modulos');
  });

  it('is none above the first section', () => {
    expect(activeSection([{ id: 'modulos', top: 600 }], 315)).toBeNull();
  });
});

describe('initNavMotion', () => {
  const top = (el: Element, value: number) =>
    vi.spyOn(el, 'getBoundingClientRect').mockReturnValue({ top: value, bottom: value } as DOMRect);

  beforeEach(() => {
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
      cb(0);
      return 1;
    });
    document.body.innerHTML = `
      <header class="nav">
        <nav class="nav-links">
          <a href="/#modulos">Cómo funciona</a><a href="/#precios">Precios</a>
          <span class="nav-indicator"></span>
        </nav>
      </header>
      <main><section id="modulos"></section><section id="precios"></section></main>`;
    Object.defineProperty(document.documentElement, 'clientHeight', {
      configurable: true,
      value: 1000,
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('marks the link of the section in view and shows the underline under it', () => {
    top(document.getElementById('modulos')!, -500);
    top(document.getElementById('precios')!, 200);
    initNavMotion();
    const current = [...document.querySelectorAll('a[aria-current="location"]')];
    expect(current.map((a) => a.textContent)).toEqual(['Precios']);
    expect(document.querySelector<HTMLElement>('.nav-indicator')!.dataset.active).toBe('');
  });

  it('flags the bar once the page scrolls, without a hero', () => {
    top(document.getElementById('modulos')!, 900);
    top(document.getElementById('precios')!, 1800);
    initNavMotion();
    const nav = document.querySelector<HTMLElement>('.nav')!;
    expect(nav.dataset.scrolled).toBe('false');
    expect(document.querySelector('[aria-current]')).toBeNull();

    vi.spyOn(window, 'scrollY', 'get').mockReturnValue(SCROLLED_AT + 1);
    window.dispatchEvent(new Event('scroll'));
    expect(nav.dataset.scrolled).toBe('true');
  });
});
