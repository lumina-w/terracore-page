import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { POST, parseSender } from '../../api/lead';

const valid = {
  nombre: 'Juan Pérez',
  email: 'juan@finca.co',
  whatsapp: '+57 300 000 0000',
  empresa: 'Finca La Esperanza',
  region: 'Antioquia',
  tamano_operacion: 'Pequeña (1 sede, hasta 5 personas)',
  tipo_consulta: 'Ventas',
  fuente: 'landing-terracore',
};

const req = (body: unknown, headers: Record<string, string> = {}) =>
  new Request('https://terracoreapp.co/api/lead', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });

const ENV = {
  SUPABASE_URL: 'https://sb.test',
  SUPABASE_SERVICE_ROLE_KEY: 'service-key',
  BREVO_API_KEY: 'xkeysib-test',
  CONTACT_TO: 'ventas@terracoreapp.co',
  CONTACT_FROM: 'TerraCore <no-reply@terracoreapp.co>',
};

describe('POST /api/lead', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
    vi.spyOn(console, 'error').mockImplementation(() => {});
    for (const [k, v] of Object.entries(ENV)) vi.stubEnv(k, v);
    fetchMock.mockResolvedValue(new Response(null, { status: 201 }));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    fetchMock.mockReset();
  });

  it('rejects a body that is not JSON', async () => {
    const res = await POST(req('{'));
    expect(res.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('answers ok to a filled honeypot without storing anything', async () => {
    const res = await POST(req({ ...valid, 'bot-field': 'spam' }));
    expect(res.status).toBe(200);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('names the first missing required field', async () => {
    const res = await POST(req({ ...valid, region: '  ' }));
    expect(res.status).toBe(422);
    expect(await res.json()).toEqual({ error: 'missing_field', field: 'region' });
  });

  it('rejects a field longer than the limit', async () => {
    const res = await POST(req({ ...valid, empresa: 'x'.repeat(501) }));
    expect(res.status).toBe(422);
    expect(await res.json()).toEqual({ error: 'too_long', field: 'empresa' });
  });

  it('rejects an invalid email', async () => {
    const res = await POST(req({ ...valid, email: 'no-es-email' }));
    expect(res.status).toBe(422);
    expect(await res.json()).toEqual({ error: 'invalid_email', field: 'email' });
  });

  it('fails closed without the Supabase variables', async () => {
    vi.stubEnv('SUPABASE_URL', '');
    const res = await POST(req(valid));
    expect(res.status).toBe(500);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('stores the lead and then sends the email', async () => {
    const res = await POST(req(valid, { 'x-real-ip': '1.2.3.4', 'user-agent': 'ua' }));
    expect(res.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(2);

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://sb.test/rest/v1/terracore_leads');
    const row = JSON.parse(init.body);
    expect(row).toMatchObject({
      nombre: 'Juan Pérez',
      tipo_consulta: 'Ventas',
      fuente: 'landing-terracore',
      ip: '1.2.3.4',
      user_agent: 'ua',
    });

    const [mailUrl, mailInit] = fetchMock.mock.calls[1];
    expect(mailUrl).toBe('https://api.brevo.com/v3/smtp/email');
    expect(mailInit.headers['api-key']).toBe('xkeysib-test');
    const mail = JSON.parse(mailInit.body);
    expect(mail.sender).toEqual({ name: 'TerraCore', email: 'no-reply@terracoreapp.co' });
    expect(mail.to).toEqual([{ email: 'ventas@terracoreapp.co' }]);
    expect(mail.replyTo).toEqual({ email: 'juan@finca.co' });
  });

  it('escapes HTML in the email body', async () => {
    await POST(req({ ...valid, nombre: '<b>x</b>' }));
    const mail = JSON.parse(fetchMock.mock.calls[1][1].body);
    expect(mail.htmlContent).toContain('&lt;b&gt;x&lt;/b&gt;');
    expect(mail.htmlContent).not.toContain('<b>x</b>');
  });

  it('skips the email when Brevo is not configured', async () => {
    vi.stubEnv('BREVO_API_KEY', '');
    const res = await POST(req(valid));
    expect(res.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('returns 502 when Supabase rejects the insert', async () => {
    fetchMock.mockResolvedValueOnce(new Response('boom', { status: 500 }));
    const res = await POST(req(valid));
    expect(res.status).toBe(502);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('returns 502 when Supabase is unreachable', async () => {
    fetchMock.mockRejectedValueOnce(new Error('network'));
    const res = await POST(req(valid));
    expect(res.status).toBe(502);
  });

  it('keeps the lead when the email fails', async () => {
    fetchMock
      .mockResolvedValueOnce(new Response(null, { status: 201 }))
      .mockRejectedValueOnce(new Error('brevo down'));
    const res = await POST(req(valid));
    expect(res.status).toBe(200);
  });
});

describe('parseSender', () => {
  it('splits a display name from the address', () => {
    expect(parseSender('TerraCore <no-reply@terracoreapp.co>')).toEqual({
      name: 'TerraCore',
      email: 'no-reply@terracoreapp.co',
    });
  });

  it('strips quotes around the display name', () => {
    expect(parseSender('"Terra Core" <a@b.co>')).toEqual({ name: 'Terra Core', email: 'a@b.co' });
  });

  it('accepts a bare address', () => {
    expect(parseSender(' a@b.co ')).toEqual({ email: 'a@b.co' });
  });
});
