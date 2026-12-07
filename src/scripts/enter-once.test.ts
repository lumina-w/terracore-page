// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cascadeSlots, diagonalRanks, initEnterOnce } from '@/scripts/enter-once';

const STAGGER_MS = 70;

describe('diagonalRanks', () => {
  it('ranks a three-column grid by row plus column', () => {
    const boxes = [0, 1, 2, 3, 4, 5].map((i) => ({
      top: Math.floor(i / 3) * 100,
      left: (i % 3) * 300,
    }));
    expect(diagonalRanks(boxes)).toEqual([0, 1, 2, 1, 2, 3]);
  });

  it('ranks a single column top to bottom', () => {
    expect(
      diagonalRanks([
        { top: 0, left: 16 },
        { top: 90.4, left: 16 },
        { top: 180, left: 16 },
      ]),
    ).toEqual([0, 1, 2]);
  });
});

describe('cascadeSlots', () => {
  it('puts the marked items after the rest of their batch', () => {
    const row = [0, 300, 600].map((left) => ({ top: 0, left }));
    expect(cascadeSlots(row, [false, true, false])).toEqual([0, 2, 1]);
    expect(cascadeSlots([row[1]], [true])).toEqual([0]);
  });
});

describe('initEnterOnce', () => {
  let motionOk = true;
  let fire: (targets: Element[]) => void = () => {};
  const observed: Element[] = [];

  beforeEach(() => {
    motionOk = true;
    observed.length = 0;
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => ({ matches: motionOk })),
    );
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(cb: IntersectionObserverCallback) {
          fire = (targets) =>
            cb(
              targets.map(
                (target, i) =>
                  ({
                    isIntersecting: true,
                    target,
                    boundingClientRect: { top: i * 100, left: 0 },
                  }) as unknown as IntersectionObserverEntry,
              ),
              this as never,
            );
        }
        observe(el: Element) {
          observed.push(el);
        }
        unobserve(el: Element) {
          observed.splice(observed.indexOf(el), 1);
        }
      },
    );
    document.body.innerHTML = `
      <section data-enter>
        <div data-enter-item></div><div data-enter-item></div><div data-enter-item></div>
      </section>`;
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('flags the section and plays each item once, cascading within its batch', () => {
    initEnterOnce(document.querySelector('section'), STAGGER_MS);
    const section = document.querySelector<HTMLElement>('[data-enter]')!;
    const items = [...section.querySelectorAll<HTMLElement>('[data-enter-item]')];
    expect(section.dataset.enter).toBe('on');
    expect(observed).toHaveLength(3);

    fire(items.slice(0, 2));
    const delay = (el: HTMLElement) => el.style.getPropertyValue('--enter-delay');
    expect(items.map((el) => el.hasAttribute('data-entered'))).toEqual([true, true, false]);
    expect(items.slice(0, 2).map(delay)).toEqual(['0ms', `${STAGGER_MS}ms`]);
    expect(observed).toEqual([items[2]]);

    // A later batch starts its own cascade
    fire([items[2]]);
    expect(delay(items[2])).toBe('0ms');
    expect(observed).toHaveLength(0);
  });

  it('leaves the section alone with reduced motion', () => {
    motionOk = false;
    initEnterOnce(document.querySelector('section'), STAGGER_MS);
    expect(document.querySelector<HTMLElement>('[data-enter]')!.dataset.enter).toBe('');
    expect(observed).toHaveLength(0);
  });
});
