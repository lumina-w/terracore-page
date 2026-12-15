# terracore-page

Landing page de **TerraCore** — plataforma colombiana de gestión agroindustrial para fincas medianas. Construida con Astro 7, Tailwind v3, sin framework de UI.

> Última actualización: 2026-10-04

---

## Stack

| Tecnología       | Versión | Uso                                         |
| ---------------- | ------- | ------------------------------------------- |
| Astro            | 7.0     | Framework SSG, output estático, sin adapter |
| Tailwind CSS     | 3.4     | Utilidades de estilos (PostCSS)             |
| astro-icon       | 1.x     | Íconos (Lucide + Simple Icons)              |
| @astrojs/sitemap | 3.x     | Genera `sitemap-index.xml`                  |
| TypeScript       | 5.6     | Tipado estático                             |
| pnpm             | 11.x    | Gestor de paquetes                          |
| Vitest           | 4.x     | Tests unitarios                             |
| Playwright       | 1.x     | Tests E2E                                   |

Output: `static`, todas las páginas son estáticas, sin adapter de Astro y sin código de servidor: la landing no tiene base de datos. La lista de espera envía directamente a Lúmina OS; el registro en la app y WhatsApp son externos. No hay ninguna ruta `prerender = false` en la app: Vercel sirve `dist/` directo.

---

## Setup local

```bash
# 1. Instalar dependencias
pnpm install

# 2. Copiar variables de entorno
cp .env.example .env
# Editar .env con los valores reales

# 3. Iniciar servidor de desarrollo
pnpm run dev
# → http://terracore-page.localhost:4323
```

### Variables de entorno requeridas

Copiar `.env.example` y completar:

```env
PUBLIC_GA_ID=G-XXXXXXXXXX        # Google Analytics 4 (opcional; tracking desactivado si está vacío)
PUBLIC_SITE_URL=https://terracoreapp.co  # URL canónica del sitio (default https://terracoreapp.co)
CONTACT_WHATSAPP=573108283088            # Número de WhatsApp de contacto, solo dígitos (default 573108283088)
```

`CONTACT_WHATSAPP` es la fuente única del número de WhatsApp para todo el sitio (`WHATSAPP_NUMBER`/`waLink()` en `src/utils/constants.ts`), nada queda hardcodeado por componente.

`PUBLIC_*` quedan expuestas en el bundle del cliente.

---

## Comandos

```bash
pnpm run dev # http://terracore-page.localhost:4323
pnpm run build         # Build de producción → dist/
pnpm run preview       # Servir dist/ localmente
pnpm run typecheck     # Astro check (TS + tipos de templates)
pnpm run lint          # ESLint
pnpm run lint:fix      # ESLint con auto-fix
pnpm run format        # Prettier (escribe)
pnpm run format:check  # Prettier (solo verifica, para CI)
pnpm run test           # Tests unitarios (Vitest)
pnpm run test:watch     # Vitest en modo watch
pnpm run test:coverage  # Vitest con reporte de cobertura
pnpm run test:e2e       # Tests E2E (Playwright; hace build + preview automáticamente)
pnpm run test:e2e:ui    # Playwright en modo UI
```

`typecheck`, tests unitarios y E2E son los gates de corrección antes de hacer merge (los tres corren en CI, ver `.github/workflows/ci.yml`).

---

## Estructura de carpetas

```
src/
├── assets/
│   ├── images/         # Fotos (terracore.webp, avatar.webp) optimizadas en build
│   └── screens/app/    # Capturas de pantalla de la app (.webp)
├── components/
│   ├── atoms/          # Badge, Button, Chip, Eyebrow, IconButton, PageLoader, TextAction, TypeIconChip
│   ├── molecules/      # Brand, DataTable, FloatChip, KpiCard, ListRow, Notice, SectionCard, SectionHead
│   ├── organisms/      # Secciones de página, incluye Header, Footer y WhatsAppFloat
│   └── templates/      # LandingTemplate (ensambla todos los organismos)
├── layouts/
│   ├── BaseLayout.astro    # Head, GA4, skip link, Header, Footer, WhatsAppFloat
│   └── LegalLayout.astro   # Envuelve BaseLayout para páginas legales y soporte
├── pages/
│   ├── index.astro         # Landing principal
│   ├── soporte.astro       # Página de soporte y contacto
│   ├── terminos.astro      # Términos y condiciones
│   ├── privacidad.astro    # Política de privacidad
│   ├── habeas-data.astro   # Habeas Data
│   └── 404.astro           # Página 404 personalizada
├── scripts/                # Módulos vanilla-JS (reveal, hero-motion, nav-motion, etc.)
├── styles/
│   └── globals.css         # Tokens de diseño, reset, utilidades globales
└── utils/
    ├── constants.ts        # Fuente única de verdad: PLANS, IMPACT_ROWS, BENEFITS, FAQ
    ├── constants.test.ts
    └── landing-alignment.test.ts
e2e/                         # Tests E2E (Playwright)
├── landing.spec.ts
├── faq.spec.ts
├── mobile-nav.spec.ts
├── legal-pages.spec.ts
├── pricing-cta.spec.ts
├── showcase-mobile.spec.ts
└── ...                     # Specs de animaciones y visibilidad (enter-once, hero-motion, etc.)
public/
├── logo.ico
├── terracore.jpg           # OG image por defecto (1200×630)
├── robots.txt
├── llms.txt                # Resumen de producto/sitio para crawlers LLM
└── videos/
    └── recorrido-app.mp4
```

