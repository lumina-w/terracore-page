import { expect, test, type Page } from '@playwright/test';

const chipTitles = (page: Page) => page.locator('.float-chip__title').allTextContents();

async function scrollPage(page: Page, y: number) {
  await page.evaluate((y) => {
    const frame = document.querySelector<HTMLElement>('.page-frame')!;
    const scroller =
      getComputedStyle(frame).overflowY !== 'visible' ? frame : document.scrollingElement!;
    (scroller as HTMLElement).style.scrollBehavior = 'auto';
    scroller.scrollTop = y;
  }, y);
  await page.evaluate(
    () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
  );
}

test.describe('Hero motion', () => {
  test('never hides the screenshot and lands the chips on their figures', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/', { waitUntil: 'commit' });
    await expect(page.locator('.hero__frame img')).toHaveCSS('opacity', '1');
    await expect
      .poll(() => chipTitles(page))
      .toEqual(['41 saludables', '3 refuerzos vencidos', '+3% producción']);
    await expect(page.locator('.float-chip').first()).toHaveCSS('opacity', '1');
  });

  test('types the title once and keeps its full text in the HTML', async ({ page }) => {
    const title = 'Reemplaza Excel y WhatsApp en tu operación agropecuaria.';
    await page.goto('/', { waitUntil: 'commit' });
    // Screen readers get the whole title once, not the per-letter spans
    await expect(page.getByRole('heading', { level: 1, name: title, exact: true })).toBeVisible();
    const shown = () =>
      page.evaluate(() =>
        [...document.querySelectorAll('.hero__type')]
          .filter((c) => getComputedStyle(c).opacity === '1')
          .map((c) => c.textContent)
          .join(''),
      );
    await expect.poll(shown, { timeout: 5000 }).toBe(title);
    // It does not start over
    await page.waitForTimeout(2500);
    expect(await shown()).toBe(title);
  });

  test('the copy and the visual drift apart on scroll and come back', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    const content = page.locator('.hero__content');

    await scrollPage(page, 630);
    await expect(content).toHaveCSS('translate', '0px -60px');
    await expect(page.locator('.hero__chips')).toHaveCSS('opacity', '0');

    await scrollPage(page, 0);
    await expect(content).toHaveCSS('translate', '0px');
    await expect(page.locator('.hero__chips')).toHaveCSS('opacity', '1');
  });

  test('shows the final hero at once with reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/', { waitUntil: 'commit' });
    await expect(page.locator('.float-chip').first()).toHaveCSS('opacity', '1');
    expect(await chipTitles(page)).toEqual([
      '41 saludables',
      '3 refuerzos vencidos',
      '+3% producción',
    ]);
    await scrollPage(page, 630);
    await expect(page.locator('.hero__content')).not.toHaveCSS('translate', '0px -60px');
  });
});
