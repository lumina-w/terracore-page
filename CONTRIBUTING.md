# Guía de contribución — LP-TerraCore

Documento de referencia para quienes editan este repositorio. El repo es una
landing page estática (Astro) y varias personas trabajan en él de forma
simultánea, así que estas convenciones existen para mantener el historial
legible y reducir conflictos.

> Para la arquitectura del proyecto (capas atómicas, tokens de estilo, datos
> estáticos, testing) consulta `CLAUDE.md` y el `README.md` en la raíz.

## Puesta en marcha

```bash
pnpm install          # instalar dependencias (usa el lockfile)
pnpm run dev          # servidor de desarrollo en localhost:4321
```

La versión de Node es la que fija `.nvmrc` (Node 22). Si usas `nvm`, corre
`nvm use` en la raíz del repo. El campo `engines` de `package.json` documenta
el mismo rango y Vercel lo lee, así que local, CI y producción no divergen.

## Comandos habituales

```bash
pnpm run typecheck     # astro check (TS + tipos de plantilla Astro)
pnpm run lint          # ESLint
pnpm run lint:fix      # ESLint con auto-fix
pnpm run format        # Prettier (escribe)
pnpm run format:check  # Prettier (solo verifica, como en CI)
pnpm run test          # Vitest (unit, una pasada)
pnpm run test:e2e      # Playwright (E2E; construye y sirve dist/ primero)
```

Antes de empujar, corre al menos `pnpm run format:check`, `pnpm run lint` y
`pnpm run typecheck`. CI ejecuta todo esto y además build y E2E; si fallan, el
PR no se puede mergear.

No hay git hooks locales: formato, lint y convención de commits se validan en
CI, igual que en los otros cinco repos de producto. Corre `pnpm run format`
antes de commitear si tocaste archivos que Prettier formatea.

## Convención de commits

Seguimos [Conventional Commits](https://www.conventionalcommits.org/):

```
type(scope): descripción
```

- La **descripción** va en minúscula y en modo imperativo ("añade", "corrige",
  no "añadido" ni "añadiendo").
- The **scope** is mandatory and comes from the closed list in "Allowed scopes" below.
- No uses el carácter guion largo (`—`) en mensajes de UI; en commits y docs es
  irrelevante, pero mantén la línea de asunto corta (≤ 72 caracteres).

### Tipos permitidos

| Tipo       | Cuándo usarlo                                   |
| ---------- | ----------------------------------------------- |
| `feat`     | nueva funcionalidad o sección visible           |
| `fix`      | corrección de un bug                            |
| `refactor` | cambio de código sin alterar comportamiento     |
| `chore`    | tareas de mantenimiento, dependencias, config   |
| `docs`     | solo documentación                              |
| `ci`       | workflows de CI/CD, GitHub Actions              |
| `style`    | formato, espacios, comas (sin cambio de lógica) |
| `perf`     | mejoras de rendimiento                          |
| `test`     | añadir o ajustar tests                          |
| `build`    | sistema de build, empaquetado                   |

### Allowed scopes

The area touched. The list is closed and enforced by `.commitlintrc.json`: `api`, `ui`,
`db`, `auth`, `ci`, `deploy`, `docs`, `config`, `tests`, `security`, `deps`,
`core`, `seo`, `a11y`. `seo` and `a11y` are scopes here, not types: write
`feat(seo): ...`, not `seo: ...`.

### Ejemplos

```
feat(ui): actualizar precios y planes
fix(api): validar email antes de enviar a supabase
chore(deps): subir astro a 7.0.9
ci(config): añadir permissions y timeouts a los workflows
docs(docs): documentar convención de commits
```

> La convención se enforca en CI con un solo archivo, `.commitlintrc.json`:
> `commit-lint.yml` revisa cada commit empujado y `pr-title.yml` el título del
> PR, que va en el mensaje del merge commit en `dev`. Las reglas completas
> están en `CLAUDE.md` § Shared git flow, idénticas en los ocho repos.

## Ramas y flujo de trabajo

- Nombra las ramas `<type>/<kebab-description>` con type `feature`, `fix`,
  `chore`, `refactor`, `docs`, `test` o `security`, p. ej.
  `feature/case-studies`, `chore/pnpm-migration`, `fix/mobile-nav-overlap`.
- Los Pull Requests apuntan a `dev`. El flujo es `dev -> stg -> main` y
  `validate-pr-base.yml` rechaza cualquier otro salto.
- Un PR a `dev` se mergea solo (merge commit) en cuanto los checks requeridos salen
  en verde (`automerge-dev.yml`). El job Format & Lint incluye el gate de
  cobertura (`test:coverage`).
- El **título del PR** debe seguir Conventional Commits (va en el mensaje del merge commit).

### Trabajando en simultáneo

Con varias personas editando a la vez, para minimizar conflictos:

1. Parte siempre de `dev` actualizado: `git fetch origin && git rebase origin/dev`.
2. Haz commits pequeños y enfocados en un solo tema.
3. Antes de empujar, vuelve a sincronizar con `dev` (`git pull --rebase origin dev`).
4. Si dos personas van a tocar el mismo archivo grande (`constants.ts`,
   `globals.css`), coordínenlo antes para no pisarse.
5. Mantén la documentación al día en el **mismo PR** que el cambio de código.
   El drift doc↔código es un riesgo real en este repo (p. ej. `FAQ` en
   `constants.ts` debe seguir sincronizado con el texto inline de
   `FAQSection.astro`).

## Dependencias

- El gestor de paquetes es **pnpm** (fijado en `packageManager`). No uses npm ni
  yarn: romperías el lockfile.
- Renovate abre los PRs de dependencias de npm y GitHub Actions
  (`renovate.json`, que extiende el preset compartido de
  `lumina-w/engineering-standards`). Los patch, minor, digest y pin salen en
  una rama `renovate/auto-` y se auto-mergean con CI en verde cuando la versión
  tiene al menos 3 días; los major y los minor `0.x` esperan revisión y merge a
  mano. Los major de `typescript` y `prettier-plugin-astro` están desactivados
  (ver el motivo en `renovate.json`).
- CI corre `pnpm audit --audit-level=high`; un fallo de nivel alto o crítico
  bloquea el pipeline.

## Seguridad

¿Encontraste una vulnerabilidad? No abras un issue público: sigue `SECURITY.md`
(GitHub Private Vulnerability Reporting o el correo de contacto).

## Licencia

El código es propiedad de Lumina W (propietario, "todos los derechos
reservados"). Ver `LICENSE`. No lo redistribuyas fuera de la organización sin
permiso.
