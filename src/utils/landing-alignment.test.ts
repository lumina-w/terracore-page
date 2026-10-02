import { readFileSync } from 'node:fs';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import { OPERATION_SIZES } from '../../api/lead';
import Impacto from '../components/organisms/Impacto.astro';
import { BENEFITS, FAQ, IMPACT_ROWS, PLANS } from './constants';

// Pins the landing copy to what the product does today (plan limits, roles,
// trial, cancellation, data retention) and keeps the public text files that
// restate it (llms.txt, SECURITY.md, CLAUDE.md) from drifting away from it.
// Evidence for each figure lives in the back and front repos:
//   sedes:    backend/facilities/views.py (FACILITY_LIMITS)
//   usuarios: backend/accounts/views.py (limit 5 / 10)
//   roles:    backend/accounts/serializers_users.py (_validate_role_for_plan)
//   export:   backend/exports/views.py (IsProfessionalOrEnterprise)

const read = (relative: string) =>
  readFileSync(new URL(`../../${relative}`, import.meta.url), 'utf8');

const plan = (name: string) => {
  const found = PLANS.find((p) => p.name === name);
  if (!found) throw new Error(`plan ${name} not found`);
  return found;
};

const featureText = (name: string) => plan(name).features.join('\n');

describe('plan limits and roles', () => {
  it('Semilla: 1 sede, 5 usuarios, roles Admin y Operario', () => {
    const text = featureText('Semilla');
    expect(text).toContain('1 sede · 5 usuarios máximo');
    expect(text).toContain('Roles Admin y Operario únicamente');
  });

  it('Profesional: hasta 5 sedes, hasta 10 usuarios, con rol Colaborador', () => {
    const text = featureText('Profesional');
    expect(text).toContain('Hasta 5 sedes');
    expect(text).toContain('Hasta 10 usuarios');
    expect(text).toContain('Colaborador');
  });

  it('Enterprise: usuarios y sedes ilimitados', () => {
    expect(featureText('Enterprise')).toContain('Usuarios y sedes ilimitados');
  });

  it('never states the old Profesional limits (3 sedes, 15 usuarios)', () => {
    const everything = JSON.stringify([PLANS, FAQ, BENEFITS, IMPACT_ROWS]);
    expect(everything).not.toMatch(/3 sedes|15 usuarios|15 personas/);
  });

  it('each plan CTA preselects the operation size that matches its limits', () => {
    expect(plan('Semilla').operationSize).toBe('small');
    expect(plan('Profesional').operationSize).toBe('medium');
    expect(plan('Enterprise').operationSize).toBe('large');

    const label = (value: string) => OPERATION_SIZES.find((s) => s.value === value)?.label ?? '';
    expect(label('small')).toMatch(/1 sede.*5 personas/);
    expect(label('medium')).toMatch(/5 sedes.*10 personas/);
  });

  it('keeps the agreed monthly prices', () => {
    expect(plan('Semilla').priceMain).toBe('COP $2.500.000');
    expect(plan('Profesional').priceMain).toBe('COP $5.000.000');
    expect(plan('Enterprise').priceMain).toBe('COP $10.000.000');
  });
});

describe('modules by plan', () => {
  it('lists Cultivos and the operation type on Semilla, as the product has them in every plan', () => {
    const text = featureText('Semilla');
    expect(text).toContain('Cultivos');
    expect(text).toMatch(/ganadera, agrícola o mixta/i);
  });

  it('gates Herramientas, CSV export and Finanzas detail by plan', () => {
    expect(featureText('Semilla')).not.toContain('Herramientas');
    expect(featureText('Semilla')).not.toMatch(/Exportación CSV/);
    expect(featureText('Profesional')).toContain('Herramientas');
    expect(featureText('Profesional')).toContain('Exportación CSV por módulo, con aprobación');
    expect(featureText('Profesional')).toContain('Proveedores y compras');
    expect(featureText('Enterprise')).toContain('registro de pérdidas');
  });

  it('does not sell an "advanced dashboard": the dashboard is the same in every plan', () => {
    const everything = JSON.stringify([PLANS, FAQ, BENEFITS]);
    expect(everything).not.toMatch(/dashboard avanzado|dashboard básico/i);
  });

  it('does not list production "eventos", which the product does not have', () => {
    expect(featureText('Semilla')).not.toMatch(/eventos/i);
  });

  it('does not promise per-animal feed consumption or a "dueño" role', () => {
    const benefits = JSON.stringify(BENEFITS);
    expect(benefits).not.toMatch(/por animal/);
    expect(benefits).not.toMatch(/dueño/i);
  });
});

