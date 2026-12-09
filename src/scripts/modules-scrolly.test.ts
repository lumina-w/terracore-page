// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  SIDE_RANGE,
  sideProgress,
  CARD_SETTLE_RATIO,
  cardProgress,
  easeOutCubic,
  initModulesScrolly,
  trackProgress,
} from '@/scripts/modules-scrolly';

describe('trackProgress', () => {
  it('is 0 before the runway reaches the sticky offset', () => {
    expect(trackProgress(200, 3000, 60, 700)).toBe(0);
  });

  it('grows 1:1 with the scrolled distance during the pinned phase', () => {
    // pinned distance = 3000 - 700 = 2300; scrolled 1150 past the sticky offset
    expect(trackProgress(60 - 1150, 3000, 60, 700)).toBeCloseTo(0.5);
  });

  it('is 1 once the runway bottom leaves the sticky viewport', () => {
    expect(trackProgress(-5000, 3000, 0, 700)).toBe(1);
  });

  it('is 0 when the runway is not taller than the viewport', () => {
    expect(trackProgress(-100, 600, 0, 700)).toBe(0);
  });
});

describe('cardProgress', () => {
  const width = 800;

  it('is 0 while the card is still past the entry edge', () => {
    expect(cardProgress(2000, width, 0, 1300)).toBe(0);
  });

  it('settles once the track moved it the settle ratio of its width inside', () => {
    const shift = 2000 - 1300 + width * CARD_SETTLE_RATIO;
    expect(cardProgress(2000, width, shift, 1300)).toBe(1);
    expect(cardProgress(2000, width, shift / 2 + 350, 1300)).toBeGreaterThan(0);
  });

  it('keeps cards already in view settled', () => {
    expect(cardProgress(0, width, 0, 1300)).toBe(1);
  });
});

describe('sideProgress', () => {
  it('runs from the bottom edge over SIDE_RANGE of the cover range', () => {
    expect(sideProgress(800, 300, 800)).toBe(0);
    expect(sideProgress(800 - SIDE_RANGE * 1100 * 0.5, 300, 800)).toBeCloseTo(0.5);
    expect(sideProgress(-200, 300, 800)).toBe(1);
  });
});

describe('easeOutCubic', () => {
  it('keeps the ends and front-loads the movement', () => {
    expect(easeOutCubic(0)).toBe(0);
    expect(easeOutCubic(1)).toBe(1);
    expect(easeOutCubic(0.5)).toBeCloseTo(0.875);
  });
});

describe('initModulesScrolly', () => {
  let matches = true;
  let supportsTimeline = false;

  beforeEach(() => {
    matches = true;
    supportsTimeline = false;
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => ({ matches, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
    );
    vi.stubGlobal('CSS', { supports: () => supportsTimeline });
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
      cb(0);
      return 1;
    });
    document.body.innerHTML = `
      <div class="page-frame">
        <div class="modules-stage" data-modules-scrolly>
          <div class="modules-runway">
            <div class="modules-sticky">
              <div class="modules-frame">
                <div class="modules-track">
                  <div data-module-card></div>
                  <div data-module-card></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>`;
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('flags the stage for the CSS timeline when the browser supports it', () => {
    supportsTimeline = true;
    initModulesScrolly();
    const stage = document.querySelector<HTMLElement>('[data-modules-scrolly]')!;
    expect(stage.dataset.modulesScrolly).toBe('css');
    expect(
      document
        .querySelector<HTMLElement>('.modules-track')!
        .style.getPropertyValue('--track-shift'),
    ).toBe('');
  });

  it('drives the track from the real scroller in the fallback', () => {
    const track = document.querySelector<HTMLElement>('.modules-track')!;
    const runway = document.querySelector<HTMLElement>('.modules-runway')!;
    const sticky = document.querySelector<HTMLElement>('.modules-sticky')!;
    const frame = document.querySelector<HTMLElement>('.modules-frame')!;
    const scroller = document.querySelector<HTMLElement>('.page-frame')!;
    scroller.style.overflowY = 'auto';
    Object.defineProperty(scroller, 'clientHeight', { value: 700 });
    Object.defineProperty(runway, 'offsetHeight', { value: 2700 });
    Object.defineProperty(sticky, 'offsetHeight', { value: 700 });
    Object.defineProperty(sticky, 'clientWidth', { value: 1200 });
    Object.defineProperty(frame, 'clientWidth', { value: 1200 });
    Object.defineProperty(track, 'offsetWidth', { value: 3200 });
    vi.spyOn(scroller, 'getBoundingClientRect').mockReturnValue({ top: 0 } as DOMRect);
    const runwayTop = vi
      .spyOn(runway, 'getBoundingClientRect')
      .mockReturnValue({ top: -1000 } as DOMRect);

    initModulesScrolly();

    const stage = document.querySelector<HTMLElement>('[data-modules-scrolly]')!;
    expect(stage.dataset.modulesScrolly).toBe('js');
    expect(stage.style.getPropertyValue('--modules-viewport-h')).toBe('700px');
    // progress 1000 / 2000 = 0.5 of a 2000px travel
    expect(track.style.getPropertyValue('--track-shift')).toBe('-1000px');

    runwayTop.mockReturnValue({ top: -2000 } as DOMRect);
    scroller.dispatchEvent(new Event('scroll'));
    expect(track.style.getPropertyValue('--track-shift')).toBe('-2000px');
  });

  it('leaves the layout alone on narrow or reduced-motion viewports', () => {
    matches = false;
    initModulesScrolly();
    const track = document.querySelector<HTMLElement>('.modules-track')!;
    expect(track.style.getPropertyValue('--track-shift')).toBe('');
  });
});
