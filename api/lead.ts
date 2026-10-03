// TerraCore landing — #demo lead form backend (Vercel Function, served at /api/lead)
// Flow: validate + normalize -> store in the shared Supabase table public.leads
// (product 'terracore') -> notify via Brevo.
// Zero npm dependencies: everything goes through fetch() against the
// Supabase REST and Brevo transactional email APIs. Only POST is exported, so Vercel
// answers 405 to any other method.
//
// public.leads is one table shared by the TerraCore, OKroot and Lúmina W
// landings, in the production Supabase project only (DDL: supabase/leads.sql,
// byte-identical in the three repos). This function sets `product` and
// `consent_at` itself and never reads them from the request. Only commercial
// leads land here: support requests go through WhatsApp or email, not this form.
//
// Storage runs only when VERCEL_ENV is 'production'. Preview (stg) and local
// runs have no database: they validate the payload and answer 503
// storage_disabled, even if the Supabase variables are present by mistake.
//
// Required env vars, Vercel Production only (Settings > Environment Variables):
//   SUPABASE_URL                 https://<project>.supabase.co
//   SUPABASE_SERVICE_ROLE_KEY    service_role key (server-only, never expose)
// Optional, for the email notification (a missing one skips the email only):
//   BREVO_API_KEY                xkeysib-...
//   CONTACT_TO                   inbox that receives the lead
//   CONTACT_FROM                 verified Brevo sender, "Name <address>" or bare address

const PRODUCT = 'terracore';

// Stable codes persisted in leads.operation_size; the labels are the UI copy.
// ContactForm.astro renders its radios from this list. These are operation
// sizes, not plans: Semilla and Profesional (src/utils/constants.ts) point at
// 'small' and 'medium'. 'large' stays so the codes already stored in the shared
// table remain valid and bigger operations can still ask for a diagnosis; no
// plan maps to it.
export const OPERATION_SIZES = [
  { value: 'small', label: 'Pequeña (1 sede, hasta 5 personas)' },
  { value: 'medium', label: 'Mediana (hasta 5 sedes, hasta 10 personas)' },
  { value: 'large', label: 'Más grande (más de 5 sedes o más de 10 personas)' },
] as const;
export type OperationSize = (typeof OPERATION_SIZES)[number]['value'];

export const REQUIRED_FIELDS = [
  'name',
  'email',
  'phone',
  'company',
  'region',
  'operation_size',
] as const;
type Field = (typeof REQUIRED_FIELDS)[number];

const MAX_LEN = 500;
const MAX_EMAIL_LEN = 254;
const MAX_SOURCE_LEN = 200;
const MAX_UA_LEN = 500;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// A site path such as "/" or "/pricing"; anything else is dropped.
const SOURCE_RE = /^\/[A-Za-z0-9\-._~/]*$/;
// PostgreSQL unique_violation, reported by PostgREST with HTTP 409.
const UNIQUE_VIOLATION = '23505';

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Brevo wants the sender as { name, email }, not an RFC 5322 string.
export const parseSender = (from: string): { name?: string; email: string } => {
  const m = from.match(/^\s*(.*?)\s*<([^>]+)>\s*$/);
  if (!m) return { email: from.trim() };
  const name = m[1].replace(/^"|"$/g, '').trim();
  return name ? { name, email: m[2].trim() } : { email: m[2].trim() };
};

export const normalizeEmail = (email: string) => email.trim().toLowerCase();

const cleanPath = (value: unknown): string | null =>
  typeof value === 'string' && value.length <= MAX_SOURCE_LEN && SOURCE_RE.test(value)
    ? value
    : null;

// `source` is the page path the form was sent from. The browser's same-origin
// Referer wins over the path the page script reports.
export const deriveSource = (req: Request, reported: unknown): string | null => {
  const referer = req.headers.get('referer');
  if (referer) {
    try {
      const ref = new URL(referer);
      if (ref.host === new URL(req.url).host) {
        const path = cleanPath(ref.pathname);
        if (path) return path;
      }
    } catch {
      // Malformed Referer or request URL: fall back to the reported path.
    }
  }
  return cleanPath(reported);
};

const sizeLabel = (code: string) => OPERATION_SIZES.find((s) => s.value === code)?.label ?? code;

