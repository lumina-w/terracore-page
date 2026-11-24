import { expect, test } from '@playwright/test';

test.describe('Showcase on phones', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test('the modules are one row of chips and the capture opens enlarged', async ({ page }) => {
    await page.goto('/');
    const nav = page.locator('.showcase-nav');
    // One row: every chip shares the first one's top
    const tops = await page
      .locator('.showcase-tab')
      .evaluateAll((chips) => chips.map((c) => Math.round(c.getBoundingClientRect().top)));
    expect(new Set(tops).size).toBe(1);
    expect(await nav.evaluate((n) => n.scrollWidth > n.clientWidth)).toBe(true);

    await page.locator('.showcase-tab[data-tab="finanzas"]').click();
    await expect(page.locator('.showcase-tab[data-tab="finanzas"]')).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await expect.poll(() => nav.evaluate((n) => n.scrollLeft)).toBeGreaterThan(0);

    await page.locator('#showcase-zoom-open').click();
    const viewer = page.locator('#showcase-viewer');
    await expect(viewer).toBeVisible();
    await expect(page.locator('#showcase-viewer-title')).toHaveText('Finanzas');
    await expect(page.locator('#showcase-viewer-img')).toHaveAttribute('alt', /Finanzas/);
    // Wider than the phone, so it can be read and panned
    expect((await page.locator('#showcase-viewer-img').boundingBox())!.width).toBeGreaterThan(390);

    await page.getByRole('button', { name: 'Cerrar captura ampliada' }).click();
    await expect(viewer).toBeHidden();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  });
});

test('the desktop sidebar keeps its column and has no zoom chip', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await expect(page.locator('#showcase-zoom-open')).toBeHidden();
  const lefts = await page
    .locator('button.showcase-tab')
    .evaluateAll((chips) => chips.map((c) => Math.round(c.getBoundingClientRect().left)));
  expect(new Set(lefts).size).toBe(1);
});
