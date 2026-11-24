// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { exitProgress, initHeroMotion, parseCount, pointerOffset } from './hero-motion';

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
