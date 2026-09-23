// TerraCore landing — #demo lead form backend (Vercel Function, served at /api/lead)
// Flow: validate -> store in Supabase -> notify via Resend.
// Zero npm dependencies: everything goes through fetch() against the
// Supabase REST and Resend HTTP APIs. Only POST is exported, so Vercel
// answers 405 to any other method.
//
// Required env vars (Vercel > Project > Settings > Environment Variables):
//   SUPABASE_URL                 https://<project>.supabase.co
//   SUPABASE_SERVICE_ROLE_KEY    service_role key (server-only, never expose)
// Optional, for the email notification (a missing one skips the email only):
//   RESEND_API_KEY               re_...
//   CONTACT_TO                   inbox that receives the lead
//   CONTACT_FROM                 verified Resend sender

export const REQUIRED_FIELDS = [
  'nombre',
  'email',
  'whatsapp',
  'empresa',
  'region',
  'tamano_operacion',
  'tipo_consulta',
] as const;

const MAX_LEN = 500;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export async function POST(req: Request): Promise<Response> {
  let raw: Record<string, unknown>;
  try {
    raw = await req.json();
  } catch {
    return json(400, { error: 'invalid_json' });
  }
  if (!raw || typeof raw !== 'object') return json(400, { error: 'invalid_json' });

  // Honeypot: real users never fill this hidden field. Pretend success so
  // bots get no signal, but store/notify nothing.
  if (typeof raw['bot-field'] === 'string' && raw['bot-field'].trim() !== '') {
    return json(200, { ok: true });
  }

  const data: Record<string, string> = {};
  for (const key of REQUIRED_FIELDS) {
    const val = typeof raw[key] === 'string' ? (raw[key] as string).trim() : '';
    if (!val) return json(422, { error: 'missing_field', field: key });
    if (val.length > MAX_LEN) return json(422, { error: 'too_long', field: key });
    data[key] = val;
  }
  if (!EMAIL_RE.test(data.email)) {
    return json(422, { error: 'invalid_email', field: 'email' });
  }

  const meta = {
    fuente: typeof raw.fuente === 'string' ? raw.fuente.slice(0, 100) : null,
    user_agent: req.headers.get('user-agent')?.slice(0, 500) ?? null,
    ip:
      req.headers.get('x-real-ip') ??
      req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
      null,
  };

  const SUPABASE_URL = process.env.SUPABASE_URL;
  const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!SUPABASE_URL || !SERVICE_KEY) {
    console.error('lead: missing Supabase env vars');
    return json(500, { error: 'server_misconfigured' });
  }

  // 1) Persist — this is the source of truth. If it fails, we fail the request.
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/terracore_leads`, {
      method: 'POST',
      headers: {
        apikey: SERVICE_KEY,
        Authorization: `Bearer ${SERVICE_KEY}`,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify({ ...data, ...meta }),
    });
    if (!res.ok) {
      console.error('lead: supabase insert failed', res.status, await res.text());
      return json(502, { error: 'storage_failed' });
    }
  } catch (err) {
    console.error('lead: supabase request error', err);
    return json(502, { error: 'storage_failed' });
  }

  // 2) Notify — best-effort. A failed email must not lose a stored lead.
  const RESEND_API_KEY = process.env.RESEND_API_KEY;
  const CONTACT_TO = process.env.CONTACT_TO;
  const CONTACT_FROM = process.env.CONTACT_FROM;
  if (RESEND_API_KEY && CONTACT_TO && CONTACT_FROM) {
    const rows = [
      ['Nombre', data.nombre],
      ['Email', data.email],
      ['WhatsApp', data.whatsapp],
      ['Empresa o finca', data.empresa],
      ['Región', data.region],
      ['Tamaño de la operación', data.tamano_operacion],
      ['Tipo de consulta', data.tipo_consulta],
    ]
      .map(
        ([k, v]) =>
          `<tr><td style="padding:6px 12px;font-weight:600;vertical-align:top">${esc(k)}</td><td style="padding:6px 12px;white-space:pre-wrap">${esc(v)}</td></tr>`,
      )
      .join('');
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: CONTACT_FROM,
          to: [CONTACT_TO],
          reply_to: data.email,
          subject: `Nuevo lead TerraCore: ${data.nombre} (${data.empresa})`,
          html: `<h2 style="font-family:sans-serif">Nuevo lead desde la landing de TerraCore</h2><table style="font-family:sans-serif;font-size:14px;border-collapse:collapse">${rows}</table>`,
        }),
      });
      if (!res.ok) {
        console.error('lead: resend notify failed (lead already stored)', res.status);
      }
    } catch (err) {
      console.error('lead: resend notify failed (lead already stored)', err);
    }
  }

  return json(200, { ok: true });
}
