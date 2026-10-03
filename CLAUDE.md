# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
pnpm run dev          # start dev server (localhost:4321)
pnpm run build        # production build → dist/
pnpm run preview      # serve dist/ locally
pnpm run typecheck    # astro check (TS + Astro template types)
pnpm run lint         # ESLint
pnpm run lint:fix     # ESLint with auto-fix
pnpm run format       # Prettier write
pnpm run format:check # Prettier check (CI)
pnpm run test          # Vitest unit tests (run once)
pnpm run test:watch    # Vitest in watch mode
pnpm run test:coverage # Vitest with coverage report
pnpm run test:e2e      # Playwright E2E (builds + previews the site first)
pnpm run test:e2e:ui   # Playwright E2E in UI mode
```

Typecheck, unit tests and E2E are all correctness gates. CI (`.github/workflows/ci.yml`) delegates the checks to the shared `shared-ci-astro.yml` workflow of `lumina-w/agents` (`ci` job) and adds the `audit` and `gitleaks` jobs; the steps inside the shared workflow live in that repo, not here.

## Architecture

Astro `static` output, no React, no adapter. "Static" describes how the HTML is produced (pre-rendered at build time, no per-request server render), not whether the page has forms or interactivity, `ContactForm.astro`'s `#demo` form is fully functional on a static page because it posts to `/api/lead`, a Vercel Function in the repo-root `api/` folder that Vercel deploys next to the static build with no Astro adapter (see Lead capture). All routes are fully static: `index.astro` (landing), `terminos.astro`, `privacidad.astro`, `habeas-data.astro`, `404.astro`. Deployed on Vercel as a plain static site; there is no Astro adapter configured and the app has zero `prerender = false` routes. Server code lives only in `api/` (Vercel Functions), outside Astro.

**Render path:**
`index.astro` → `BaseLayout.astro` (head, GA4, fonts, Header, Footer, skip link) → `LandingTemplate.astro` (assembles all sections) → organisms/molecules/atoms. Legal pages use `LegalLayout.astro`, which wraps `BaseLayout`.

**Section order** (LandingTemplate):
Hero → Impacto → ProofStrip → Modules → Showcase → Benefits → MetricsBand → CaseStudies → Testimonials → SecuritySection → Pricing → FAQSection → CTAFooter. Deliberate conversion-funnel ordering: hook (Hero) → agitate the pain (Impacto) → quick trust signal (ProofStrip) → explain the solution (Modules) → show it (Showcase) → differentiators (Benefits) → social proof (Metrics/CaseStudies/Testimonials, placed right before the price ask) → address the security/trust objection (SecuritySection) → price (Pricing, now trust-primed) → mop up remaining objections (FAQSection) → close (CTAFooter). MetricsBand, CaseStudies and Testimonials are validation-stage placeholders hidden (`display:none`) until real data exists.

**Atomic design layers** — import aliases enforce the hierarchy:

- `@atoms/*` — Eyebrow (only atom currently)
- `@molecules/*` — Brand (logo+name), FloatChip
- `@organisms/*` — all page sections, including Hero, Header, Footer, FAQSection, CTAFooter
- `@components/*` — catch-all root (ContactForm lives here)
- `@templates/*` — LandingTemplate
- `@utils/*` — constants
- `@layouts/*` — BaseLayout, LegalLayout

**Styling approach:**

- `src/styles/globals.css` — all CSS custom properties (design tokens). Always use token names, never raw hex values. Imported once in BaseLayout via `@layer base/components/utilities`.
- Tailwind v3 configured in `tailwind.config.mjs`, processed via `postcss.config.mjs` (no `@astrojs/tailwind` integration; dropped in the Astro 6 upgrade). The `@tailwind base/components/utilities` directives live at the top of globals.css. Extends tokens from globals.css into Tailwind's theme. Prefer CSS custom properties over Tailwind utility classes for colors/spacing in component `<style>` blocks.
- Scoped `<style>` blocks in each component. Use `:global()` only for child selectors that cross component boundaries (e.g., float chip positioning from Hero.astro affecting FloatChip.astro).
- Keyframes `floatA` / `floatB` defined in globals.css, referenced in Hero.astro.

**Interactivity:**
All JS is vanilla, written in Astro `<script>` blocks (no framework). Key patterns:

- The shared `.reveal` class is wired by an IntersectionObserver in `src/scripts/reveal.ts`, imported once in LandingTemplate
- Dataset attributes drive JS behavior: `data-faq` (FAQ accordion), `data-tab` (Showcase tabs), `data-plan-size`/`data-plan-name` (plan CTAs), `data-lead*` (lead form)
- Mobile nav toggle in Header.astro uses `drawer.dataset.open` + aria attributes

**Static data:**
`src/utils/constants.ts` is the source of truth for section data: it exports typed interfaces and arrays consumed by the sections that render them. `PLANS` → `Pricing.astro` (pricing cards), `IMPACT_ROWS` → `Impacto.astro` (before/after table), `BENEFITS` → `Benefits.astro` (why-TerraCore grid), and `FAQ` → both `FAQSection.astro` (visible accordion, imports `FAQ` directly, no separate copy to keep in sync) and `index.astro` (FAQPage JSON-LD). It also exports `WHATSAPP_NUMBER`/`WHATSAPP_DISPLAY`/`waLink()`, the single source of truth for the contact WhatsApp number (see Environment variables below), consumed by every component that links to WhatsApp. No CMS.

**Lead capture:**
The `#demo` lead form (`ContactForm.astro`) is for commercial leads only; support requests go through WhatsApp or email and are never stored as leads. It posts JSON with `fetch()` to `/api/lead`, the Vercel Function in `api/lead.ts`, which:

- requires `name`, `email`, `phone` (the WhatsApp field), `company`, `region`, `operation_size` and `consent: true` (the required consent checkbox, linking to `/privacidad/` and `/habeas-data/`);
- trims and lowercases `email` and validates its format; `operation_size` must be one of the English codes in `OPERATION_SIZES` (`small`, `medium`, `large`), exported from `api/lead.ts` and rendered as the radios' values, with the Spanish copy as labels;
- sets `product = 'terracore'` and `consent_at` (server time) itself, never from the request; `source` is the page path, taken from the same-origin `Referer` or else from the reported path if it looks like one (`/`); `user_agent` comes from the request header; `locale` stays `NULL`; no IP is stored;
- inserts into `public.leads`, the table shared with the OKroot and Lúmina W landings in the production Supabase project (DDL in `supabase/leads.sql`, byte-identical in the three repos, applied by hand, RLS on with no policies, written with the service_role key). `UNIQUE (product, email)` makes a repeat of the same email answer `200 { ok: true, duplicate: true }` without a new row; any other storage error answers 502;
- then emails the lead (flagged as "Lead repetido" for a duplicate) through Brevo's transactional API, best-effort: a failed email never loses a stored lead.

It only stores when `VERCEL_ENV` is `production`. The Preview deployment (stg) and local runs have no database for now: they validate and answer 503 `storage_disabled`, and the form shows its error message. In production, without the Supabase variables it answers 500 and stores nothing. The JS runs a client-side honeypot (`bot-field`) and minimum-fill-time check first; the function checks the same honeypot again. Tests: `src/utils/lead-api.test.ts`. (A Brevo-backed waitlist endpoint used to live at `api/waitlist.ts`, removed as dead code.)

The landing sells two plans only, Semilla and Profesional (Enterprise is not offered to customers; do not reintroduce it in `PLANS`, the FAQ, the JSON-LD, `llms.txt` or the legal pages). Both `PLANS` CTAs (`Pricing.astro`) route to `/#demo` (unified funnel, all leads land in `public.leads` with `product = 'terracore'`). Each plan's `operationSize` field is an `OPERATION_SIZES` code, the value of one `operation_size` radio in `ContactForm.astro`; `Pricing.astro` lays the two cards out as a stacked column on mobile and two columns from 720px (no slider); a delegated click listener on `.plans` preselects that radio when a plan's CTA is clicked, so the demo request arrives pre-scoped to the plan the visitor was looking at. `OPERATION_SIZES` are operation sizes, not plans: `large` ("Más grande", more than 5 sedes or 10 people) is kept so codes already stored in the shared table stay valid, but no plan points at it.

A `WhatsAppFloat.astro` organism renders in `BaseLayout.astro`, so it appears on every page (landing, legal pages, 404): a fixed-position button linking to `waLink('Hola, estoy interesado en TerraCore')` from `constants.ts`.

