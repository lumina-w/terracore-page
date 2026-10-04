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

Output: `static`, todas las páginas son estáticas, sin adapter de Astro. "Estático" describe cómo se genera el HTML (pre-renderado en build, sin servidor armándolo por request), no si la página tiene forms o interactividad: el form `#demo` (`ContactForm.astro`) funciona porque envía los datos a `/api/lead`, una Vercel Function en la carpeta `api/` de la raíz que Vercel despliega junto al build estático, sin adapter de Astro. No hay ninguna ruta `prerender = false` en la app: Vercel sirve `dist/` directo.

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
# → http://localhost:4321
```

### Variables de entorno requeridas

Copiar `.env.example` y completar:

```env
PUBLIC_GA_ID=G-XXXXXXXXXX        # Google Analytics 4 (opcional; tracking desactivado si está vacío)
MAIN_CTA_URL=/#demo                      # URL destino de los botones CTA (default /#demo)
PUBLIC_SITE_URL=https://terracoreapp.co  # URL canónica del sitio (default https://terracoreapp.co)
CONTACT_WHATSAPP=573108283088            # Número de WhatsApp de contacto, solo dígitos (default 573108283088)
```

El form `#demo` (`ContactForm.astro`) es solo para leads comerciales (el soporte va por WhatsApp o correo) y envía a `api/lead.ts`, que necesita variables de servidor (nunca `PUBLIC_*`): `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` (obligatorias en producción, sin ellas responde 500) y `BREVO_API_KEY`, `CONTACT_TO`, `CONTACT_FROM` (opcionales, para el aviso por correo vía Brevo). Los leads se guardan en `public.leads`, la tabla compartida con las landings de OKroot y Lúmina W en el proyecto de Supabase de producción, con `product = 'terracore'` fijado por el servidor. La tabla se crea una vez con `supabase/leads.sql` (idéntico en los tres repos) en el SQL editor de Supabase. Solo se guarda en producción (`VERCEL_ENV=production`): stg y local no tienen base de datos y responden 503. Detalle del flujo en `CLAUDE.md` (Lead capture). `CONTACT_WHATSAPP` sí lo usa: es la fuente única del número de WhatsApp para todo el sitio (`WHATSAPP_NUMBER`/`waLink()` en `src/utils/constants.ts`), nada queda hardcodeado por componente.

`PUBLIC_*` quedan expuestas en el bundle del cliente.

---

## Comandos

```bash
pnpm run dev           # Servidor de desarrollo (localhost:4321)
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
├── components/
│   ├── ContactForm.astro   # Form #demo (envía a /api/lead)
│   ├── atoms/          # Eyebrow
│   ├── molecules/      # Brand, FloatChip
│   ├── organisms/      # Secciones de página, incluye Header/Footer
│   └── templates/      # LandingTemplate (ensambla todos los organismos)
├── layouts/
│   ├── BaseLayout.astro    # Head, GA4, skip link, Header, Footer
│   └── LegalLayout.astro   # Envuelve BaseLayout para páginas legales
├── pages/
│   ├── index.astro         # Landing principal
│   ├── terminos.astro      # Términos y condiciones
│   ├── privacidad.astro    # Política de privacidad
│   └── habeas-data.astro   # Habeas Data
├── scripts/
│   ├── reveal.ts           # IntersectionObserver para la clase .reveal
│   └── reveal.test.ts
├── styles/
│   └── globals.css         # Tokens de diseño, reset, utilidades globales
└── utils/
    ├── constants.ts        # Datos estáticos: PLANS, PROBLEMS, FEATURES, FAQ
    └── constants.test.ts
e2e/                         # Tests E2E (Playwright)
├── landing.spec.ts
├── faq.spec.ts
├── mobile-nav.spec.ts
└── legal-pages.spec.ts
public/
├── logo.ico
├── terracore.jpg           # OG image por defecto (1200×630)
├── robots.txt
├── llms.txt                # Resumen de producto/sitio para crawlers LLM
├── screens/                # Capturas de pantalla del dashboard (.webp)
├── images/                 # Foto de finca (terracore.webp)
└── videos/
    └── demo.mp4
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

El sitio se despliega en Vercel: las páginas son 100% estáticas, sin adapter de Astro. El build genera `dist/` y Vercel lo sirve directo; lo único con servidor es `api/lead.ts`, que Vercel despliega como función. Los headers de seguridad (incluida la CSP) están en `vercel.json`.

```bash
pnpm run build
```

Vercel ejecuta el build y despliega automáticamente (`main` a producción, un preview por PR). Las variables de entorno se configuran en Vercel (Project → Settings → Environment Variables), para Production y Preview: `PUBLIC_GA_ID`, `MAIN_CTA_URL`, `PUBLIC_SITE_URL`, `CONTACT_WHATSAPP` y las del aviso por correo (`BREVO_API_KEY`, `CONTACT_TO`, `CONTACT_FROM`). `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` van solo en Production. Los leads del form `#demo` quedan en la tabla compartida `public.leads` de Supabase. `api/` no corre con `pnpm run dev`: `npx vercel dev` o el preview de stg prueban la validación del form, pero responden 503 a un lead válido porque solo producción guarda.

El sitemap se genera automáticamente en `dist/sitemap-index.xml` durante `pnpm run build`.

---

## Notas de configuración

- `BaseLayout.astro` está excluido de Prettier (`.prettierignore`) porque Prettier 3 rompe la sintaxis `is:inline`. Editar manualmente.
- `src/utils/constants.ts` define `PLANS`, `PROBLEMS`, `FEATURES` y `FAQ` (en ese orden). Solo `FAQ` se consume hoy (en `index.astro`, para el JSON-LD de FAQPage); las secciones aún tienen su copy inline. `constants.ts` puede ser la fuente de verdad si se consolidan los datos.
- `MetricsBand`, `CaseStudies` y `Testimonials` están en `LandingTemplate` pero ocultos (`display:none`) hasta tener datos reales de validación.

Última revisión: 2026-09-23
