# Estándar de gobernanza de repositorios — Lumina W

Documento canónico de gobernanza para los repositorios de la organización
`lumina-w` (terracore, okroot, saas, frontend, backend, landing, y futuros).

> **Dónde vive este documento.** Este archivo es el estándar de la organización,
> no de un producto concreto. La copia canónica debería residir en el repo
> especial `lumina-w/.github` (GitHub lo aplica como default a todos los repos
> de la org). Mientras eso no exista, esta copia en `terracore-page/docs/`
> sirve de referencia. Cada producto puede enlazarlo desde su propio `CLAUDE.md` /
> `README.md` para que tanto las personas como Claude Code apliquen el mismo
> criterio.

---

## 1. Modelo de protección de ramas (branch protection)

La política real, aplicada, vive en `rules/flow.json` de
`@lumina-w/dev-standards` (ramas protegidas, checks obligatorios por rama,
deletion/force-push, método de merge) y se sincroniza en cada repo con
`repo-sync.yml` de `lumina-w/engineering-standards`, no a mano. Es **classic branch
protection**, no Rulesets: la organización está en GitHub Free, donde un
Ruleset de organización se puede crear pero no se aplica en repos privados
(`flow.json`'s `enforcement.reason`). Revisar `flow.json` primero ante
cualquier duda sobre qué rama exige qué; este documento no repite esos
datos para no desincronizarse de ellos.

### Verificación complementaria (Settings, no archivos)

- **Secret Scanning** ON en cada repo (detecta secretos ya commiteados).
- **Push Protection** ON (bloquea el secreto _antes_ de entrar al historial;
  gitleaks en CI reacciona después del push, son complementarios).

---

## 2. Convención de commits

[Conventional Commits](https://www.conventionalcommits.org/): `type(scope): descripción`
en minúscula e imperativo. Tipos, scopes exactos, tipos de rama y todo lo
demás del flujo `dev -> stg -> main`: ver `CLAUDE.md` § Shared git flow
(`.claude/shared-git-flow.md`, copiado de `@lumina-w/dev-standards`), no
repetido aquí para no desincronizarse de ese archivo.

En los ocho repos de Lúmina W la convención se enforca en CI, no con hooks
locales: un `.commitlintrc.json` compartido que `commit-lint.yml` aplica a
cada commit empujado y `pr-title.yml` al título del PR.

---

## 3. Estándar de CI/CD

Todo workflow de GitHub Actions debe declarar:

- `permissions:` explícito y mínimo (por defecto `contents: read`). Sin esto el
  token hereda permisos amplios y aumenta el blast-radius.
- `concurrency:` con `cancel-in-progress: true` por ref, para no gastar minutos
  en commits obsoletos del mismo PR.
- `timeout-minutes:` por job, para que un runner colgado no consuma tiempo.
- Versión de Node desde una fuente única (`node-version-file: .nvmrc`), no
  hardcodeada por job.
- Separación fail-fast: lint/type/test antes de build antes de deploy.

Supply-chain:

- `renovate.json` en la raíz que extiende el preset compartido
  (`configs/renovate/default.json` de `lumina-w/engineering-standards`), para
  dependencias del stack y `github-actions`.
- Gate de auditoría que falle en severidad alta/crítica.
- Nivel siguiente (opcional): SHA-pin de actions de terceros; Renovate ya
  cubre el 80% del riesgo manteniéndolas al día.

---

## 4. Versión de runtime, fuente única

La versión de Node (u otro runtime) se declara una sola vez y todo lo demás la
referencia: `.nvmrc` + `engines` en `package.json`, y el mismo valor en el
deploy (Vercel lee `engines`). Evita que local, CI y producción diverjan.

---

## 5. Licencia

Los productos de Lumina W son **propietarios** por defecto: `LICENSE` con
"todos los derechos reservados" y `"private": true` + `"license": "UNLICENSED"`
en `package.json`. Sin archivo de licencia, el default legal es igualmente
"todos los derechos reservados" pero ambiguo; el archivo lo hace explícito. Es
reversible: abrir código (MIT/Apache-2.0) es una decisión deliberada posterior.

---

## 6. Archivos de gobernanza por repo

Mínimos recomendados (los comunes pueden centralizarse en `lumina-w/.github`):

- `CONTRIBUTING.md` — setup, comandos, convenciones (puede ser específico del repo).
- `SECURITY.md` — canal de reporte de vulnerabilidades.
- `CODEOWNERS` — auto-asigna reviewers por área.
- `.github/pull_request_template.md` — checklist de PR.
- `LICENSE` — ver sección 5.

---

## 7. Regla anti-drift

Cada cambio estructural (arquitectura, scripts, config, datos) toca la
documentación en el **mismo PR**. La doc que describe código borrado o duplica
una fuente de verdad (p. ej. copia inline vs. constante) es un riesgo real y
recurrente.