describe('what is sold exists in the product', () => {
  // Pending in the product (back docs/API.md "Fuera de alcance"): custom
  // reports, integrations API and DIAN/NIIF. They must not be sold yet.
  it('does not sell custom reports, an integrations API or DIAN/NIIF', () => {
    const everything = JSON.stringify([PLANS, FAQ, BENEFITS, IMPACT_ROWS]);
    expect(everything).not.toMatch(/reportes a medida|\bAPI\b|\bDIAN\b|\bNIIF\b/i);
    expect(read('public/llms.txt')).not.toMatch(/reportes a medida|\bAPI\b|\bDIAN\b|\bNIIF\b/i);
  });

  it('says every module works offline and only card payment needs a connection', () => {
    const item = FAQ.find((f) => f.q.includes('buena señal'));
    expect(item?.a).toContain('Todos los módulos');
    expect(item?.a).toContain('pagar con tarjeta');
    expect(item?.a).not.toMatch(/requieren conexión/);
  });

  it('does not promise a scheduled booster: the product keeps the vaccine expiry date', () => {
    const modules = read('src/components/organisms/Modules.astro');
    expect(modules).not.toMatch(/agenda el refuerzo|Próximo refuerzo/);
  });
});

describe('trial and cancellation', () => {
  it('Semilla shows the 14-day trial without card', () => {
    expect(plan('Semilla').priceNote).toBe('Prueba de 14 días sin tarjeta');
  });

  it('the cancellation FAQ states the 30-day notice and no charges in the meantime', () => {
    const item = FAQ.find((f) => f.q.includes('cancelar'));
    expect(item?.a).toContain('30 días');
    expect(item?.a).toContain('no se cobra ninguna renovación');
  });
});

describe('data retention text is the same in the landing and the legal pages', () => {
  const faqRetention = FAQ.find((f) => f.q.includes('dejo de usar TerraCore'));

  it('FAQ and SecuritySection say 90 days, not 48 hours', () => {
    const security = read('src/components/organisms/SecuritySection.astro');
    expect(faqRetention?.a).toMatch(/90 días/);
    expect(security).toMatch(/90\s+días/);
    expect(faqRetention?.a).not.toMatch(/48/);
    expect(security).not.toMatch(/48\s*(h|horas)/);
  });

  it('Términos and Privacidad say noventa (90) días', () => {
    expect(read('src/pages/terminos.astro')).toMatch(/noventa \(90\)\s+días/);
    expect(read('src/pages/privacidad.astro')).toMatch(/noventa \(90\)\s+días/);
  });
});

describe('copy rules', () => {
  it('has no em-dash in any visible landing copy', () => {
    const copy = JSON.stringify([PLANS, IMPACT_ROWS, BENEFITS, FAQ]);
    expect(copy).not.toContain(String.fromCharCode(0x2014)); // U+2014
  });

  it('the header login link points at the route the app serves (/ingresar)', () => {
    const header = read('src/components/organisms/Header.astro');
    expect(header).toContain('https://app.terracoreapp.co/ingresar');
    expect(header).not.toContain('app.terracoreapp.co/login');
  });
});

describe('crops named in the landing', () => {
  // The product tracks plátano, cacao, maíz, café and "otro" (back
  // crops/models.py Crop.Type, front features/cultivos/types.ts). Papa is not
  // a type of its own, so no section may present it as a crop TerraCore covers.
  it('Impacto names crops the product recognizes and not papa', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(Impacto);
    const text = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    expect(text).toMatch(/agricultura como [^.]*plátano/);
    expect(text).not.toMatch(/\bpapa\b/i);
  });
});

describe('public text files', () => {
  it('llms.txt restates the current limits and none of the removed claims', () => {
    const llms = read('public/llms.txt');
    expect(llms).toMatch(/hasta 5 sedes/);
    expect(llms).toMatch(/hasta 10 usuarios/);
    expect(llms).not.toMatch(
      /3 sedes|15 usuarios|GlobalG\.A\.P|despachos|videollamada|dashboard avanzado/i,
    );
  });

  it('SECURITY.md covers the email provider api/lead.ts actually calls', () => {
    const lead = read('api/lead.ts');
    const security = read('SECURITY.md');
    expect(lead).toContain('https://api.brevo.com/v3/smtp/email');
    expect(security).toContain('Brevo');
    expect(security).toContain('Supabase');
    expect(security).not.toMatch(/trufflehog/i);
  });

  it('CLAUDE.md only cites unit test files that exist', () => {
    const cited = new Set(read('CLAUDE.md').match(/`(?:src|api)\/[\w./-]+\.test\.ts`/g) ?? []);
    expect(cited.size).toBeGreaterThan(0);
    for (const ref of cited) {
      const path = ref.slice(1, -1);
      expect(() => readFileSync(new URL(`../../${path}`, import.meta.url)), path).not.toThrow();
    }
  });
});
