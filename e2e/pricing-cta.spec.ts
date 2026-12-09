import { expect, test } from '@playwright/test';

test.describe('Pricing CTAs', () => {
  test('plan CTAs lead to the right destination', async ({ page }) => {
    await page.goto('/');

    const expected: Record<string, RegExp> = {
      Semilla: /^https:\/\/app\.terracoreapp\.co\/ingresar\?registro$/,
      Profesional: /^\/#lista-espera$/,
      Enterprise: /^https:\/\/wa\.me\/\d+\?text=/,
    };
    for (const [name, href] of Object.entries(expected)) {
      const cta = page.locator(`.plan-cta[data-plan-name="${name}"]`).first();
      await expect(cta).toHaveAttribute('href', href);
      if (name === 'Profesional') {
        await expect(cta).not.toHaveAttribute('target', '_blank');
      } else {
        await expect(cta).toHaveAttribute('target', '_blank');
        await expect(cta).toHaveAttribute('rel', /noopener/);
      }
    }
  });
});