**Analytics:**
GA4 wired in BaseLayout via `is:inline` scripts (excluded from Prettier — see `.prettierignore`). `window.trackEvent(name, params)` is available globally (defined inline in `BaseLayout.astro`, with a no-op fallback when GA is absent); components call `window.trackEvent?.(...)` directly.
Vercel Web Analytics and Speed Insights render as the `<Analytics />` and `<SpeedInsights />` Astro components (`@vercel/analytics/astro`, `@vercel/speed-insights/astro`) at the end of `<body>` in `BaseLayout.astro`. They must be components, not `inject()` calls in the frontmatter, which run at build time in Node and never reach the browser. Both load their script from the same origin (`/_vercel/...`), so the CSP needs no change; both must be enabled in the Vercel dashboard to collect data.

**Environment variables** (see `.env.example`):

- `PUBLIC_GA_ID` — GA4 measurement ID (optional; tracking disabled if absent)
- `MAIN_CTA_URL` — primary CTA href (falls back to `/#demo` if absent)
- `PUBLIC_SITE_URL` — canonical site URL, read at build time in `astro.config.mjs` (falls back to `https://terracoreapp.co` if absent; the apex is the canonical host, www also resolves but is not canonical)
- `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` — server-only, read by `api/lead.ts`; set them in Vercel **Production only**, pointing at the shared production Supabase project (it answers 500 without them in production). Never set them for Preview: stg has no database, and the function refuses to store outside production anyway
- `BREVO_API_KEY`, `CONTACT_TO`, `CONTACT_FROM`: server-only, the lead email notification via Brevo; optional (missing ones skip the email, not the lead). `CONTACT_FROM` must be a Brevo-verified sender
- `CONTACT_WHATSAPP` — contact WhatsApp number, digits only with country code, no `+` (falls back to `573108283088` if absent). Single source of truth is `WHATSAPP_NUMBER`/`waLink()` in `src/utils/constants.ts`, consumed by `ContactForm.astro`, `Footer.astro`, `WhatsAppFloat.astro` and the three legal pages, so the number is never hardcoded per-component.

**Icons:** `astro-icon` with `@iconify-json/lucide` and `@iconify-json/simple-icons`. Usage: `<Icon name="lucide:check" width={18} height={18} />`; brand marks use the `simple-icons:` prefix (e.g. `simple-icons:whatsapp`).

**Public assets:**

- `/logo.ico` — brand logo
- `/terracore.jpg` — default OG image (1200×630)
- `/apple-touch-icon.png`, `/favicon-16x16.png`, `/favicon-32x32.png`, `/icon-192.png`, `/icon-512.png`, `/site.webmanifest`: icons and web manifest
- `/videos/demo.mp4` — product demo video, H.264/AAC, faststart (referenced in Hero lightbox)
- `/robots.txt` — points crawlers at `sitemap-index.xml`
- `/llms.txt` — plain-text product/site summary for LLM crawlers
- `/fonts/` — self-hosted Inter, JetBrains Mono, and Poppins woff2 files (latin + latin-ext subsets only). Declared via `@font-face` at the top of `globals.css`; replaced the previous Google Fonts CDN links in `BaseLayout.astro` to cut two extra origins off the critical rendering path. Re-fetch from `fonts.googleapis.com/css2` with a modern browser UA and re-download the referenced `.woff2` files if a font weight/style is ever added or changed.

**Testing:**

