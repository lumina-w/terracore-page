import { expect, test } from '@playwright/test';

test.describe('Pricing CTAs', () => {
  test('every plan CTA leaves the landing in a new tab', async ({ page }) => {
    await page.goto('/');

    const expected: Record<string, RegExp> = {
      Semilla: /^https:\/\/app\.terracoreapp\.co\/ingresar\?registro$/,
      Profesional: /^https:\/\/forms\.gle\//,
      Enterprise: /^https:\/\/wa\.me\/\d+\?text=/,
    };
    for (const [name, href] of Object.entries(expected)) {
      const cta = page.locator(`.plan-cta[data-plan-name="${name}"]`).first();
      await expect(cta).toHaveAttribute('href', href);
      await expect(cta).toHaveAttribute('target', '_blank');
      await expect(cta).toHaveAttribute('rel', /noopener/);
    }
  });
});
