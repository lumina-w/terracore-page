// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { END_COVER, initImpactMotion, START_ENTRY, stepProgress } from '@/scripts/impact-motion';

describe('stepProgress', () => {
  // 800px scrollport at the top of the window, 60px step
  const at = (top: number) => stepProgress(top, 60, 0, 800);

  const start = 800 - START_ENTRY * 60;
  const end = 800 - END_COVER * 860;

  it('is 0 until the step has fully entered from the bottom', () => {
    expect(at(900)).toBe(0);
    expect(at(start)).toBe(0);
  });

  it('is 1 once 60% of the cover span has run', () => {
    expect(at(end)).toBe(1);
    expect(at(-200)).toBe(1);
  });

  it('runs linearly in between', () => {
    expect(at((start + end) / 2)).toBeCloseTo(0.5);
  });

  it('measures against an offset scrollport', () => {
    expect(stepProgress(894, 60, 94, 800)).toBe(at(800));
  });
});

describe('initImpactMotion', () => {
  let supports = true;

  beforeEach(() => {
    supports = true;
    vi.stubGlobal('CSS', { supports: () => supports });
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => ({ matches: true })),
    );
    document.body.innerHTML = `
      <div data-impact-motion>
        <div data-impact-step></div>
        <div data-impact-step></div>
      </div>`;
  });

  afterEach(() => vi.unstubAllGlobals());

  const stage = () => document.querySelector<HTMLElement>('[data-impact-motion]')!;
  const steps = () => [...document.querySelectorAll<HTMLElement>('[data-impact-step]')];

  it('leaves the motion to CSS when scroll-driven animations exist', () => {
    initImpactMotion();
    expect(stage().dataset.impactMotion).toBe('css');
    expect(steps()[0].style.getPropertyValue('--impact-p')).toBe('');
  });

  it('writes each step progress from the window scroller otherwise', () => {
    supports = false;
    Object.defineProperty(document.documentElement, 'clientHeight', {
      configurable: true,
      value: 800,
    });
    const tops = [100, 2000];
    steps().forEach((step, i) => {
      step.getBoundingClientRect = () => ({ top: tops[i], height: 60 }) as DOMRect;
    });
    initImpactMotion();
    expect(stage().dataset.impactMotion).toBe('js');
    expect(steps().map((s) => s.style.getPropertyValue('--impact-p'))).toEqual([
      '1.0000',
      '0.0000',
    ]);
  });
});
