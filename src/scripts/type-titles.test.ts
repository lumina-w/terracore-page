// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { initTypeTitles, MAX_TYPE_MS, splitTitle, typeSchedule } from '@/scripts/type-titles';

describe('typeSchedule', () => {
  it('starts at 0 and chains each character after the previous one', () => {
    const steps = typeSchedule([...'Hola mundo']);
    expect(steps[0].at).toBe(0);
    steps.slice(1).forEach((step, i) => expect(step.at).toBe(steps[i].at + steps[i].hold));
  });

  it('pauses longer after a space', () => {
    const steps = typeSchedule([...'a b']);
    expect(steps[1].hold).toBeGreaterThan(steps[0].hold);
  });

  it('squeezes long titles into the maximum', () => {
    const steps = typeSchedule([...'x'.repeat(200)]);
    const last = steps.at(-1)!;
    expect(last.at + last.hold).toBeLessThanOrEqual(MAX_TYPE_MS + steps.length);
  });
});

describe('splitTitle', () => {
  it('keeps the markup, hides the letters and reads the whole title once', () => {
    document.body.innerHTML = `<h2>
      Tres planes. <span class="accent-text">Sin sorpresas.</span>
    </h2>`;
    const title = document.querySelector('h2')!;
    const chars = splitTitle(title);
    expect(chars.map((c) => c.textContent).join('')).toBe('Tres planes. Sin sorpresas.');
    expect(title.querySelector('.sr-only')!.textContent).toBe('Tres planes. Sin sorpresas.');
    expect(title.querySelector('[aria-hidden="true"] .accent-text .type-char')).not.toBeNull();
  });

  it('leaves the letter before a line break without a caret', () => {
    document.body.innerHTML = '<h2>Hoy.<br /><span>Ya</span></h2>';
    const chars = splitTitle(document.querySelector('h2')!);
    expect(
      chars.filter((c) => c.classList.contains('type-char--bare')).map((c) => c.textContent),
    ).toEqual(['.']);
  });
});

describe('initTypeTitles', () => {
  let motionOk = true;
  let observed: Element[] = [];
  let callback: IntersectionObserverCallback;

  beforeEach(() => {
    motionOk = true;
    observed = [];
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => ({ matches: motionOk })),
    );
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(cb: IntersectionObserverCallback) {
          callback = cb;
        }
        observe(el: Element) {
          observed.push(el);
        }
        unobserve(el: Element) {
          observed = observed.filter((o) => o !== el);
        }
      },
    );
    document.body.innerHTML = '<h2 data-type-title>Hola mundo</h2>';
  });

  afterEach(() => vi.unstubAllGlobals());

  it('types a title once when it scrolls into view', () => {
    initTypeTitles();
    const title = document.querySelector<HTMLElement>('h2')!;
    expect(title.dataset.typed).toBe('pending');
    expect(title.querySelectorAll('.type-char')).toHaveLength(10);
    expect(title.querySelector('.type-char--last')!.textContent).toBe('o');
    // The space carries no caret; the "a" before it holds the caret through the pause
    const [a, space] = [...title.querySelectorAll<HTMLElement>('.type-char')].slice(3, 5);
    expect(space.classList).toContain('type-char--bare');
    const ms = (el: HTMLElement, prop: string) => parseInt(el.style.getPropertyValue(prop));
    expect(ms(a, '--type-at') + ms(a, '--type-hold')).toBe(
      ms(space, '--type-at') + ms(space, '--type-hold'),
    );

    callback(
      [{ target: title, isIntersecting: true } as unknown as IntersectionObserverEntry],
      {} as IntersectionObserver,
    );
    expect(title.dataset.typed).toBe('run');
    expect(observed).not.toContain(title);
  });

  it('leaves titles untouched with reduced motion', () => {
    motionOk = false;
    initTypeTitles();
    expect(document.querySelector('h2')!.innerHTML).toBe('Hola mundo');
  });
});
