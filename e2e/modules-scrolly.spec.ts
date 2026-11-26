import { expect, test, type Page } from '@playwright/test';

/* Scrolls the real scroller (`.page-frame` from 1280px, the root below) so the
   Modules runway is at `fraction` of its pinned phase, and returns the card boxes. */
async function scrollRunway(page: Page, fraction: number) {
  return page.evaluate(async (fraction) => {
    const frame = document.querySelector<HTMLElement>('.page-frame')!;
    const scroller =
      getComputedStyle(frame).overflowY !== 'visible' ? frame : document.scrollingElement!;
    (scroller as HTMLElement).style.scrollBehavior = 'auto';
    const runway = document.querySelector<HTMLElement>('.modules-runway')!;
    const sticky = document.querySelector<HTMLElement>('.modules-sticky')!;
    const offset = scroller === frame ? frame.getBoundingClientRect().top : 0;
    const stickyTop = parseFloat(getComputedStyle(sticky).top) || 0;
    const start = scroller.scrollTop + runway.getBoundingClientRect().top - offset - stickyTop;
    scroller.scrollTop = start + fraction * (runway.offsetHeight - sticky.offsetHeight);
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    return [...document.querySelectorAll<HTMLElement>('[data-module-card]')].map((card) => {
      const box = card.getBoundingClientRect();
      return {
        title: card.querySelector('h3')?.textContent ?? '',
        left: box.left,
        right: box.right,
        opacity: Number(getComputedStyle(card).opacity),
      };
    });
  }, fraction);
}

test.describe('Modules scrollytelling', () => {
  test('pins the cards and moves them sideways with the vertical scroll', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    // Late images and fonts above the section move it; measure once layout settled
    await page.waitForLoadState('networkidle');
    await page.evaluate(() => document.fonts.ready);
    await expect(page.locator('[data-modules-scrolly]')).toHaveAttribute(
      'data-modules-scrolly',
      /^(css|js)$/,
    );
    await expect(page.locator('[data-module-card]')).toHaveCount(11);

    const start = await scrollRunway(page, 0);
    const middle = await scrollRunway(page, 0.5);
    const end = await scrollRunway(page, 1);
    expect(middle[0].left).toBeLessThan(start[0].left);
    expect(end[0].left).toBeLessThan(middle[0].left);

    // The offline card closes the scroll, inside the viewport, settled and readable
    const last = end.reduce((a, b) => (b.left > a.left ? b : a));
    expect(last.title).toContain('sin conexión');
    expect(last.right).toBeLessThanOrEqual(1440);
    expect(last.left).toBeGreaterThan(0);
    expect(last.opacity).toBe(1);

    // Scrolling back up brings the first card back
    const back = await scrollRunway(page, 0);
    expect(back[0].left).toBeCloseTo(start[0].left, 0);

    // The page keeps scrolling past the section into Showcase
    await page.locator('#producto').scrollIntoViewIfNeeded();
    await expect(page.locator('#producto')).toBeInViewport();
  });

  test('keeps the vertical layout with reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await expect(page.locator('.modules-sticky')).toHaveCSS('position', 'static');
    const before = await scrollRunway(page, 0);
    const after = await scrollRunway(page, 1);
    expect(after.map((c) => c.left)).toEqual(before.map((c) => c.left));
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(1440);
  });

  test('on phones the cards slide in from alternate sides, offline last', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    const names = await page.evaluate(() =>
      [...document.querySelectorAll('[data-module-card]')]
        .sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top)
        .map((c) => c.querySelector('h3')!.textContent!.trim()),
    );
    expect(names.at(-1)).toBe('Todo funciona sin conexión');

    const card = page.locator('[data-module-card]').first();
    const place = (fraction: number) =>
      page.evaluate((f) => {
        document.documentElement.style.scrollBehavior = 'auto';
        const el = document.querySelector('[data-module-card]')!;
        window.scrollTo(0, el.getBoundingClientRect().top + scrollY - innerHeight * f);
      }, fraction);
    // Just entering from the bottom: off to its side and faded
    await place(0.95);
    await expect
      .poll(async () => parseFloat(await card.evaluate((c) => getComputedStyle(c).opacity)))
      .toBeLessThan(0.5);
    expect(await card.evaluate((c) => getComputedStyle(c).translate)).not.toBe('0px');
    // Well inside: in place
    await place(0.1);
    await expect(card).toHaveCSS('opacity', '1');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  });

  test('on phones with reduced motion the cards stay put', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await expect(page.locator('[data-module-card]').first()).toHaveCSS('opacity', '1');
    await expect(page.locator('[data-module-card]').first()).toHaveCSS('translate', 'none');
  });
});
