# Política de seguridad

## Reportar una vulnerabilidad

Si encuentras una vulnerabilidad en este proyecto, **no abras un issue público**.

Canal preferido: **GitHub Private Vulnerability Reporting**. En la pestaña
**Security** del repositorio, usa "Report a vulnerability". Requiere que la
opción esté habilitada en `Settings → Code security → Private vulnerability
reporting`.

Como alternativa, escribe a **wavival.dev@luminaw.co** (idealmente configurar un
alias dedicado `security@luminaw.co`). Incluye:

- Descripción de la vulnerabilidad y su impacto.
- Pasos para reproducirla (PoC si es posible).
- Versión / commit afectado.

Nos comprometemos a acusar recibo en un plazo razonable y a mantenerte al tanto
del avance de la corrección.

## Alcance

Este repositorio es una landing page estática (Astro) que se despliega en
Vercel. Áreas de interés:

- El formulario de contacto (`ContactForm.astro`), que envía los leads a
  `/api/lead` (Vercel Function en `api/lead.ts`) mediante `fetch()`. La función
  los guarda en Supabase (`public.leads`, tabla compartida con las landings de
  OKroot y Lúmina W, RLS activo, sin políticas públicas) con la llave
  service_role, que solo existe en el servidor. No se guarda la IP. Después, la
  misma función avisa de cada lead por correo a través de la API transaccional de
  Brevo (`BREVO_API_KEY`, solo en el servidor); el aviso es opcional y su fallo
  no pierde el lead.
- Cualquier fuga de secretos reales (claves de servidor, tokens) en el bundle o
  el historial de git.

## Buenas prácticas ya activas

- Secret scanning en CI (gitleaks) y auditoría de dependencias
  (`pnpm audit --audit-level=high`).
- Dependabot para actualizaciones de dependencias y GitHub Actions.
- Solo variables con prefijo `PUBLIC_*` llegan al cliente; `.env` está ignorado.
- El formulario de contacto valida un honeypot y un tiempo mínimo de llenado en
  el cliente antes de enviar la petición, y la función vuelve a validar el
  honeypot, los campos obligatorios y el email en el servidor.

Ver `docs/GOVERNANCE.md` para el estándar de seguridad de la organización.
