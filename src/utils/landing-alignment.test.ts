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
//   export:   backend/exports/views.py (Semilla gets 403; CSV export with approval is Profesional only here)
//   offline:  front lib/db.ts + sync (every module but auth and payments), audit Anexo 05
//   billing:  backend/billing/services.py (monthly 30-day cycle only; no annual plans, discounts or invoices)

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

  it('sells only Semilla and Profesional, with no Enterprise anywhere customers can read', () => {
    expect(PLANS.map((p) => p.name)).toEqual(['Semilla', 'Profesional']);
    const visible = [
      JSON.stringify([PLANS, FAQ, BENEFITS, IMPACT_ROWS]),
      read('public/llms.txt'),
      read('src/pages/index.astro'),
      read('src/pages/terminos.astro'),
      read('src/pages/privacidad.astro'),
      read('src/pages/habeas-data.astro'),
      read('src/components/organisms/Pricing.astro'),
      read('src/components/organisms/SecuritySection.astro'),
      read('src/components/organisms/Benefits.astro'),
      read('src/components/ContactForm.astro'),
    ].join('\n');
    expect(visible).not.toMatch(/enterprise/i);
    expect(visible).not.toMatch(/10\.000\.000|10000000/);
  });

  it('never states the old Profesional limits (3 sedes, 15 usuarios)', () => {
    const everything = JSON.stringify([PLANS, FAQ, BENEFITS, IMPACT_ROWS]);
    expect(everything).not.toMatch(/3 sedes|15 usuarios|15 personas/);
  });

  it('each plan CTA preselects the operation size that matches its limits', () => {
    expect(plan('Semilla').operationSize).toBe('small');
    expect(plan('Profesional').operationSize).toBe('medium');
    // 'large' is an operation size kept for stored leads, not a plan.
    expect(PLANS.map((p) => p.operationSize)).not.toContain('large');

    const label = (value: string) => OPERATION_SIZES.find((s) => s.value === value)?.label ?? '';
    expect(label('small')).toMatch(/1 sede.*5 personas/);
    expect(label('medium')).toMatch(/5 sedes.*10 personas/);
  });

  it('keeps the agreed monthly prices', () => {
    expect(plan('Semilla').priceMain).toBe('COP $2.500.000');
    expect(plan('Profesional').priceMain).toBe('COP $5.000.000');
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

describe('presale, trial and the two ways to start', () => {
  it('presents Profesional as presale with a waitlist CTA that still preselects medium', () => {
    const pro = plan('Profesional');
    expect(pro.badge).toBe('Preventa');
    expect(pro.cta).toBe('Unirme a la lista de espera');
    expect(pro.ctaHref).toBe('/#demo');
    expect(pro.operationSize).toBe('medium');
    expect(plan('Semilla').cta).toMatch(/Semilla/);
    const plansFaq = FAQ.find((f) => f.q.includes('diferencia'));
    expect(plansFaq?.a).toMatch(/preventa/);
    expect(plansFaq?.a).toMatch(/lista de espera/);
    expect(read('public/llms.txt')).toMatch(/Profesional \(en preventa/);
    const index = read('src/pages/index.astro');
    expect(index).toContain('https://schema.org/PreOrder');
  });

  it('the 14-day trial is described as limited-time, with a direct link to the app', () => {
    expect(plan('Semilla').priceNote).toMatch(/por tiempo limitado/);
    const hero = read('src/components/organisms/Hero.astro');
    const cta = read('src/components/organisms/CTAFooter.astro');
    for (const text of [hero, cta]) {
      expect(text).toContain('https://app.terracoreapp.co/ingresar');
      expect(text).toMatch(/por tiempo limitado/);
    }
    expect(hero).not.toContain('Primero un diagnóstico gratis');
    const trialFaq = FAQ.find((f) => f.q.includes('probar TerraCore'));
    expect(trialFaq?.a).toContain('app.terracoreapp.co');
    expect(trialFaq?.a).toMatch(/tiempo limitado/);
  });
});

describe('trial and cancellation', () => {
  it('Semilla shows the 14-day trial without card', () => {
    expect(plan('Semilla').priceNote).toBe(
      'Prueba gratis de 14 días sin tarjeta, por tiempo limitado',
    );
  });

  it('the cancellation FAQ states the 30-day notice and no charges in the meantime', () => {
    const item = FAQ.find((f) => f.q.includes('cancelar'));
    expect(item?.a).toContain('30 días');
    expect(item?.a).toContain('no se cobra ninguna renovación');
  });
});

describe('data after cancelling: read-only, no export or deadline promised', () => {
  const faqRetention = FAQ.find((f) => f.q.includes('dejo de usar TerraCore'));

  it('FAQ and SecuritySection say read-only and promise no export window', () => {
    const security = read('src/components/organisms/SecuritySection.astro');
    expect(faqRetention?.a).toMatch(/solo lectura/);
    expect(security).toMatch(/solo lectura/);
    expect(faqRetention?.a).not.toMatch(/export|descarg|90|noventa/i);
    expect(security).not.toMatch(/90\s+días|descarga todo|descargar todo/i);
  });

  it('Términos and Privacidad do not promise a 90-day download after closing the account', () => {
    for (const page of ['src/pages/terminos.astro', 'src/pages/privacidad.astro']) {
      const text = read(page);
      expect(text, page).not.toMatch(/noventa \(90\)|90 días/);
      expect(text, page).toMatch(/solo lectura/);
    }
  });

  it('Semilla never promises export; CSV export with approval is Profesional only', () => {
    expect(featureText('Semilla')).not.toMatch(/export/i);
    const everything =
      JSON.stringify([FAQ, BENEFITS]) + read('src/components/organisms/SecuritySection.astro');
    expect(everything).not.toMatch(/export[^.]*(Semilla|todos los planes)/i);
    expect(read('src/components/organisms/Benefits.astro')).toMatch(
      /plan Profesional \(en preventa\), exporta a CSV/,
    );
  });
});

describe('offline and billing claims match the product', () => {
  it('the offline FAQ lists what does need internet and no longer says Cultivos or Finanzas do', () => {
    const faq = FAQ.find((f) => f.q.includes('buena señal'));
    expect(faq?.a).not.toMatch(/requieren conexión/);
    expect(faq?.a).toMatch(/iniciar sesión/);
    expect(faq?.a).toMatch(/pagar/);
    expect(read('public/llms.txt')).not.toMatch(
      /Cultivos, Finanzas, Sedes y el dashboard requieren/,
    );
  });

  it('nobody says that paying by card is the only thing that needs internet', () => {
    const everything =
      JSON.stringify([FAQ, BENEFITS]) + read('src/components/organisms/SecuritySection.astro');
    expect(everything).not.toMatch(/lo único que necesita internet/i);
  });

  it('Términos describe only the monthly 30-day cycle: no annual billing, discounts or DIAN invoices', () => {
    const terms = read('src/pages/terminos.astro');
    expect(terms).not.toMatch(/\banual(es)?\b|Decreto 358|NIIF/i);
    expect(terms).not.toMatch(/\bDIAN\b/);
    expect(terms).toMatch(/30 días/);
  });

  it('Privacidad names Brevo and not Gmail as the transactional email provider', () => {
    const privacy = read('src/pages/privacidad.astro');
    expect(privacy).toContain('Brevo');
    expect(privacy).not.toMatch(/gmail/i);
  });

  it('Términos allow suspending accounts for lack of use, without promising deadlines', () => {
    const terms = read('src/pages/terminos.astro').replace(/\s+/g, ' ');
    expect(terms).toMatch(/suspender las cuentas que no se estén utilizando/);
  });

  it('Términos use the product role names', () => {
    const terms = read('src/pages/terminos.astro');
    expect(terms).toMatch(/Operario/);
    expect(terms).not.toMatch(/readonly|operador/i);
  });

  it('Modules no longer claims scheduled orders, automatic refuerzos or dashboard profitability', () => {
    const modules = read('src/components/organisms/Modules.astro');
    expect(modules).not.toMatch(
      /Pedido programado|agenda el refuerzo|actualiza el estado de salud|Rentabilidad visible|Costo por lote calculado|plan anual/,
    );
    expect(modules).toMatch(/Datos de ejemplo/);
  });

  it('SecuritySection does not promise a nightly backup', () => {
    expect(read('src/components/organisms/SecuritySection.astro')).not.toMatch(
      /copia de seguridad|cada noche|respaldo/i,
    );
  });

  it('no copy names "animales en tratamiento" alerts or "sin términos en inglés"', () => {
    const everything =
      JSON.stringify([BENEFITS, FAQ]) + read('src/components/organisms/Showcase.astro');
    expect(everything).not.toMatch(/animales en tratamiento|sin términos en inglés/i);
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
    expect(llms).not.toMatch(/enterprise/i);
    expect(llms).not.toMatch(/\bDIAN\b|NIIF/);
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