### Aliases de importación

```ts
@atoms/*      → src/components/atoms/
@molecules/*  → src/components/molecules/
@organisms/*  → src/components/organisms/
@components/* → src/components/
@layouts/*    → src/layouts/
@templates/*  → src/components/templates/
```

---

## Testing

- **Unit (Vitest)**: colocados como `*.test.ts` junto al archivo que prueban. Si algún día hay que testear algo bajo `src/pages/`, no lo coloques como `*.test.ts` hermano: Astro trata cualquier archivo suelto en `src/pages/` como una ruta y lo compilaría como página. Usa una carpeta `__tests__/` (empieza con `_`, que Astro ignora al enrutar).
- Los tests que tocan `window`/`document` necesitan el pragma `// @vitest-environment jsdom` al inicio del archivo (el entorno por defecto es `node`).
- **E2E (Playwright)**: en `e2e/*.spec.ts`. `playwright.config.ts` levanta el sitio solo (`pnpm run build && pnpm run preview:e2e`, no `pnpm run preview`: `astro preview` sirve su propia página 404 genérica en vez de `dist/404.html`, `preview:e2e` usa `serve` que sí sirve el 404 real, igual que Vercel en producción), no hace falta un servidor corriendo a mano. Antes de correrlos una vez: `pnpm exec playwright install chromium`.
- CI corre ambas suites en `.github/workflows/ci.yml`: unitarios dentro del job `quality`, E2E en su propio job `e2e`.

---

## Deploy

El sitio se despliega en Vercel: las páginas son 100% estáticas, sin adapter de Astro. El build genera `dist/` y Vercel lo sirve directo. Los headers de seguridad (incluida la CSP) están en `vercel.json`.

```bash
pnpm run build
```

Vercel ejecuta el build y despliega automáticamente (`main` a producción, un preview por PR). Las variables de entorno se configuran en Vercel (Project → Settings → Environment Variables), para Production y Preview: `PUBLIC_GA_ID`, `PUBLIC_SITE_URL` y `CONTACT_WHATSAPP`.

El sitemap se genera automáticamente en `dist/sitemap-index.xml` durante `pnpm run build`.

---

## Notas de configuración

- `BaseLayout.astro` está excluido de Prettier (`.prettierignore`) porque Prettier 3 rompe la sintaxis `is:inline`. Editar manualmente.
- `src/utils/constants.ts` es la fuente única de verdad para `PLANS` (`Pricing.astro`), `IMPACT_ROWS` (`Impacto.astro`), `BENEFITS` (`Benefits.astro`) y `FAQ` (`FAQSection.astro` y JSON-LD en `index.astro`).
- `MetricsBand`, `CaseStudies` y `Testimonials` están en `LandingTemplate` pero ocultos (`display:none`) hasta tener datos reales de validación.
- Documentación técnica del repo: `docs/roadmap-2026-12-03.md` y `docs/CONTRIBUTING.md`. La gobernanza de repositorios de la organización vive en `lumina-w/engineering-standards`, y la documentación interna y comercial de producto vive en `lumina-w/luminaw-os` (`docs/products/terracore/`).

Última revisión: 2026-12-03

La lista de espera requiere `PUBLIC_LEAD_API_URL`, `PUBLIC_LEAD_SITE_ORIGIN`, `PUBLIC_TURNSTILE_SITE_KEY` y `PUBLIC_TURNSTILE_SCRIPT_URL` en Production. Preview y desarrollo no envían prospectos.
