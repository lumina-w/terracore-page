import { expect, test, type Page } from '@playwright/test';

/* Scrolls the real scroller (`.page-frame` from 1280px, the root below) so the top
   of the before → after card sits at `fraction` of the scrollport height, and
   returns each pair's answer opacity. */
async function scrollCard(page: Page, fraction: number) {
  return page.evaluate(async (fraction) => {
    const frame = document.querySelector<HTMLElement>('.page-frame')!;
    const scroller =
      getComputedStyle(frame).overflowY !== 'visible' ? frame : document.scrollingElement!;
    (scroller as HTMLElement).style.scrollBehavior = 'auto';
    const card = document.querySelector<HTMLElement>('.ba')!;
    const offset = scroller === frame ? frame.getBoundingClientRect().top : 0;
    const height = scroller === frame ? frame.clientHeight : window.innerHeight;
    scroller.scrollTop += card.getBoundingClientRect().top - offset - height * fraction;
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    return [...document.querySelectorAll<HTMLElement>('.ba-after')].map((el) =>
      Number(getComputedStyle(el).opacity),
    );
  }, fraction);
}

test.describe('Impacto before → after', () => {
  test('pairs each problem with its answer in one list', async ({ page }) => {
    await page.goto('/');
    const pairs = page.locator('.ba-pair');
    await expect(pairs).toHaveCount(6);
    await expect(pairs.first()).toContainText('Excel, cuadernos y WhatsApp');
    await expect(pairs.first()).toContainText('Todo en un solo lugar');
  });

  test('lands the answers with the scroll and rewinds on the way up', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('[data-impact-motion]')).toHaveAttribute(
      'data-impact-motion',
      /^(css|js)$/,
    );

    // Card just below the fold: no answer yet
    expect(await scrollCard(page, 1.1)).toEqual([0, 0, 0, 0, 0, 0]);
    // Card in the upper third: the first answers landed, the last ones still wait
    const middle = await scrollCard(page, 0.3);
    expect(middle[0]).toBe(1);
    expect(middle[5]).toBe(0);
    // Card scrolled past: every answer and the notice settled
    expect(await scrollCard(page, -0.3)).toEqual([1, 1, 1, 1, 1, 1]);
    await expect(page.locator('.impacto .tc-notice')).toHaveCSS('opacity', '1');
    // Back up: it rewinds
    expect(await scrollCard(page, 1.1)).toEqual([0, 0, 0, 0, 0, 0]);
  });

  test('shows every pair at once with reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    expect(await scrollCard(page, 1.1)).toEqual([1, 1, 1, 1, 1, 1]);
  });
});
