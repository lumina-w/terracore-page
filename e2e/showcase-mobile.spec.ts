import { expect, test } from '@playwright/test';

test.describe('Showcase on phones', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test('the modules are a single chip dropdown menu without horizontal scroll and show mobile captures without zoom', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page.locator('.showcase-nav')).toBeHidden();

    const trigger = page.locator('#showcase-mobile-select');
    const dropdown = page.locator('.showcase-mobile-picker [data-cs-drop]');

    await expect(trigger).toBeVisible();
    await expect(trigger).toContainText('Panel Central');
    await expect(dropdown).toBeHidden();
    await expect(page.locator('#showcase-zoom-open')).toBeHidden();

    await trigger.click();
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await expect(dropdown).toBeVisible();

    await dropdown.locator('[data-cs-option="finanzas"]').click();
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await expect(trigger).toContainText('Finanzas');
    await expect(dropdown.locator('[data-cs-option="finanzas"]')).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await expect(page.locator('.showcase-tab[data-tab="finanzas"]')).toHaveAttribute(
      'aria-selected',
      'true',
    );

    const frameBox = await page.locator('#showcase-panel').boundingBox();
    expect(frameBox).not.toBeNull();
    expect(frameBox!.height).toBeGreaterThan(frameBox!.width);

    // Same 8px inner padding between .showcase-window and #showcase-panel as desktop
    const padding = await page.locator('.showcase-window').evaluate((el) => {
      const s = getComputedStyle(el);
      return {
        top: s.paddingTop,
        right: s.paddingRight,
        bottom: s.paddingBottom,
        left: s.paddingLeft,
        gap: s.rowGap,
      };
    });
    expect(padding).toEqual({
      top: '8px',
      right: '8px',
      bottom: '8px',
      left: '8px',
      gap: '8px',
    });

    // Vertical scroll dots rail beside the container
    const dotsDir = await page
      .locator('#showcase-dots')
      .evaluate((el) => getComputedStyle(el).flexDirection);
    expect(dotsDir).toBe('column');

    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  });
});

test('the desktop sidebar keeps its column and hides the mobile dropdown and zoom chip', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await expect(page.locator('#showcase-zoom-open')).toBeHidden();
  await expect(page.locator('.showcase-mobile-picker')).toBeHidden();
  const lefts = await page
    .locator('button.showcase-tab')
    .evaluateAll((chips) => chips.map((c) => Math.round(c.getBoundingClientRect().left)));
  expect(new Set(lefts).size).toBe(1);
});

test('the active screenshot is never cropped when resizing across mobile, tablet, and desktop widths', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');

  for (const width of [360, 390, 540, 768, 960, 961, 1024, 1280, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.locator('#showcase-panel').scrollIntoViewIfNeeded();
    const metrics = await page.evaluate((w) => {
      const frame = document.getElementById('showcase-panel')!;
      const img = frame.querySelector('.showcase-slide img') as HTMLImageElement;
      const frameRect = frame.getBoundingClientRect();
      const imgRect = img.getBoundingClientRect();
      const expectedRatio = w <= 720 ? 1688 / 780 : 1536 / 2426;
      const frameRatio = frameRect.height / frameRect.width;
      const imgRatio = imgRect.height / imgRect.width;
      return {
        expectedRatio,
        frameRatio,
        imgRatio,
        objectFit: getComputedStyle(img).objectFit,
        overflowX: Math.round(imgRect.width - frameRect.width),
        overflowY: Math.round(imgRect.height - frameRect.height),
      };
    }, width);

    expect(metrics.objectFit).toBe('contain');
    expect(Math.abs(metrics.frameRatio - metrics.expectedRatio)).toBeLessThan(0.02);
    expect(Math.abs(metrics.imgRatio - metrics.expectedRatio)).toBeLessThan(0.02);
    expect(metrics.overflowX).toBeLessThanOrEqual(1);
    expect(metrics.overflowY).toBeLessThanOrEqual(1);
  }
});
