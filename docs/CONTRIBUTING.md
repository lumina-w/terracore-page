# Guía de contribución — LP-TerraCore

Documento de referencia para quienes editan este repositorio. El repo es una
landing page estática (Astro) y varias personas trabajan en él de forma
simultánea, así que estas convenciones existen para mantener el historial
legible y reducir conflictos.

> Para la arquitectura del proyecto (capas atómicas, tokens de estilo, datos
> estáticos, testing) consulta `CLAUDE.md` y el `README.md` en la raíz.

## Contents

<!-- toc -->

- [Puesta en marcha](#puesta-en-marcha)
- [Comandos habituales](#comandos-habituales)
- [Branches and commits](#branches-and-commits)
  - [Branch names](#branch-names)
  - [Commit messages](#commit-messages)
- [Ramas y flujo de trabajo](#ramas-y-flujo-de-trabajo)
  - [Trabajando en simultáneo](#trabajando-en-simultáneo)
- [Dependencias](#dependencias)
- [Seguridad](#seguridad)
- [Licencia](#licencia)

<!-- tocstop -->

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

## Branches and commits

The values below come from `rules/flow.json` (`branch_naming`) and
`rules/commit-format.env` in `lumina-w/engineering-standards`, which the hooks
and CI enforce. A test there keeps this table identical to them.

### Branch names

Format: `<type>/<short-kebab-case-description>`, or
`<type>/<TICKET-123>-<description>` with a ticket.

| Type       | Use it for                                    |
| ---------- | --------------------------------------------- |
| `feature`  | A new capability (`feat` is accepted too)     |
| `fix`      | A bug fix                                     |
| `chore`    | Maintenance with no behaviour change          |
| `refactor` | Restructuring code without changing behaviour |
| `docs`     | Documentation only                            |
| `test`     | Tests only                                    |
| `security` | A security fix or hardening                   |

- One task, one branch, one pull request.
- Never a `claude/` prefix or any tool's auto-generated name.
- Exempt: `renovate/*` and `dependabot/*`, opened by bots.

### Commit messages

Format: `<type>(<scope>): <imperative description>`

| Rule            | Value                                                            |
| --------------- | ---------------------------------------------------------------- |
| Scope           | Mandatory, from the list below                                   |
| Header length   | 72 characters at most (a trailing ` (#<number>)` does not count) |
| Description     | Imperative, lowercase after `: `, no trailing period, no em dash |
| Body            | Optional: why the change exists, not what the diff does          |
| Breaking change | `!` after the scope and a `BREAKING CHANGE:` footer              |

| Type       | Use it for                                    |
| ---------- | --------------------------------------------- |
| `feat`     | A new feature                                 |
| `fix`      | A bug fix                                     |
| `docs`     | Documentation only                            |
| `style`    | Formatting with no logic change               |
| `refactor` | Code change that neither fixes nor adds       |
| `perf`     | A performance improvement                     |
| `test`     | Adding or fixing tests                        |
| `build`    | Build system, packaging or dependency tooling |
| `ci`       | CI configuration and workflows                |
| `chore`    | Maintenance that fits no other type           |
| `revert`   | Reverting an earlier commit                   |

| Scope      | Area                             |
| ---------- | -------------------------------- |
| `api`      | API endpoints and contracts      |
| `ui`       | User interface                   |
| `db`       | Database, models and migrations  |
| `auth`     | Authentication and authorization |
| `ci`       | CI pipelines                     |
| `deploy`   | Deployment and infrastructure    |
| `docs`     | Documentation                    |
| `config`   | Configuration and rules          |
| `tests`    | Test suites and fixtures         |
| `security` | Security controls                |
| `deps`     | Dependencies                     |
| `core`     | Core domain logic                |
| `seo`      | Search engine optimization       |
| `a11y`     | Accessibility                    |
| `billing`  | Billing and payments             |
| `release`  | Versions and releases            |

Examples: `feat(auth): add password reset endpoint`,
`fix(ui): keep the toast above open dialogs`.

The pull request title uses the same format; it becomes the merge commit's
message.

## Ramas y flujo de trabajo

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
- Dependabot abre PRs semanales agrupados para npm y GitHub Actions
  (`.github/dependabot.yml`). Ninguno se auto-mergea: `automerge-dev.yml`
  excluye a Dependabot, así que cada PR espera revisión y merge a mano.
- CI corre `pnpm audit --audit-level=high`; un fallo de nivel alto o crítico
  bloquea el pipeline.

## Seguridad

¿Encontraste una vulnerabilidad? No abras un issue público: sigue `SECURITY.md`
(GitHub Private Vulnerability Reporting o el correo de contacto).

## Licencia

El código es propiedad de Lumina W (propietario, "todos los derechos
reservados"). Ver `LICENSE`. No lo redistribuyas fuera de la organización sin
permiso.
