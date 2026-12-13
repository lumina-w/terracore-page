import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: 'list',
  use: {
    baseURL: 'http://terracore-page.localhost:4323',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
      testIgnore: /mobile-nav\.spec\.ts/,
    },
    {
      name: 'mobile-chromium',
      use: { ...devices['Pixel 7'] },
      testMatch: /mobile-nav\.spec\.ts/,
    },
  ],
  webServer: {
    // `astro preview` serves its own generic 404 page for unmatched routes
    // instead of the site's actual `dist/404.html` (verified: even with no
    // adapter, `output: 'static'` still does this). `serve` streams the real
    // `dist/404.html` instead, matching how Vercel serves the static build in production.
    command: 'pnpm run build && pnpm run preview:e2e',
    url: 'http://terracore-page.localhost:4323/',
    reuseExistingServer: !process.env.CI,
    // The timeout covers the full `astro build` too. On the CI runner (1 CPU, 2 GB) that build
    // alone takes over two minutes, so the server is not up in time with Playwright's 120 s.
    timeout: 300_000,
  },
});
