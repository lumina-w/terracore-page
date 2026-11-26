import { expect, test, type Page } from '@playwright/test';

const shown = (page: Page, id: string) =>
  page.evaluate((id) => {
    const chars = [...document.querySelectorAll(`#${id} [data-type-title] .type-char`)];
    return chars
      .filter((c) => getComputedStyle(c).opacity === '1')
      .map((c) => c.textContent)
      .join('');
  }, id);

const jumpTo = (page: Page, id: string) =>
  page.evaluate((id) => document.getElementById(id)!.scrollIntoView({ behavior: 'instant' }), id);

test.describe('Section titles typewriter', () => {
  test('types each title once it scrolls into view, down or up', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    const pricing = page.locator('#precios [data-type-title]');
    const benefits = page.locator('#beneficios [data-type-title]');
    await expect(pricing).toHaveAttribute('data-typed', 'pending');

    // Down to Pricing: its title types, the ones above it wait
    await jumpTo(page, 'precios');
    await expect.poll(() => shown(page, 'precios')).toBe('Tres planes. Sin sorpresas.');
    await expect(benefits).toHaveAttribute('data-typed', 'pending');

    // Back up to Benefits: it types on the way up
    await jumpTo(page, 'beneficios');
    await expect(benefits).toHaveAttribute('data-typed', 'run');
    await expect
      .poll(() => shown(page, 'beneficios'), { timeout: 5000 })
      .toContain('Construido desde el campo.');

    // Pricing again: it stays typed, it does not start over
    await jumpTo(page, 'precios');
    expect(await shown(page, 'precios')).toBe('Tres planes. Sin sorpresas.');

    // Screen readers get each title whole
    await expect(
      page.getByRole('heading', { level: 2, name: 'Tres planes. Sin sorpresas.', exact: true }),
    ).toBeVisible();
  });

  test('leaves the titles whole with reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await expect(page.locator('.type-char')).toHaveCount(0);
    await expect(page.locator('#precios h2')).toHaveText('Tres planes. Sin sorpresas.');
  });
});