export async function POST(req: Request): Promise<Response> {
  let raw: Record<string, unknown>;
  try {
    raw = await req.json();
  } catch {
    return json(400, { error: 'invalid_json' });
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return json(400, { error: 'invalid_json' });
  }

  // Honeypot: real users never fill this hidden field. Pretend success so
  // bots get no signal, but store/notify nothing.
  if (typeof raw['bot-field'] === 'string' && raw['bot-field'].trim() !== '') {
    return json(200, { ok: true });
  }

  const data = {} as Record<Field, string>;
  for (const key of REQUIRED_FIELDS) {
    const val = typeof raw[key] === 'string' ? (raw[key] as string).trim() : '';
    if (!val) return json(422, { error: 'missing_field', field: key });
    if (val.length > MAX_LEN) return json(422, { error: 'too_long', field: key });
    data[key] = val;
  }

  const email = normalizeEmail(data.email);
  if (email.length > MAX_EMAIL_LEN || !EMAIL_RE.test(email)) {
    return json(422, { error: 'invalid_email', field: 'email' });
  }
  if (!OPERATION_SIZES.some((s) => s.value === data.operation_size)) {
    return json(422, { error: 'invalid_option', field: 'operation_size' });
  }
  // Only an explicit JSON `true` counts: the checkbox is required in the form.
  if (raw.consent !== true) {
    return json(422, { error: 'consent_required', field: 'consent' });
  }

  // No IP is stored. `product` and `consent_at` come from here, never from
  // the request.
  const row = {
    product: PRODUCT,
    email,
    name: data.name,
    phone: data.phone,
    company: data.company,
    region: data.region,
    operation_size: data.operation_size,
    consent_at: new Date().toISOString(),
    source: deriveSource(req, raw.source),
    locale: null,
    user_agent: req.headers.get('user-agent')?.slice(0, MAX_UA_LEN) || null,
  };

  // STG (Vercel Preview) and local runs have no database for now.
  if (process.env.VERCEL_ENV !== 'production') {
    console.warn('lead: storage disabled outside production, nothing stored');
    return json(503, { error: 'storage_disabled' });
  }

  const SUPABASE_URL = process.env.SUPABASE_URL;
  const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!SUPABASE_URL || !SERVICE_KEY) {
    console.error('lead: missing Supabase env vars');
    return json(500, { error: 'server_misconfigured' });
  }

  // 1) Persist — this is the source of truth. If it fails, we fail the request.
  // A repeat of the same (product, email) keeps the first row and answers ok
  // with duplicate: true; any other storage error fails the request.
  let duplicate = false;
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/leads`, {
      method: 'POST',
      headers: {
        apikey: SERVICE_KEY,
        Authorization: `Bearer ${SERVICE_KEY}`,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify(row),
    });
    if (!res.ok) {
      const code = await res
        .json()
        .then((b: { code?: unknown } | null) => (typeof b?.code === 'string' ? b.code : null))
        .catch(() => null);
      if (res.status === 409 && code === UNIQUE_VIOLATION) {
        duplicate = true;
        console.warn('lead: duplicate (product, email), kept the existing row');
      } else {
        // Status and Postgres code only: the error body can echo the row.
        console.error('lead: supabase insert failed', res.status, code);
        return json(502, { error: 'storage_failed' });
      }
    }
  } catch (err) {
    console.error('lead: supabase request error', err);
    return json(502, { error: 'storage_failed' });
  }

  // 2) Notify — best-effort. A failed email must not lose a stored lead. A
  // duplicate is notified too, flagged, so a repeat request is not missed.
  const BREVO_API_KEY = process.env.BREVO_API_KEY;
  const CONTACT_TO = process.env.CONTACT_TO;
  const CONTACT_FROM = process.env.CONTACT_FROM;
  if (BREVO_API_KEY && CONTACT_TO && CONTACT_FROM) {
    const rows = [
      ['Nombre', row.name],
      ['Email', row.email],
      ['WhatsApp', row.phone],
      ['Empresa o finca', row.company],
      ['Región', row.region],
      ['Tamaño de la operación', sizeLabel(row.operation_size)],
    ]
      .map(
        ([k, v]) =>
          `<tr><td style="padding:6px 12px;font-weight:600;vertical-align:top">${esc(k)}</td><td style="padding:6px 12px;white-space:pre-wrap">${esc(v)}</td></tr>`,
      )
      .join('');
    const title = duplicate ? 'Lead repetido' : 'Nuevo lead';
    const note = duplicate
      ? '<p style="font-family:sans-serif">Este email ya estaba registrado para TerraCore: se conserva el registro original y estos datos no se guardaron.</p>'
      : '';
    try {
      const res = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'api-key': BREVO_API_KEY,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          sender: parseSender(CONTACT_FROM),
          to: [{ email: CONTACT_TO }],
          replyTo: { email: row.email },
          subject: `${title} TerraCore: ${row.name} (${row.company})`,
          htmlContent: `<h2 style="font-family:sans-serif">${title} desde la landing de TerraCore</h2>${note}<table style="font-family:sans-serif;font-size:14px;border-collapse:collapse">${rows}</table>`,
        }),
      });
      if (!res.ok) {
        console.error('lead: brevo notify failed (lead already stored)', res.status);
      }
    } catch (err) {
      console.error('lead: brevo notify failed (lead already stored)', err);
    }
  }

  return json(200, duplicate ? { ok: true, duplicate: true } : { ok: true });
}
