// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { exitProgress, initHeroMotion, parseCount, pointerOffset } from '@/scripts/hero-motion';

describe('exitProgress', () => {
  it('runs from 0 at the top to 1 after 70% of the viewport height', () => {
    expect(exitProgress(0, 1000)).toBe(0);
    expect(exitProgress(350, 1000)).toBeCloseTo(0.5);
    expect(exitProgress(5000, 1000)).toBe(1);
  });

  it('is 0 without a viewport', () => {
    expect(exitProgress(100, 0)).toBe(0);
  });
});

describe('pointerOffset', () => {
  const box = { left: 100, top: 0, width: 800, height: 400 };

  it('is 0 at the center and ±1 at the edges', () => {
    expect(pointerOffset(500, 200, box)).toEqual({ px: 0, py: 0 });
    expect(pointerOffset(100, 0, box)).toEqual({ px: -1, py: -1 });
    expect(pointerOffset(900, 400, box)).toEqual({ px: 1, py: 1 });
  });

  it('clamps a cursor outside the box', () => {
    expect(pointerOffset(-500, 9999, box)).toEqual({ px: -1, py: 1 });
  });
});

describe('parseCount', () => {
  it('splits the sign, figure and rest of a chip title', () => {
    expect(parseCount('41 saludables')).toEqual({ sign: '', value: 41, rest: ' saludables' });
    expect(parseCount('+3% producción')).toEqual({ sign: '+', value: 3, rest: '% producción' });
  });

  it('ignores titles that do not start with a figure', () => {
    expect(parseCount('Sin figura')).toBeNull();
  });
});

describe('initHeroMotion', () => {
  let motionOk = true;

  beforeEach(() => {
    motionOk = true;
    vi.useFakeTimers();
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => ({ matches: motionOk, addEventListener: vi.fn() })),
    );
    vi.stubGlobal('CSS', { supports: () => true });
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        observe() {}
      },
    );
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) =>
      setTimeout(() => cb(performance.now()), 16),
    );
    document.body.innerHTML = `
      <section data-hero-motion>
        <div class="float-chip"><div class="float-chip__title">41 saludables</div></div>
        <div class="float-chip"><div class="float-chip__title">+3% producción</div></div>
      </section>`;
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('flags the hero and counts the chip figures up to their final text', () => {
    initHeroMotion();
    const hero = document.querySelector<HTMLElement>('[data-hero-motion]')!;
    const titles = [...document.querySelectorAll('.float-chip__title')].map((t) => t);
    expect(hero.dataset.heroMotion).toBe('css');
    expect(titles[0].textContent).toBe('0 saludables');

    vi.advanceTimersByTime(1000);
    expect(titles.map((t) => t.textContent)).toEqual(['41 saludables', '+3% producción']);
  });

  it('leaves the figures alone with reduced motion', () => {
    motionOk = false;
    initHeroMotion();
    expect(document.querySelector('.float-chip__title')!.textContent).toBe('41 saludables');
  });
});

describe('initHeroMotion without scroll-driven animations', () => {
  let observerCb: IntersectionObserverCallback = () => {};

  const pointer = (type: string, init: Record<string, unknown> = {}) =>
    Object.assign(new Event(type), { pointerType: 'mouse', clientX: 0, clientY: 0, ...init });

  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => ({ matches: true, addEventListener: vi.fn() })),
    );
    vi.stubGlobal('CSS', { supports: () => false });
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(cb: IntersectionObserverCallback) {
          observerCb = cb;
        }
        observe() {}
      },
    );
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) =>
      setTimeout(() => cb(performance.now()), 16),
    );
    document.body.innerHTML = `<section data-hero-motion></section>`;
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 1000 });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('drives --hero-exit from the window scroll', () => {
    initHeroMotion();
    const hero = document.querySelector<HTMLElement>('[data-hero-motion]')!;
    expect(hero.dataset.heroMotion).toBe('js');
    expect(hero.style.getPropertyValue('--hero-exit')).toBe('0.0000');

    Object.defineProperty(window, 'scrollY', { configurable: true, value: 350 });
    window.dispatchEvent(new Event('scroll'));
    vi.advanceTimersByTime(20);
    expect(hero.style.getPropertyValue('--hero-exit')).toBe('0.5000');

    window.dispatchEvent(new Event('resize'));
    vi.advanceTimersByTime(20);
    expect(hero.style.getPropertyValue('--hero-exit')).toBe('0.5000');
  });

  it('eases --px/--py toward a mouse pointer and back to rest when it leaves', () => {
    initHeroMotion();
    const hero = document.querySelector<HTMLElement>('[data-hero-motion]')!;
    vi.spyOn(hero, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      top: 0,
      width: 100,
      height: 100,
    } as DOMRect);

    hero.dispatchEvent(pointer('pointermove', { clientX: 100, clientY: 0 }));
    vi.advanceTimersByTime(20);
    expect(Number(hero.style.getPropertyValue('--px'))).toBeGreaterThan(0);
    expect(Number(hero.style.getPropertyValue('--py'))).toBeLessThan(0);

    vi.advanceTimersByTime(10_000);
    expect(Number(hero.style.getPropertyValue('--px'))).toBeCloseTo(1, 2);

    hero.dispatchEvent(pointer('pointerleave'));
    vi.advanceTimersByTime(10_000);
    expect(Number(hero.style.getPropertyValue('--px'))).toBeCloseTo(0, 2);
  });

  it('ignores touch pointers and a hero out of view', () => {
    initHeroMotion();
    const hero = document.querySelector<HTMLElement>('[data-hero-motion]')!;
    hero.dispatchEvent(pointer('pointermove', { pointerType: 'touch', clientX: 500 }));
    vi.advanceTimersByTime(100);
    expect(hero.style.getPropertyValue('--px')).toBe('');

    observerCb(
      [{ isIntersecting: false } as IntersectionObserverEntry],
      {} as IntersectionObserver,
    );
    hero.dispatchEvent(pointer('pointermove', { clientX: 500 }));
    vi.advanceTimersByTime(100);
    expect(Number(hero.style.getPropertyValue('--px'))).toBe(0);
  });
});
