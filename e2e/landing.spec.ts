import { expect, test } from '@playwright/test';

test('waitlist shows the required business fields and is disabled without configuration', async ({
  page,
}) => {
  await page.goto('/');
  const form = page.locator('[data-lead-form]');
  for (const name of ['name', 'email', 'phone', 'company', 'region', 'operation_type', 'consent']) {
    await expect(form.locator(`[name="${name}"]`)).toHaveAttribute('required');
  }
  for (const name of ['site_count', 'person_count', 'records_system', 'plan_interest', 'message']) {
    await expect(form.locator(`[name="${name}"]`)).not.toHaveAttribute('required');
  }
  await expect(form.getByRole('button')).toBeDisabled();
});

test('waitlist sends the approved operation details to the configured API', async ({ page }) => {
  await page.goto('/');
  const form = page.locator('[data-lead-form]');
  await form.evaluate((element: HTMLFormElement) => {
    element.dataset.endpoint = 'https://example.test/api/public/v1/leads/';
    element.dataset.origin = location.origin;
    const token = document.createElement('input');
    token.name = 'cf-turnstile-response';
    token.value = 'test';
    element.append(token);
    element.querySelector<HTMLButtonElement>('button')!.disabled = false;
    window.fetch = async (_input, init) => {
      element.dataset.sent = String(init?.body);
      return new Response('{}', { status: 201 });
    };
  });
  await form.locator('[name="name"]').fill('Example');
  await form.locator('[name="email"]').fill('person@example.test');
  await form.locator('[name="phone"]').fill('12345678');
  await form.locator('[name="company"]').fill('Example farm');
  await form.locator('[name="region"]').fill('Antioquia');
  await form.locator('[name="operation_type"]').selectOption('mixed');
  await form.locator('[name="site_count"]').fill('2');
  await form.locator('[name="consent"]').check();
  await form.getByRole('button').click();
  await expect(form.locator('[data-lead-status]')).toHaveText('Tu solicitud fue enviada.');
  const sent = JSON.parse((await form.getAttribute('data-sent')) ?? '{}');
  expect(sent).toMatchObject({
    operation_type: 'mixed',
    region: 'Antioquia',
    site_count: 2,
    person_count: null,
    consent: true,
  });
  expect(sent.submission_id).toBeTruthy();
});

test.describe('Landing page', () => {
  test('loads with the expected title and hero content', async ({ page }) => {
    const response = await page.goto('/');
    expect(response?.status()).toBe(200);
    await expect(page).toHaveTitle(/TerraCore/i);
    await expect(page.locator('h1').first()).toBeVisible();
  });

  test('renders the primary navigation and CTA', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('link', { name: 'Iniciar sesión' }).first()).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Navegación principal' })).toBeVisible();
  });

  test('has no unhandled console errors on load', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/');
    await page.waitForLoadState('networkidle');

    expect(errors).toEqual([]);
  });
});
