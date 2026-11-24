import { expect, test, type Page } from '@playwright/test';

const opacities = (page: Page, sel: string) =>
  page.evaluate(
    (sel) => [...document.querySelectorAll(sel)].map((el) => getComputedStyle(el).opacity),
    sel,
  );

async function bringIntoView(page: Page, sel: string) {
  await page.evaluate((sel) => {
    document.querySelectorAll<HTMLElement>('html, .page-frame').forEach((s) => {
      s.style.scrollBehavior = 'auto';
    });
    document.querySelector(sel)!.scrollIntoView({ block: 'center' });
  }, sel);
}

test.describe('Benefits entrance', () => {
  test('each part plays once as it scrolls into view', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('#beneficios')).toHaveAttribute('data-enter', 'on');
    expect(new Set(await opacities(page, '.benefit'))).toEqual(new Set(['0']));
    await expect(page.locator('.photo-card')).toHaveCSS('clip-path', /inset\(100%/);

    await bringIntoView(page, '.benefits-grid');
    await expect.poll(() => opacities(page, '.benefit')).toEqual(Array(9).fill('1'));
    // The first row cascades left to right
    const delays = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>('.benefit')]
        .slice(0, 3)
        .map((el) => el.style.getPropertyValue('--enter-delay')),
    );
    expect(delays).toEqual(['0ms', '70ms', '140ms']);

    await bringIntoView(page, '.split');
    await expect(page.locator('.photo-card')).toHaveCSS('clip-path', /inset\(0/);
    await expect.poll(() => opacities(page, '.check-list li')).toEqual(['1', '1', '1']);

    // Scrolling back up does not hide anything again
    await bringIntoView(page, '#beneficios h2');
    expect(await opacities(page, '.benefit')).toEqual(Array(9).fill('1'));
  });

  test('shows the section at once with reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await expect(page.locator('#beneficios')).toHaveAttribute('data-enter', '');
    expect(new Set(await opacities(page, '.benefit, .check-list li'))).toEqual(new Set(['1']));
    await expect(page.locator('.photo-card')).toHaveCSS('clip-path', 'none');
  });
});

test.describe('Pricing and footer entrance', () => {
  test('the plans rise once with the recommended one last', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    expect(new Set(await opacities(page, '.plan'))).toEqual(new Set(['0']));

    await bringIntoView(page, '.plans');
    await expect.poll(() => opacities(page, '.plan, .plan-facts li')).not.toContain('0');
    const delays = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>('.plan')].map((el) => [
        el.classList.contains('plan--featured'),
        parseFloat(el.style.getPropertyValue('--enter-delay')),
      ]),
    );
    const featured = delays.find(([f]) => f)![1];
    expect(Math.max(...delays.map(([, d]) => d as number))).toBe(featured);

    await bringIntoView(page, '.plans-all');
    await expect.poll(() => opacities(page, '.plans-all li')).toEqual(Array(5).fill('1'));
  });

  test('the footer columns rise and the tagline types itself', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    const tagline = page.locator('.foot-tagline');
    await expect(tagline).toHaveAttribute('data-typed', 'pending');

    await bringIntoView(page, '.foot-bottom');
    await expect
      .poll(() => opacities(page, '.site-footer [data-enter-item]'))
      .toEqual(Array(5).fill('1'));
    await expect(tagline).toHaveAttribute('data-typed', 'run');
    // Screen readers still get the whole tagline once
    await expect(tagline.locator('.sr-only')).toHaveText('Menos pérdidas. Más control. Más finca.');
  });

  test('pricing and footer are static with reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    expect(
      new Set(await opacities(page, '.plan, .plans-all li, .site-footer [data-enter-item]')),
    ).toEqual(new Set(['1']));
    await expect(page.locator('.foot-tagline .type-char')).toHaveCount(0);
  });
});
