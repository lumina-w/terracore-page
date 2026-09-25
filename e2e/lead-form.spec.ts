import { expect, test, type Page } from '@playwright/test';

// The /api/lead Vercel Function does not run under `serve`, so these tests
// stub it and assert what the #demo form sends and how it reacts.

const fillForm = async (page: Page) => {
  const form = page.locator('[data-lead-form]');
  await form.scrollIntoViewIfNeeded();
  await page.fill('#lead-name', 'Juan Pérez');
  await page.fill('#lead-email', 'Juan@Finca.co');
  await page.fill('#lead-phone', '300 000 0000');
  await page.fill('#lead-company', 'Finca La Esperanza');
  await page.fill('#lead-region', 'Antioquia');
  await form.locator('input[name="operation_size"][value="medium"]').check({ force: true });
  // The form treats a submit faster than 1.5 s after render as a bot.
  await page.waitForTimeout(1600);
};

test.describe('#demo lead form', () => {
  test('requires consent and posts English fields to /api/lead', async ({ page }) => {
    let payload: Record<string, unknown> | null = null;
    await page.route('**/api/lead', async (route) => {
      payload = route.request().postDataJSON();
      await route.fulfill({ status: 200, json: { ok: true } });
    });

    await page.goto('/');
    await fillForm(page);

    const submit = page.locator('[data-lead-submit]');
    await expect(submit).toBeDisabled();
    await page.check('#lead-consent');
    await expect(submit).toBeEnabled();
    await submit.click();

    await expect(page.locator('[data-lead-success]')).toBeVisible();
    expect(payload).toMatchObject({
      name: 'Juan Pérez',
      email: 'Juan@Finca.co',
      phone: '300 000 0000',
      company: 'Finca La Esperanza',
      region: 'Antioquia',
      operation_size: 'medium',
      consent: true,
      source: '/',
    });
    expect(payload).not.toHaveProperty('product');
    expect(payload).not.toHaveProperty('tipo_consulta');
    await expect(page.locator('input[name="tipo_consulta"]')).toHaveCount(0);
  });

  test('shows the error, not the success state, when the API refuses to store', async ({
    page,
  }) => {
    await page.route('**/api/lead', (route) =>
      route.fulfill({ status: 503, json: { error: 'storage_disabled' } }),
    );

    await page.goto('/');
    await fillForm(page);
    await page.check('#lead-consent');
    await page.locator('[data-lead-submit]').click();

    await expect(page.locator('[data-lead-error]')).toBeVisible();
    await expect(page.locator('[data-lead-success]')).toBeHidden();
  });
});
