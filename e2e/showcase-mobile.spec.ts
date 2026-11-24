import { expect, test } from '@playwright/test';

test.describe('Showcase on phones', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test('the modules are one row of chips and show mobile captures without zoom', async ({
    page,
  }) => {
    await page.goto('/');
    const nav = page.locator('.showcase-nav');
    // One row: every chip shares the first one's top
    const tops = await page
      .locator('.showcase-tab')
      .evaluateAll((chips) => chips.map((c) => Math.round(c.getBoundingClientRect().top)));
    expect(new Set(tops).size).toBe(1);
    expect(await nav.evaluate((n) => n.scrollWidth > n.clientWidth)).toBe(true);

    await expect(page.locator('#showcase-zoom-open')).toBeHidden();

    await page.locator('.showcase-tab[data-tab="finanzas"]').click();
    await expect(page.locator('.showcase-tab[data-tab="finanzas"]')).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await expect.poll(() => nav.evaluate((n) => n.scrollLeft)).toBeGreaterThan(0);

    const frameBox = await page.locator('#showcase-panel').boundingBox();
    expect(frameBox).not.toBeNull();
    expect(frameBox!.height).toBeGreaterThan(frameBox!.width);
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