- Unit tests (Vitest, `vitest.config.ts` uses Astro's `getViteConfig` so `@utils/*` aliases and `import.meta.env` resolve the same way they do in the app): colocated as `*.test.ts` next to the source file, e.g. `src/utils/constants.test.ts`.
- `src/utils/landing-alignment.test.ts` pins the plan limits, roles, trial, cancellation and read-only-after-cancel data copy to what the product does (evidence per figure is in the test header), and checks that `public/llms.txt`, `SECURITY.md` and this file do not drift from it. If you change a figure in `constants.ts` because the product changed, update that test in the same PR. The landing copy follows the product audit: Semilla has no export (CSV export with approval is Profesional only), offline covers every module except auth and payments, and the only billing cycle is monthly (30 days). Illustrative figures in Hero and Modules are labelled "Datos de ejemplo".
- If a test ever needs to cover a file under `src/pages/` (there are currently none there worth unit testing), don't colocate it as a sibling `*.test.ts`: Astro treats every file under `src/pages/` as a route, so a sibling test file gets built as a page and breaks the build. Put it in a `__tests__/` subfolder instead, Astro ignores paths starting with `_`.
- DOM-dependent tests (anything touching `window`/`document`, e.g. `src/scripts/reveal.test.ts`) need a `// @vitest-environment jsdom` pragma at the top of the file; the default environment is `node`.
- E2E tests (Playwright, `playwright.config.ts`) live in `e2e/*.spec.ts`. The config's `webServer` runs `pnpm run build && pnpm run preview:e2e` automatically (see Build & Deploy below for why not plain `pnpm run preview`), no need to start a server manually. Desktop-viewport specs run on the `chromium` project; `e2e/mobile-nav.spec.ts` is scoped to the `mobile-chromium` project (`testMatch`/`testIgnore` in the config) since the hamburger menu only exists below the `1000px` breakpoint.
- Locally, `pnpm run test:e2e` needs Chromium (`playwright install --with-deps chromium`). In CI, `.github/workflows/ci.yml` runs its checks through the `ci` job (shared workflow in `lumina-w/agents`); which steps it runs, and under which job names, is defined there and is not visible from this repo.

## Build & Deploy

Hosted on Vercel, Astro preset (`pnpm run build`, output `dist`), Node from `engines` in `package.json`. No Astro adapter: Vercel serves `dist/` as static files and deploys each file in `api/` as a Vercel Function. `vercel.json` carries the security headers, including the CSP. `@astrojs/sitemap` generates `dist/sitemap-index.xml` during build. Set env vars in Vercel (Project → Settings → Environment Variables), for Production and Preview, except the Supabase pair, which is Production only (see Lead capture). `api/` does not run under `astro dev`: `npx vercel dev` or the stg preview exercise the form's validation, but they answer 503 `storage_disabled` for a valid lead, since only production stores it. Package manager is pnpm (`pnpm-lock.yaml`, `packageManager` field in `package.json`); native build scripts (esbuild, sharp, @parcel/watcher) are allowlisted in `pnpm-workspace.yaml`.

The Playwright E2E `webServer` runs `pnpm run build && pnpm run preview:e2e`, **not** `pnpm run preview`: `astro preview` serves its own generic 404 page for unmatched routes instead of the site's actual `dist/404.html`, so `preview:e2e` serves the static `dist/` with the `serve` package (`serve dist -l 4321`) instead, which streams the real `dist/404.html` the way Vercel serves it in production.

## Key Constraints

- `src/layouts/BaseLayout.astro` is excluded from Prettier (`.prettierignore`) because Prettier 3 mangles `is:inline` script syntax. Edit it manually.
- ESLint has no exclusion for `BaseLayout.astro` (`eslint.config.mjs`), so `pnpm run lint` does check it.
- No React, no client-side framework. All interactivity must be vanilla JS in `<script>` blocks.
- NEVER use the em-dash character (`—`) in user-facing UI copy (headings, leads, labels, button text, FAQ, plan descriptions, any rendered string). Use a comma, colon, period, or parentheses instead. This rule applies only to UI copy — em-dashes are fine in code comments and docs like this file.

## Folder structure

```
src/
├── components/    # atoms/, molecules/, organisms/, templates/ (see Atomic design layers above)
├── layouts/       # BaseLayout.astro, LegalLayout.astro
├── pages/         # index.astro, terminos.astro, privacidad.astro, habeas-data.astro, 404.astro
├── scripts/       # standalone vanilla-JS modules imported by components (e.g. reveal.ts)
├── styles/        # globals.css (design tokens + Tailwind directives)
├── utils/         # constants.ts (typed static data, single source of truth per section)
└── assets/        # images/terracore.webp, screens/*.webp (source images, optimized by Astro at build time; not served from public/)
e2e/               # Playwright specs
docs/              # GOVERNANCE.md (org-wide standard), CONTRIBUTING.md
public/            # static files served as-is (fonts, videos, robots.txt, llms.txt)
```

## Database

Only the Supabase table `public.leads`, in the production project, shared with
the OKroot and Lúmina W landings and written here by `api/lead.ts` with
`product = 'terracore'` (see Lead capture above). Its DDL is
`supabase/leads.sql`, byte-identical in terracore-page, okroot-page and
luminaw-page: change the three copies together. It is applied by hand once in
the Supabase SQL editor; there is no migration tool. There is no staging
database. All page content is typed data in `src/utils/constants.ts`.

## Security

- Secret scanning (`gitleaks` job, shared-gitleaks.yml from lumina-w/agents,
  the same scanner as terracore-back and terracore-front) and
  `pnpm audit --audit-level=high` (`audit` job, shared-security-audit-node.yml
  from lumina-w/agents) run in `.github/workflows/ci.yml` on every PR to
  `main`/`stg`/`dev`.
- Only env vars prefixed `PUBLIC_*` reach the client bundle; everything else stays
  server/build-side. `.env` is gitignored; only `.env.example` (no real values) is
  committed.
- Lead data lives in Supabase (`public.leads`, shared by the three landings,
  RLS on, no public policy, no grants to `anon`/`authenticated`): only the
  landings' server functions write it, here `api/lead.ts`, with the
  service_role key, which never reaches the client. No IP is stored. `SUPABASE_SERVICE_ROLE_KEY` and `BREVO_API_KEY` are server-only
  secrets set in Vercel, never `PUBLIC_*`.
- Report vulnerabilities per `SECURITY.md` (GitHub Private Vulnerability
  Reporting), not as a public issue.
- Org-wide security/CI hardening standard lives in `docs/GOVERNANCE.md`.

## Working here

**Allowed without confirmation:** `pnpm run dev|build|preview|typecheck|lint|format:check|test|test:coverage`,
read-only git commands (`status`, `log`, `diff`, `branch -a`), `gh pr view|checks`.

**Never do:**

- Push or merge directly to `dev` or `main` (both are protected integration
  branches, see `docs/GOVERNANCE.md`); always go through a PR.
- Commit real secrets or a filled-in `.env`; only `PUBLIC_*` vars may ever reach
  client code.
- Add a client-facing form or script that posts somewhere other than a
  function in `api/` without checking the CSP in `vercel.json` (`connect-src`,
  `form-action`).
- Use the em-dash in UI copy (see Key Constraints).
- Run destructive git commands (`reset --hard`, `push --force`) without explicit
  confirmation.

**Done criteria:** `pnpm run format:check`, `pnpm run lint`, `pnpm run typecheck`,
`pnpm run test` and `pnpm run build` all pass locally; run `pnpm run test:e2e` too
if the change touches markup, navigation or the lead form. CI runs the shared checks
through the `ci` job (shared-ci-astro.yml) on the PR.

## Governance

Org-wide repository governance (branch protection / rulesets model, CI/CD hardening standard, commit conventions, licensing, security) lives in `docs/GOVERNANCE.md`. It is written as the Lumina W organization standard (not terracore-specific); the canonical copy is intended for the `lumina-w/.github` repo so every product inherits it. Apply it when setting up CI, workflows, or repo governance here.

## CI runner: ephemeral `[self-hosted, build, lumina-w]`

CI and automation jobs run on ephemeral JIT runners of the `lumina-w` org on the build VPS
(VPS A). One listener (`gha-listener-lumina-w.service`, system user `gha-runner`, rootless
Docker) registers a single-use runner per job inside a `--rm` container with no volumes, no
host Docker socket, `cap-drop ALL` and `no-new-privileges`. One job at a time: jobs from every
repo in the org share one queue. The shared workflows in `lumina-w/agents` get the runner
through their `runner-label: '["self-hosted", "build", "lumina-w"]'` input.

| Moved to `[self-hosted, build, lumina-w]`                                                                                                                                                                                  | Still on `ubuntu-latest` | Why                                                      |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ | -------------------------------------------------------- |
| `ci.yml` → `ci`, `audit`, `gitleaks`; `lighthouse.yml`; `codeql.yml`; `pr-title.yml`, `validate-pr-base.yml`; `commit-lint.yml`; `promote-dev-to-stg.yml`; `automerge-dev.yml`, `delete-merged-branches.yml`, `claude.yml` | Nothing                  | Every job fits the runner image (`gh`, Chrome, gitleaks) |

A job can only move to the ephemeral runner if it needs no Docker daemon (`services:`,
`container:`, actions that `docker run`, image builds) and no `sudo`/`apt-get`.

## Git

<!-- shared-git-flow:start -->

### Shared git flow

@.claude/shared-git-flow.md

<!-- shared-git-flow:end -->
