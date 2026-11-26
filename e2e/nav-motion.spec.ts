import { expect, test, type Page } from '@playwright/test';

async function goTo(page: Page, sel: string) {
  await page.evaluate((sel) => {
    document.querySelectorAll<HTMLElement>('html, .page-frame').forEach((s) => {
      s.style.scrollBehavior = 'auto';
    });
    document.querySelector(sel)!.scrollIntoView({ block: 'start' });
  }, sel);
}

const current = (page: Page) => page.locator('.nav-links a[aria-current="location"]');

test.describe('Header motion', () => {
  test('marks the section in view and lifts the bar after the hero', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    const nav = page.locator('.nav');
    const indicator = page.locator('.nav-indicator');
    await expect(nav).toHaveAttribute('data-scrolled', 'false');
    await expect(current(page)).toHaveCount(0);
    await expect(indicator).toHaveCSS('opacity', '0');

    await goTo(page, '#beneficios');
    await expect(current(page)).toHaveText('Por qué TerraCore');
    await expect(nav).toHaveAttribute('data-scrolled', 'true');
    await expect(indicator).toHaveCSS('opacity', '1');
    const link = await current(page).boundingBox();
    const line = await indicator.boundingBox();
    expect(line!.x).toBeGreaterThan(link!.x);
    expect(line!.x + line!.width).toBeLessThan(link!.x + link!.width);

    await goTo(page, '#precios');
    await expect(current(page)).toHaveText('Precios');

    await goTo(page, '#inicio, main');
    await expect(current(page)).toHaveCount(0);
    await expect(nav).toHaveAttribute('data-scrolled', 'false');
  });
});
