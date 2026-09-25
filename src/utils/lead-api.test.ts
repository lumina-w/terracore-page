import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { OPERATION_SIZES, POST, deriveSource, normalizeEmail, parseSender } from '../../api/lead';

const valid = {
  name: 'Juan Pérez',
  email: 'juan@finca.co',
  phone: '+57 300 000 0000',
  company: 'Finca La Esperanza',
  region: 'Antioquia',
  operation_size: 'small',
  consent: true,
  source: '/',
};

const req = (body: unknown, headers: Record<string, string> = {}) =>
  new Request('https://terracoreapp.co/api/lead', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });

const ENV = {
  VERCEL_ENV: 'production',
  SUPABASE_URL: 'https://sb.test',
  SUPABASE_SERVICE_ROLE_KEY: 'service-key',
  BREVO_API_KEY: 'xkeysib-test',
  CONTACT_TO: 'ventas@terracoreapp.co',
  CONTACT_FROM: 'TerraCore <no-reply@terracoreapp.co>',
};

const duplicateResponse = () =>
  new Response(JSON.stringify({ code: '23505', message: 'duplicate key value' }), {
    status: 409,
    headers: { 'Content-Type': 'application/json' },
  });

describe('POST /api/lead', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    for (const [k, v] of Object.entries(ENV)) vi.stubEnv(k, v);
    fetchMock.mockImplementation(() => Promise.resolve(new Response(null, { status: 201 })));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    vi.useRealTimers();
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

  it('no longer accepts the old Spanish field names', async () => {
    const res = await POST(
      req({ nombre: 'Juan', email: 'juan@finca.co', whatsapp: '300', empresa: 'Finca' }),
    );
    expect(res.status).toBe(422);
    expect(await res.json()).toEqual({ error: 'missing_field', field: 'name' });
  });

  it('rejects a field longer than the limit', async () => {
    const res = await POST(req({ ...valid, company: 'x'.repeat(501) }));
    expect(res.status).toBe(422);
    expect(await res.json()).toEqual({ error: 'too_long', field: 'company' });
  });

  it('rejects an invalid email', async () => {
    const res = await POST(req({ ...valid, email: 'no-es-email' }));
    expect(res.status).toBe(422);
    expect(await res.json()).toEqual({ error: 'invalid_email', field: 'email' });
  });

  it('rejects an operation size that is not a known code', async () => {
    const res = await POST(req({ ...valid, operation_size: 'Pequeña (1 sede, hasta 5 personas)' }));
    expect(res.status).toBe(422);
    expect(await res.json()).toEqual({ error: 'invalid_option', field: 'operation_size' });
  });

  it.each([undefined, false, 'on', 'true'])('requires consent === true (got %s)', async (c) => {
    const res = await POST(req({ ...valid, consent: c }));
    expect(res.status).toBe(422);
    expect(await res.json()).toEqual({ error: 'consent_required', field: 'consent' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each(['preview', 'development', ''])(
    'stores nothing outside production (VERCEL_ENV=%s), even with credentials',
    async (env) => {
      vi.stubEnv('VERCEL_ENV', env);
      const res = await POST(req(valid));
      expect(res.status).toBe(503);
      expect(await res.json()).toEqual({ error: 'storage_disabled' });
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );

  it('fails closed without the Supabase variables', async () => {
    vi.stubEnv('SUPABASE_URL', '');
    const res = await POST(req(valid));
    expect(res.status).toBe(500);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('stores the lead in public.leads and then sends the email', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-09-25T15:00:00.000Z'));
    const res = await POST(
      req(
        {
          ...valid,
          email: '  Juan@Finca.CO ',
          product: 'okroot',
          consent_at: '2000-01-01T00:00:00.000Z',
          ip: '9.9.9.9',
        },
        { 'x-real-ip': '1.2.3.4', 'user-agent': 'ua', referer: 'https://terracoreapp.co/' },
      ),
    );
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(fetchMock).toHaveBeenCalledTimes(2);

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://sb.test/rest/v1/leads');
    expect(init.headers.Authorization).toBe('Bearer service-key');
    const row = JSON.parse(init.body);
    expect(row).toEqual({
      product: 'terracore',
      email: 'juan@finca.co',
      name: 'Juan Pérez',
      phone: '+57 300 000 0000',
      company: 'Finca La Esperanza',
      region: 'Antioquia',
      operation_size: 'small',
      consent_at: '2026-09-25T15:00:00.000Z',
      source: '/',
      locale: null,
      user_agent: 'ua',
    });
    expect(row).not.toHaveProperty('ip');

    const [mailUrl, mailInit] = fetchMock.mock.calls[1];
    expect(mailUrl).toBe('https://api.brevo.com/v3/smtp/email');
    expect(mailInit.headers['api-key']).toBe('xkeysib-test');
    const mail = JSON.parse(mailInit.body);
    expect(mail.sender).toEqual({ name: 'TerraCore', email: 'no-reply@terracoreapp.co' });
    expect(mail.to).toEqual([{ email: 'ventas@terracoreapp.co' }]);
    expect(mail.replyTo).toEqual({ email: 'juan@finca.co' });
    expect(mail.subject).toBe('Nuevo lead TerraCore: Juan Pérez (Finca La Esperanza)');
    expect(mail.htmlContent).toContain('Pequeña (1 sede, hasta 5 personas)');
  });

  it('treats a repeated (product, email) as a duplicate, not a failure', async () => {
    fetchMock.mockResolvedValueOnce(duplicateResponse());
    const res = await POST(req(valid));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, duplicate: true });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const mail = JSON.parse(fetchMock.mock.calls[1][1].body);
    expect(mail.subject).toMatch(/^Lead repetido TerraCore/);
  });

  it('returns 502 on a 409 that is not a unique violation', async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ code: '23503' }), { status: 409 }),
    );
    const res = await POST(req(valid));
    expect(res.status).toBe(502);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('escapes HTML in the email body', async () => {
    await POST(req({ ...valid, name: '<b>x</b>' }));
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

  it('returns 502 when Supabase rejects the insert, without logging the lead', async () => {
    fetchMock.mockResolvedValueOnce(
      new Response('{"code":"XX000","details":"juan@finca.co"}', { status: 500 }),
    );
    const res = await POST(req(valid));
    expect(res.status).toBe(502);
    expect(await res.json()).toEqual({ error: 'storage_failed' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toContain('juan@finca.co');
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

describe('deriveSource', () => {
  const at = (headers: Record<string, string> = {}) =>
    new Request('https://terracoreapp.co/api/lead', { method: 'POST', headers });

  it('prefers the same-origin Referer path', () => {
    expect(deriveSource(at({ referer: 'https://terracoreapp.co/?utm=x#demo' }), '/otra')).toBe('/');
  });

  it('ignores a cross-origin Referer and falls back to the reported path', () => {
    expect(deriveSource(at({ referer: 'https://evil.example/landing' }), '/')).toBe('/');
  });

  it('drops a reported value that is not a site path', () => {
    expect(deriveSource(at(), 'landing-terracore')).toBeNull();
    expect(deriveSource(at(), 'https://evil.example/')).toBeNull();
    expect(deriveSource(at(), undefined)).toBeNull();
  });
});

describe('normalizeEmail', () => {
  it('trims and lowercases', () => {
    expect(normalizeEmail('  User@Example.COM ')).toBe('user@example.com');
  });
});

describe('OPERATION_SIZES', () => {
  it('uses stable English codes', () => {
    expect(OPERATION_SIZES.map((s) => s.value)).toEqual(['small', 'medium', 'large']);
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
